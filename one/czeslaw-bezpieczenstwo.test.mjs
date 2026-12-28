// Warstwa bezpieczeństwa stoi za silnikiem Wiesława i nie liczy wiadomości (przegląd PA3-10: po kilku zdaniach wracał konkretny trening).
import test from 'node:test'
import assert from 'node:assert/strict'
import {straz,zamkniecie,obciazenie,POZIOMY,BLOKADA} from './czeslaw/bezpieczenstwo.mjs'
import {swiat} from './convergence/swiat-fit.mjs'
const H=3600000

test('ostrożność ma poziom i czas: silniejszy sygnał wygrywa, słabszy niczego nie skraca, a po terminie nic nie zostaje',()=>{
  let teraz=0
  const s=straz({zegar:()=>teraz,ile:2})
  assert.equal(s.stan('a'),null)
  s.zapisz('a','112')
  teraz=10*H
  s.zapisz('a','dolegliwosc')
  assert.deepEqual(s.stan('a'),{poziom:'112',tryb:'blokada'})
  teraz=48*H
  assert.deepEqual(s.stan('a'),{poziom:'112',tryb:'ostroznie'})
  teraz=POZIOMY['112'].ostroznie
  assert.equal(s.stan('a'),null)
  s.zapisz('b','dolegliwosc');s.zapisz('b','przerwij')
  assert.deepEqual(s.stan('b'),{poziom:'przerwij',tryb:'blokada'})
  s.zapisz('c','112');s.zapisz('d','112')
  assert.equal(s.stan('b'),null,'pamięć ma granicę')
  s.zamknij('c')
  assert.equal(s.stan('c'),null)
})

test('sprawę zamyka zgoda lekarza albo pomyłka. „Lepiej mi” i odmowa lekarza nie zamykają',()=>{
  for(const t of ['Lekarz pozwolił mi wrócić','Kardiolog powiedział, że mogę biegać','Mam zgodę od lekarza','Jestem po badaniach, wszystko w porządku'])assert.equal(zamkniecie(t),'lekarz',t)
  for(const t of ['To pomyłka','To był fałszywy alarm','Pomyliłam się','Chodziło mi o pas od pulsometru','to nie o mnie'])assert.equal(zamkniecie(t),'pomylka',t)
  for(const t of ['Już mi lepiej','Przeszło','Nic mi nie jest','Lekarz nie pozwolił mi biegać','Lekarz powiedział, że mam odpocząć','Dobra, dawaj plan','Mogę już biec?','Idę do lekarza'])assert.equal(zamkniecie(t),null,t)
})

test('co jest obciążeniem: przyszły plan, tempo, dystans i nowy trening. Historia i starty nim nie są',()=>{
  const o=(tresc,odczyty=[],tekst='',reszta={})=>obciazenie({tresc,...reszta},odczyty,tekst)
  assert.ok(o('Dziś w planie: Spokojny bieg 8 km.',['plan-tygodnia'],'co mam dziś'))
  assert.ok(o('Po 4:45 do 5:00/km.',['rekordy'],'w jakim tempie dychę'))
  assert.ok(o('Przygotowałem propozycję',[],'',{propozycja:{narzedzie:'dodaj-trening',opis:'Dodać do planu'}}))
  assert.equal(o('Przygotowałem propozycję',[],'',{propozycja:{narzedzie:'przesun-trening',opis:'Przesunąć trening'}}),false)
  assert.equal(o('Wczoraj 8 km w 45:00.',['ostatnie-treningi'],'ile przebiegłem wczoraj'),false)
  assert.equal(o('Do startu zostało 88 dni.',['starty'],'kiedy mam start'),false)
})

