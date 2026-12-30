import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import * as T from './widok-trenera.mjs'
import {celTygodnia} from './widok-sezonu.mjs'
import {odpowiedzLokalna} from './czeslaw/lokalne.mjs'

// Reality Check XIV: trzy usterki trenera odtworzone przez Wicedyrektora na 4dea0ed2.
const BETA={srodowisko:{beta:'Zamknięta Beta'}},PON='2026-12-21',WT='2026-12-22',DZIS='2026-12-23',ZA_TYDZIEN='2026-12-28'
const CELE=[30000,33000,36000,27000]
const ID=n=>String(n).padStart(32,'0')
async function zaplecze(t){
  const x=await swiat(t,BETA)
  x.trener=()=>x.wejdz('piotr','trener')
  return x
}
const bloki=async x=>(await x.s.ok('blokiPlanu',{cel:'ania'},await x.trener())).bloki
const zapis=(b,o={})=>({cel:'ania',id:b.id,wersja:b.wersja,nazwa:b.nazwa,rodzaj:b.rodzaj,od:b.od,do:b.do,metryTygodnia:b.metryTygodnia,...o})
async function sezon(t){
  const x=await zaplecze(t)
  await x.s.ok('zapiszSezon',{cel:'ania',bloki:[{nazwa:'Baza',rodzaj:'Baza',od:ZA_TYDZIEN,do:'2027-01-24',cele:CELE}],zastap:[]},await x.trener())
  return x
}

test('XIV-01: zmiana nazwy i rodzaju bloku zostawia cele tygodni, także po ponowieniu i restarcie',async t=>{
  const x=await sezon(t),[b]=await bloki(x)
  assert.deepEqual(b.celeTygodni,CELE)
  const q=zapis(b,{nazwa:'Baza zimowa',rodzaj:'Budowa'})
  assert.deepEqual(await x.s.ok('zapiszBlok',q,await x.trener()),{wersja:2,ponowienie:false})
  assert.deepEqual((await bloki(x))[0].celeTygodni,CELE,'po zmianie nazwy')
  assert.deepEqual(await x.s.ok('zapiszBlok',q,await x.trener()),{wersja:2,ponowienie:true},'to samo żądanie po utraconej odpowiedzi')
  await x.restart()
  const [po]=await bloki(x)
  assert.deepEqual([po.nazwa,po.rodzaj,po.celeTygodni,po.metryTygodnia,po.celMetry],['Baza zimowa','Budowa',CELE,31500,126000],'po restarcie')
  assert.deepEqual([0,7,14,21].map(n=>celTygodnia([po],new Date(Date.parse(ZA_TYDZIEN)+n*86400000).toISOString().slice(0,10))),CELE,'ekran sezonu czyta te same cele')
  const {bloki:zawodnika}=await x.s.ok('blokiPlanu',{},await x.wejdz('ania'))
  assert.deepEqual(zawodnika[0].celeTygodni,CELE,'zawodnik widzi to samo')
  assert.equal(await x.st('zapiszBlok',{...q,nazwa:'Ze starego ekranu'},await x.trener()),409)
})

test('XIV-01: cały blok przesuwa się razem z celami, a inna liczba kilometrów albo długość to świadoma zmiana',async t=>{
  const x=await sezon(t)
  let [b]=await bloki(x)
  await x.s.ok('zapiszBlok',zapis(b,{od:'2027-01-04',do:'2027-01-31'}),await x.trener());[b]=await bloki(x)
  assert.deepEqual([b.od,b.celeTygodni],['2027-01-04',CELE])
  const krotszy=zapis(b,{do:'2027-01-24'})
  await x.s.ok('zapiszBlok',krotszy,await x.trener())
  assert.equal((await x.s.ok('zapiszBlok',krotszy,await x.trener())).ponowienie,true);[b]=await bloki(x)
  assert.deepEqual([b.celeTygodni,b.metryTygodnia],[undefined,31500],'cztery cele nie opisują trzech tygodni')
})

test('XIV-01: inna liczba kilometrów zastępuje cele tygodni jednym',async t=>{
  const x=await sezon(t),[b]=await bloki(x)
  await x.s.ok('zapiszBlok',zapis(b,{metryTygodnia:40000}),await x.trener())
  assert.deepEqual((await bloki(x)).map(v=>[v.celeTygodni,v.metryTygodnia]),[[undefined,40000]])
})

