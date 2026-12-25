import test from 'node:test'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
const {forma,obciazenie}=await import(resolve('one/forma.mjs'))
const date=n=>new Date(Date.UTC(2026,11,23)-n*86400000).toISOString().slice(0,10)
for(const [name,n,k,min,stan] of [
 ['debiut',8,3,20,'za krótko'],['amator',70,3,40,'policzona'],['maraton',112,2,90,'policzona'],
 ['przed powrotem',120,4,30,'cisza'],['siła',84,3,50,'policzona'],['luka',60,3,30,'braki'],
 ['pusto',0,1,0,'brak wpisów'],['cztery lata',1460,4,40,'policzona']]){
 test(name,()=>{
 const rows=[],days=[],kg=name==='siła'?1.2:1.5
 for(let i=0;i<n;i++){
 let training=i%k===0&&!(name==='przed powrotem'&&i>80&&i<118)
 const bad=name==='luka'&&i===57
 if(training)rows.push({id:i,dzien:date(n-i-1),rodzaj:bad?null:name==='siła'?'Trening siłowy':'Spokojny bieg',czas:60*min,metry:name==='siła'?0:min*180})
 days.push(training&&!bad?Math.round(min*kg):0)
 }
 const r=forma(rows,[],date(0)),a=obciazenie(rows,date(n),date(0))
 console.log(name,r.stan,r.dzis,a)
 assert.equal(r.stan,stan)
 assert.equal(a.punkty,days.reduce((a,b)=>a+b,0))
 assert.equal(a.bezPunktow,Number(name==='luka'))
 if(stan==='policzona'){
 // Splot wykładniczy w postaci jawnej, dla rozkładów poniżej ogranicznika pierwszych 14 dni.
 const avg=T=>days.slice(0,14).reduce((a,b)=>a+b,0)/14*(1-1/T)**n+days.reduce((s,v,i)=>s+v/T*(1-1/T)**(n-1-i),0)
 const c=avg(42),a=avg(7)
 assert.deepEqual([r.dzis.ctl,r.dzis.atl,r.dzis.tsb],[c,a,c-a].map(x=>Math.round(x*10)/10))
 }else assert.equal(r.dzis,undefined)
 assert.deepEqual(forma([...rows].reverse(),[],date(0)),r)
 })
}
