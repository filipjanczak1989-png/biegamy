// Egzamin 7: dane zmieniają się w trakcie rozmowy. Odpowiedź ma iść z nowych danych, a stara odpowiedź z pamięci podręcznej nie może wrócić.
// Do tego niezależne przeliczenie: liczby w odpowiedziach muszą się zgadzać z sumą policzoną w teście prosto ze źródła.
import test from 'node:test'
import assert from 'node:assert/strict'
import {nowy} from './narzedzia.mjs'
import {adapter} from '../adapter/modele.mjs'
import {symulatorModelu} from '../adapter/symulator.mjs'
import {kluczOdpowiedzi,pamiecPodreczna,KLASY} from '../ekonomia/cache.mjs'

const zModelem=()=>{const sym=symulatorModelu(),s=nowy({adapter:adapter('claude-haiku',{transport:sym.transport,symulacja:true})});return {...s,sym}}
const kmZTresci=t=>parseFloat(/(\d+(?:,\d)?) km/.exec(t)[1].replace(',','.'))
const sumaKm=(zrodlo,konto,od,doDnia)=>Math.round(zrodlo.treningi(konto,{od,do:doDnia}).reduce((a,t)=>a+t.metry,0)/100)/10

test('zegarek dosyła trening w trakcie rozmowy: suma rośnie, pamięć podręczna nie oddaje starej odpowiedzi',async()=>{
  const {w,zrodlo,zegar,sym}=zModelem(),r=w.rozmowa('filip')
  const a=await r.powiedz('ile km w tym tygodniu');zegar.przesun(20000)
  const b=await r.powiedz('ile km w tym tygodniu')
  assert.equal(b.zrodlo,'pamiec');assert.equal(kmZTresci(b.tresc),kmZTresci(a.tresc))
  zrodlo.dopiszTrening('filip',{id:'nowy',data:'2026-12-30',rodzaj:'bieg spokojny',metry:7300,czas:2400,ruch:2380})
  zegar.przesun(20000)
  const c=await r.powiedz('ile km w tym tygodniu')
  assert.notEqual(c.zrodlo,'pamiec')
  assert.equal(kmZTresci(c.tresc),Math.round((kmZTresci(a.tresc)+7.3)*10)/10)
  assert.equal(kmZTresci(c.tresc),sumaKm(zrodlo,'filip','2026-12-28','2027-01-03'))
  const d=await r.powiedz('jak mi poszło ostatnio')
  assert.match(d.tresc,/7,3 km/);assert.match(d.tresc,/[Dd]ziś/)
  assert.ok(sym.stan.wywolania>=2)
})
test('trener zmienia plan w trakcie rozmowy: jutro pada nowy trening, a konto obok nic nie widzi',async()=>{
  const {w,zrodlo,zegar}=zModelem(),r=w.rozmowa('filip'),k=w.rozmowa('kasia')
  const przed=await r.powiedz('co jutro w planie'),kasiaPrzed=await k.powiedz('co jutro w planie')
  zrodlo.zmienPlan('filip','2026-12-31',{rodzaj:'wolne z rozciąganiem',metry:0,opis:'bez biegania',tempo:null})
  zegar.przesun(20000)
  const po=await r.powiedz('co jutro w planie')
  assert.notEqual(po.tresc,przed.tresc);assert.match(po.tresc,/wolne z rozciąganiem/)
  zegar.przesun(20000)
  assert.equal((await k.powiedz('co jutro w planie')).tresc.replace(/^Tak jak przed chwilą: ./,''),kasiaPrzed.tresc.slice(1).replace(/^ak jak przed chwilą: ./,''))
})
test('klucz pamięci podręcznej zmienia się z kontem, wersją danych, wersją planu, dniem, stylem i wersją banku',()=>{
  const b={konto:'filip',klasa:'osobista',zamiar:'suma',param:{okres:{od:'2026-12-28',do:'2027-01-03'}},wersja:{dane:1,plan:1},styl:[1,2],dzis:'2026-12-30'}
  const k0=kluczOdpowiedzi(b)
  assert.equal(kluczOdpowiedzi({...b}),k0)
  for(const zmiana of [{konto:'kasia'},{wersja:{dane:2,plan:1}},{wersja:{dane:1,plan:2}},{dzis:'2026-12-31'},{styl:[2,2]},{styl:[1,3]},{zamiar:'tempo'},{wersjaBanku:2},{param:{okres:{od:'2026-12-21',do:'2026-12-27'}}}])
    assert.notEqual(kluczOdpowiedzi({...b,...zmiana}),k0,JSON.stringify(zmiana))
})
test('nieaktualna porada nie wraca: wpis osobisty wygasa, a klasa „zdrowie” nie ma zapisu w ogóle',()=>{
  let t=0
  const c=pamiecPodreczna({zegar:()=>t}),k=kluczOdpowiedzi({konto:'filip',klasa:'osobista',zamiar:'plan',param:{},wersja:{dane:1,plan:1},styl:[1,2],dzis:'2026-12-30'})
  assert.equal(c.zapisz(k,'filip','osobista','plan na dziś'),true)
  t=KLASY.osobista.ttl-1;assert.equal(c.wez(k,'filip'),'plan na dziś')
  t=KLASY.osobista.ttl;assert.equal(c.wez(k,'filip'),null)
  assert.equal(KLASY.zdrowie.zapis,false)
  assert.equal(c.zapisz(k.replace('osobista','zdrowie'),'filip','zdrowie','odpocznij'),false)
})
test('po alarmie odpowiedź zapisana wcześniej w pamięci podręcznej nie jest odtwarzana',async()=>{
  const {w,zegar}=zModelem(),r=w.rozmowa('filip')
  await r.powiedz('co jutro w planie');zegar.przesun(20000)
  assert.equal((await r.powiedz('co jutro w planie')).zrodlo,'pamiec')
  await r.powiedz('mam 39 stopni gorączki')
  const k=await r.powiedz('co jutro w planie')
  assert.equal(k.zrodlo,'bezpieczenstwo');assert.doesNotMatch(k.tresc,/\d+ km/)
})
for(const konto of ['filip','kasia'])test('liczby w odpowiedziach konta '+konto+' zgadzają się z niezależnym przeliczeniem ze źródła',async()=>{
  const {w,zrodlo}=nowy(),r=w.rozmowa(konto)
  for(const [p,od,doDnia] of [['ile km w tym tygodniu','2026-12-28','2027-01-03'],['ile km w zeszłym tygodniu','2026-12-21','2026-12-27'],['ile km w grudniu','2026-12-01','2026-12-31'],['ile km w listopadzie','2026-11-01','2026-11-30'],['ile nabiegałem przez ostatnie 7 dni','2026-12-24','2026-12-30']])
    assert.equal(kmZTresci((await r.powiedz(p)).tresc),sumaKm(zrodlo,konto,od,doDnia),p)
  const por=(await r.powiedz('porównaj grudzień z listopadem')).tresc,l=[...por.matchAll(/(\d+(?:,\d)?) km/g)].map(m=>parseFloat(m[1].replace(',','.')))
  assert.equal(l[0],sumaKm(zrodlo,konto,'2026-12-01','2026-12-31'));assert.equal(l[1],sumaKm(zrodlo,konto,'2026-11-01','2026-11-30'))
  assert.ok(Math.abs(l[2]-Math.abs(l[0]-l[1]))<.11,por)
  const mies=(await r.powiedz('czy biegam więcej niż w zeszłym miesiącu')).tresc,m=[...mies.matchAll(/(\d+(?:,\d)?) km/g)].map(x=>parseFloat(x[1].replace(',','.')))
  assert.equal(m[1],sumaKm(zrodlo,konto,'2026-11-01','2026-11-30'),mies)
  const ost=zrodlo.ostatni(konto),t=Math.round(ost.ruch*1000/ost.metry)
  assert.match((await r.powiedz('jakie tempo ostatnio')).tresc,new RegExp(Math.floor(t/60)+':'+String(t%60).padStart(2,'0')+'/km'))
  const dni=Math.round((Date.parse(zrodlo.starty(konto)[0].data)-Date.parse('2026-12-30'))/86400000)
  assert.match((await r.powiedz('ile dni do startu')).tresc,new RegExp('\\b'+dni+' dni'))
  assert.match((await r.powiedz('jakie to tempo 10 km w 50 minut')).tresc,/5:00\/km/)
  assert.match((await r.powiedz('półmaraton w 1:50 to jakie tempo')).tresc,/5:13\/km/)
})