test('XIV-01: ekran uprzedza, zanim zastąpi różne cele jednym',()=>{
  const b={od:ZA_TYDZIEN,do:'2027-01-24',metryTygodnia:31500,celeTygodni:CELE}
  assert.equal(T.zmianaCelow(b,{od:b.od,do:b.do,metryTygodnia:31500}),false)
  assert.equal(T.zmianaCelow(b,{od:'2027-01-04',do:'2027-01-31',metryTygodnia:31500}),false)
  assert.equal(T.zmianaCelow(b,{od:b.od,do:'2027-01-31',metryTygodnia:31500}),true)
  assert.equal(T.zmianaCelow(b,{od:b.od,do:b.do,metryTygodnia:31000}),true)
  assert.equal(T.zmianaCelow({...b,celeTygodni:undefined},{od:b.od,do:b.do,metryTygodnia:1000}),false)
})

test('XIV-02: „bez planu” dotyczy wybranego tygodnia, a najbliższe siedem dni to osobny filtr',async t=>{
  const x=await zaplecze(t),{ok}=x.s,s=await x.trener()
  // Ania ma plan w tym tygodniu, dziś i później nic. Ela ma plan dopiero w następnym.
  await ok('zlecBieg',{cel:'ania',id:null,data:WT,typ:'Spokojny bieg',metry:8000,wersja:0},s)
  await ok('zlecBieg',{cel:'ela',id:null,data:'2026-12-29',typ:'Spokojny bieg',metry:8000,wersja:0},s)
  const kto=async(filtr,od)=>(await ok('panelTrenera',{filtr:[filtr],...(od?{od}:{})},s)).osoby.map(a=>a.id)
  assert.deepEqual(await kto('bez planu'),['ela'],'ten tydzień')
  assert.deepEqual(await kto('bez planu',ZA_TYDZIEN),['ania'],'następny tydzień')
  assert.deepEqual((await kto('bez planu','2027-01-11')).sort(),['ania','ela'],'tydzień bez niczyjego planu')
  assert.deepEqual(await kto('bez planu 7 dni'),['ania'])
  assert.deepEqual(await kto('bez planu 7 dni','2027-01-11'),['ania'],'najbliższe dni nie zależą od wybranego tygodnia')
  assert.deepEqual((await ok('panelTrenera',{filtr:['bez planu'],od:ZA_TYDZIEN},s)).osoby.map(a=>a.tydzien.plan.jednostek),[0],'karta mówi to samo co filtr')
})

test('XIV-02: własny trening zawodnika nie jest planem od trenera, a zaplanowany odpoczynek jest',async t=>{
  const x=await zaplecze(t),{ok}=x.s,s=await x.trener()
  await ok('zlecBieg',{cel:'ela',id:null,data:DZIS,typ:'Dzień wolny',metry:null,minuty:null,wersja:0},s)
  await ok('wlasnyTrening',{id:null,data:DZIS,typ:'Spokojny bieg',metry:5000,wersja:0},await x.wejdz('ania'))
  const p=await ok('panelTrenera',{filtr:['bez planu']},s)
  assert.deepEqual(p.osoby.map(a=>[a.id,a.tydzien.planTrenera,a.tydzien.plan.jednostek]),[['ania',false,1]])
})

test('XIV-03: po cofnięciu zgody na treningi przegląd mówi o braku zgody, a nie o braku planu',async t=>{
  const x=await zaplecze(t),{ok}=x.s
  await ok('zlecBieg',{cel:'ania',id:null,data:DZIS,typ:'Długi bieg',metry:16000,wersja:0},await x.trener())
  const pelny=await ok('porannyBrief',{},await x.trener())
  assert.deepEqual([pelny.planDzis.length,pelny.osob,pelny.pelnyWglad],[1,2,2])
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['treningi']})
  let s=await x.trener(),b=await ok('porannyBrief',{},s)
  assert.deepEqual([b.planDzis,b.osob,b.pelnyWglad,b.bezTreningow.map(a=>a.id)],[[],2,1,['ania']])
  assert.doesNotMatch(T.skrotBriefu(b),/^Dziś nikt nie ma treningu w planie/,'planu jednej osoby nie widać')
  assert.match(T.skrotBriefu(b),/bez pełnej zgody 1 osoba/)
  for(const tekst of Object.values(T.puste(b)))assert.match(tekst,/Bez pełnej zgody/)
  const p=await ok('panelTrenera',{filtr:['bez planu']},s)
  assert.deepEqual([p.osoby.map(a=>a.id),p.nieSprawdzono],[['ela'],1],'brak zgody to nie brak planu')
  x.g.cofnijZgody('ela',{org:'bm',odbiorca:'piotr',zakresy:['treningi']})
  s=await x.trener();b=await ok('porannyBrief',{},s)
  assert.equal(b.pelnyWglad,0)
  assert.match(T.skrotBriefu(b),/^Nie wiadomo, kto dziś trenuje/)
  for(const tekst of Object.values(T.puste(b)))assert.match(tekst,/^Nie wiadomo/)
})

