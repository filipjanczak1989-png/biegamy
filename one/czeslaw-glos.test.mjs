// Głos Czesława (Operation Czesław Intelligence, etap 3): powitanie, odprawa na dzień dobry, puenta i uczciwe „nie wiem”.
// Charakter nie może zmienić ani jednej liczby: próby pilnują, że żart jest osobnym polem i że nie pada przy poważnych tematach.
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {zlecenie} from './convergence/fit-probny.mjs'
import {puenta,odprawa,powitanie,pora,NIE_WIEM} from './czeslaw/glos.mjs'
import {czeslaw} from './czeslaw/silnik.mjs'

const NR=n=>String(n).padStart(32,'0'),lok=tresc=>({tresc,zrodlo:'lokalna'})

test('powitanie zależy od pory dnia w Warszawie',()=>{
  assert.deepEqual([0,4,5,10,11,17,18,23].map(pora),['noc','noc','rano','rano','dzien','dzien','wieczor','wieczor'])
  assert.deepEqual([3,8,14,20].map(powitanie),['Nie śpisz? Ja też nie.','Dzień dobry!','Cześć!','Dobry wieczór!'])
})

test('puenta: tylko przy lekkich tematach, zawsze osobnym polem, stała dla osoby i dnia; przy zdrowiu, zmęczeniu, brakach i modelu milczy',()=>{
  const WESOLE=['Fakty: Rekord z tego miesiąca: 10 km 46:40 (2026-12-06).','Rekomendacja: Wszystko w zakresie i równo. Zapytaj trenera, czy zakres tempa nie jest już za łatwy.',
    'Hipoteza: Nie opuściłeś żadnego tygodnia. Regularność to zwykle najpewniejsza droga do postępu.','Dziś nie masz treningu w planie.','Nikt z zespołu nie wymaga dziś uwagi.']
  for(const t of WESOLE){
    const p=puenta(lok(t),'ania2026-12-23')
    assert.ok(typeof p==='string'&&p.length>10&&!t.includes(p),t)
    assert.equal(puenta(lok(t),'ania2026-12-23'),p,'ten sam dzień i osoba: ta sama puenta')
    assert.doesNotMatch(p,/\d/,'puenta nie niesie liczb')
  }
  // Inne ziarno może dać inny wariant, ale zawsze z tej samej, zamkniętej listy.
  const warianty=new Set(Array.from({length:40},(_,i)=>puenta(lok(WESOLE[0]),'osoba'+i)))
  assert.equal(warianty.size,2)
  // Poważne tematy, nawet gdy w tej samej odpowiedzi jest rekord: żadnej puenty.
  for(const dodatek of ['Hipoteza: Zmęczenie jest wyraźnie nad formą (TSB -34 przy progu -30).','Hipoteza: Śpisz ostatnio krócej: średnio 6:40.','Uwaga: To obserwacje z danych treningowych, a nie ocena zdrowia.',
    'Fakty: W tym tygodniu 2 jednostki z planu są niewykonane.','Hipoteza: One zgłasza nagłą przerwę.','Uwaga: Forma jest wstrzymana, bo 3 wpisy nie mają rodzaju.','Uwaga: Za mało pomiarów.','Zgłoszenie bólu łydki.'])
    assert.equal(puenta(lok(WESOLE[0]+'\n'+dodatek),'ania'),null,dodatek)
  assert.equal(puenta({...lok(WESOLE[0]),zdrowie:true},'ania'),null,'odpowiedź z danymi o zdrowiu')
  assert.equal(puenta({tresc:WESOLE[0],zrodlo:'model'},'ania'),null,'tekst modelu nie dostaje dopisku')
  assert.equal(puenta({tresc:NIE_WIEM.asystent,zrodlo:'brak'},'ania'),null)
  assert.equal(puenta(lok('Najbliższy start: Bieg Wiosny, 2027-03-21, 10 km.'),'ania'),null,'zwykła odpowiedź zostaje zwykła')
  // „Dziś nie masz treningu” jako część dłuższej odpowiedzi to nie powód do żartu.
  assert.equal(puenta(lok('Dziś nie masz treningu w planie. Uzupełnij wczorajszy.'),'ania'),null)
})

