import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {pytanieOOkres,znajdzOkres} from './czeslaw/okresy.mjs'
import {plaski,przesun} from './czeslaw/lokalne.mjs'

// Reality Check VI, 29.12.2026: pytanie o okres ma dostać dokładnie ten okres. Kryteria dla kolejnych odbiorów: koordynacja/RC4.md.
const DZIS='2026-12-30'
// Rozkład kilometrów z badania Wicedyrektora, biegi zmyślone: tydzień 29,787, poprzedni 58,289, ostatnie siedem dni 60,410, grudzień 209,994.
const BIEGI=[['2026-12-02',10000],['2026-12-05',14000],['2026-12-06',9918],['2026-12-09',12000],['2026-12-12',20000],['2026-12-13',10000],['2026-12-16',12000],['2026-12-19',24000],['2026-12-20',10000],
  ['2026-12-21',7666],['2026-12-23',20000],['2026-12-24',8000],['2026-12-26',12623],['2026-12-27',10000],['2026-12-28',9787],['2026-12-29',10000],['2026-12-30',10000]]
const suma=(od,doDnia)=>BIEGI.filter(([d])=>d>=od&&d<=doDnia).reduce((a,[,m])=>a+m,0),kmy=m=>(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:2})+' km'
async function rozmowa(t,teraz=DZIS){
  const x=await swiat(t,{teraz:Date.parse(teraz+'T15:00:00Z'),srodowisko:{beta:'Zamknięta Beta'}}),z=await x.wejdz('ania')
  let wersja=0
  for(const [d,m] of BIEGI)await x.s.ok('zapiszReczny',{utc:utc(d+'T07:00:00Z'),metry:m,czas:Math.round(m*.33),wersja:wersja++,potwierdzam:true},z)
  return {x,z,pytaj:async tekst=>(await x.s.ok('czeslaw',{tekst,miejsce:'ogolne'},z)).tresc}
}
test('liczby z Reality Check VI: siedem dni, daty, zeszły tydzień i dopytania',async t=>{
  const {pytaj}=await rozmowa(t)
  assert.deepEqual([suma('2026-12-28',DZIS),suma('2026-12-21','2026-12-27'),suma('2026-12-24',DZIS),suma('2026-12-01',DZIS)],[29787,58289,60410,209994],'dane próby')
  for(const [pytanie,wzor] of [
    ['Ile przebiegłem w ostatnich 7 dniach?',/od 24 do 30 grudnia: 60,41 km, 6 biegów/],
    ['ostatnie siedem dni z dzisiejszym',/od 24 do 30 grudnia: 60,41 km, 6 biegów/],
    ['Ile km od 24 do 30 grudnia?',/^Od 24 do 30 grudnia: 60,41 km/],
    ['24.12-30.12 ile kilometrów',/^Od 24 do 30 grudnia: 60,41 km/],
    ['Podsumuj ostatni tydzień',/^Zeszły tydzień, od 21 do 27 grudnia: 5 biegów, razem 58,29 km/],
    ['a tydzień wcześniej?',/^Dwa tygodnie temu, od 14 do 20 grudnia: 3 biegi, razem 46 km/],
    ['a najdłuższy?',/24 km w sobotę/],
    ['Ile przebiegłem w tym tygodniu?',/29,8 km/],
    ['a w zeszłym?',/^Zeszły tydzień, od 21 do 27 grudnia: 58,29 km/],
    ['Porównaj ten tydzień z zeszłym',/29,79 km \(3 biegi\).*58,29 km \(5 biegów\).*28,5 km mniej/],
    ['przebiegłem w zeszłym tygodniu więcej niż w tym?',/28,5 km więcej/],
    ['ile godzin biegałem w ostatnich dwóch tygodniach',/^Ostatnie dwa tygodnie, od 17 do 30 grudnia/],
    ['Ile kilometrów w grudniu?',/\b210 km|209,99 km/]
  ])assert.match(await pytaj(pytanie),wzor,pytanie)
})
test('w styczniu Wiesław pamięta zeszły rok (RC6-03)',async t=>{
  const {pytaj}=await rozmowa(t,'2027-01-03')
  const rok=await pytaj('Jak wygląda mój rok?')
  assert.match(rok,/W całym 2026 roku: 17 biegów, 210 km/);assert.doesNotMatch(rok,/Nie mam biegów z poprzedniego roku/)
  assert.match(await pytaj('Ile przebiegłem w zeszłym roku?'),/^Rok 2026: 209,99 km/)
  assert.match(await pytaj('ostatnie 7 dni'),/^Ostatnie siedem dni, od 28 grudnia 2026 do 3 stycznia: 29,79 km, 3 biegi/)
})
test('w styczniu, już po pierwszym biegu nowego roku, cały zeszły rok nadal jest w odpowiedzi',async t=>{
  const {x,z,pytaj}=await rozmowa(t,'2027-01-03')
  await x.s.ok('zapiszReczny',{utc:utc('2027-01-02T07:00:00Z'),metry:5000,czas:1500,wersja:BIEGI.length,potwierdzam:true},z)
  const rok=await pytaj('Jak wygląda mój rok?')
  assert.match(rok,/Rok 2027: 1 bieg, 5 km/);assert.match(rok,/W całym 2026 roku: 17 biegów, 210 km/);assert.doesNotMatch(rok,/Nie mam biegów z poprzedniego roku/)
})
test('co nie jest pytaniem o miniony okres, zostaje przy swoich regułach',()=>{
  for(const p of ['Co mam w planie na ten tydzień?','Ile kilometrów zostało mi w tym tygodniu?','Jak spałem w ostatnim tygodniu?','Bieg od 5 do 10 km','Dlaczego w zeszłym tygodniu biegałem wolniej?','Boli mnie kolano od poniedziałku',
    'Jaki mam plan od 5 do 10 stycznia?','Czy w ostatnim tygodniu było za dużo?','przesuń trening na przyszły tydzień','Ile brakuje mi do 60 km w tym tygodniu?','nie biegałem od tygodnia','Jakie miałem tętno w zeszłym tygodniu?'])
    assert.equal(pytanieOOkres(p,DZIS),null,p)
  // Rozmowa o okresie nie porywa zdań o czymś innym.
  const przed={od:'2026-12-21',do:'2026-12-27',typ:'tydzien',ile:1,miara:'km'}
  for(const p of ['dzięki','kawał drogi','ok','a jutro?','a co mam jutro?','boli mnie łydka','miesiac ile','Ile kilometrów jutro?','ile w sobotę?','a dzisiaj?'])assert.equal(pytanieOOkres(p,DZIS,przed),null,p)
})
test('kilka tysięcy zdań złożonych z części: okres liczony niezależnie, dla każdego dnia tygodnia i przełomu roku',()=>{
  const pon=d=>przesun(d,-(new Date(d+'T12:00:00Z').getUTCDay()+6)%7),ost=d=>new Date(Date.UTC(+d.slice(0,4),+d.slice(5,7),0)).toISOString().slice(0,10)
  const OKRESY=[
    [['w ostatnich 7 dniach','przez ostatnie siedem dni','w ciągu ostatnich siedmiu dni','przez 7 ostatnich dni','ostatnie 7 dni'],d=>[przesun(d,-6),d]],
    [['w ostatnich 10 dniach','przez ostatnie dziesięć dni'],d=>[przesun(d,-9),d]],
    [['w ostatnich dwóch tygodniach','przez ostatnie 2 tygodnie','w ciagu ostatnich 14 dni'],d=>[przesun(d,-13),d]],
    [['w zeszłym tygodniu','w ostatnim tygodniu','w poprzednim tygodniu','w ubiegłym tygodniu','w minionym tygodniu','w ostatnim pełnym tygodniu'],d=>[przesun(pon(d),-7),przesun(pon(d),-1)]],
    [['w przedostatnim tygodniu','dwa tygodnie temu'],d=>[przesun(pon(d),-14),przesun(pon(d),-8)]],
    [['w tym tygodniu','od początku tygodnia','w bieżącym tygodniu'],d=>[pon(d),d]],
    [['w tym miesiącu','od początku miesiąca'],d=>[d.slice(0,8)+'01',d]],
    [['w zeszłym miesiącu','w poprzednim miesiącu','w ubiegłym miesiącu'],d=>{const k=przesun(d.slice(0,8)+'01',-1);return [k.slice(0,8)+'01',k]}],
    [['w zeszłym roku','w ubiegłym roku'],d=>[+d.slice(0,4)-1+'-01-01',+d.slice(0,4)-1+'-12-31']],
    [['w tym roku','od początku roku'],d=>[d.slice(0,4)+'-01-01',d]],
    [['od 3 do 9 listopada','3-9 listopada','od 3.11 do 9.11','między 3 a 9 listopada','od 3 listopada do 9 listopada','3.11-9.11'],d=>{const r=d>='2027-11-09'?'2027':'2026';return [r+'-11-03',r+'-11-09']}],
    [['od 28 października do 3 listopada','od 28.10 do 3.11'],d=>{const r=d>='2027-11-03'?'2027':'2026';return [r+'-10-28',r+'-11-03']}]
  ]
  const PYTANIA=['ile przebiegłem X','ile kilometrów zrobiłam X','X ile km','podsumuj mi bieganie X','a powiedz ile nabiegałem X','ile mam km X','jaki kilometraż X','ile wybiegałam X?','Wiesław, ile kilometrów X','no to ile przebiegłam X','hej ile wyszło kilometrów X','ile razy biegałam X']
  let ile=0
  for(const dzis of ['2026-12-28','2026-12-30','2027-01-01','2027-01-03','2027-02-28','2027-03-31','2027-11-15'])for(const [nazwy,granice] of OKRESY)for(const n of nazwy)for(const p of PYTANIA){
    const tekst=p.replace('X',n),w=pytanieOOkres(tekst,dzis),[od,doDnia]=granice(dzis)
    assert.deepEqual([w?.od,w?.do],[od,doDnia],dzis+': '+tekst)
    ile++
  }
  assert.ok(ile>3000,ile)
  assert.equal(znajdzOkres(plaski('przebiegłem 5 do 10 km'),DZIS),null)
  assert.ok(ost('2026-12-30'))
})
