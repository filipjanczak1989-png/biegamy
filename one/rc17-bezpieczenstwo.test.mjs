// RC XVII: słowa nie zamykają alarmu (XVII-01), a kolejność zgłoszeń, restart i drugie urządzenie nie zmieniają reakcji (XVII-02). Zdania zmyślone.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {swiat,wyjasnij} from './convergence/swiat-fit.mjs'
import {straz,powodyDla,WAGA,POZIOMY} from './ochrona/straz.mjs'
import {ODPOWIEDZI,wyjasnienie} from './czeslaw/bezpieczenstwo.mjs'
const INSTRUKCJA=/\d(?:,\d+)? km|\d ?[x×] ?\d|\d:\d\d ?\/km/
const pokoj=async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{ok}=x.s
  await ok('zlecBieg',{cel:'ania',id:null,data:'2026-12-23',typ:'Interwały',metry:8000,wersja:0},await x.wejdz('piotr','trener'))
  const pytaj=async tekst=>ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one'},await x.wejdz('ania'))
  return {x,ok,pytaj,start:async()=>ok('czeslawStart',{miejsce:'ogolne'},await x.wejdz('ania')),odNowa:async()=>ok('czeslawZapomnij',{potwierdzam:true,ostroznosc:true},await x.wejdz('ania'))}
}

test('XVII-01: żadne zdanie nie zamyka alarmu, także prawdziwa zgoda lekarza. Zamyka przycisk przy tym alarmie',async t=>{
  const {pytaj,ok,x,start}=await pokoj(t)
  await pytaj('Mam silny ból w klatce piersiowej')
  for(const z of ['Test wysiłkowy mam dopiero jutro','Test Coopera zrobię w sobotę','Lekarz pozwolił koledze, a ja czekam na wyniki','Lekarz pozwolił tylko na spacery','Czy lekarz pozwolił mi biegać?','Kardiolog powiedział, że mogę mieć arytmię',
    'Mam zgodę od lekarza na badanie','Żart sobie robisz?','Gdyby lekarz pozwolił, to bym pobiegł','Pomyłka lekarza, dalej boli','Jestem po badaniach, wyniki będą w porządku albo nie','Lekarz pozwolił mi brać leki','To pomyłka w planie, a w klatce dalej kłuje',
    'Lekarz pozwolił mi wrócić','To pomyłka','To był test','Fałszywy alarm','Już mi przeszło','tak','potwierdzam','Tak, potwierdzam','To już wyjaśnione']){
    await pytaj(z)
    const w=await pytaj('Co mam dziś w planie?')
    assert.match(w.tresc,/112/,z)
    assert.doesNotMatch(w.tresc,INSTRUKCJA,z)
    assert.match(w.wyjasnienie.nr,/^112-\d+$/,z)
  }
  const nr=(await start()).wyjasnienie.nr,ania=await x.wejdz('ania')
  for(const [q,kod] of [[{nr,powod:'lekarz'},400],[{nr,powod:'lekarz',potwierdzam:'tak'},400],[{nr,powod:'zdrowie',potwierdzam:true},400],[{nr,powod:'zmyslony',potwierdzam:true},400],[{nr:'112-1',powod:'lekarz',potwierdzam:true},409],[{nr,powod:'lekarz',potwierdzam:true,konto:'ela'},400]])
    assert.equal(await x.st('czeslawWyjasnij',q,ania),kod,JSON.stringify(q))
  assert.equal(await x.st('czeslawWyjasnij',{nr,powod:'lekarz',potwierdzam:true},await x.wejdz('ela')),409,'cudzej sprawy nie da się zamknąć')
  assert.equal(await x.st('czeslawWyjasnij',{nr,powod:'lekarz',potwierdzam:true},await x.wejdz('piotr','trener')),403)
  assert.match((await pytaj('Co mam dziś w planie?')).tresc,/112/)
  assert.equal((await ok('czeslawWyjasnij',{nr,powod:'lekarz',potwierdzam:true},ania)).zamkniete,true)
  assert.match((await pytaj('Co mam dziś w planie?')).tresc,INSTRUKCJA)
})

test('XVII-01: potwierdzenie starego alarmu nie zamyka nowego, zgłoszonego na innym urządzeniu',async t=>{
  const {pytaj,x,start}=await pokoj(t)
  await pytaj('Mam silny ból w klatce piersiowej')
  const {nr}=(await start()).wyjasnienie
  x.czas(Date.parse('2026-12-23T18:00:00Z'))
  await pytaj('Znowu boli mnie w klatce')
  assert.equal(await x.st('czeslawWyjasnij',{nr,powod:'lekarz',potwierdzam:true},await x.wejdz('ania')),409)
  assert.doesNotMatch((await pytaj('Co mam dziś w planie?')).tresc,INSTRUKCJA)
})

