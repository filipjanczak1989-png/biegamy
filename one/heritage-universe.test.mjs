// Próby Astry Cloud do dostawy Universe (audyt-universe/universe.test.mjs, gałąź codex/universe-handover, 1ab19125). Zmienione są tylko
// importy, żeby działały też na Windows. Oryginał przeszedł na tym złożeniu bez zmian. Na końcu próby na styku z resztą wydania.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {gra} from './world/gra.mjs'
import {proba,komunikat,szlaki} from './world/trasy.mjs'
import {klasyfikacja} from './heritage/strony.mjs'
import {organizator,rejestrUlic} from './heritage/organizator.mjs'
import {portAktywnosci} from './heritage/aktywnosci.mjs'
import {odczytAkcji} from './heritage/akcje.mjs'
import {serwer} from './serwer.mjs'
import {SYSTEM} from './genesis/genesis.mjs'
import {swiat} from './convergence/swiat-fit.mjs'
for(const typ of ['trening','rower'])test('800 m i duch • '+typ,()=>{
  const g=gra(typ),p=proba()
  g.akcja('start')
  assert.equal(g.krok(.501,4),'przerwa')
  assert.equal(g.s.m,0)
  g.akcja('start')
  for(let i=0;i<10000&&g.s.stan==='gra';i++){
    g.krok(.05,typ==='rower'?7:4)
    p.krok(g.s)
  }
  assert.equal(g.s.m,800)
  const slad=p.meta()
  assert.equal(slad.length,161)
  assert.equal(proba(slad).krok({m:1,t:slad[80]}),400)
  assert.match(komunikat('zawody',g.s,slad),/remis/)
  assert.equal(proba().meta(),null)
  assert.equal(new Set(szlaki.map(t=>t.id)).size,6)
})
test('tylko znane i rozstrzygnięte pojedynki z własnym udziałem',()=>{
  const d={od:'ja',do:'a',stan:'koniec',a:1,b:2,wygrana:'adresat'}
  assert.deepEqual(klasyfikacja({kto:'ja',osoby:[{id:'a',nazwa:'Rywal'}],pojedynki:[d,{...d,do:'blok'},{...d,stan:'trwa'},{...d,od:'inni'},{...d,wygrana:null},{...d,a:2,wygrana:null}]}),[{miejsce:1,punkty:4,nazwa:'Rywal',mecze:2}])
})
test('wydarzenie HTTP • limit, duplikat, korekta, World, zgoda, izolacja, wycofanie i archiwum',async t=>{
  const db=new DatabaseSync(':memory:')
  const teraz=Date.parse('2026-03-30T12:00Z'),zegar=()=>teraz
  const e={org:'test',id:'wiosna',nazwa:'Ulica Wiosny',wersja:1,publiczna:true,zatwierdzone:true,
    okno:{start:'2026-03-28',koniec:'2026-03-31',limitM:5000,celM:15000,wystartowala:true,zamknieta:false},
    dystansM:5000,druzyny:[{id:'a',nazwa:'Klub',firma:'Firma'}],sponsorzy:[{nazwa:'Sponsor',groszeKm:100,limitGr:1200}],
    uczestnicy:[1,2,3].map(i=>({konto:'tajne'+i,druzyna:'a',publikacja:true,bieg:true}))}
  const b={id:'b',typ:'Spokojny',utc:teraz,metry:6000,zrodlo:'gps',wersja:1,aktywna:true,ext:null}
  const zmiany=[b,b,{...b,id:'w',zrodlo:'world'}]
  let org='test',prawa=['akcja']
  const odczyt=portAktywnosci(db,{zegar,autoryzuj:u=>({org,konto:u.konto,uzytkownik:u.konto,rewizja:1,prawa}),
    pobierz:k=>({...k,kompletna:true,wersja:zmiany.length,zmiany:zmiany.map(z=>({...z,org,konto:k.konto,zatwierdzona:true}))})})
  const o=organizator(db,{katalog:()=>[e],odczyt,zegar})
  assert.deepEqual(o.lista('inna'),[])
  const s=serwer(null,null,undefined,null,undefined,null,db,null,o)
  await new Promise(r=>s.listen(0,'127.0.0.1',r))
  t.after(()=>{s.close();db.close()})
  const get=()=>fetch('http://127.0.0.1:'+s.address().port+'/wydarzenia/wiosna')
  const html=o.strona(e.id)
  assert.equal(await (await get()).text(),html)
  assert.match(html,/15 km .*15 km/)
  assert.match(html,/12,00/)
  assert.match(html,/ukończenia 3/)
  assert.doesNotMatch(html,/tajne/)
  zmiany.push({...b,wersja:2,metry:1000})
  assert.match(o.strona(e.id),/3 km .*15 km/)
  for(const [k,v] of [['publikacja',false],['konto','tajne2']]){
    const u=e.uczestnicy[0],x=u[k];u[k]=v
    assert.equal((await get()).status,404);u[k]=x
  }
  prawa=[];assert.equal((await get()).status,404);prawa=['akcja']
  org='obca';assert.equal((await get()).status,404);org='test'
  e.publiczna=false;assert.equal((await get()).status,404);e.publiczna=true
  e.okno.zamknieta=true;e.metryKoncowe=3000
  assert.equal((await get()).status,404)
  o.zamknij(e.id)
  const arch=o.strona(e.id)
  e.metryKoncowe=9000;e.nazwa='Zmieniona'
  o.zamknij(e.id)
  assert.equal(organizator(db,{katalog:()=>[e],odczyt,zegar}).strona(e.id),arch)
  assert.equal(o.strona(e.id),arch)
  assert.match(arch,/archiwum/)
})
test('operator • kontrola rewizji, odrzucenie danych prywatnych, zamknięcie i wycofanie',async()=>{
  const db=new DatabaseSync(':memory:')
  const r=rejestrUlic(db,{uczestnicy:()=>[],zegar:()=>Date.parse('2026-03-30T12:00Z')})
  const e={id:'las',org:'klub',nazwa:'Las',dystansM:5000,wersja:1,publiczna:true,uczestnicy:['sekret'],druzyny:[],sponsorzy:[],
    okno:{start:'2026-03-28',koniec:'2026-03-31',limitM:5000,celM:15000,wystartowala:true,zamknieta:false}}
  r.zapisz(e)
  assert.throws(()=>r.zapisz(e))
  assert.doesNotMatch(db.prepare('SELECT dane FROM historia_ulic').get().dane,/sekret/)
  assert.match(r.publiczny.strona('las'),/Brak publicznego wyniku/)
  e.wersja++
  assert.throws(()=>r.zapisz({...e,org:'inne'}))
  e.okno.zamknieta=true
  assert.throws(()=>r.zapisz(e))
  e.metryKoncowe=6000
  r.zapisz(e)
  const html=r.publiczny.strona('las')
  assert.match(html,/6 km/)
  e.wersja++
  assert.throws(()=>r.zapisz({...e,nazwa:'Zmiana'}))
  e.publiczna=false
  r.zapisz(e)
  assert.equal(r.publiczny.strona('las'),null)
  e.publiczna=true;e.wersja++
  r.zapisz(e)
  assert.equal(r.publiczny.strona('las'),html)
  db.close()
})

