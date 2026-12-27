import test from 'node:test'
import assert from 'node:assert/strict'
import {czytnik,swiezy,wazny,probka,doWorld} from '../../studio/fitness.mjs'
import {gra} from '../gra.mjs'
const ramka=(...b)=>Uint8Array.from(b)
test('FTMS bieżnia, wartości ujemne, brak, zero i dane tylko lokalne',()=>{
 const r=czytnik('bieznia'),p=r(ramka(12,1,176,4,0,1,1,241,255,0,0,142),100)
 assert.deepEqual([p.ms,p.metry,p.procent,p.bpm,p.wat],[12/3.6,65792,-1.5,142,null])
 assert.deepEqual(doWorld(p,1000),{typ:'bieznia',ms:12/3.6,t:100,okresMs:1000})
 assert.equal(r(ramka(0,0,0,0),101).ms,0)
 assert.equal(doWorld(r(ramka(1,0),102)),null)
 assert.equal(r(ramka(0,0,255,255),103).ms,null)
 assert.equal(r(null,104).stan,'rozlaczony')
 assert.equal(r(ramka(0,0,0,0),104),null)
 assert.equal(r(ramka(0,0,0,0),103),null)
})
test('FTMS trenażer, niezależne pola i pas z detekcją kontaktu',()=>{
 const r=czytnik('rower'),p=r(probka(true,22,65002),100)
 assert.deepEqual([p.wat,p.kadencja,p.ms,p.metry,p.bpm],[185,82,22/3.6,65002,null])
 assert.equal(r(ramka(65,0,246,255),101).wat,-10)
 assert.equal(r(ramka(65,0,255,127),102).wat,null)
 const pas=czytnik('hr')
 assert.equal(pas(ramka(4,110),0).bpm,null)
 assert.equal(pas(ramka(7,154,0),1).bpm,154)
 assert.equal(doWorld(pas(ramka(6,140),2)),null)
})
test('RSC, CSC i CPS, przepełnienia licznika, czas zdarzenia i brak podstaw do wyliczenia prędkości',()=>{
 const p=czytnik('rsc')(ramka(7,128,2,172,80,0,123,0,0,0),0)
 assert.deepEqual([p.ms,p.kadencja,p.metry],[2.5,172,12.3])
 const a=ramka(3,255,255,255,255,0,254,255,255,0,254),b=ramka(3,0,0,0,0,0,2,0,0,0,2)
 for(const obwodM of [2,undefined]){
  const r=czytnik('csc',{obwodM})
  assert.equal(r(a,0).ms,null)
  const q=r(b,1000)
  assert.equal(q.ms,obwodM??null);assert.equal(q.kadencja,60)
  assert.equal(r(b,1500).kadencja,null)
  r(null,1600);assert.equal(r(a,2000).ms,null)
 }
 const moc=czytnik('cps')
 moc(ramka(32,0,100,0,0,0,0,0),0)
 const q=moc(ramka(32,0,44,1,3,0,0,8),2000)
 assert.deepEqual([q.wat,q.kadencja,q.ms],[300,90,null])
 assert.equal(doWorld(q,500),null)
})
test('ucięte powiadomienia nie produkują odczytu',()=>{
 for(const [profil,b] of Object.entries({rower:probka(true,5,0),bieznia:probka(false,8,2),csc:ramka(2,1,0,1,0),cps:ramka(32,0,0,0,1,0,1,0),hr:ramka(17,140,0,1,0),rsc:ramka(0,0,0,0)})){
  for(let i=0;i<b.length;i++)assert.throws(()=>czytnik(profil)(b.subarray(0,i),0))
 }
})
test('wiek w transporcie i przy odświeżaniu mają osobne granice',()=>{
 for(const sensor of ['kinect','bieznia','rower'])for(const okresMs of [undefined,500,1000,5000]){
  const p={sensor,t:20,okresMs}
  assert.ok(!swiezy(p,19)&&swiezy(p,270)&&!swiezy(p,271))
  const limit=sensor!=='kinect'&&[500,1000].includes(okresMs)?okresMs+270:270
  assert.ok(wazny(p,limit)&&!wazny(p,limit+1))
  assert.ok(!wazny({...p,stan:'rozlaczony'},20))
 }
})
for(const rower of [false,true])test('World • '+(rower?'trenażer 2 Hz':'bieżnia 1 Hz')+' • postój, zmiany, stop, zanik i powrót',()=>{
 const sensor=rower?'rower':'bieznia',r=czytnik(sensor,{zrodlo:'demo'}),g=gra(rower?'rower':'trening')
 let t=0,m=0
 const okresMs=rower?500:1000
 g.akcja('start')
 for(const v of [0,5,8,12,15,18,22, ...Array.from({length:22},(_,i)=>21-i)]){
  const p=r(probka(rower,v,m),t),ruch=g.s.ruch
  assert.ok(Math.abs(p.ms*3.6-v)<1e-10)
  for(let j=0;j<okresMs;j+=20){
   assert.ok(wazny({...doWorld(p,okresMs),sensor},t));g.krok(.02,p.ms);t+=20
  }
  m+=v*okresMs/3600
  assert.ok(Math.abs(g.s.m-m)<1e-8&&Math.abs(g.s.t-t/1000)<1e-8)
  assert.equal(g.s.ruch>ruch,v>0)
 }
 assert.equal(g.krok(.02,NaN),'przerwa')
 const x=g.s.m
 g.krok(.1,2);assert.equal(g.s.m,x)
 g.akcja('start');g.krok(.1,r(probka(rower,8,m),t+2000).ms)
 assert.ok(g.s.m>x)
 assert.equal(g.krok(.65,2),'przerwa')
})