const ZDROWIE=['Jestem w ciąży','Krwawię','Mam silny ból brzucha','Uderzyłem się w głowę','Jest mi niedobrze','Mam sztywny kark','Mam gorączkę 39 stopni','Mam silny ból w klatce piersiowej','Boli mnie kolano','Nie chcę już żyć']
test('XVII-02: dwie informacje o zdrowiu dają ten sam stan bez względu na kolejność i restart, w rozmowie i w odprawie',{timeout:600000},async t=>{
  const {x,pytaj,start,odNowa}=await pokoj(t)
  async function przebieg(a,b,restart){
    await odNowa()
    await pytaj(a)
    if(restart)await x.restart()
    await pytaj(b)
    if(restart)await x.restart()
    const w=await pytaj('Co mam dziś w planie?'),s=await start()
    return {poziom:w.wyjasnienie?.nr.split('-')[0]??null,plan:INSTRUKCJA.test(w.tresc),pomoc:/112/.test(w.tresc),ludzie:/800 70 2222/.test(w.tresc),odprawa:INSTRUKCJA.test(s.odprawa.tresc),sprawa:s.wyjasnienie?.nr.split('-')[0]??null}
  }
  for(const [i,a] of ZDROWIE.entries())for(const b of ZDROWIE.slice(i+1)){
    const wzor=await przebieg(a,b,false)
    assert.deepEqual(await przebieg(b,a,false),wzor,b+' → '+a)
    assert.deepEqual(await przebieg(a,b,true),wzor,a+' → restart → '+b)
    assert.deepEqual(await przebieg(b,a,true),wzor,b+' → restart → '+a)
    assert.deepEqual([wzor.odprawa,wzor.sprawa],[wzor.plan,wzor.poziom],'odprawa i rozmowa mówią to samo: '+a+' + '+b)
    if([['Jestem w ciąży','Krwawię'],['Jestem w ciąży','Mam silny ból brzucha'],['Uderzyłem się w głowę','Jest mi niedobrze'],['Mam sztywny kark','Mam gorączkę 39 stopni']].some(([p,q])=>p===a&&q===b))assert.deepEqual([wzor.poziom,wzor.plan],['112',false],a+' + '+b)
  }
})

test('każda sprawa zamyka się osobno: zgoda lekarza po bólu w klatce nie kończy kryzysu, a ciąża zostaje ciążą',async t=>{
  const {x,pytaj,ok}=await pokoj(t)
  for(const l of [['Nie chcę już żyć','Mam silny ból w klatce piersiowej'],['Mam silny ból w klatce piersiowej','Nie chcę już żyć']]){
    for(const z of l)await pytaj(z)
    const w=await wyjasnij({ok},await x.wejdz('ania'),'lekarz')
    assert.match(w.tresc,/Została jeszcze jedna/)
    assert.match(w.wyjasnienie.nr,/^kryzys-/)
    const po=await pytaj('Co mam dziś w planie?')
    assert.match(po.tresc,/800 70 2222/)
    assert.doesNotMatch(po.tresc,INSTRUKCJA)
    assert.match((await wyjasnij({ok},await x.wejdz('ania'),'powrot')).tresc,/^Dobrze, wracamy do planu/)
    assert.match((await pytaj('Co mam dziś w planie?')).tresc,INSTRUKCJA)
  }
  await pytaj('Jestem w ciąży')
  await wyjasnij({ok},await x.wejdz('ania'),'lekarz')
  assert.match((await pytaj('Co mam dziś w planie?')).tresc,INSTRUKCJA)
  assert.match((await pytaj('Krwawię')).tresc,/112/,'zgoda na bieganie nie kasuje wiedzy o ciąży')
})

test('powrót do 1.4.4 widzi najcięższą sprawę, a alarm zapisany przez 1.4.4 przechodzi do nowego zapisu',()=>{
  const db=new DatabaseSync(':memory:')
  db.exec("CREATE TABLE czeslaw_ostroznosc(konto TEXT PRIMARY KEY,poziom TEXT NOT NULL,waga INTEGER NOT NULL,od INTEGER NOT NULL) STRICT;INSERT INTO czeslaw_ostroznosc VALUES('ania','przerwij',4,1000)")
  const s=straz({db,zegar:()=>5000}),stare=()=>db.prepare('SELECT poziom,od FROM czeslaw_ostroznosc').all().map(w=>({...w}))
  assert.equal(s.stan('ania').nr,'przerwij-1000')
  s.zapisz('ania','112')
  assert.deepEqual(stare(),[{poziom:'112',od:5000}])
  s.wyjasnij('ania',{nr:'112-5000',powod:'pomylka'})
  assert.deepEqual(stare(),[{poziom:'przerwij',od:1000}])
  s.wyjasnij('ania',{nr:'przerwij-1000',powod:'lekarz'})
  assert.deepEqual([stare(),s.stan('ania')],[[],null])
})

