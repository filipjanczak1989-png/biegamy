import test from 'node:test'
import assert from 'node:assert/strict'
import {sesja,okresy,limit} from './potwierdzenie.mjs'
import {czytnik,probka} from '../fitness.mjs'
import {zrodla} from './zrodla.mjs'
import {gra} from '../../world/gra.mjs'
for(const okres of okresy)for(const sport of ['bieznia','rower']){
 const rower=sport==='rower'
 test(sport+' • '+(1000/okres).toFixed(2)+' Hz • 120 min zegara syntetycznego, World i kolejne kilometry',()=>{
  let i=0,t=0,raf=0,km=0,m=0,g
  const x={},r=czytnik(sport,{zrodlo:'demo'}),a=zrodla(sport,okres)
  function nowa(){g=gra(rower?'rower':'trening');g.akcja('start')}
  nowa()
  let s=sesja(okres,sport)
  while(t<=7200000){
   const p=r(probka(rower,18,m),t)
   const z=a.dodaj(x,p,'test',t+5)
   assert.ok(z)
   const odczyt=a.odczyt('ms',t+5)
   if(t===0)s.start(odczyt,t+5)
   while(raf+40<t+5){raf+=40;s.klatka(raf)}
   s.pomiar(odczyt,t+5)
   assert.notEqual(s.s.stan,'pauza')
   let dm=km*1000+s.s.m-m
   while(dm>1e-8){
    const d=Math.min(2,dm,800-g.s.m)
    g.krok(d/5,5);dm-=d;m+=d
    if(g.s.stan==='koniec')nowa()
   }
   if(s.s.stan==='meta'){km++;s=sesja(okres,sport);assert.ok(s.start(odczyt,t+5))}
   t=++i*1000/(+(1000/okres).toFixed(2))
  }
  assert.equal(km,36);assert.ok(Math.abs(m-36000)<.001)
 })
 test(sport+' • '+(1000/okres).toFixed(2)+' Hz • jitter, utrata i bezpieczeństwo',()=>{
  const s=sesja(okres,sport)
  let t=0
  const krok=n=>{while(t<n){t=Math.min(n,t+40);s.klatka(t)}}
  const p=(v,czas=t)=>({v,t:czas})
  assert.ok(s.start(p(0),0))
  for(const v of [0,2,2,4,0]){
   krok(t+okres+Math.min(50,okres*.2))
   s.pomiar(p(v),t);s.pomiar(p(18),t)
   assert.equal(s.s.stan,'ruch')
  }
  const m=s.s.m
  krok(t+2*okres)
  assert.equal(s.s.stan,'pauza');assert.equal(s.s.m,m)
  assert.ok(!s.start(p(1,t-490),t))
  t+=10;assert.ok(s.start(p(1),t))
  s.klatka(t+=501);assert.match(s.s.powod,/500/)
  assert.equal(s.s.m,m)
  assert.ok(s.start(p(1,++t),t));s.pomiar(p(500,++t),t)
  assert.equal(s.s.stan,'pauza')
  assert.ok(s.start(p(1,++t),t));s.pauza('Rozłączono',++t)
  assert.equal(s.s.m,m)
  assert.ok(limit(okres)<okres*2)
 })
}
test('Świeża para w kolejce tuż przed kontrolą RAF, poprzedni pomiar ma już 150 ms',()=>{
 const a=sesja(100,'bieznia')
 a.start({v:2,t:0},0)
 a.klatka(95)
 a.pomiar({v:2,t:100},150)
 assert.equal(a.s.m,.2)
 a.klatka(246)
 assert.equal(a.s.stan,'pauza')
 a.pomiar({v:2,t:200},247)
 assert.equal(a.s.m,.2)
})
test('Po rzeczywistej luce w znacznikach i po utracie pętli nigdy nie nadrabiaj',()=>{
 for(const [t,n] of [[146,146],[100,246],[100,501]]){
  const a=sesja(100,'rower')
  a.start({v:2,t:0},0)
  a.pomiar({v:2,t},n)
  assert.equal(a.s.stan,'pauza')
  assert.equal(a.s.m,0)
 }
})
test('Jedna sesja demonstracyjna przekracza kilometr i zachowuje próg przerwy',()=>{
 const a=sesja(100,'bieznia',true)
 a.start({v:2,t:0},0)
 for(let i=1;i<=36000;i++){a.klatka(i*100);a.pomiar({v:2,t:i*100},i*100)}
 assert.ok(Math.abs(a.s.m-7200)<.00001)
 assert.ok(Math.abs(a.s.sek-3600)<.00001)
 a.klatka(3600146);assert.equal(a.s.stan,'pauza')
})