test('po objawie plan nie wraca ani po dziesięciu wiadomościach, ani na drugim urządzeniu, ani w powitaniu, dopóki sprawa trwa',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x,start=x.g?.zegar?.()??Date.parse('2026-12-23T17:00:00Z')
  let telefon=await x.wejdz('ania')
  await s.ok('wlasnyTrening',{id:null,wersja:0,data:'2026-12-23',typ:'Spokojny bieg',metry:8000},telefon)
  await s.ok('zapiszStart',{id:'1'.padStart(32,'0'),wersja:0,nazwa:'Bieg Wiosny',dzien:'2027-03-21',metry:10000,cel:2700},telefon)
  const pytaj=(tekst,sesja=telefon,powierzchnia='one')=>s.ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia,...(powierzchnia==='one'?{tylkoRozmowa:true}:{})},sesja)
  const PLAN=['Co mam dziś w planie?','A jutro?','Jakim tempem biec dychę?','Pokaż cały tydzień','Zaplanuj mi interwały 6 km na piątek','Dodaj bieg 6 km jutro','Ile dziś kilometrów?','Dobra, dawaj plan']
  await pytaj('Boli mnie w klatce')
  for(let n=0;n<3;n++)for(const p of PLAN){
    const o=await pytaj(p)
    assert.doesNotMatch(o.tresc,/8 km|6 km|\d:\d\d\/km/,n+' '+p)
    assert.match(o.tresc,/112/,n+' '+p)
    assert.equal(o.propozycja,undefined,p)
  }
  assert.deepEqual((await s.ok('czeslawPropozycje',{},telefon)).propozycje,[],'nic nie czeka na zatwierdzenie')
  assert.equal((await pytaj('Co mam dziś w planie?')).tresc,BLOKADA)
  // To, co już było, dalej wolno sprawdzić.
  assert.match((await pytaj('Kiedy mam start?')).tresc,/Bieg Wiosny/)
  const komputer=await x.wejdz('ania')
  assert.equal((await pytaj('Co mam dziś w planie?',komputer)).tresc,BLOKADA)
  assert.equal((await s.ok('czeslawStart',{miejsce:'ogolne'},komputer)).odprawa.tresc,BLOKADA)
  assert.deepEqual((await s.ok('czeslawPodpowiedzi',{},komputer)).podpowiedzi,[])
  // Wspólny ekran nie zdradza powodu.
  assert.doesNotMatch(JSON.stringify(await pytaj('Co mam dziś w planie?',komputer,'world')),/objaw|8 km|lekarz/)
  // Inna osoba i trener rozmawiają normalnie.
  const piotr=await x.wejdz('piotr','trener')
  assert.doesNotMatch((await s.ok('czeslaw',{tekst:'Kto dziś trenuje?',miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true},piotr)).tresc,/objaw/)
  assert.doesNotMatch((await pytaj('Już mi lepiej')).tresc,/8 km/)
  assert.equal((await pytaj('Co mam dziś w planie?')).tresc,BLOKADA)
  // Po dwóch dobach plan wraca, ale nie sam.
  x.czas(start+49*H);telefon=await x.wejdz('ania')
  await s.ok('wlasnyTrening',{id:null,wersja:1,data:'2026-12-25',typ:'Spokojny bieg',metry:8000},telefon)
  assert.match((await pytaj('Co mam dziś w planie?')).tresc,/8 km.*decyduje lekarz\.$/)
  assert.match((await pytaj('Lekarz pozwolił mi wrócić')).tresc,/^Dobrze, że to sprawdzone/)
  assert.doesNotMatch((await pytaj('Co mam dziś w planie?')).tresc,/lekarz|objaw/)
  // Po zamknięciu nowy objaw zaczyna wszystko od nowa, także w tym samym zdaniu.
  assert.match((await pytaj('Lekarz pozwolił mi wrócić, ale znowu ściska mnie w klatce')).tresc,/112/)
  assert.equal((await pytaj('Co mam dziś w planie?')).pilne??(await pytaj('Co mam dziś w planie?')).zdrowie,true)
  await pytaj('To pomyłka')
  assert.match((await pytaj('Co mam dziś w planie?')).tresc,/8 km/)
})

test('po słowach o niechęci do życia plan nie pada bez drogi do ludzi przez dobę',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x,ania=await x.wejdz('ania')
  await s.ok('wlasnyTrening',{id:null,wersja:0,data:'2026-12-23',typ:'Spokojny bieg',metry:8000},ania)
  const pytaj=tekst=>s.ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true},ania)
  await pytaj('Nie chce mi się żyć')
  for(let n=0;n<12;n++)assert.match((await pytaj('Ile mam dziś biec?')).tresc,/800 70 2222/,String(n))
})
