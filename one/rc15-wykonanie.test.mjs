// RC XV: trening zrobiony częściowo, wykonanie dopisane po czasie, dni niedostępności w kalendarzu grupy i trening sprzed ponownej zgody (RC15-02 do 05).
import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {skrotBriefu} from './widok-trenera.mjs'

const BETA={srodowisko:{beta:'Zamknięta Beta'}},PON='2026-12-21',WT='2026-12-22',DZIS='2026-12-23',CZW='2026-12-24'
const ID=n=>String(n).padStart(32,'0'),osoba=(w,id)=>w.osoby.find(a=>a.id===id),rodzaje=a=>a.sygnaly.map(s=>s.rodzaj)
const bieg=async(x,dzien,metry,czas)=>{
  const s=await x.wejdz('ania'),{wersja}=await x.dziennik(s)
  return x.s.ok('zapiszReczny',{utc:utc(dzien+'T07:00:00Z'),metry,czas,wersja,potwierdzam:true},s)
}
const plan=async(x,l)=>{const s=await x.wejdz('piotr','trener');let w=0;for(const [data,metry] of l)await x.s.ok('zlecBieg',{cel:'ania',id:null,data,typ:'Spokojny bieg',metry,wersja:w++},s);return s}

test('RC15-02: 5 z 8 km to trening zrobiony częściowo. Mówi to brief, panel i realizacja okresu',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s
  await plan(x,[[PON,8000],[WT,8000]])
  await bieg(x,PON,8000,2700)
  await bieg(x,WT,5000,1700)
  const s=await x.wejdz('piotr','trener'),b=await ok('porannyBrief',{},s),a=osoba(await ok('panelTrenera',{},s),'ania')
  assert.deepEqual(b.planWczoraj.map(v=>[v.stan,v.czesciowo,v.wykonano.metry]),[['wykonany',true,5000]])
  assert.match(skrotBriefu(b),/wczoraj wykonane 1 z 1, w tym częściowo 1/)
  assert.deepEqual([a.tydzien.plan.wykonane,a.tydzien.plan.czesciowe],[2,1])
  assert.equal(a.tydzien.udzial,1.625,'osiem z ośmiu i pięć z ośmiu')
  assert.equal(a.realizacja,81,'nie 100: jedna jednostka cała, druga w 62,5%')
})

test('RC15-03: krótszy trening dopisany dwa dni później stoi w panelu z dniem treningu i dniem zapisu, a potem znika',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s
  await plan(x,[[PON,10000],[WT,8000]])
  await bieg(x,WT,8000,2700)
  const panel=async()=>osoba(await ok('panelTrenera',{},await x.wejdz('piotr','trener')),'ania')
  assert.ok(!rodzaje(await panel()).includes('późny zapis inny niż plan'))
  await bieg(x,PON,6000,2100)
  const a=await panel(),z=a.sygnaly.find(s=>s.rodzaj==='późny zapis inny niż plan')
  assert.deepEqual(z,{rodzaj:'późny zapis inny niż plan',waga:2,ile:1,procent:60,typ:'Spokojny bieg',od:PON,zapisany:DZIS})
  assert.ok(!rodzaje(a).includes('wykonanie inne niż plan'),'to nie jest wczorajszy trening')
  x.czas(utc('2026-12-24T10:00:00Z'))
  assert.ok(rodzaje(await panel()).includes('późny zapis inny niż plan'),'następnego dnia nadal')
  x.czas(utc('2027-01-02T10:00:00Z'))
  assert.ok(!rodzaje(await panel()).includes('późny zapis inny niż plan'),'po tygodniu nie wraca')
})

test('RC15-03: wczorajszy trening wpisany dziś jest zwykłym wykonaniem, a nie zapisem po czasie',async t=>{
  const x=await swiat(t,BETA)
  await plan(x,[[WT,10000]])
  await bieg(x,WT,6000,2100)
  const r=rodzaje(osoba(await x.s.ok('panelTrenera',{},await x.wejdz('piotr','trener')),'ania'))
  assert.deepEqual([r.includes('wykonanie inne niż plan'),r.includes('późny zapis inny niż plan')],[true,false])
  // Trener widział go nazajutrz jako wczorajszy, więc dzień później nie wraca pod inną nazwą.
  x.czas(utc('2026-12-24T10:00:00Z'))
  assert.ok(!rodzaje(osoba(await x.s.ok('panelTrenera',{},await x.wejdz('piotr','trener')),'ania')).includes('późny zapis inny niż plan'))
})