test('odprawa trenera: kto dziś trenuje, kto wymaga uwagi i dlaczego, co czeka na decyzję; same nazwy i rodzaje sygnałów z One',()=>{
  const p={dzis:'2026-12-23',osob:12,planDzis:[{id:'ania',nazwa:'Ania',typ:'Interwały'},{id:'ania',nazwa:'Ania',typ:'Siła'},{id:'ela',nazwa:'Ela',typ:'Spokojny bieg'}],
    planWczoraj:[{id:'ola',nazwa:'Ola',typ:'Długi',stan:'brak danych'},{id:'jan',nazwa:'Jan',typ:'Tempo',stan:'wykonany'}],starty:[{id:'ania',nazwa:'Ania',start:'Dycha Zimowa',dzien:'2027-01-03'}],
    uwaga:[{id:'ela',nazwa:'Ela',sygnaly:['szybki wzrost kilometrów','mało zróżnicowany tydzień']},{id:'jan',nazwa:'Jan',sygnaly:['nagła przerwa']}]}
  const o=odprawa('trener',{'poranny-przeglad':p,'zalegle-odpowiedzi':{nowe:2,osoby:[{id:'ela',nazwa:'Ela',nowe:2}]}},{godzina:7,propozycji:2})
  assert.deepEqual(o.czesci.map(c=>c.tekst),['Dziś trenują 2 z 12 zawodników.','Uwagi wymagają 2 osoby: Ela (szybki wzrost kilometrów, mało zróżnicowany tydzień), Jan (nagła przerwa).','Wczorajszy trening bez rozliczenia: Ola.',
    'Najbliższe starty: Ania (Dycha Zimowa, 2027-01-03).','Na Twoją odpowiedź czeka 1 osoba: Ela.','Do Twojej decyzji czekają 2 propozycje.','Zacznij od pierwszej osoby z listy. Szczegóły sygnałów są w Zespole.'])
  assert.equal(o.tresc.startsWith('Dzień dobry! Dziś trenują 2 z 12 zawodników.'),true)
  assert.equal(o.powitanie,'Dzień dobry!')
  // Spokojny dzień, pusty zespół, brak odczytu.
  const cicho=odprawa('trener',{'poranny-przeglad':{...p,planDzis:[],planWczoraj:[],starty:[],uwaga:[]},'zalegle-odpowiedzi':{nowe:0,osoby:[]}},{godzina:19,propozycji:1})
  assert.deepEqual(cicho.czesci.map(c=>c.tekst),['Dziś nikt z 12 zawodników nie ma treningu w planie.','Nikt nie wymaga dziś szczególnej uwagi.','Do Twojej decyzji czeka 1 propozycja.'])
  assert.deepEqual(odprawa('trener',{'poranny-przeglad':{...p,osob:0,planDzis:[],planWczoraj:[],starty:[],uwaga:[]}},{godzina:9}).czesci.map(c=>c.tekst),['Nie masz jeszcze zawodników w zespole.'])
  assert.equal(odprawa('trener',{},{godzina:9}),null,'serwer nie oddał przeglądu: nie ma odprawy')
  assert.equal(odprawa('recepcjonista',{grafik:{zajecia:[]}},{godzina:9}),null)
})

test('odprawa zawodnika: plan na dziś, kilometry tygodnia wobec celu i dni do startu',()=>{
  const ktx={'plan-tygodnia':{dzis:'2026-12-23',jednostki:[{id:1,data:'2026-12-23',typ:'Interwały',metry:12000,stan:'zaplanowany'},{id:2,data:'2026-12-23',typ:'Odpoczynek',stan:'odpoczynek'},{id:3,data:'2026-12-24',typ:'Spokojny bieg',metry:8000,stan:'zaplanowany'}]},
    'ostatnie-treningi':{tydzienOd:'2026-12-21',bieg:{ile:2,metry:16000},treningi:[]},'cel-tygodnia':{metry:40000},starty:{dzis:'2026-12-23',starty:[{nazwa:'Stary',dzien:'2026-12-01',metry:5000},{nazwa:'Dycha Zimowa',dzien:'2027-01-03',metry:10000}]}}
  assert.deepEqual(odprawa('asystent',ktx,{godzina:14,propozycji:0}).czesci.map(c=>c.tekst),['Dziś w planie: Interwały 12 km.','W tym tygodniu masz już 16 km z 40 km celu.','Do startu „Dycha Zimowa” zostało 11 dni.'])
  assert.deepEqual(odprawa('asystent',{'plan-tygodnia':{dzis:'2026-12-23',jednostki:[]}},{godzina:14,propozycji:1}).czesci.map(c=>c.tekst),['Dziś nie masz treningu w planie.','Na Twoją decyzję czeka 1 propozycja.'])
  assert.equal(odprawa('asystent',{},{godzina:14}),null)
})

