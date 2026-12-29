// Faza III, etap 2: kategoria Regeneracja i zgody na AI w Genesis. Jedno i drugie jest zamknięte, dopóki nie ma zatwierdzonego tekstu.
// Teksty używane niżej istnieją tylko w tych próbach, w katalogu tymczasowym. Żaden nie jest aktywny w One.
import test from 'node:test'
import assert from 'node:assert/strict'
import {appendFileSync,cpSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {SYSTEM} from './genesis/genesis.mjs'
import {ZDROWIE,ZGODY_AI,ZGODY_OSOBY,ZAKRESY,ZAKRESY_MIGRACJI} from './genesis/zdarzenia.mjs'
import {dokumenty,PODSTAWOWE} from './convergence/dokumenty.mjs'
import {zgodyAI,tekstyAI,ZGODA_CELU} from './convergence/zgody-ai.mjs'
import {CELE} from './brama-ai.mjs'
import {swiat} from './convergence/swiat-fit.mjs'

const tu=n=>fileURLToPath(new URL(n,import.meta.url)),DZIS='2026-12-23'
const kod=k=>e=>e.kod===k
const ROZDZIAL=(dopisek='')=>`

## Regeneracja

Zgadzam się, żeby BiegaMy One zapisywał mój sen, zmienność rytmu serca (HRV) i tętno spoczynkowe.

- Co zapisujemy: długość snu, HRV i tętno spoczynkowe, które wpisujesz sam.${dopisek}
- Po cofnięciu usuwamy wszystkie wpisy.
`
// Świat Bety z tekstami zgód. zRegeneracja: do kopii tekstu w katalogu tymczasowym dopisujemy rozdział, tak jak zrobi to zatwierdzenie.
async function swiatZgod(t,{zRegeneracja=false}={}){
  const dir=mkdtempSync(join(tmpdir(),'zgody-'))
  cpSync(tu('dokumenty/'),dir,{recursive:true})
  if(zRegeneracja)appendFileSync(join(dir,'ZGODY-ZDROWIE.md'),ROZDZIAL())
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',dokumenty:()=>dokumenty(dir)}}),{s}=x
  x.dir=dir
  x.zeton={}
  for(const k of ['ania','ela','piotr']){
    x.g.powiazKonto(SYSTEM,{konto:k,dostawca:'test',podmiot:'sub-'+k})
    x.zeton[k]=await s.zetonDla('sub-'+k)
    if((await s.toz(x.zeton[k],{typ:'ja'})).regulamin===false)await s.toz(x.zeton[k],{typ:'przyjmij',regulamin:(await s.wejscie({typ:'dostawcy'})).j.regulamin})
  }
  x.ekran=async kto=>(await s.toz(x.zeton[kto],{typ:'zdrowie'})).kategorie
  x.udziel=async(kto,kategoria)=>s.wejscie({typ:'udzielZdrowie',zeton:x.zeton[kto],kategoria,wersja:(await x.ekran(kto)).find(k=>k.kategoria===kategoria)?.wersja??'0'.repeat(16),klucz:'u-'+kto+'-'+kategoria+'-'+Math.random()})
  return x
}
const pomiar={dzien:DZIS,wersja:0,sen:451,hrv:67,tetno:49}

test('Genesis zna Regenerację jako rodzaj danych i jako zakres dla trenera, a migracje liczą na dawnej liście',()=>{
  assert.deepEqual(ZDROWIE,['tetno','odczucia','zywienie','regeneracja','bol'])
  assert.ok(ZAKRESY.includes('regeneracja')&&ZAKRESY.includes('bol'))
  assert.deepEqual([...ZAKRESY_MIGRACJI],['plan','treningi','tetno','odczucia','zywienie','wizyty'],'lista migracji się nie zmienia')
  assert.ok(Object.isFrozen(ZAKRESY_MIGRACJI))
  assert.deepEqual(ZGODY_OSOBY,[...ZDROWIE,...ZGODY_AI])
  assert.ok(ZGODY_AI.every(k=>k.startsWith('ai-'))&&!ZGODY_AI.some(k=>ZDROWIE.includes(k)||ZAKRESY.includes(k)))
})

test('obowiązujący tekst nie ma Regeneracji: nie ma jej na ekranie, nie da się na nią zgodzić ani dać jej trenerowi, a One jej nie przyjmuje',async t=>{
  const x=await swiatZgod(t),{s}=x,ania=await x.wejdz('ania')
  assert.ok(!/^## Regeneracja/m.test(readFileSync(tu('dokumenty/ZGODY-ZDROWIE.md'),'utf8')),'niezatwierdzony tekst nie trafił do wydania')
  assert.deepEqual((await x.ekran('ania')).map(k=>k.kategoria),PODSTAWOWE)
  const zgody=await s.ok('genesis',{typ:'zgody'},ania)
  assert.ok(!zgody.zakresy.includes('regeneracja')&&!Object.hasOwn(zgody.trenerzy[0].zakresy,'regeneracja')&&!Object.hasOwn(zgody.zdrowie,'regeneracja'))
  assert.equal((await x.udziel('ania','regeneracja')).s,404)
  assert.equal(await x.st('genesis',{typ:'udziel',odbiorca:'piotr',zakresy:['regeneracja'],klucz:'r1'},ania),428)
  assert.equal(await x.st('zapiszRegeneracje',pomiar,ania),428)
  assert.equal(x.g.zdrowie('ania').regeneracja.stan,'brak')
  // Zgody na AI nie mają jeszcze polecenia w HTTP: ani udzielenia, ani cofnięcia.
  assert.equal((await s.wejscie({typ:'udzielZdrowie',zeton:x.zeton.ania,kategoria:'ai-plan',wersja:'1'.repeat(16),klucz:'ai-udziel'})).s,404)
  assert.equal((await s.wejscie({typ:'cofnijZdrowie',zeton:x.zeton.ania,kategoria:'ai-plan'})).s,404)
  assert.equal(x.g.zgodyAI('ania')['ai-plan'].stan,'brak')
  // Nawet zgoda zapisana wprost w Genesis, z pominięciem ekranu, niczego nie otwiera, bo nie ma tekstu, na który mogłaby wskazywać.
  x.g.udzielZdrowie('ania',{kategoria:'regeneracja',wersja:'1'.repeat(16)})
  assert.equal(await x.st('zapiszRegeneracje',pomiar,await x.wejdz('ania')),428)
  assert.ok(!Object.hasOwn((await s.ok('kontekst',{},await x.wejdz('ania'))).zdrowie,'regeneracja')||(await s.ok('kontekst',{},await x.wejdz('ania'))).zdrowie.regeneracja===false)
})

test('z zatwierdzonym rozdziałem: zgoda z wersją, zapis, zmiana tekstu wymaga ponownego potwierdzenia, cofnięcie usuwa dane, historia zostaje',async t=>{
  const x=await swiatZgod(t,{zRegeneracja:true}),{s}=x
  let ania=await x.wejdz('ania')
  assert.deepEqual((await x.ekran('ania')).map(k=>[k.kategoria,k.stan]),[['tetno','brak'],['odczucia','brak'],['zywienie','brak'],['regeneracja','brak']])
  assert.equal(await x.st('zapiszRegeneracje',pomiar,ania),428,'bez zgody')
  // Zgoda na inny rodzaj danych nie pociąga Regeneracji.
  for(const k of PODSTAWOWE)assert.equal((await x.udziel('ania',k)).s,200,k)
  assert.equal(await x.st('zapiszRegeneracje',pomiar,await x.wejdz('ania')),428,'zgody na tętno, odczucia i żywienie nie wystarczają')
  // Zła wersja tekstu odpada. Zgoda na właściwą otwiera zapis.
  assert.equal((await s.wejscie({typ:'udzielZdrowie',zeton:x.zeton.ania,kategoria:'regeneracja',wersja:'f'.repeat(16),klucz:'zla'})).s,409)
  assert.equal((await x.udziel('ania','regeneracja')).s,200)
  const wersja1=x.g.zdrowie('ania').regeneracja.wersja
  ania=await x.wejdz('ania')
  await s.ok('zapiszRegeneracje',pomiar,ania)
  assert.equal((await s.ok('regeneracja',{},ania)).dni.length,1)
  // Trener: zakres da się teraz nadać, ale One nie ma dla trenera żadnej drogi do tych danych.
  await s.ok('genesis',{typ:'udziel',odbiorca:'piotr',zakresy:['regeneracja'],klucz:'r1'},ania)
  const piotr=await x.wejdz('piotr','trener')
  for(const typ of ['regeneracja','zapiszRegeneracje','usunRegeneracje'])assert.ok(await x.st(typ,{cel:'ania'},piotr)>=400,typ)
  assert.doesNotMatch(JSON.stringify(await s.ok('analiza',{cel:'ania'},piotr)),/"hrv"|"sen"|\b451\b/)
  // Zmiana tekstu (nowa wersja po zatwierdzeniu): zgoda na starą wersję nie wystarcza do nowych zapisów, ale nic nie znika bez decyzji osoby.
  await s.stop()
  const plik=join(x.dir,'ZGODY-ZDROWIE.md')
  writeFileSync(plik,readFileSync(plik,'utf8').replace(ROZDZIAL(),ROZDZIAL(' Jeden wpis na dzień.')))
  x.g=await s.start(x.zasiej)
  x.zeton.ania=await s.zetonDla('sub-ania')
  ania=await x.wejdz('ania')
  assert.equal((await x.ekran('ania')).find(k=>k.kategoria==='regeneracja').stan,'do-potwierdzenia')
  assert.equal(await x.st('zapiszRegeneracje',{...pomiar,dzien:'2026-12-22'},ania),428,'stara zgoda nie obejmuje nowego tekstu')
  assert.equal((await s.ok('regeneracja',{},ania)).dni.length,1,'dotychczasowe dane zostają do decyzji osoby')
  assert.equal((await x.udziel('ania','regeneracja')).s,200)
  const wersja2=x.g.zdrowie('ania').regeneracja.wersja
  assert.notEqual(wersja1,wersja2)
  await s.ok('zapiszRegeneracje',{...pomiar,dzien:'2026-12-22'},await x.wejdz('ania'))
  // Cofnięcie: dane znikają, zakres trenera wygasa razem ze zgodą, inne rodzaje danych zostają.
  assert.equal((await s.toz(x.zeton.ania,{typ:'cofnijZdrowie',kategoria:'regeneracja'})).gotowe,true)
  ania=await x.wejdz('ania')
  assert.deepEqual((await s.ok('regeneracja',{},ania)).dni,[])
  for(const [nazwa,p] of Object.entries(s.pliki).filter(([,p])=>typeof p==='string')){
    const db=new DatabaseSync(p,{readOnly:true})
    try{if(db.prepare("SELECT 1 FROM sqlite_master WHERE name='regeneracja'").get())assert.equal(db.prepare("SELECT count(*) n FROM regeneracja WHERE konto='ania'").get().n,0,nazwa)}finally{db.close()}
  }
  const z=await s.ok('genesis',{typ:'zgody'},ania)
  assert.deepEqual([z.trenerzy[0].zakresy.regeneracja,z.zdrowie.regeneracja,z.zdrowie.tetno],[false,'cofnieta','udzielona'])
  assert.equal(await x.st('zapiszRegeneracje',pomiar,ania),428)
  // Historia decyzji z dziennika Genesis: dwie zgody na dwie wersje tekstu i cofnięcie.
  assert.deepEqual(x.g.historiaZgody('ania',{kategoria:'regeneracja'}).map(h=>[h.stan,h.wersja??h.powod]),[['udzielona',wersja1],['udzielona',wersja2],['cofnieta','decyzja-osoby']])
  assert.throws(()=>x.g.historiaZgody('ela',{konto:'ania',kategoria:'regeneracja'}),kod(403),'cudzej historii nikt nie czyta')
})

// Zgody na AI. Tekst niżej jest próbny. W One nie ma pliku z tekstami zgód na AI, więc poza tą próbą nikt nie może się zgodzić.
const TEKST_AI=(dostawca='Atrapa Lokalna sp. z o.o.')=>`# Zgody na przekazanie danych modelowi AI

Wynik zawsze oznaczamy jako wygenerowany.

## Generator planów

Zgadzam się, żeby BiegaMy One przekazał moje treningi w celu ułożenia planu.

- Dostawca: ${dostawca}
- Co przekazujemy: daty, rodzaje, dystanse i czasy treningów.

## Analizy treningowe

Zgadzam się, żeby BiegaMy One przekazał moje treningi w celu analizy.

- Dostawca: ${dostawca}
- Co przekazujemy: daty, rodzaje, dystanse i czasy treningów.
`

test('zgody na AI: bez zatwierdzonego tekstu nie da się zgodzić i żadna zgoda nie jest ważna, nawet zapisana wprost w Genesis',async t=>{
  const x=await swiat(t),ai=zgodyAI(x.g)
  assert.deepEqual(ai.stany('ania'),{})
  for(const cel of Object.keys(ZGODA_CELU))assert.equal(ai.wazna('ania',cel),false,cel)
  for(const zgoda of ZGODY_AI){
    assert.equal(ai.dostepna(zgoda),false)
    assert.throws(()=>ai.udziel('ania',{zgoda,wersja:'1'.repeat(16)}),kod(404),zgoda)
  }
  x.g.udzielZdrowie('ania',{kategoria:'ai-plan',wersja:'1'.repeat(16)})
  assert.equal(x.g.zgodyAI('ania')['ai-plan'].stan,'udzielona')
  assert.equal(ai.wazna('ania','plan'),false,'zapis w Genesis bez tekstu niczego nie otwiera')
  // Zgody na AI nie mieszają się ze zgodami o zdrowiu ani z zakresami trenera.
  assert.deepEqual(Object.keys(x.g.zdrowie('ania')),ZDROWIE)
  assert.deepEqual(Object.keys(x.g.zgodyAI('ania')),ZGODY_AI)
  assert.throws(()=>x.g.udzielZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['ai-plan'],tekst:'x'}))
  // W wydaniu nie ma pliku z tekstami zgód na AI.
  assert.throws(()=>readFileSync(tu('dokumenty/ZGODY-AI.md')),/ENOENT/)
})