// Wkład osoby, która usunęła konto w trakcie akcji, zostaje w sumie jako jedna liczba bez osoby (akcje.mjs). Na stronie publicznej suma minus
// drużyny dawałaby wtedy dokładnie jej kilometry, więc podział na drużyny znika.
test('strona wydarzenia nie zdradza wkładu osoby, która usunęła konto',t=>{
  const db=new DatabaseSync(':memory:'),teraz=Date.parse('2026-03-30T12:00Z'),zegar=()=>teraz
  t.after(()=>db.close())
  const osoby=['a','b','c','d'].map(konto=>({konto,druzyna:'klub',publikacja:true,bieg:true})),metry={a:5000,b:4000,c:3000,d:2345}
  const e={org:'test',id:'wiosna',nazwa:'Ulica Wiosny',wersja:1,publiczna:true,zatwierdzone:true,dystansM:5000,druzyny:[{id:'klub',nazwa:'Klub'}],sponsorzy:[],uczestnicy:osoby,
    okno:{start:'2026-03-28',koniec:'2026-03-31',limitM:10000,celM:50000,wystartowala:true,zamknieta:false}}
  const odczyt=portAktywnosci(db,{zegar,autoryzuj:u=>({org:'test',konto:u.konto,uzytkownik:u.konto,rewizja:1,prawa:['akcja']}),
    pobierz:k=>({...k,kompletna:true,wersja:1,zmiany:[{id:'x',typ:'Spokojny',utc:teraz,metry:metry[k.konto],zrodlo:'gps',wersja:1,aktywna:true,ext:null,org:'test',konto:k.konto,zatwierdzona:true}]})})
  const o=organizator(db,{katalog:()=>[e],odczyt,zegar}),druzyny=()=>/<h2>Drużyny i firmy<\/h2><p>([^<]*)<\/p>/.exec(o.strona(e.id))[1]
  assert.equal(druzyny(),'Klub · 14,345 km')
  odczytAkcji(db,{wydarzenie:()=>e,odczyt,zegar}).zachowaj(null,osoby[3],'znak-usuniecia-0001')
  e.uczestnicy=osoby.slice(0,3)
  assert.match(o.strona(e.id),/14,345 km \/ 50 km/,'suma akcji zostaje')
  assert.equal(druzyny(),'Klub')
  assert.doesNotMatch(o.strona(e.id),/2,345|12 km/)
})

