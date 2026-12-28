import test from 'node:test'
import assert from 'node:assert/strict'
import {opisRaportu,zapas} from './dowody.mjs'
import {createHash} from 'node:crypto'

test('Doctor nie przyznaje dopuszczenia i rozróżnia czas i wersję',()=>{
 const sha='1'.repeat(40), tool='2'.repeat(40)
 const r={sha,product:{sha},tool,mode:'QUICK',started:new Date(100).toISOString(),result:'PASS'}
 assert.match(opisRaportu(r,sha,200),/odczyt informacyjny/)
 assert.match(opisRaportu(r,tool,200),/Inne wydanie/)
 assert.match(opisRaportu(r,sha),/Historyczny/)
 for(const b of [{sha:tool},{tool:'x'},{started:'?'},{mode:'?'},{result:undefined}])
   assert.doesNotMatch(opisRaportu({...r,...b},sha),/PASS/)
})
test('Cache Storage · zgodność treści, niepełna kopia i oczekujący pracownik',async()=>{
 const hash=x=>createHash('sha256').update(x).digest('hex')
 const p=JSON.stringify({'/zapas/x':hash('x')})
 const run=Function('navigator','location','fetch','caches','return ('+zapas.toString()+')()')
 const active={scriptURL:'https://test.invalid/one-sw.js'}
 const reg={active}, c={has:async()=>true,match:async()=>new Response('x')}
 const go=()=>run({serviceWorker:{controller:active,getRegistration:async()=>reg}},{origin:'https://test.invalid'},async()=>new Response("WYDANIE='"+hash(p).slice(0,16)+"',PLIKI="+p),c)
 assert.equal(await go(),1)
 reg.waiting={}
 assert.equal(await go(),false)
 delete reg.waiting
 c.match=async()=>new Response('y')
 assert.equal(await go(),false)
 c.match=async()=>undefined
 assert.equal(await go(),false)
})
