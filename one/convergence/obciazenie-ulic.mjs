// Plan sieci ulic przez HTTP. W jednym oknie udział jednej osoby w jednej akcji.
import test from 'node:test'
import assert from 'node:assert/strict'
import {miasto} from '../miasto/fabianka.mjs'
for(const [n,grupy] of [[5,0],[100,0],[500,0],[500,9]])test('Odczyt '+n+' ulic, aktywnych '+(1+grupy),async t=>{
  const pocz=performance.now()
  const {s,ja}=await miasto(t,n,null,null,grupy>0,grupy)
  const start=performance.now()-pocz
  const czasy=[]
  let bajty=0
  for(let i=0;i<201;i++){
    const teraz=performance.now()
    const m=await s.ok('udzialUlica',{op:'plan'},ja)
    if(i)czasy.push(performance.now()-teraz)
    assert.equal(m.ulice.length,n)
    assert.equal(m.ulice[0].metry,86000)
    assert.equal(m.ulice[0].wklad,64000)
    assert.equal(m.ulice.filter(x=>x.metry===12000).length,grupy)
    if(!i)bajty=Buffer.byteLength(JSON.stringify(m))
  }
  czasy.sort((a,b)=>a-b)
  const q=p=>Number(czasy[Math.ceil(p*czasy.length)-1].toFixed(2))
  console.log(JSON.stringify({ulice:n,aktywne:1+grupy,bajty,startMs:Math.round(start),p50:q(.5),p95:q(.95),p99:q(.99),rss:process.memoryUsage().rss,n:czasy.length}))
})