test('prawdziwy serwer: odprawa trenera zgadza się z porannym przeglądem One, nie jest zapisywana i nie wychodzi poza to, co trener widzi',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x
  const piotr=await x.wejdz('piotr','trener')
  await s.ok('zlecBieg',zlecenie('ania','2026-12-23'),piotr)
  const ania=await x.wejdz('ania')
  await s.ok('zapiszStart',{id:NR(1),wersja:0,nazwa:'Dycha Zimowa',dzien:'2027-01-03',metry:10000,cel:null},ania)
  await s.ok('czeslawZaproponuj',{narzedzie:'notatka-o-zawodniku',dane:{cel:'ania',dzien:'2026-12-23',tekst:'Sprawdzić tempo interwałów'}},piotr)
  const start=await s.ok('czeslawStart',{miejsce:'panel'},piotr),brief=await s.ok('porannyBrief',{},piotr)
  assert.ok(brief.planDzis.some(a=>a.id==='ania'),'kontrola dodatnia: Ania ma dziś trening w planie')
  const zdania=start.odprawa.czesci.map(c=>c.tekst)
  assert.equal(zdania[0],'Dziś trenuje '+new Set(brief.planDzis.map(a=>a.id)).size+' z '+brief.osob+' zawodników.')
  assert.ok(zdania.includes('Do Twojej decyzji czeka 1 propozycja.'))
  assert.equal(zdania.some(z=>z.startsWith('Najbliższe starty: Konto ania (Dycha Zimowa, 2027-01-03)')),brief.starty.some(a=>a.id==='ania'))
  assert.deepEqual([start.historia,(await s.ok('czeslawHistoria',{},piotr)).wpisy],[[],[]],'odprawa nie jest rozmową')
  const db=new DatabaseSync(s.pliki.klub,{readOnly:true})
  t.after(()=>db.close())
  assert.equal(db.prepare('SELECT count(*) n FROM czeslaw_rozmowy').get().n,0)
  // Trenerka bez podopiecznych dostaje odprawę o pustym zespole, bez Ani. Zawodniczka dostaje swoją, bez zespołu.
  const tola=await s.ok('czeslawStart',{miejsce:'panel'},await x.wejdz('tola','trener'))
  assert.deepEqual(tola.odprawa.czesci.map(c=>c.tekst),['Nie masz jeszcze zawodników w zespole.'])
  const moja=await s.ok('czeslawStart',{miejsce:'ogolne'},ania)
  assert.deepEqual(moja.odprawa.czesci.map(c=>c.tekst),['Dziś w planie: Interwały 12 km.','Do startu „Dycha Zimowa” zostało 11 dni.'])
  // Puenta przychodzi z serwera osobnym polem i nie trafia do pamięci rozmów.
  const ela=await x.wejdz('ela'),w=await s.ok('czeslaw',{tekst:'Co mam dziś w planie?',miejsce:'kalendarz'},ela)
  assert.deepEqual([w.tresc,typeof w.puenta],['Dziś nie masz treningu w planie.','string'])
  assert.deepEqual((await s.ok('czeslawHistoria',{},ela)).wpisy.map(x=>x.tekst),['Co mam dziś w planie?','Dziś nie masz treningu w planie.'])
  // Nie wiem: Czesław mówi to wprost i podpowiada, o co pytać. Bez puenty.
  const nie=await s.ok('czeslaw',{tekst:'Jaka będzie pogoda w 2031 roku?',miejsce:'ogolne'},ela)
  assert.deepEqual(nie,{tresc:NIE_WIEM.asystent,zrodlo:'brak'})
})

test('silnik: odprawa wymaga osobowości zgodnej z rolą, a godzina pochodzi z zegara silnika w czasie warszawskim',async()=>{
  const odp={kontekst:{konto:'piotr',org:'bm',rola:'trener'},porannyBrief:{dzis:'2026-12-23',osob:1,planDzis:[],planWczoraj:[],starty:[],uwaga:[]},rozmowy:{nowe:0,podopieczni:[]}}
  const wykonaj=async(s,typ)=>odp[typ]?{s:200,j:structuredClone(odp[typ])}:{s:403,j:null}
  const o=godz=>czeslaw({db:new DatabaseSync(':memory:'),wykonaj,zegar:()=>Date.parse('2026-12-23T'+godz+':30:00Z')}).odprawa('s',{osobowosc:'trener'})
  // 05:30 UTC to 06:30 w Warszawie (rano), 17:30 UTC to 18:30 (wieczór).
  assert.deepEqual([(await o('05')).powitanie,(await o('17')).powitanie],['Dzień dobry!','Dobry wieczór!'])
  await assert.rejects(czeslaw({db:new DatabaseSync(':memory:'),wykonaj}).odprawa('s',{osobowosc:'asystent'}),e=>e.kod===403)
})