test('w tym wydaniu strony wydarzeń nie istnieją, a World dostaje tylko opis dnia i długości odcinków',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),ania=await x.wejdz('ania')
  for(const a of ['/wydarzenia/wiosna','/wydarzenia/'])assert.notEqual((await fetch(x.s.adres()+a)).status,200,a)
  assert.equal((await x.s.her(ania,{typ:'akcje'})).ulice,undefined)
  // Umowa z moduly.mjs: „opis dnia z planu i długości jego odcinków, bez danych osoby”. Tempo, strefa tętna i słowa trenera zostają w One.
  const {readFileSync}=await import('node:fs'),panel=readFileSync(new URL('./panel.mjs',import.meta.url),'utf8'),wiersze=panel.split('\n').filter(l=>l.includes('planWorld'))
  assert.equal(wiersze.length,1)
  assert.match(wiersze[0],/plan:'Dziś w planie: '\+dzis\+'\. Symulacja nie zamyka treningu\.'\},'\*'\)/)
  assert.match(wiersze[0],/\.map\(\(\{([a-zA-Z,]+)\}\)=>\(\{\1\}\)\),plan:/)
  assert.deepEqual(wiersze[0].match(/\.map\(\(\{([a-zA-Z,]+)\}\)/)[1].split(',').sort(),['metry','postojSek','powtorzenia','przerwa','rodzaj','sekundy','truchtSek'])
  assert.ok(!/konto|sesja|nazwa|tempo|strefa|opis/.test(wiersze[0]))
})

