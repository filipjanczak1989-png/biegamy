import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from './convergence/swiat-fit.mjs'
import {bezPomiarow,podsumujFit} from './lapy.mjs'

// RC3-06 i RC3-07 z Reality Check III (Wicedyrektor, 50cdf1cc). Kryteria odbioru: koordynacja/RC3.md.
const POCZATEK=Date.parse('2026-12-10T07:00Z'),DOBA=86400000,EPOKA=Date.UTC(1989,11,31)
const otwarte=async t=>{const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}});return {x,s:x.s,ania:await x.wejdz('ania')}}
const wersja=async(s,z)=>(await s.ok('porownaj',{},z)).wersja
const dziennik=async(s,z)=>(await s.ok('treningi',{},z)).wpisy.filter(w=>w.grupa==='bieg')

test('RC3-06: siedem biegów i ponowiony ostatni z innym rodzajem: różnica wraca, zmianę zatwierdza osoba, wpis jest jeden',async t=>{
  const {x,s,ania}=await otwarte(t),bieg=(i,r={})=>({utc:POCZATEK+i*DOBA,metry:7315,czas:2580,potwierdzam:true,...r})
  let id
  for(let i=0;i<7;i++)({id}=await s.ok('zapiszReczny',{...bieg(i),wersja:await wersja(s,ania)},ania))
  const suma=l=>[l.length,l.reduce((n,w)=>n+w.metry,0),l.reduce((n,w)=>n+w.czas,0)]
  const powtorka=async rodzaj=>s.ok('zapiszReczny',{...bieg(6),...(rodzaj?{rodzaj}:{}),wersja:await wersja(s,ania)},ania)
  assert.deepEqual(await powtorka('Start'),{id,powtorzenie:true,roznica:{rodzaj:{jest:null,podany:'Start',wersja:0}}})
  assert.deepEqual([suma(await dziennik(s,ania)),(await dziennik(s,ania)).find(w=>w.id===id).rodzaj],[[7,51205,18060],null],'bez zgody nic się nie zmienia')
  assert.deepEqual(await powtorka(),{id,powtorzenie:true},'zwykłe ponowienie nie wymyśla różnicy')
  await s.ok('rodzajBiegu',{dostawca:'reczny',id,rodzaj:'Start',wersja:0},ania)
  assert.deepEqual(await powtorka('Start'),{id,powtorzenie:true})
  assert.deepEqual((await powtorka('Tempo')).roznica,{rodzaj:{jest:'Start',podany:'Tempo',wersja:1}})
  assert.equal(await x.st('rodzajBiegu',{dostawca:'reczny',id,rodzaj:'Tempo',wersja:0},ania),409,'potwierdzenie sprzed cudzej zmiany nie przechodzi')
  await x.restart()
  const po=await dziennik(s,await x.wejdz('ania'))
  assert.deepEqual([suma(po),po.find(w=>w.id===id).rodzaj],[[7,51205,18060],'Start'])
})

const fit=(utc,okrazenia)=>okrazenia.reduce(([l,t],[metry,czas,ruch,tetno=151])=>[[...l,[t,czas*1000,ruch*1000,metry*100,tetno,250,85,0,1]],t+czas],[[],(utc-EPOKA)/1000])[0]
const slad=(utc,metry,czas)=>[[(utc-EPOKA)/1000,czas*1000,null,metry*100,null,null,null,null,null]]
for(const [format,lapy,oczekiwane] of [
  ['fit',bezPomiarow(fit(POCZATEK,[[1000,330,300],[0,90,60],[1000,310,310]])),{metry:2000,czas:730,ruch:670,dostawca:'gpx',zrodloImportu:'fit'}],
  ['tcx',slad(POCZATEK,5000,1500),{metry:5000,czas:1500,ruch:null,dostawca:'gpx',zrodloImportu:'tcx'}],
  ['gpx',slad(POCZATEK,5000,1500),{metry:5000,czas:1500,ruch:null,dostawca:'gpx',zrodloImportu:undefined}]
])test('RC3-07: plik '+format.toUpperCase()+' daje jeden trening ze źródłem, powtórka nie dokłada drugiego, także po restarcie',async t=>{
  const {x,s,ania}=await otwarte(t),q=async z=>({lapy,...(format==='gpx'?{}:{zrodlo:format}),potwierdzam:true,wersja:await wersja(s,z)})
  assert.deepEqual(await dziennik(s,ania),[])
  assert.equal(await x.st('zapiszGpx',{...await q(ania),potwierdzam:false},ania),400,'bez potwierdzenia nic się nie zapisuje')
  const {id,powtorzenie}=await s.ok('zapiszGpx',await q(ania),ania)
  assert.equal(powtorzenie,false)
  assert.deepEqual(await s.ok('zapiszGpx',await q(ania),ania),{id,powtorzenie:true})
  await x.restart()
  const nowa=await x.wejdz('ania'),po=await dziennik(s,nowa)
  assert.deepEqual(po.map(w=>({metry:w.metry,czas:w.czas,ruch:w.ruch??null,dostawca:w.dostawca,zrodloImportu:w.zrodloImportu})),[oczekiwane])
  assert.equal((await s.ok('zapiszGpx',await q(nowa),nowa)).powtorzenie,true)
  assert.equal((await dziennik(s,nowa)).length,1)
})
test('RC3-07: import nie zależy od skanera, a tętno i moc z FIT nie wychodzą z przeglądarki',async t=>{
  const przed=process.env.BM_OCR_LAB
  process.env.BM_OCR_LAB='0'
  t.after(()=>{if(przed===undefined)delete process.env.BM_OCR_LAB;else process.env.BM_OCR_LAB=przed})
  const {x,s,ania}=await otwarte(t),surowe=fit(POCZATEK,[[1000,330,300]])
  assert.equal(await x.st('zapiszGpx',{lapy:surowe,zrodlo:'fit',potwierdzam:true,wersja:0},ania),400,'pomiary odrzuca serwer')
  assert.throws(()=>podsumujFit(surowe),/pomiary/)
  assert.equal((await s.ok('zapiszGpx',{lapy:bezPomiarow(surowe),zrodlo:'fit',potwierdzam:true,wersja:0},ania)).powtorzenie,false)
  assert.equal(await x.st('zapiszGpx',{lapy:slad(POCZATEK+DOBA,5000,1500),zrodlo:'zmyslone',potwierdzam:true,wersja:1},ania),400)
})