test('zgody na AI z tekstem próbnym: osobno dla celu, tylko sama osoba, wersja, ponowne potwierdzenie, cofnięcie i historia',async t=>{
  const x=await swiat(t),tekst=tekstyAI(TEKST_AI()),ai=zgodyAI(x.g,tekst)
  assert.deepEqual(Object.keys(tekst.zgody),['ai-plan','ai-analiza'])
  assert.deepEqual(Object.entries(ai.stany('ania')).map(([k,v])=>[k,v.stan]),[['ai-plan','brak'],['ai-analiza','brak']])
  const w=tekst.zgody['ai-plan'].wersja
  assert.throws(()=>ai.udziel('ania',{zgoda:'ai-plan',wersja:'f'.repeat(16)}),kod(409),'inna wersja niż pokazana')
  assert.throws(()=>ai.udziel('ania',{zgoda:'ai-czeslaw',wersja:w}),kod(404),'zgoda bez tekstu')
  assert.throws(()=>ai.udziel(SYSTEM,{zgoda:'ai-plan',wersja:w}),kod(403),'nikt nie zgadza się za osobę')
  ai.udziel('ania',{zgoda:'ai-plan',wersja:w})
  // Jedna zgoda nie pociąga drugiej ani zgody innej osoby.
  assert.deepEqual([ai.wazna('ania','plan'),ai.wazna('ania','analiza-treningu'),ai.wazna('ela','plan'),ai.wazna('ania','czeslaw'),ai.wazna('ania','nieznany-cel')],[true,false,false,false,false])
  assert.throws(()=>x.g.cofnijZdrowie('ela',{kategoria:'ai-plan',konto:'ania'}),kod(403),'cudzej zgody nikt nie cofa')
  // Nowy tekst (inny dostawca): stara zgoda przestaje wystarczać, osoba widzi „do potwierdzenia” i decyduje od nowa.
  const nowy=tekstyAI(TEKST_AI('Inny Dostawca S.A.')),aiNowe=zgodyAI(x.g,nowy)
  assert.notEqual(nowy.zgody['ai-plan'].wersja,w)
  assert.deepEqual([aiNowe.wazna('ania','plan'),aiNowe.stany('ania')['ai-plan'].stan],[false,'do-potwierdzenia'])
  aiNowe.udziel('ania',{zgoda:'ai-plan',wersja:nowy.zgody['ai-plan'].wersja})
  assert.equal(aiNowe.wazna('ania','plan'),true)
  // Cofnięcie działa od razu i zawsze, także gdy tekst zniknął z wydania.
  zgodyAI(x.g).cofnij('ania',{zgoda:'ai-plan'})
  assert.deepEqual([aiNowe.wazna('ania','plan'),aiNowe.stany('ania')['ai-plan'].stan],[false,'cofnieta'])
  // Ponowna zgoda po cofnięciu: dopiero gdy One potwierdzi, że po poprzedniej nic nie zostało. Potem liczy się od nowa, z własnym wpisem w historii.
  const swiezy=nowy.zgody['ai-plan'].wersja
  assert.throws(()=>aiNowe.udziel('ania',{zgoda:'ai-plan',wersja:swiezy}),kod(409),'usuwanie po cofnięciu jeszcze trwa')
  assert.deepEqual(x.g.zdrowieDoWyczyszczenia(SYSTEM,{mapa:1}).map(c=>[c.konto,c.kategoria,c.nr]),[['ania','ai-plan',1]])
  x.g.odnotujWyczyszczenieZdrowia(SYSTEM,{konto:'ania',kategoria:'ai-plan',nr:1,mapa:1})
    assert.deepEqual(ai.historia('ania','ai-plan').map(h=>[h.stan,h.wersja??h.nr]),[['udzielona',w],['udzielona',nowy.zgody['ai-plan'].wersja],['cofnieta',1]])
  // Usunięcie konta zabiera zgody i ich historię.
  aiNowe.udziel('ela',{zgoda:'ai-analiza',wersja:nowy.zgody['ai-analiza'].wersja})
  aiNowe.udziel('ania',{zgoda:'ai-analiza',wersja:nowy.zgody['ai-analiza'].wersja})
  assert.equal(aiNowe.wazna('ania','analiza-treningu'),true)
  x.g.usunKonto('ania',{konto:'ania',powod:'decyzja-uzytkownika'})
  // Usunięcie konta: Genesis zostawia zdarzenia pod numerem, którego nic już nie wiąże z osobą (tak samo jak przy zgodach o zdrowiu).
  // Ważne jest to, czy po usunięciu jakakolwiek zgoda na AI nadal obowiązuje.
  assert.equal(aiNowe.wazna('ania','analiza-treningu'),false,'po usunięciu konta żadna zgoda na AI nie obowiązuje')
  assert.equal(aiNowe.wazna('ela','analiza-treningu'),true,'zgoda drugiej osoby zostaje')
})