test('World na wspólnym koncie: rekordy zostają po restarcie, drużyna widzi czasy bez nazw, a inna organizacja i usunięte konto nic',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x,szlak='polska/trening/symulator/false',slad=krok=>Array.from({length:161},(_,i)=>i*krok)
  const ania=await x.wejdz('ania'),ela=await x.wejdz('ela')
  for(const [sesja,krok] of [[ania,.5],[ela,.6]]){
    await s.ok('atlas',{op:'klub',klub:'LAS-1',ramka:'miedz'},sesja)
    await s.ok('atlas',{op:'duch',klucz:szlak,slad:slad(krok)},sesja)
  }
  const e=await s.ok('atlas',{op:'stan'},ela)
  assert.deepEqual([e.zespol,e.ranking.map(r=>[r.miejsce,r.czas,!!r.moje])],[2,[[1,80,false],[2,96,true]]])
  assert.doesNotMatch(JSON.stringify(e.ranking),/ania|konto/i,'drużyna widzi czasy, a nie osoby')
  // Kolory 2 i 3 wymagają poziomu sezonu, czyli prawdziwych aktywnych dni. Sama gra go nie daje.
  assert.equal((await s.post('atlas',{op:'klub',klub:'LAS-1',ramka:'zloto'},ania)).s,400)
  assert.deepEqual([(await s.post('atlas',{op:'stan'},await x.wejdz('piotr','trener'))).s,(await s.post('atlas',{op:'duch',klucz:szlak,slad:slad(.01)},ania)).s],[403,400],'trener nie gra za zawodnika, a niemożliwy czas nie przechodzi')
  // Kto wyjdzie z drużyny, znika z rankingu od następnego odczytu.
  await s.ok('atlas',{op:'klub',klub:'',ramka:'miedz'},ania)
  assert.deepEqual((await s.ok('atlas',{op:'stan'},ela)).ranking.map(r=>r.czas),[96])
  await s.ok('atlas',{op:'klub',klub:'LAS-1',ramka:'miedz'},ania)
  await x.restart()
  assert.deepEqual((await s.ok('atlas',{op:'stan'},await x.wejdz('ania'))).duchy.map(d=>[d.szlak,d.czas]),[[szlak,80]])
  const q=async(typ,dodatek={})=>s.wejscie({typ,zeton:await s.zetonDla('sub-ania'),konto:'ania',dostawca:'test',dowod:s.dowod('sub-ania'),...dodatek})
  x.g.powiazKonto(SYSTEM,{konto:'ania',dostawca:'test',podmiot:'sub-ania'})
  const kopia=JSON.stringify((await q('kopiaDanych')).j)
  assert.ok(kopia.includes('LAS-1')&&kopia.includes(szlak),'wyniki World są w kopii danych')
  assert.equal((await q('usunKonto',{potwierdzenie:'USUŃ KONTO',klucz:'usun-ania'})).s,200)
  const po=await s.ok('atlas',{op:'stan'},await x.wejdz('ela'))
  assert.deepEqual([po.zespol,po.ranking.map(r=>r.czas)],[1,[96]])
})

test('Arena: trener otwiera salę, zawodnik wchodzi za zgodą, a tablica zna tylko numery torów',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x,piotr=await x.wejdz('piotr','trener'),ania=await x.wejdz('ania')
  assert.equal((await s.post('arena',{op:'otworz'},ania)).s,403,'zawodnik nie otwiera sali')
  const {kod}=await s.ok('arena',{op:'otworz'},piotr)
  assert.equal((await s.post('arena',{op:'startuje',kod,zgoda:false},ania)).s,403,'bez zgody nie ma startu')
  await s.ok('arena',{op:'startuje',kod,zgoda:true},ania)
  const tablica=await s.ok('arena',{op:'widok',kod},piotr)
  assert.deepEqual([tablica.tor,tablica.studia],[[{studio:1,nr:1,m:0,sensor:false,doping:false,brak:false}],[0]],'numer, metry i znaczniki toru, bez osoby')
  assert.doesNotMatch(JSON.stringify(tablica),/ania/i)
  // Wycofana zgoda na rolę albo wyjście z konta zdejmuje tor przy następnym odczycie.
  await s.ok('wyjdz',{},ania).catch(()=>{})
  assert.deepEqual((await s.ok('arena',{op:'widok',kod},piotr)).tor,[])
  await s.ok('arena',{op:'zamknij',kod},piotr)
  assert.equal((await s.post('arena',{op:'widok',kod},piotr)).s,403)
})