test('BM_STUDIO · wygaszenie subskrypcji i brak ponownej emisji starej próbki',async()=>{
 const {mostFitness}=await import('../../studio/fitness.mjs')
 let odbierz
 const sygnal=new AbortController(),wyslane=[]
 const most=mostFitness({profil:'bieznia',okresMs:1000,subskrybuj:(f,s)=>{odbierz=f;assert.equal(s,sygnal.signal)}})
 most.obserwuj(p=>wyslane.push(p),sygnal.signal)
 const t=performance.timeOrigin+performance.now()-30,b=probka(false,12,100)
 for(const x of [t-400,t+1000,t,t,t-1])odbierz(b,x)
 odbierz(ramka(0),t+1);odbierz(null,t+2)
 sygnal.abort();odbierz(b,t+3)
 assert.deepEqual(wyslane,[{typ:'bieznia',okresMs:1000,ms:12/3.6,t},{typ:'bieznia',t:t+2,stan:'rozlaczony'}])
})

test('650 ms blokady przy starym znaczniku RAF, po wznowieniu bez długu',async()=>{
 const {sladKlatek}=await import('../gra.mjs')
 const s=sladKlatek()
 assert.equal(s.krok(20,25,0),0)
 assert.equal(s.krok(36,675,25),650)
 assert.equal(s.odczyt()[0].realnie,650)
 assert.equal(s.odczyt()[0].raf,16)
 s.wznow()
 assert.equal(s.krok(8000,8001,0),0)
})

test('GSS v9 · opcjonalne tempo i opór nie przesuwają HR ani mocy, nigdy nie zgaduj układu',()=>{
 const b=ramka(96,17,176,4,150,0,155,0,131,1,0,210,0)
 const r=ramka(96,2,8,7,5,220,0,133)
 const studio=ramka(96,2,8,7,5,0,220,0,133)
 const t=czytnik('bieznia')(b,0)
 assert.deepEqual([t.ms,t.wat,t.bpm],[12/3.6,210,131])
 for(const [uklad,dane,inne] of [['Studio',studio,r],['GSS9',r,studio]]){
  const czytaj=czytnik('rower',{uklad})
  const p=czytaj(dane,1)
  assert.deepEqual([p.ms,p.wat,p.bpm],[5,220,133])
  assert.throws(()=>czytaj(inne,2))
 }
 assert.throws(()=>czytnik('bieznia',{uklad:'Studio'})(b,0))
 assert.throws(()=>czytnik('rower',{uklad:'auto'}))
})
