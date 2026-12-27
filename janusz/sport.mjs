import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import test from 'node:test'
const {obwod,linia}=await import(resolve('one/world/bieznia.mjs'))
const {pokaz,licznik}=await import(resolve('one/mirror/ruch.mjs'))
const {gra}=await import(resolve('one/world/gra.mjs'))
test('400 m, 25 okrążeń i geometria z próbkowania co 10 cm',()=>{
 assert.equal(obwod(1),400)
 let last=linia(0,1),sum=0
 for(let i=1;i<=100000;i++){
  const p=linia(i/10,1)
  sum+=Math.hypot(p.x-last.x,p.z-last.z)
  last=p
 }
 assert.ok(Math.abs(sum-10000)<.01)
 assert.ok(Math.abs(obwod(2)-407.03717)<.001)
})
test('Granica pauzy po przerwie',()=>{
 const g=gra()
 g.akcja('start');g.krok(.3,4);g.krok(.501,4)
 assert.equal(g.s.stan,'pauza')
 assert.equal(g.s.t,.3)
})
for(const period of [1600,2400,4000])for(const fraction of [0,.08,1])test('Punkty '+period+' ms amplituda '+fraction,()=>{
 const counts=[]
 for(let rep=0;rep<2;rep++){
 const score=licznik(0)
 let result
 for(let t=0;t<=period*4+200;t+=50)result=score(pokaz(0,t%period/period*fraction),t)
 counts.push(result.ile)
 }
 const n=fraction===1?4:0
 assert.deepEqual(counts,[n,n])
})
