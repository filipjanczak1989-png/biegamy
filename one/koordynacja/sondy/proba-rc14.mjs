// Reality Check XIV: co widzi trener, przed poprawką i po niej. Dane zmyślone, serwer w katalogu tymczasowym.
//   node --test one/koordynacja/sondy/proba-rc14.mjs <katalog z one/>
import test from 'node:test'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const wez=p=>import(pathToFileURL(resolve(process.env.BM_DRZEWO??'.','one',p)).href)
const {swiat}=await wez('convergence/swiat-fit.mjs'),{skrotBriefu}=await wez('widok-trenera.mjs')
const BETA={srodowisko:{beta:'Zamknięta Beta'}},km=l=>l?l.map(m=>m/1000).join(' / '):'brak'
test('XIV-01',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s,s=await x.wejdz('piotr','trener'),czytaj=async s=>(await ok('blokiPlanu',{cel:'ania'},s)).bloki[0]
  await ok('zapiszSezon',{cel:'ania',bloki:[{nazwa:'Baza',rodzaj:'Baza',od:'2026-12-28',do:'2027-01-24',cele:[30000,33000,36000,27000]}],zastap:[]},s)
  const b=await czytaj(s),q={cel:'ania',id:b.id,wersja:b.wersja,nazwa:'Baza zimowa',rodzaj:b.rodzaj,od:b.od,do:b.do,metryTygodnia:b.metryTygodnia}
  console.log('XIV-01 | cele po sezonie              |',km(b.celeTygodni))
  await ok('zapiszBlok',q,s);await ok('zapiszBlok',q,s);await x.restart()
  const po=await czytaj(await x.wejdz('piotr','trener'))
  console.log('XIV-01 | po nazwie, ponowieniu, restarcie |',po.nazwa,'|',km(po.celeTygodni),'| wspólny',po.metryTygodnia/1000)
})
test('XIV-02',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s,s=await x.wejdz('piotr','trener')
  await ok('zlecBieg',{cel:'ania',id:null,data:'2026-12-22',typ:'Spokojny bieg',metry:8000,wersja:0},s)
  await ok('zlecBieg',{cel:'ela',id:null,data:'2026-12-29',typ:'Spokojny bieg',metry:8000,wersja:0},s)
  for(const [n,od,dobrze] of [['21–27 grudnia','2026-12-21','ela'],['28 grudnia – 3 stycznia','2026-12-28','ania']])console.log('XIV-02 | bez planu,',n,'| ma być',dobrze,'| jest',(await ok('panelTrenera',{filtr:['bez planu'],od},s)).osoby.map(a=>a.id).join(', ')||'nikt')
})
test('XIV-03',async t=>{
  const x=await swiat(t,BETA),{ok}=x.s
  await ok('zlecBieg',{cel:'ania',id:null,data:'2026-12-23',typ:'Długi bieg',metry:16000,wersja:0},await x.wejdz('piotr','trener'))
  console.log('XIV-03 | pełna zgoda     |',skrotBriefu(await ok('porannyBrief',{},await x.wejdz('piotr','trener'))))
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['treningi']})
  console.log('XIV-03 | cofnięte treningi |',skrotBriefu(await ok('porannyBrief',{},await x.wejdz('piotr','trener'))))
})