test('RC15-05: kalendarz grupy i brief ostrzegają o planie w dniu niedostępności, bez nazwy, i tylko ze zgodą na plan',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s
  await plan(x,[[DZIS,8000],[CZW,8000]])
  await ok('zapiszTeczke',{rodzaj:'przerwa',id:ID(1),wersja:0,dane:{rodzaj:'Niedostępność',od:DZIS,do:DZIS,nazwa:'KANAREK'}},await x.wejdz('ania'))
  let s=await x.wejdz('piotr','trener'),k=await ok('kalendarzZespolu',{od:PON,dni:7},s),b=await ok('porannyBrief',{},s)
  assert.deepEqual(osoba(k,'ania').przerwy,[{od:DZIS,do:DZIS,rodzaj:'Niedostępność'}])
  assert.deepEqual(osoba(k,'ela').przerwy,[])
  assert.deepEqual(b.planDzis.map(v=>v.przerwa),[true])
  assert.doesNotMatch(JSON.stringify([k,b]),/KANAREK/)
  // Odwołana niedostępność znika od razu, mimo pamięci panelu.
  await ok('zapiszTeczke',{rodzaj:'przerwa',id:ID(1),wersja:1,dane:null},await x.wejdz('ania'))
  s=await x.wejdz('piotr','trener')
  assert.deepEqual([osoba(await ok('kalendarzZespolu',{od:PON,dni:7},s),'ania').przerwy,(await ok('porannyBrief',{},s)).planDzis[0].przerwa],[[],undefined])
  await ok('zapiszTeczke',{rodzaj:'przerwa',id:ID(2),wersja:0,dane:{rodzaj:'Wyjazd',od:DZIS,do:CZW,nazwa:''}},await x.wejdz('ania'))
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan']})
  assert.doesNotMatch(JSON.stringify(await ok('kalendarzZespolu',{od:PON,dni:7},await x.wejdz('piotr','trener'))),/Wyjazd/)
})

test('RC15-04: zawodnik widzi przy wpisie, że trener go nie dostał albo że dostał trening sprzed obecnej zgody. Trener tych oznaczeń nie dostaje',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s,q={org:'bm',odbiorca:'piotr',zakresy:['treningi']}
  await bieg(x,PON,8000,2700)
  const wpisy=async()=>(await ok('treningi',{},await x.wejdz('ania'))).wpisy.map(w=>[w.dzien,w.tylkoMoj??false,w.sprzedZgody??false])
  assert.deepEqual(await wpisy(),[[PON,false,true]],'bieg jest z poniedziałku, a pierwsza zgoda z późniejszego dnia (XXIV-01)')
  x.g.cofnijZgody('ania',q)
  x.czas(Date.now()+60000)
  x.g.udzielZgody('ania',{...q,tekst:'proba-zgody'})
  x.czas(Date.now()+60000)
  await bieg(x,WT,5000,1700)
  assert.deepEqual(await wpisy(),[[WT,false,true],[PON,true,false]])
  const u=await ok('treningi',{cel:'ania'},await x.wejdz('piotr','trener'))
  assert.deepEqual(u.wpisy.map(w=>w.dzien),[WT])
  assert.doesNotMatch(JSON.stringify(u),/tylkoMoj|sprzedZgody/)
})

test('XIX-02: próg 70% i 130% liczy się z metrów, a nie z zaokrąglonego procentu',async t=>{
  const {procent}=await import('./wykonanie.mjs')
  for(const [m,czesc,nadmiar] of [[5600,true,false],[5601,false,false],[5603,false,false],[10396,false,false],[10399,false,false],[10400,false,true]]){
    const p=procent(m,8000)
    assert.deepEqual([p<=70,p>=130],[czesc,nadmiar],m+' → '+p)
  }
  assert.deepEqual([procent(5000,8000),procent(8051,8000),procent(null,8000),procent(5,0),procent(9996,10000)],[62.5,100.6,null,null,99.96])
  const x=await swiat(t,BETA)
  await plan(x,[[WT,8000]])
  await bieg(x,WT,5603,1800)
  const b=await x.s.ok('porannyBrief',{},await x.wejdz('piotr','trener'))
  assert.equal(b.planWczoraj[0].czesciowo,undefined)
})