test('tekst zgód na AI: projekt, miejsce do uzupełnienia, brak dostawcy i nieznany rozdział nie przechodzą',()=>{
  assert.ok(tekstyAI(TEKST_AI()))
  for(const [zly,opis] of [[TEKST_AI().replace('# Zgody','> **PROJEKT**\n\n# Zgody'),'oznaczenie projektu'],[TEKST_AI('[nazwa dostawcy]'),'miejsce do uzupełnienia'],
    [TEKST_AI().replace(/- Dostawca: .+\n/,''),'brak dostawcy'],[TEKST_AI().replace('## Generator planów','## Coś innego'),'nieznany rozdział'],
    [TEKST_AI()+'\n## Generator planów\n\nZgadzam się.\n\n- Dostawca: X\n','powtórzony rozdział'],[null,'brak tekstu']])
    assert.throws(()=>tekstyAI(zly),kod(503),opis)
})

test('projekt zgód na AI dla prawnika: komplet siedmiu rozdziałów, a dopóki jest projektem, One go nie przyjmuje i nic go nie wczytuje',()=>{
  const projekt=readFileSync(new URL('convergence/PROJEKT-ZGODY-AI.md',import.meta.url),'utf8')
  assert.throws(()=>tekstyAI(projekt),kod(503),'projekt przeszedł jako zatwierdzony tekst')
  // Samo zdjęcie oznaczenia nie wystarcza: zostają miejsca do uzupełnienia.
  const bezOznaczenia=projekt.replace(/^(?:>.*\n)+\n/,'')
  assert.doesNotMatch(bezOznaczenia,/PROJEKT/)
  assert.throws(()=>tekstyAI(bezOznaczenia),kod(503),'tekst z pustymi miejscami przeszedł')
  // Po uzupełnieniu jest kompletny: każda zgoda z Genesis ma swój rozdział. To dowód układu, nie zatwierdzenie.
  const gotowy=tekstyAI(bezOznaczenia.replace(/\[[^\]]+\](?!\()/g,'Dostawca Próbny, Polska'))
  assert.deepEqual(Object.keys(gotowy.zgody).sort(),[...ZGODY_AI].sort())
  const katalog=new URL('./',import.meta.url)
  const wczytujacy=readdirSync(katalog,{recursive:true}).map(n=>n.replaceAll('\\','/')).filter(n=>/\.(mjs|js|html)$/.test(n)&&!/(^|\/)(node_modules|next-lokalny)\//.test(n)&&!n.endsWith('.test.mjs')&&/PROJEKT-ZGODY/.test(readFileSync(new URL(n,katalog),'utf8')))
  assert.deepEqual(wczytujacy,[],'kod produktu sięga po projekt zgód')
  assert.deepEqual(readdirSync(new URL('dokumenty/',import.meta.url)).filter(n=>/AI|PROJEKT/i.test(n)),[],'w dokumentach wydania leży tekst zgód na AI')
})

test('każdy cel bramy AI ma swoją zgodę w Genesis',()=>{
  for(const cel of Object.keys(CELE))assert.ok(ZGODY_AI.includes(ZGODA_CELU[cel]),'cel bez zgody: '+cel)
  for(const z of Object.values(ZGODA_CELU))assert.ok(ZGODY_AI.includes(z),z)
  assert.ok(Object.isFrozen(ZGODA_CELU))
})

// Operation Genesis, Consent Lifecycle: początek bieżącego okresu każdego zakresu liczy Genesis z historii decyzji.
// Liczba całkowita to granica ostra (ponowne nadanie), z połówką milisekundy: dane z chwili zgody są już nowe (pierwsze nadanie).
test('początek okresu zakresu: pierwsze nadanie liczy od swojej chwili, ponowne nadanie ostro od swojej, a kolejny trener nie sięga przed swoją pierwszą zgodę',async()=>{
  const {genesis}=await import('./genesis/genesis.mjs'),{zOne,wykonaj}=await import('./genesis/migracja.mjs'),{daneOne}=await import('./genesis/most-one.mjs'),{dane}=await import('./dane.mjs')
  let teraz=1_800_000_000_000
  const g=genesis(':memory:',{zegar:()=>teraz})
  wykonaj(g,{...zOne(dane,{wlasciciele:{klub:'solo'}}),syntetyczne:true})
  const osoba=()=>daneOne(g,dane).organizacje.find(o=>o.id==='bm').osoby.find(a=>a.id==='b2'),q={org:'bm',odbiorca:'demo'}
  const zera=Object.fromEntries(ZDROWIE.map(z=>[z,0]))
  assert.deepEqual(osoba().poczatki,zera,'trener ma plan i treningi z nieprzerwanej zgody, żadnego zakresu zdrowotnego')
  assert.deepEqual(Object.keys(osoba().okresy).sort(),['plan','treningi'],'numery okresów bez zmian')
  for(const z of ZDROWIE)assert.ok(Object.hasOwn(osoba().poczatki,z),'każdy zakres zdrowotny ma wpis: '+z)
  // Pierwsze nadanie: od chwili zgody, a nie od zawsze.
  teraz+=1000
  const pierwsze=teraz
  g.udzielZgody('b2',{...q,zakresy:['odczucia','bol'],tekst:'proba'})
  assert.deepEqual(osoba().poczatki,{...zera,odczucia:pierwsze-.5,bol:pierwsze-.5})
  // Cofnięcie zabiera okres od razu, ponowne nadanie daje granicę ostrą. Drugi zakres bez zmian.
  teraz+=1000
  g.cofnijZgody('b2',{...q,zakresy:['bol']})
  assert.deepEqual(osoba().poczatki,{...zera,odczucia:pierwsze-.5})
  teraz+=1000
  const ponownie=teraz
  g.udzielZgody('b2',{...q,zakresy:['bol'],tekst:'proba'})
  assert.deepEqual(osoba().poczatki,{...zera,odczucia:pierwsze-.5,bol:ponownie})
  // Kolejny trener: liczą się tylko decyzje wobec niego, więc zakresy zdrowotne zaczynają od jego własnego nadania.
  g.nadajRole('demo',{org:'bm',konto:'solo',rola:'trener'})
  teraz+=1000
  g.zmienTrenera('demo',{org:'bm',zawodnik:'b2',z:'demo',na:'solo'})
  assert.deepEqual(osoba().poczatki,zera,'bez zgody dla nowego trenera nie ma okresów')
  teraz+=1000
  g.udzielZgody('b2',{org:'bm',odbiorca:'solo',zakresy:['treningi'],tekst:'proba'})
  assert.deepEqual(osoba().poczatki,zera,'zgoda na treningi nie daje żadnego zakresu zdrowotnego')
  teraz+=5000
  g.udzielZgody('b2',{org:'bm',odbiorca:'solo',zakresy:['zywienie'],tekst:'proba'})
  assert.deepEqual(osoba().poczatki,{...zera,zywienie:teraz-.5})
  // Powrót do poprzedniego trenera: nowe nadanie, granica ostra.
  teraz+=1000
  g.zmienTrenera('demo',{org:'bm',zawodnik:'b2',z:'solo',na:'demo'})
  teraz+=1000
  g.udzielZgody('b2',{...q,zakresy:['treningi','odczucia'],tekst:'proba'})
  assert.deepEqual(osoba().poczatki,{...zera,odczucia:teraz},'powrót: zakres nadany ponownie ma granicę ostrą')
})
