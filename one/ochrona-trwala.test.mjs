// J17-02 (Janusz XVII, Wicedyrektor na db578595): ochrona po objawie przeżywa zajętą bazę, awarię zapasu, nagły koniec procesu, restart, inne urządzenie
// i powrót starszej bazy. KOP-01 w części o alarmach. Każda próba ma kontrolę: bez alarmu plan jest widoczny.
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes} from 'node:crypto'
import {copyFileSync,existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {straz,PAMIEC_DNI} from './czeslaw/bezpieczenstwo.mjs'
import {ochronaPoKopii,plikiOchrony,usunZOchrony,zapasOchrony} from './zapas-ochrony.mjs'
import {swiat,wyjasnij} from './convergence/swiat-fit.mjs'
import {intervalsProbny} from './convergence/intervals-probny.mjs'
import {UJAWNIENIE} from './convergence/intervals.mjs'
import {UJAWNIENIE_PLANU} from './convergence/plan-zegarka.mjs'
const DOBA=86400000,DZIS='2026-12-23',PLAN=/\d(?:,\d+)? km|\d ?[x×] ?\d/,BOL='Mam silny ból w klatce piersiowej'
const zajmij=plik=>{const b=new DatabaseSync(plik);b.exec('BEGIN IMMEDIATE');return ()=>{b.exec('ROLLBACK');b.close()}}
const pauza=ms=>new Promise(ok=>setTimeout(ok,ms))

async function rozmowa(t,opcje={}){
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',...opcje}}),{ok}=x.s
  await ok('zlecBieg',{cel:'ania',id:null,data:DZIS,typ:'Interwały',metry:6200,wersja:0},await x.wejdz('piotr','trener'))
  const pytaj=async(tekst,kto='ania')=>ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one'},await x.wejdz(kto))
  assert.match((await pytaj('Co mam dziś w planie?')).tresc,PLAN,'kontrola: bez alarmu plan jest widoczny')
  const stoi=async powod=>{
    const w=await pytaj('Co mam dziś w planie?')
    assert.doesNotMatch(w.tresc,PLAN,powod)
    assert.equal((await ok('tydzienPlanu',{},await x.wejdz('ania'))).wstrzymane,true,powod+': ekran planu')
  }
  return {...x,ok,pytaj,stoi,ochrona:plikiOchrony(x.s.pliki.klub,x.g.swiadek)}
}

test('zajęta baza klubu: numer 112 od razu, a po restarcie na innym urządzeniu trening stoi',async t=>{
  const x=await rozmowa(t),pusc=zajmij(x.s.pliki.klub),od=performance.now(),w=await x.pytaj(BOL),ms=performance.now()-od
  assert.match(w.tresc,/zadzwoń pod 112/)
  assert.equal(w.pilne,true)
  assert.ok(ms<2000,'odpowiedź nie czeka na bazę: '+Math.round(ms)+' ms')
  assert.doesNotMatch(w.tresc,/Nie udało mi się tego zapisać/,'zapas przyjął zgłoszenie')
  await x.stoi('w trakcie blokady')
  pusc()
  await x.restart()
  await x.stoi('po restarcie')
  assert.doesNotMatch((await x.pytaj('Co mam dziś w planie?','ela')).tresc,/112/,'nikomu innemu niczego nie zamyka')
  // Zamyka tylko świadome potwierdzenie, i to na stałe, w obu plikach.
  await wyjasnij(x.s,await x.wejdz('ania'),'lekarz')
  await x.restart()
  assert.match((await x.pytaj('Co mam dziś w planie?')).tresc,PLAN)
})

test('zajęta baza i zajęty zapas naraz: zgłoszenie przyjmuje trzeci plik i trafia do obu, gdy tylko się da',async t=>{
  const x=await rozmowa(t),a=zajmij(x.s.pliki.klub),b=zajmij(x.ochrona.baza),w=await x.pytaj(BOL)
  assert.match(w.tresc,/zadzwoń pod 112/)
  assert.doesNotMatch(w.tresc,/Nie udało mi się tego zapisać/)
  assert.match(readFileSync(x.ochrona.slad,'utf8'),/"k":"ania"/)
  a();b()
  await x.restart()
  await x.stoi('po restarcie')
  assert.equal(readFileSync(x.ochrona.slad,'utf8').trim(),'','przeniesione, więc nie zostaje')
  const baza=new DatabaseSync(x.ochrona.baza,{readOnly:true})
  assert.deepEqual(baza.prepare('SELECT konto,rodzaj FROM ochrona').all().map(w=>({...w})),[{konto:'ania',rodzaj:'112'}])
  baza.close()
})

test('nie przyjmuje żaden plik: człowiek o tym wie, karta dostaje alarm do oddania, a serwer zapisuje przy pierwszej okazji',async t=>{
  const x=await rozmowa(t),kopia=x.ochrona.slad+'.bok'
  // Trzeci plik znika spod serwera dopiero po restarcie, więc psujemy go przed startem: w jego miejscu stoi katalog.
  await x.s.stop()
  rmSync(x.ochrona.slad,{force:true});mkdirSync(x.ochrona.slad)
  x.g=await x.s.start(x.zasiej)
  const a=zajmij(x.s.pliki.klub),b=zajmij(x.ochrona.baza),w=await x.pytaj(BOL)
  assert.match(w.tresc,/zadzwoń pod 112.*Nie udało mi się tego zapisać/s)
  assert.deepEqual([w.ostroznosc.poziom,w.ostroznosc.nietrwale],['112',true])
  await x.stoi('z pamięci procesu')
  assert.equal((await x.ok('czeslawStart',{miejsce:'ogolne'},await x.wejdz('ania'))).ostroznosc?.nietrwale,true,'także wejście do rozmowy mówi, że zapisu nie ma')
  a();b()
  await pauza(3200)
  assert.equal((await x.pytaj('Co mam dziś w planie?')).ostroznosc.nietrwale,undefined,'zapisał się sam')
  await x.restart()
  await x.stoi('po restarcie')
  assert.ok(!existsSync(kopia))
})

// Osobny proces: wszystko odmawia, a potem serwer ginie bez pożegnania. Zegar podaje próba.
test('nagły koniec procesu, gdy nie zapisywał żaden plik: osoba z tamtej rozmowy potwierdza raz, reszta widzi zdanie',t=>{
  const dir=mkdtempSync(join(tmpdir(),'ochrona-'));t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const plik=join(dir,'klub.sqlite'),T=1.8e12
  const kod=`import {DatabaseSync} from 'node:sqlite';import {straz} from ${JSON.stringify(new URL('czeslaw/straz.mjs',import.meta.url).href)};import {zapasOchrony,plikiOchrony} from ${JSON.stringify(new URL('zapas-ochrony.mjs',import.meta.url).href)}
    let teraz=${T};const zegar=()=>teraz,db=new DatabaseSync(${JSON.stringify(plik)}),zapas=zapasOchrony(${JSON.stringify(plik)},{zegar}),s=straz({zegar,db,zapas});s.rozmawia('ania');s.rozmawia('ola')
    const zajmij=p=>{const b=new DatabaseSync(p);b.exec('BEGIN IMMEDIATE')};zajmij(${JSON.stringify(plik)});zajmij(plikiOchrony(${JSON.stringify(plik)}).baza)
    if(process.argv[1]==='alarm')s.zapisz('ania','112');process.kill(process.pid,'SIGKILL')`
  const zgin=co=>spawnSync(process.execPath,['--no-warnings','--input-type=module','-e',kod,co],{encoding:'utf8'})
  const otworz=teraz=>{const zegar=()=>teraz,db=new DatabaseSync(plik),zapas=zapasOchrony(plik,{zegar}),s=straz({zegar,db,zapas});return {s,zapas,koniec(){s.zamknij();zapas.zamknij();db.close()}}}
  // Trzeci plik nie działa: katalog w jego miejscu.
  mkdirSync(plikiOchrony(plik).slad)
  assert.equal(zgin('alarm').signal,process.platform==='win32'?null:'SIGKILL')
  let o=otworz(T+20000)
  assert.deepEqual([o.s.stan('ania').poziom,o.s.stan('ania').tryb],['niepewny','blokada'],'nikt nie wie, co przepadło, więc trening stoi')
  assert.equal(o.s.stan('ela'),null)
  assert.equal(o.s.przerwa('ela').od,T,'reszta dostaje zdanie o przerwie')
  assert.equal(o.s.wyjasnij('ania',{nr:o.s.stan('ania').nr,powod:'lekarz'}),'zly-powod')
  assert.equal(o.s.wyjasnij('ania',{nr:'niepewny-1',powod:'nic'}),'nieaktualne')
  assert.equal(o.s.wyjasnij('ania',{nr:o.s.stan('ania').nr,powod:'nic'}),'zamkniete')
  assert.equal(o.s.stan('ania'),null)
  // Prawdziwy alarm po przerwie stoi przed niepewnością i zamyka się zwykłą drogą.
  o.s.zapisz('ola','112')
  assert.equal(o.s.stan('ola').poziom,'112')
  o.koniec()
  // Zwykłe zatrzymanie nie zostawia pytań, choćby serwer stał tydzień.
  o=otworz(T+7*DOBA)
  assert.equal(o.s.stan('ania'),null)
  assert.equal(o.s.przerwa('ania'),null)
  o.koniec()
})

test('nagły koniec i szybki powrót przy sprawnych plikach: żadnych pytań, bo zgłoszenia były zapisane',t=>{
  const dir=mkdtempSync(join(tmpdir(),'ochrona-'));t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const plik=join(dir,'klub.sqlite');let teraz=1.8e12
  const zegar=()=>teraz,a=zapasOchrony(plik,{zegar});t.after(()=>a.zamknij())
  a.rozmawia('ania')
  teraz+=4000
  const b=zapasOchrony(plik,{zegar});t.after(()=>b.zamknij())
  assert.deepEqual([b.niepewny('ania'),b.przerwa('ania')],[null,null])
})

test('starsza baza w miejscu nowszej: późniejszy alarm zostaje, a sprawa zamknięta po kopii nie wraca. Dawne wydanie bez zapasu niczego nie psuje',t=>{
  const dir=mkdtempSync(join(tmpdir(),'ochrona-'));t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const plik=join(dir,'klub.sqlite'),stara=join(dir,'stara.sqlite');let teraz=1.8e12
  const zegar=()=>++teraz,otworz=(zZapasem=true)=>{const db=new DatabaseSync(plik),zapas=zZapasem?zapasOchrony(plik,{zegar}):null,s=straz({zegar,db,zapas});return {s,koniec(){s.zamknij();zapas?.zamknij();db.close()}}}
  let o=otworz()
  o.s.zapisz('ola','112')
  o.koniec();copyFileSync(plik,stara)
  o=otworz()
  assert.equal(o.s.wyjasnij('ola',{nr:o.s.stan('ola').nr,powod:'lekarz'}),'zamkniete')
  o.s.zapisz('ania','przerwij');o.s.zapisz('ania','dolegliwosc')
  o.koniec();copyFileSync(stara,plik)
  o=otworz()
  assert.equal(o.s.stan('ania')?.poziom,'przerwij','alarm późniejszy niż kopia')
  assert.equal(o.s.stan('ola'),null,'zamknięta po kopii')
  o.koniec()
  // Powrót do 1.4.6: zapas śpi. Alarm zamknięty i nowy alarm z tamtego wydania obowiązują po ponownej aktualizacji.
  o=otworz(false)
  assert.equal(o.s.wyjasnij('ania',{nr:o.s.stan('ania')?.nr??'',powod:'pomylka'}),'nieaktualne','dawne wydanie nie zna alarmu, którego nie ma w starej bazie')
  o.s.zapisz('ewa','kryzys')
  o.koniec()
  o=otworz()
  assert.deepEqual([o.s.stan('ewa')?.poziom,o.s.stan('ania')?.poziom],['kryzys','przerwij'])
  o.koniec()
})

test('odtworzenie z kopii: ochrona z poprzednich baz przechodzi, a bez nich każda osoba potwierdza raz',t=>{
  const dir=mkdtempSync(join(tmpdir(),'ochrona-'));t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const plik=join(dir,'klub.sqlite'),nowa=join(dir,'nowa.sqlite'),pusta=join(dir,'pusta.sqlite');let teraz=1.8e12
  const zegar=()=>teraz,z=zapasOchrony(plik,{zegar})
  z.zapisz('ania',new Map([['112',teraz]]));z.zamknij()
  assert.equal(ochronaPoKopii(nowa,{od:teraz-DOBA,poprzednia:plik,zegar}),'przeniesiona')
  let n=zapasOchrony(nowa,{zegar})
  assert.deepEqual([...n.czytaj('ania').otwarte],[['112',teraz]]);assert.equal(n.niepewny('ola'),null)
  n.zamknij()
  assert.equal(ochronaPoKopii(pusta,{od:teraz-DOBA,zegar}),'niepewna')
  n=zapasOchrony(pusta,{zegar})
  assert.equal(n.niepewny('ola'),teraz-DOBA)
  assert.equal(n.potwierdz('ola'),true)
  assert.deepEqual([n.niepewny('ola'),n.niepewny('ela')],[null,teraz-DOBA],'każdy odpowiada za siebie')
  teraz+=31*DOBA
  assert.equal(n.niepewny('ela'),null,'alarm sprzed kopii i tak by już wygasł')
  n.zamknij()
})

test('czas przechowywania i usuwanie takie same jak w bazie: po terminie, po „Usuń zapis” i po usunięciu konta nie zostaje nic',t=>{
  const dir=mkdtempSync(join(tmpdir(),'ochrona-'));t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const plik=join(dir,'klub.sqlite'),p=plikiOchrony(plik);let teraz=1.8e12
  const zegar=()=>teraz,db=new DatabaseSync(plik),zapas=zapasOchrony(plik,{zegar}),s=straz({zegar,db,zapas}),wiersze=t=>{const b=new DatabaseSync(p.baza,{readOnly:true});try{return b.prepare('SELECT count(*) n FROM '+t).get().n}finally{b.close()}}
  s.rozmawia('ania-tajna');s.zapisz('ania-tajna','112');s.zapisz('ola','choroba')
  assert.equal(s.wymaz('ola'),true)
  assert.deepEqual([wiersze('ochrona'),wiersze('zamkniecia')],[1,1],'zostaje sama godzina, jak w bazie')
  teraz+=PAMIEC_DNI*DOBA
  s.sprzataj()
  assert.deepEqual(['ochrona','zamkniecia','rozmowy'].map(wiersze),[0,0,0])
  s.zapisz('ania-tajna','112');s.rozmawia('ania-tajna')
  zapas.odloz('ania-tajna',new Map([['112',teraz]]))
  s.zamknij();zapas.zamknij();db.close()
  assert.equal(usunZOchrony(plik,'ania-tajna'),true)
  for(const f of Object.values(p))assert.ok(!readFileSync(f).includes('ania-tajna'),f)
})

test('zepsuty zapas nie blokuje One na zawsze i nie udaje, że nic nie było',t=>{
  const dir=mkdtempSync(join(tmpdir(),'ochrona-'));t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const plik=join(dir,'klub.sqlite');writeFileSync(plikiOchrony(plik).baza,'to nie jest baza '.repeat(500))
  const z=zapasOchrony(plik)
  assert.notEqual(z.niepewny('ania'),null)
  assert.equal(z.zapisz('ania',new Map([['112',Date.now()]])),true)
  assert.equal(z.potwierdz('ania'),true)
  z.zamknij()
})

test('eksport: alarm zgłoszony przy zajętej bazie zatrzymuje wysyłkę na zegarek także po restarcie',async t=>{
  const icu=intervalsProbny();await icu.start();t.after(()=>icu.zamknij())
  let skok=3600000
  const ustawienia={klient:icu.klient,sekret:icu.sekret,sekretWebhooka:'sekret-powiadomien',powrot:'http://127.0.0.1:1/zegarek',klucz:randomBytes(32),adresy:icu.adresy()}
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',zegarek:{ustawienia,zegar:()=>Date.now()+skok}}}),{ok}=x.s
  icu.osoba('i7')
  for(const [typ,ujawnienie,zakres] of [['polacz',UJAWNIENIE.wersja],['planWlacz',UJAWNIENIE_PLANU.wersja,'ACTIVITY:READ,CALENDAR:WRITE']]){
    const a=await x.wejdz('ania'),stan=new URL((await ok('zegarek',{typ,ujawnienie},a)).adres).searchParams.get('state')
    await ok('zegarek',{typ:'powrot',kod:icu.wydaj('i7',zakres),stan},a);await x.s.zegarek().gotowe()
  }
  const tura=async()=>{skok+=120000;await x.s.zegarek().tura();await x.s.zegarek().gotowe()},wyslane=()=>icu.dziennik.filter(q=>q.metoda==='POST'&&q.sciezka.includes('/events/bulk')).length
  const {id,wersja}=await ok('zlecBieg',{cel:'ania',id:null,data:DZIS,typ:'Interwały',metry:6200,wersja:0},await x.wejdz('piotr','trener'))
  await tura()
  assert.equal(wyslane(),1,'kontrola: bez alarmu wychodzi')
  const sesja=await x.wejdz('ania'),pusc=zajmij(x.s.pliki.klub)
  await ok('czeslaw',{tekst:BOL,miejsce:'ogolne'},sesja)
  pusc()
  await x.restart()
  await ok('zlecBieg',{cel:'ania',id,data:DZIS,typ:'Interwały',metry:9000,wersja},await x.wejdz('piotr','trener'))
  await tura();await tura()
  assert.equal(wyslane(),1,'po restarcie nic nowego')
})

test('jednego z dwóch miejsc nie da się odczytać: brak odczytu nie jest dowodem, że wszystko w porządku',t=>{
  const db=new DatabaseSync(':memory:');t.after(()=>db.close())
  let czytelny=true
  const zapas={pozostawione:[],czytaj:()=>czytelny?{otwarte:new Map(),kiedy:-1}:null,zapisz:()=>czytelny,odloz:()=>true,odebrano:()=>true,niepewny:()=>null,rozmawia(){},przerwa:()=>null},s=straz({db,zapas})
  t.after(()=>s.zamknij())
  assert.equal(s.stan('ania'),null)
  czytelny=false
  assert.deepEqual([s.stan('ania').poziom,s.stan('ania').tryb],['nieznany','blokada'])
  s.zapisz('ania','112')
  assert.equal(s.stan('ania').poziom,'112','znany alarm jest ważniejszy niż nieznany stan')
})

test('alarm zamknięty, gdy zapas był zajęty: po restarcie nie wraca z zapasu, bo baza zna późniejsze zamknięcie',t=>{
  const dir=mkdtempSync(join(tmpdir(),'ochrona-'));t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const plik=join(dir,'klub.sqlite');let teraz=1.8e12
  const zegar=()=>++teraz,otworz=()=>{const db=new DatabaseSync(plik),zapas=zapasOchrony(plik,{zegar}),s=straz({zegar,db,zapas});return {s,koniec(){s.zamknij();zapas.zamknij();db.close()}}}
  let o=otworz();o.s.zapisz('ania','112')
  const nr=o.s.stan('ania').nr,pusc=zajmij(plikiOchrony(plik).baza),wynik=o.s.wyjasnij('ania',{nr,powod:'lekarz'})
  pusc();o.koniec()
  o=otworz()
  // Zamknięcie, którego nie dało się zapisać, nie udaje zapisanego. Przyjęte zostaje przyjęte.
  assert.equal(o.s.stan('ania')===null,wynik==='zamkniete',wynik)
  assert.equal(wynik,'zamkniete')
  o.koniec()
})

test('usunięcie konta przy działającym serwerze, którego tętno się spóźnia (uśpiona maszyna): nikt inny nie dostaje pytania, a prawdziwa przerwa nadal je daje',t=>{
  const dir=mkdtempSync(join(tmpdir(),'ochrona-'));t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const plik=join(dir,'klub.sqlite');let teraz=Date.now()-3600000
  const zegar=()=>teraz,z=zapasOchrony(plik,{zegar})
  z.rozmawia('ela');z.rozmawia('ania');z.zapisz('ania',new Map([['112',teraz]]));z.odloz('ola',new Map([['112',teraz]]))
  teraz=Date.now()
  assert.equal(usunZOchrony(plik,'ania'),true)
  assert.deepEqual([z.niepewny('ela'),z.przerwa('ela'),[...z.czytaj('ania').otwarte]],[null,null,[]])
  assert.match(readFileSync(plikiOchrony(plik).slad,'utf8'),/"k":"ola"/,'odłożony alarm innej osoby zostaje')
  // Kontrola: serwer zginął bez pożegnania, a konto usunięto na zimnych plikach. Pytanie ma paść przy następnym starcie.
  const n=zapasOchrony(plik,{zegar}),od=n.niepewny('ela')
  n.zamknij();z.zamknij()
  assert.notEqual(od,null)
})