test('XIV-03: rzeczywisty brak planu brzmi jak dotąd',async t=>{
  const x=await zaplecze(t),b=await x.s.ok('porannyBrief',{},await x.trener())
  assert.match(T.skrotBriefu(b),/^Dziś nikt nie ma treningu w planie · wczoraj bez treningów w planie/)
  assert.equal(T.puste(b).dzis,'Na dziś nie ma żadnego treningu.')
  assert.equal(T.puste({...b,osob:0,pelnyWglad:0}).dzis,'Nie masz jeszcze podopiecznych ze zgodą.')
})

test('XIV-03: Wiesław też odróżnia brak zgody od dnia wolnego',()=>{
  const k={'poranny-przeglad':{osob:2,bezWgladu:1,planDzis:[],planWczoraj:[],starty:[],uwaga:[]},zespol:{osoby:[{id:'ania',nazwa:'Ania',sygnaly:['brak zgody']},{id:'ela',nazwa:'Ela',sygnaly:[]}]}}
  const pytaj=t=>{const o=odpowiedzLokalna('trener',t,k);return o?.tresc??o}
  for(const t of ['Kto dziś trenuje?','Co było wczoraj?','Kto ma start?','Kto dziś odpoczywa?'])assert.match(String(pytaj(t)),/Bez pełnej zgody/,t)
  assert.doesNotMatch(String(pytaj('Kto dziś odpoczywa?')),/dziś: .*Ania/)
  k['poranny-przeglad'].bezWgladu=2
  k.zespol.osoby[1].sygnaly=['brak zgody']
  for(const t of ['Kto dziś trenuje?','Co było wczoraj?','Kto ma start?','Kto dziś odpoczywa?'])assert.match(String(pytaj(t)),/^Nie widzę teraz niczyjego planu/,t)
})

test('przegląd nie zdradza, że w Zespole jest zgłoszenie o zdrowiu',async t=>{
  const x=await zaplecze(t),{ok}=x.s
  await ok('zlecBieg',{cel:'ania',id:null,data:DZIS,typ:'Długi bieg',metry:16000,wersja:0},await x.trener())
  const przed=await ok('porannyBrief',{},await x.trener()),ania=await x.wejdz('ania')
  for(const n of [1,2,3])await ok('zapiszAktywnosc',{id:ID(n),wersja:0,rodzaj:'Rower',dzien:PON,minuty:60+n,metry:null},ania)
  const bezOceny=await ok('porannyBrief',{},await x.trener())
  for(const n of [1,2,3])await ok('ocenaTreningu',{dostawca:'aktywnosc',id:ID(n),feel:'bad',comment:'',wersja:0,dlaTrenera:true},ania)
  const s=await x.trener(),po=await ok('porannyBrief',{},s)
  assert.ok((await ok('panelTrenera',{},s)).osoby.find(a=>a.id==='ania').sygnaly.some(v=>v.rodzaj==='kilka ciężkich treningów'),'kontrola dodatnia: Zespół zna sygnał')
  const bezCzekania=b=>({...b,uwaga:b.uwaga.map(a=>({...a,sygnaly:a.sygnaly.filter(v=>v.rodzaj!=='czeka na odpowiedź')})).filter(a=>a.sygnaly.length)})
  assert.deepEqual(bezCzekania(po),bezCzekania(bezOceny))
  assert.equal(T.zakresPrzegladu(po),T.zakresPrzegladu(przed),'zdanie o zakresie jest zawsze takie samo')
})
