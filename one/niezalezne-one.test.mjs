// OPERATION INDEPENDENT ONE (31.12.2026): podstawowe One działa bez Wiesława, modelu, mikrofonu i zgód na AI, a jego awaria niczego w One nie zatrzymuje.
import test from 'node:test'
import assert from 'node:assert/strict'
import {copyFileSync,readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {DatabaseSync} from 'node:sqlite'
import {tmpdir} from 'node:os'
import {randomBytes} from 'node:crypto'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {swiat} from './convergence/swiat-fit.mjs'
import {intervalsProbny} from './convergence/intervals-probny.mjs'
import {UJAWNIENIE} from './convergence/intervals.mjs'
import {UJAWNIENIE_PLANU} from './convergence/plan-zegarka.mjs'
import {POZIOMY} from './ochrona/straz.mjs'
import {ZGLOSZENIA} from './ochrona/zgloszenia.mjs'
import {klub} from './klub.mjs'
import {MODULY,dopuszczenia} from './moduly.mjs'
import {TERMINY,retencja} from './ochrona/retencja.mjs'
import {routerInteligencji} from './czeslaw/router.mjs'
const DZIS='2026-12-23',BOL='Mam silny ból w klatce piersiowej',BM='Zamknięta Beta'
const POLECENIA=MODULY.find(m=>m.id==='czeslaw-rozmowa').polecenia
// Zwykły dzień w One: plan od trenera, wpis, wiadomość, statystyki, warsztat, dzienny ból i pomoc. Zwraca, czego brakuje.
async function zwyklyDzien(x){
  const {ok}=x.s,ania=()=>x.wejdz('ania'),piotr=()=>x.wejdz('piotr','trener')
  await ok('zlecBieg',{cel:'ania',id:null,data:DZIS,typ:'Interwały',metry:6200,wersja:0},await piotr())
  assert.ok((await ok('tydzienPlanu',{},await ania())).jednostki.some(j=>j.metry===6200))
  const bylo=(await ok('treningi',{},await ania())).wpisy.length
  await ok('zapiszAktywnosc',{id:'ab'.repeat(16),wersja:0,rodzaj:'Pływanie',dzien:DZIS,minuty:30,metry:1000},await ania())
  assert.ok((await ok('treningi',{},await ania())).wpisy.length>bylo,'własny wpis w dzienniku')
  for(const typ of ['analiza','profilSportowy','mojKalendarz','mojeStarty','ochrona','bol'])assert.equal(await x.st(typ,{},await ania()),200,typ)
  for(const typ of ['porannyBrief','panelTrenera','rozmowy'])assert.equal(await x.st(typ,{},await piotr()),200,typ)
  assert.equal(await x.st('warsztat',{},await piotr()),200,'warsztat')
}

test('Wiesław jest opcjonalny: bez „wieslaw: true” nie ma jego poleceń, stron ani znacznika, a reszta One działa w każdej roli',async t=>{
  assert.deepEqual(MODULY.filter(m=>m.pomocnik).filter(m=>dopuszczenia().dziala(m.id)),[],'domyślnie wyłączony')
  assert.deepEqual(MODULY.filter(m=>m.pomocnik).filter(m=>dopuszczenia([],{wieslaw:'tak'}).dziala(m.id)),[],'tylko dokładne true')
  const x=await swiat(t,{srodowisko:{beta:BM,wieslaw:false}}),strona=await (await fetch(x.s.adres()+'/')).text()
  assert.doesNotMatch(strona,/data-czeslaw/)
  // J17-01: żadna droga interpretacji zdania o zdrowiu nie jest dostępna.
  for(const [kto,rola] of [['ania','zawodnik'],['piotr','trener'],['ewa','wlasciciel']]){
    const u=await x.wejdz(kto,rola)
    for(const typ of [...POLECENIA,'czeslawCokolwiek'])assert.equal(await x.st(typ,typ==='czeslaw'?{tekst:BOL,miejsce:'ogolne'}:{miejsce:'ogolne'},u),503,rola+' · '+typ)
  }
  for(const a of ['/widok-czeslawa.mjs','/podcast.html','/next.html','/podcast.mjs','/pokaz.mjs'])assert.equal((await fetch(x.s.adres()+a)).status,503,a)
  for(const a of ['/widok-pomocy.mjs','/widok-bol.mjs','/prowadzenie.mjs','/panel.mjs'])assert.equal((await fetch(x.s.adres()+a)).status,200,a)
  await zwyklyDzien(x)
})

test('alarm powstały przy włączonym Wiesławie trwa po jego wyłączeniu i restarcie, wstrzymuje plan, a osoba wyjaśnia go sama w „Pomoc i bezpieczeństwo”',async t=>{
  let wieslaw=true
  const x=await swiat(t,{srodowisko:{beta:BM,wieslaw:()=>wieslaw}}),{ok}=x.s,ania=()=>x.wejdz('ania')
  await ok('zlecBieg',{cel:'ania',id:null,data:DZIS,typ:'Interwały',metry:6200,wersja:0},await x.wejdz('piotr','trener'))
  assert.deepEqual(await ok('ochrona',{},await ania()),{dla:'ania',wstrzymane:false,wyjasnienie:null},'kontrola: bez sprawy nic nie stoi')
  await ok('czeslaw',{tekst:BOL,miejsce:'ogolne'},await ania())
  wieslaw=false
  await x.restart()
  assert.equal(await x.st('czeslawStart',{miejsce:'ogolne'},await ania()),503)
  const w=await ok('ochrona',{},await ania())
  assert.equal(w.wstrzymane,true)
  assert.ok(w.opis.length>20&&w.wyjasnienie.opcje.length>1&&!/Wiesław/.test(JSON.stringify(w)))
  assert.equal((await ok('tydzienPlanu',{},await ania())).wstrzymane,true)
  const q={nr:w.wyjasnienie.nr,powod:w.wyjasnienie.opcje[0].powod,potwierdzam:true}
  // Alarm zamyka tylko pełne, własne potwierdzenie aktualnej sprawy.
  for(const [zla,kod] of [[{...q,potwierdzam:false},400],[{...q,powod:'nic'},400],[{nr:q.nr,powod:q.powod},400],[{...q,nr:'112-1'},409],[{...q,tekst:'już dobrze'},400]])assert.equal(await x.st('ochronaWyjasnij',zla,await ania()),kod,JSON.stringify(zla))
  assert.equal(await x.st('ochronaWyjasnij',q,await x.wejdz('ela')),409,'cudzej sprawy zamknąć nie można')
  for(const rola of [['piotr','trener'],['ewa','wlasciciel']])for(const typ of ['ochrona','ochronaWyjasnij'])assert.equal(await x.st(typ,typ==='ochrona'?{}:q,await x.wejdz(...rola)),403,rola+typ)
  assert.equal((await ok('ochrona',{},await ania())).wstrzymane,true,'po nieudanych próbach stoi dalej')
  const z=await ok('ochronaWyjasnij',q,await ania())
  assert.deepEqual([z.zamkniete,z.wstrzymane,z.dla],[true,false,'ania'])
  assert.equal(await x.st('ochronaWyjasnij',q,await ania()),409,'drugi raz nie ma czego zamykać')
  await x.restart()
  assert.equal((await ok('ochrona',{},await ania())).wstrzymane,false,'zamknięcie przeżywa restart')
  assert.notEqual((await ok('tydzienPlanu',{},await ania())).wstrzymane,true)
})

test('sprawa zapamiętana na urządzeniu wraca na serwer bez Wiesława i może tylko podnieść ostrożność',async t=>{
  const x=await swiat(t,{srodowisko:{beta:BM,wieslaw:false}}),{ok}=x.s,ania=()=>x.wejdz('ania'),nr='112-'+(Date.now()-60000)
  for(const zla of [{dla:'ania',poziom:'zmyślony',nr},{dla:'ania',poziom:'112'},{dla:'ania',poziom:'112',nr,tekst:'x'}])assert.equal(await x.st('ochrona',{ostroznosc:zla},await ania()),400,JSON.stringify(zla))
  assert.equal((await ok('ochrona',{ostroznosc:{dla:'ela',poziom:'112',nr}},await ania())).wstrzymane,false,'cudza sprawa z tego samego telefonu niczego nie zmienia')
  assert.equal((await ok('ochrona',{},await x.wejdz('ela'))).wstrzymane,false)
  assert.equal((await ok('ochrona',{ostroznosc:{dla:'ania',poziom:'112',nr}},await ania())).wstrzymane,true)
  await x.restart()
  assert.equal((await ok('ochrona',{},await ania())).wstrzymane,true)
})

test('zgłoszenie z przycisku bez Wiesława: wstrzymuje plan i wysyłkę od razu, przeżywa restart, inny telefon i starszą kopię bazy, a zamyka je tylko osoba',async t=>{
  const icu=intervalsProbny();await icu.start();t.after(()=>icu.zamknij())
  let skok=3600000
  const ustawienia={klient:icu.klient,sekret:icu.sekret,sekretWebhooka:'sekret-powiadomien',powrot:'http://127.0.0.1:1/zegarek',klucz:randomBytes(32),adresy:icu.adresy()}
  const x=await swiat(t,{srodowisko:{beta:BM,wieslaw:false,zegarek:{ustawienia,zegar:()=>Date.now()+skok}}}),{ok}=x.s,ania=()=>x.wejdz('ania')
  icu.osoba('i7')
  for(const [typ,ujawnienie,zakres] of [['polacz',UJAWNIENIE.wersja],['planWlacz',UJAWNIENIE_PLANU.wersja,'ACTIVITY:READ,CALENDAR:WRITE']]){
    const a=await ania(),stan=new URL((await ok('zegarek',{typ,ujawnienie},a)).adres).searchParams.get('state')
    await ok('zegarek',{typ:'powrot',kod:icu.wydaj('i7',zakres),stan},a);await x.s.zegarek().gotowe()
  }
  const tura=async()=>{skok+=61*60000;await x.s.zegarek().tura();await x.s.zegarek().gotowe()},wKalendarzu=()=>icu.kalendarz('i7').length
  for(const [zly,kod] of [[{},400],[{poziom:'dolegliwosc'},400],[{poziom:'niepewny'},400],[{poziom:'constructor'},400],[{poziom:'112',tekst:'boli'},400]])assert.equal(await x.st('ochronaZglos',zly,await ania()),kod,JSON.stringify(zly))
  for(const rola of [['piotr','trener'],['ewa','wlasciciel']])assert.equal(await x.st('ochronaZglos',{poziom:'112'},await x.wejdz(...rola)),403)
  assert.deepEqual(Object.keys(ZGLOSZENIA).filter(p=>POZIOMY[p]!=='blokada'),[],'każde zdanie na ekranie naprawdę wstrzymuje')
  await ok('zlecBieg',{cel:'ania',id:null,data:DZIS,typ:'Interwały',metry:6000,wersja:0},await x.wejdz('piotr','trener'))
  await tura()
  assert.equal(wKalendarzu(),1,'kontrola: bez zgłoszenia trening wychodzi na zegarek')
  const kopia=x.s.pliki.klub+'.kopia'
  await x.s.stop();copyFileSync(x.s.pliki.klub,kopia);x.g=await x.s.start(x.zasiej)
  const w=await ok('ochronaZglos',{poziom:'przerwij'},await ania())
  assert.deepEqual([w.dla,w.wstrzymane,w.wyjasnienie.nr.split('-')[0]],['ania',true,'przerwij'])
  await ok('zlecBieg',{cel:'ania',id:null,data:'2026-12-24',typ:'Interwały',metry:8000,wersja:1},await x.wejdz('piotr','trener'))
  await tura()
  assert.equal(wKalendarzu(),1,'nowy trening na zegarek nie idzie')
  assert.equal((await ok('ochrona',{},await x.wejdz('ela'))).wstrzymane,false,'tylko tej osobie')
  // Lżejsze i cięższe zgłoszenie obok siebie: pierwsze jest cięższe, a po jego zamknięciu zostaje drugie.
  assert.equal((await ok('ochronaZglos',{poziom:'kryzys'},await ania())).wyjasnienie.nr.split('-')[0],'kryzys')
  // Starsza kopia bazy klubu w miejscu nowszej. Świadek poza nią pamięta obie sprawy.
  await x.s.stop();for(const r of ['-wal','-shm'])rmSync(x.s.pliki.klub+r,{force:true});copyFileSync(kopia,x.s.pliki.klub);x.g=await x.s.start(x.zasiej)
  let s=await ok('ochrona',{},await ania()),ile=0
  assert.equal(s.wstrzymane,true,'starsza kopia nie gubi zgłoszenia')
  const rodzaje=[]
  while(s.wyjasnienie&&ile++<6){rodzaje.push(s.wyjasnienie.nr.split('-')[0]);s=await ok('ochronaWyjasnij',{nr:s.wyjasnienie.nr,powod:s.wyjasnienie.opcje.at(-1).powod,potwierdzam:true},await ania())}
  assert.deepEqual(rodzaje.slice(0,2),['kryzys','przerwij'],'każda sprawa zamykana osobno, po numerze')
  assert.equal((await ok('ochrona',{},await ania())).wyjasnienie,null)
})

test('RC XXXVIII-01, 30 dni po alarmie: dziś plan wraca sam, a w wariancie „potwierdz” informacja znika tak samo i trening stoi do świadomego powrotu',async t=>{
  const D=86400000
  for(const [wariant,poTerminieOchrony] of [['wraca',undefined],['potwierdz','potwierdz']])await t.test(wariant,async t=>{
    const x=await swiat(t,{srodowisko:{beta:BM,wieslaw:false,poTerminieOchrony}}),{ok}=x.s,ania=()=>x.wejdz('ania'),t0=Date.now()
    await ok('ochronaZglos',{poziom:'112'},await ania())
    x.czas(t0+29*D);assert.match((await ok('ochrona',{},await ania())).wyjasnienie.nr,/^112-/)
    await x.restart()
    x.czas(t0+30*D+120000)
    // Najpierw sprząta serwer przy cudzym żądaniu, dopiero potem zagląda osoba.
    await ok('ochrona',{},await x.wejdz('ela'))
    const w=await ok('ochrona',{},await ania()),plan=(await ok('tydzienPlanu',{},await ania())).wstrzymane
    const db=new DatabaseSync(x.s.pliki.klub,{readOnly:true});assert.equal(db.prepare('SELECT count(*) n FROM czeslaw_alarmy').get().n,0,'rodzaj i godzina znikają w obu wariantach');db.close()
    if(!poTerminieOchrony){assert.deepEqual([w.wstrzymane,plan],[false,undefined]);return}
    assert.deepEqual([w.wstrzymane,plan,w.wyjasnienie.nr],[true,true,'powrot-0'])
    assert.doesNotMatch(JSON.stringify(w),/112/,'nie wiadomo już, czego dotyczyło')
    await x.restart()
    assert.equal((await ok('ochrona',{},await ania())).wstrzymane,true)
    assert.equal(await x.st('ochronaWyjasnij',{nr:'powrot-0',powod:'lekarz',potwierdzam:true},await ania()),400)
    assert.equal(await x.st('ochronaWyjasnij',{nr:'powrot-0',powod:'wracam',potwierdzam:true},await x.wejdz('ela')),409)
    await ok('ochronaWyjasnij',{nr:'powrot-0',powod:'wracam',potwierdzam:true},await ania())
    x.czas(t0+90*D)
    assert.equal((await ok('ochrona',{},await ania())).wstrzymane,false)
  })
  assert.throws(()=>klub(':memory:',{poTerminieOchrony:'nigdy'}),{kod:503})
})

test('awaria Wiesława w trakcie pracy One: błąd startu, wyjątki, obietnica bez końca i zepsute tabele nie zatrzymują niczego w One',async t=>{
  const pada=()=>{throw Error('awaria pomocnika')},wisi=()=>new Promise(()=>{})
  const przypadki={
    'silnik nie wstaje':()=>()=>pada(),
    'każda czynność rzuca wyjątek':()=>()=>new Proxy({},{get:(_,n)=>n==='sprzataj'?()=>null:n==='then'?undefined:async()=>pada()}),
    'sprzątanie rzuca wyjątek od drugiego razu':()=>{let n=0;return ()=>new Proxy({},{get:(_,k)=>k==='sprzataj'?()=>{if(n++)pada()}:k==='then'?undefined:async()=>pada()})},
    'odpowiedź nie nadchodzi nigdy':()=>()=>new Proxy({},{get:(_,n)=>n==='sprzataj'?()=>null:n==='then'?undefined:wisi})
  }
  for(const [nazwa,zrob] of Object.entries(przypadki))await t.test(nazwa,async t=>{
    const x=await swiat(t,{srodowisko:{beta:BM,wieslaw:true,zBledami:true,silnikWieslawa:zrob}}),u=await x.wejdz('ania'),koniec=new AbortController()
    const pytanie=fetch(x.s.adres()+'/v1',{method:'POST',signal:koniec.signal,headers:{origin:x.s.adres(),'content-type':'application/json'},body:JSON.stringify({typ:'czeslaw',q:{tekst:'Co mam dziś w planie?',miejsce:'ogolne'},sesja:u.id??u.sesja??u,rewizja:u.rewizja??0})}).then(r=>r.status,()=>'przerwane')
    const od=performance.now()
    await zwyklyDzien(x)
    assert.ok(performance.now()-od<20000)
    koniec.abort()
    assert.notEqual(await pytanie,200)
    x.czas(Date.now()+3*60000)
    assert.equal(await x.st('ochrona',{},await x.wejdz('ania')),200,'po kolejnym sprzątaniu')
  })
  await t.test('zepsute tabele rozmów i pamięci',async t=>{
    let wieslaw=false
    const x=await swiat(t,{srodowisko:{beta:BM,zBledami:true,wieslaw:()=>wieslaw}})
    await x.s.stop()
    const b=new DatabaseSync(x.s.pliki.klub)
    for(const n of ['czeslaw_rozmowy','czeslaw_preferencje','czeslaw_propozycje'])b.exec('DROP TABLE IF EXISTS '+n+';CREATE TABLE '+n+'(zle TEXT)')
    b.close()
    wieslaw=true
    x.g=await x.s.start(x.zasiej)
    assert.equal(await x.st('czeslawStart',{miejsce:'ogolne'},await x.wejdz('ania')),503)
    assert.doesNotMatch(await (await fetch(x.s.adres()+'/')).text(),/data-czeslaw/,'strona o nim nie wspomina')
    await zwyklyDzien(x)
  })
})

test('brak modelu i wyczerpany budżet: One nie zauważa różnicy, a Wiesław odpowiada z reguł i do modelu nie idzie nic',async t=>{
  let wolania=0
  const brama={dlaSesji:()=>({wywolaj:async()=>{wolania++;return {tresc:'z modelu',ai:true}}})},dostawca=o=>({'model-proba':{rodzaj:'chmura',cele:['czeslaw','rozumienie','wypowiedz'],atrapa:true,zatwierdzony:true,koszt:1,...o}})
  for(const [nazwa,dodaj,ile] of [['bez modelu',{},0],['budżet zero',{brama,router:routerInteligencji({dostawcy:dostawca(),polityka:{chmura:true,budzetDzienny:0}})},0]])await t.test(nazwa,async t=>{
    wolania=0
    const x=await swiat(t,{srodowisko:{beta:BM,wieslaw:true,silnikWieslawa:f=>h=>f({...h,...dodaj})}})
    const w=await x.s.ok('czeslaw',{tekst:'Opowiedz mi coś o wiązaniu sznurówek w kosmosie',miejsce:'ogolne'},await x.wejdz('ania'))
    assert.ok(w.tresc.length>0)
    assert.equal(wolania,ile)
    await zwyklyDzien(x)
  })
})

test('numery pomocy są też na stronie bez internetu, a ekran pomocy ma je na stałe, zanim o cokolwiek zapyta serwer',()=>{
  const kod=n=>readFileSync(new URL(n,import.meta.url),'utf8'),zapas=kod('convergence/bez-internetu.html'),ekran=kod('widok-pomocy.mjs')
  for(const n of ['112','800702222','116111'])assert.ok(zapas.includes('href="tel:'+n+'"')&&ekran.includes("'"+n+"'"),n)
  assert.ok(ekran.indexOf('of NUMERY){')<ekran.indexOf("await api('ochrona',{})"),'numery przed pierwszym pytaniem do serwera')
})

test('retencja po Wiesławie działa także bez niego: te same terminy, treść znika z bazy, a świeże wpisy zostają',async t=>{
  const D=86400000,db=new DatabaseSync(':memory:'),teraz=1000*D
  assert.equal(retencja(db,{zegar:()=>teraz})(),0,'bez jego tabel nie ma czego sprzątać')
  db.exec(`CREATE TABLE czeslaw_rozmowy(czas INTEGER,n TEXT);CREATE TABLE czeslaw_zarty(czas INTEGER,n TEXT);CREATE TABLE czeslaw_podpowiedzi(pokazano INTEGER,n TEXT);CREATE TABLE czeslaw_propozycje(utworzono INTEGER,stan TEXT,n TEXT)`)
  for(const [tab,dni] of [['czeslaw_rozmowy',30],['czeslaw_zarty',60],['czeslaw_podpowiedzi',60]])for(const [n,o] of [['stary',dni*D],['swiezy',dni*D-1]])db.prepare('INSERT INTO '+tab+' VALUES(?,?)').run(teraz-o,n)
  for(const [stan,o,n] of [['czeka',D,'stary'],['czeka',D-1,'swiezy'],['wykonana',30*D,'stary'],['wykonana',30*D-1,'swiezy']])db.prepare('INSERT INTO czeslaw_propozycje VALUES(?,?,?)').run(teraz-o,stan,n)
  let ochrona=0,czas=teraz
  const s=retencja(db,{zegar:()=>czas,ochrona:()=>++ochrona&&0})
  assert.equal(s(),5)
  for(const tab of Object.keys(TERMINY))assert.deepEqual([...new Set(db.prepare('SELECT n FROM '+tab).all().map(r=>r.n))],['swiezy'],tab)
  assert.equal(s(),null,'najwyżej raz na minutę')
  czas-=5
  assert.equal(s(),0,'cofnięty zegar nie blokuje')
  assert.equal(ochrona,2)
  // Terminy są przepisane z plików Wiesława, więc nie mogą się od nich rozejść.
  const kod=n=>readFileSync(new URL('./czeslaw/'+n,import.meta.url),'utf8')
  assert.match(kod('pamiec.mjs'),/RETENCJA=30\*86400000/);assert.match(kod('wieslaw.mjs'),/SLAD_ZARTOW=60\*86400000/);assert.match(kod('proaktywny.mjs'),/SLAD_DECYZJI=60\*86400000/)
})

test('proces One bez Wiesława nie ładuje żadnego jego pliku z logiką, a bez tych plików na dysku działa tak samo',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'bez-wieslawa-')),zapora=join(dir,'zapora.mjs'),proba=join(dir,'proba.test.mjs'),one=new URL('./',import.meta.url).href
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  // stany.mjs i tozsamosc.mjs to same stałe: nazwy stanów rysunku i imię, bez jednej funkcji czytającej dane osoby.
  writeFileSync(zapora,`import {registerHooks} from 'node:module'
registerHooks({resolve(s,c,n){const w=n(s,c);if(/\\/one\\/(czeslaw\\/(?!(stany|tozsamosc)\\.mjs)|czeslaw-most|glos|mowa|piper|modele\\/)/.test(w.url))throw Error('ZAKAZANY PLIK '+w.url);return w}})`)
  writeFileSync(proba,`import test from 'node:test'
import assert from 'node:assert/strict'
const {swiat}=await import(${JSON.stringify(one+'convergence/swiat-fit.mjs')})
test('dzień bez Wiesława',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',wieslaw:process.env.BM_ZLE==='1'}}),a=await x.wejdz('ania'),p=await x.wejdz('piotr','trener')
  await x.s.ok('zlecBieg',{cel:'ania',id:null,data:'2026-12-23',typ:'Interwały',metry:6200,wersja:0},p)
  for(const typ of ['tydzienPlanu','treningi','analiza','ochrona','bol','mojKalendarz'])assert.equal(await x.st(typ,{},a),200,typ)
  for(const typ of ['porannyBrief','warsztat','rozmowy'])assert.equal(await x.st(typ,{},p),200,typ)
  assert.equal(await x.st('czeslawStart',{miejsce:'ogolne'},a),503)
  if(process.env.BM_ZLE==='1')assert.fail('kontrola')
})`)
  const uruchom=env=>spawnSync(process.execPath,['--no-warnings','--import',pathToFileURL(zapora).href,'--test',proba],{encoding:'utf8',timeout:120000,env:{...process.env,NODE_TEST_CONTEXT:undefined,...env}})
  const w=uruchom({})
  assert.equal(w.status,0,w.stdout.slice(-3000)+w.stderr.slice(-1000))
  assert.match(w.stdout,/pass 1/)
  assert.notEqual(uruchom({BM_ZLE:'1'}).status,0,'kontrola: ta sama zapora zatrzymuje Wiesława, gdy jest włączony')
})
