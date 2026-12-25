// Pierwsze nadanie zakresu zdrowotnego obejmuje nowe dane (convergence/CYKL-ZGODY.md). Trzy styki tej zasady: cele żywieniowe,
// ocena przy biegu z planu i ocena serii mobilności. Dane syntetyczne, prawdziwy serwer HTTP.
import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,utc} from './convergence/swiat-fit.mjs'

const DOBA=86400000,MINUTA=60000,START=utc('2026-12-21T07:00:00Z')
const dzien=(ms=Date.now())=>new Date(ms).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
const beta=t=>swiat(t,{srodowisko:{beta:'Zamknięta Beta'},zakresy:['plan','treningi']})
const zgoda=(x,typ,zakres)=>x.g[typ==='cofnij'?'cofnijZgody':'udzielZgody']('ania',{org:'bm',odbiorca:'piotr',zakresy:[zakres],...(typ==='cofnij'?{}:{tekst:'proba-zgody'})})

test('żywienie: cele kaloryczne i makro z dni sprzed zgody nie wychodzą do trenera, a cel obowiązujący od dnia zgody tak',async t=>{
  const x=await beta(t),dawniej=dzien()
  const ania=async(typ,q)=>x.s.ok(typ,q,await x.wejdz('ania'))
  await ania('kuchnia',{data:dawniej,wersja:0,celKcal:1234})
  await ania('kuchnia',{data:dawniej,wersja:1,celMakro:[91,82,173]})
  await ania('wpisPosilku',{data:dawniej,klucz:'1'.repeat(32),wersja:null,pora:0,nazwa:'Dawny posiłek',kcal:500,etykieta:null,mikro:null})
  x.czas(Date.now()+2*DOBA)
  const dzis=dzien()
  zgoda(x,'udziel','zywienie')
  await ania('kuchnia',{data:dzis,wersja:2,celKcal:2345})
  const dieta=async data=>x.s.ok('zywienie',{cel:'ania',data},await x.wejdz('piotr','trener'))
  const dawny=await dieta(dawniej),dzisiaj=await dieta(dzis)
  assert.deepEqual([dawny.cel,dawny.widoczneOd.dzien],[{kcal:null,makro:null},dzis],'dzień sprzed zgody')
  assert.doesNotMatch(JSON.stringify([dawny.dzien,dawny.tydzien]),/1234|173|Dawny posiłek/)
  assert.deepEqual([dzisiaj.cel,dzisiaj.tydzien.dni.map(d=>d.cel)],[{kcal:2345,makro:[91,82,173]},[null,null,null,null,null,null,2345]],'tydzień do dnia zgody')
  assert.deepEqual([dzisiaj.tydzien.energia.puste,dzisiaj.tydzien.energia.ile],[0,0],'dzień zgody trener zna częściowo, więc nie wchodzi do porównania z celem')
  // Zawodniczka ma u siebie wszystko.
  assert.equal((await ania('zywienie',{data:dawniej})).cel.kcal,1234)
})

test('odczucia przy biegu z planu: zawodnik wie, że trener nie widzi oceny sprzed zgody, i pokazuje ją ponownym zapisem',async t=>{
  const x=await beta(t)
  const ania=async(typ,q)=>x.s.ok(typ,q,await x.wejdz('ania')),bieg=()=>ania('pomiary',{plan:1})
  const trener=async()=>(await x.s.ok('pomiary',{cel:'ania',plan:1},await x.wejdz('piotr','trener')))
  await x.bieg('ania',await x.wejdz('ania'),START)
  const wpis={plan:1,nr:13,feel:'good',comment:'Lekko do końca',dlaTrenera:true}
  await ania('ocenaBiegu',{...wpis,wersja:0})
  x.czas(Date.now()+MINUTA)
  zgoda(x,'udziel','odczucia')
  assert.deepEqual([(await trener()).nr,(await trener()).ocena],[13,{feel:null,comment:''}],'okrążenia tak, dawna ocena nie')
  assert.deepEqual((await bieg()).ocena,{feel:'good',comment:'Lekko do końca',wersja:1,dlaTrenera:true,zakryta:true},'ekran zawodnika przemilcza, że trener oceny nie widzi')
  x.czas(Date.now()+MINUTA)
  await ania('ocenaBiegu',{...wpis,wersja:1})
  assert.deepEqual([(await trener()).ocena,(await bieg()).ocena],[{feel:'good',comment:'Lekko do końca'},{feel:'good',comment:'Lekko do końca',wersja:2,dlaTrenera:true}])
  // Same okrążenia, bez oceny, niczego nie ukrywają.
  await x.bieg('ania',await x.wejdz('ania'),START+DOBA,{wersja:1,plan:2})
  await ania('ocenaBiegu',{plan:2,nr:13,wersja:0,feel:null,comment:'',dlaTrenera:true})
  x.czas(Date.now()+MINUTA)
  for(const typ of ['cofnij','udziel'])zgoda(x,typ,'odczucia')
  assert.deepEqual([(await ania('pomiary',{plan:2})).ocena,(await bieg()).ocena.zakryta],[{feel:null,comment:'',wersja:1,dlaTrenera:true},true])
})

test('odczucia przy serii mobilności: ocena sprzed nadania zakresu zostaje zakryta, ponowny zapis ją pokazuje, a cofnięcie i ponowne nadanie znowu zakrywa',async t=>{
  const x=await beta(t),trener=async(typ,q)=>x.s.ok(typ,q,await x.wejdz('piotr','trener')),ania=async(typ,q)=>x.s.ok(typ,q,await x.wejdz('ania'))
  await trener('zlecBieg',{cel:'ania',id:null,data:'2026-12-23',typ:'Mobilność',metry:null,minuty:15,wersja:0})
  const {tydzien,wersja}=await ania('seria',{}),sesja=await x.wejdz('ania')
  for(let i=0;i<16;i++)await x.s.ok('krok',{tydzien,dzien:2,plan:wersja,wersja:i},sesja)
  await ania('zapisSerii',{tydzien,dzien:2,wersja})
  const {nr}=(await ania('historiaSerii',{})).wyniki[0],wpis={nr,feel:'bad',comment:'Sztywne biodra',dlaTrenera:true}
  const widzi=async()=>[(await trener('historiaSerii',{cel:'ania'})).wyniki[0].ocena?.comment??null,(await ania('historiaSerii',{})).wyniki[0].ocena.dlaTrenera]
  await ania('ocenaSerii',{...wpis,wersja:0})
  x.czas(Date.now()+MINUTA)
  zgoda(x,'udziel','odczucia')
  assert.deepEqual(await widzi(),[null,false],'pierwsze nadanie')
  x.czas(Date.now()+MINUTA)
  await ania('ocenaSerii',{...wpis,wersja:1})
  assert.deepEqual(await widzi(),['Sztywne biodra',true],'ponowny zapis')
  x.czas(Date.now()+MINUTA)
  for(const typ of ['cofnij','udziel'])zgoda(x,typ,'odczucia')
  assert.deepEqual(await widzi(),[null,false],'ponowne nadanie')
})