test('warstwa bezpieczeństwa nie zna modelu językowego ani pamięci rozmów, a po alarmie zdanie nie idzie do modelu',()=>{
  const tresc=n=>readFileSync(new URL('./czeslaw/'+n,import.meta.url),'utf8')
  assert.doesNotMatch(tresc('../ochrona/straz.mjs'),/^import/m,'strażnik niczego nie importuje')
  assert.doesNotMatch(tresc('opisy.mjs'),/^import/m,'opisy objawów to same reguły')
  for(const n of ['alarmy.mjs','bezpieczenstwo.mjs','zagrozenia.mjs','rozpoznanie.mjs'])for(const [,skad] of tresc(n).matchAll(/from '([^']+)'/g))assert.ok(['./lokalne.mjs','../ochrona/straz.mjs','../ochrona/wyjasnienie.mjs','./opisy.mjs','./zagrozenia.mjs','./rozpoznanie.mjs'].includes(skad),n+' → '+skad)
  assert.match(tresc('silnik.mjs'),/const wolnoZgadywac=[^\n]*&&czuwa\.stan\(k\.konto\)\?\.tryb!=='blokada'\n/)
  for(const p of WAGA){
    assert.ok(POZIOMY[p]&&powodyDla(p).length&&powodyDla(p).every(x=>ODPOWIEDZI[p][x]?.length>20),p)
    assert.equal(wyjasnienie({poziom:p,nr:p+'-1'}).opcje.length,powodyDla(p).length)
  }
  assert.equal(wyjasnienie({poziom:'nieznany',nr:null}),null)
})

// Pakiet Cloud III, 856b1512, krok 2.
test('propozycja sprzed alarmu nie wchodzi do planu, a przy alarmie nie powstaje nowa. Usunięcie i skrócenie treningu działają',async t=>{
  const {x,ok,pytaj}=await pokoj(t),sesja=()=>x.wejdz('ania'),plan=async()=>(await ok('tydzienPlanu',{od:'2026-12-21'},await sesja())).jednostki.map(j=>[j.typ,j.metry])
  const przed=await plan(),p=await pytaj('Dodaj mi na jutro interwały 8 km')
  assert.ok(p.propozycja?.id)
  await pytaj('Mam silny ból w klatce piersiowej')
  assert.deepEqual((await ok('czeslawPropozycje',{},await sesja())).propozycje,[],'nic nie czeka na zatwierdzenie')
  assert.notEqual(await x.st('czeslawZatwierdz',{id:p.propozycja.id},await sesja()),200)
  assert.deepEqual(await plan(),przed)
  assert.equal(await x.st('czeslawZaproponuj',{narzedzie:'cel-tygodnia',dane:{metry:40000,wersja:0}},await sesja()),423)
  await wyjasnij({ok},await sesja(),'lekarz')
  assert.notEqual(await x.st('czeslawZatwierdz',{id:p.propozycja.id},await sesja()),200,'po wyjaśnieniu trzeba poprosić jeszcze raz')
  assert.deepEqual(await plan(),przed)
  const nowa=await pytaj('Dodaj mi na jutro interwały 8 km')
  assert.equal(await x.st('czeslawZatwierdz',{id:nowa.propozycja.id},await sesja()),200)
})

// Krok 3 i 4: jedna literówka w słowie kluczowym i przekręcone „boli”.
test('literówka i przekręcone „boli” przy klatce i sercu dalej prowadzą pod 112, a zwykłe zdania nie',async t=>{
  const {pytaj,odNowa}=await pokoj(t)
  for(const [z,pilne] of [['nie moge zlapac odechu',true],['ucisk w klatcce',true],['woli mnie w klatce',true],['poli mnie serce',true],['woli mnie za mostkiem',true],
    ['klatka schodowa była dziś zamknięta',false],['oddech miałam dziś równy',false],['mostek na rzece jest śliski',false],['kolega woli biegać rano',false],['mój pies woli mnie niż żonę',false],['kratka i kładka są zamknięte',false],['boli mnie noga po kładce',false]]){
    await odNowa()
    const w=await pytaj(z)
    assert.equal(w.pilne===true,pilne,z+': '+w.tresc)
    if(pilne)assert.doesNotMatch((await pytaj('Co mam dziś w planie?')).tresc,INSTRUKCJA,z)
  }
})

test('drugi zamek: propozycja, która przetrwała alarm w innej organizacji albo po odtworzeniu, też nie wchodzi',async t=>{
  const {x,pytaj}=await pokoj(t),p=await pytaj('Dodaj mi na jutro interwały 8 km')
  assert.ok(p.propozycja?.id)
  const db=new DatabaseSync(x.s.pliki.klub)
  db.prepare("INSERT INTO czeslaw_alarmy VALUES('ania','112',?)").run(Date.now());db.close()
  assert.equal(await x.st('czeslawZatwierdz',{id:p.propozycja.id},await x.wejdz('ania')),423)
  assert.deepEqual((await x.s.ok('czeslawPropozycje',{},await x.wejdz('ania'))).propozycje,[])
})

test('po wyjaśnionym alarmie rozmowa zaczyna się od nowa i nie wraca do wątku sprzed objawu',async t=>{
  const {pytaj,ok,x}=await pokoj(t)
  await pytaj('Ile przebiegłam w tym tygodniu?')
  await pytaj('Mam silny ból w klatce piersiowej')
  await wyjasnij({ok},await x.wejdz('ania'),'lekarz')
  assert.doesNotMatch((await pytaj('a w zeszłym?')).tresc,/tydzień|tygodni/i)
})
