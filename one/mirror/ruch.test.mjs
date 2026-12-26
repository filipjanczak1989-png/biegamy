import test from 'node:test'
import assert from 'node:assert/strict'
import {cwiczenia,pokaz,licznik} from './ruch.mjs'
for(const [i,[n]] of cwiczenia.entries()){
 test(n+' • cykle w 18 wariantach',()=>{
  for(const ms of [1600,2400,4000])for(const dt of [50,100])for(const skala of [.72,1,1.3]){
   const l=licznik(i)
   let z
   for(let t=0;t<=3*ms+200;t+=dt){
    const p=pokaz(i,t/ms)
    p.forEach((v,j)=>{v.x*=skala;v.y*=skala*(j>=23?1.015:1)})
    z=l(p,t)
   }
   assert.equal(i===9?z.czas:z.ile,i===9?3*ms+200:3,n+' '+ms+' '+dt+' '+skala)
  }
 })
 test(n+' • utrata, bezruch, fałszywy powrót',()=>{
  for(const zanik of ['osoby','staw','pewnosc','czas']){
   let t=0,z
   const l=licznik(i)
   const faza=(f,n)=>{for(let j=0;j<n;j++)z=l(pokaz(i,f),t+=100)}
   faza(0,5);faza(.5,5)
   const p=pokaz(i,.5)
   if(zanik==='staw')p.length=11
   if(zanik==='pewnosc')p.forEach(a=>a.q=.64)
   const przed=z.czas
   z=l(zanik==='osoby'?null:p,t+=zanik==='czas'?600:100)
   assert.equal(z.pewnosc,0);assert.equal(z.czas,przed)
   faza(0,25);assert.equal(z.ile,0)
   if(i===9)assert.equal(z.czas,przed+2400)
  }
 })
}
test('Zbyt szybkie przejście i niepełny przysiad',()=>{
 const l=licznik(0)
 let z
 for(let j=0;j<90;j++)z=l(pokaz(0,j<9?(j%8<4?0:.5):.16),j*40)
 assert.equal(z.ile,0)
})
