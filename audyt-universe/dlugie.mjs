import {gra} from '../one/world/gra.mjs'
import {proba} from '../one/world/trasy.mjs'
import assert from 'node:assert/strict'
for(const min of [15,30,60,120]){
 const start=performance.now()
 let g,p,metry=0,n=0
 for(let i=0;i<60*60*min;i++){
   if(!g||g.s.stan==='koniec'){
     g=gra(n++%2?'rower':'trening')
     g.akcja('start');p=proba()
   }
   g.krok(1/60,4)
   p.krok(g.s)
   if(g.s.stan==='koniec'){assert.equal(p.meta().length,161);metry+=800}
 }
 assert.ok(Math.abs(metry+(g.s.stan==='koniec'?0:g.s.m)-min*60*4)<n)
 assert.equal(graBezpieczna(),true)
 console.log({min,n,metry:metry+(g.s.stan==='koniec'?0:g.s.m),ms:performance.now()-start,rss:process.memoryUsage().rss})
}
function graBezpieczna(){
 const g=gra()
 g.akcja('start')
 return g.krok(.501,3)==='przerwa'&&g.s.m===0
}
