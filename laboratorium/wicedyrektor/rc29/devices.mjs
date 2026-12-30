import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from '../../../one/convergence/swiat-fit.mjs'
import {now} from './team.mjs'
test('Dwie sesje i powtórzenie po restarcie',async t=>{
 const x=await swiat(t,{teraz:now,srodowisko:{beta:'Zamknięta Beta'}})
 const a=await x.wejdz('ania'),b=await x.wejdz('ania')
 assert.notDeepEqual(a,b)
 const q={utc:now-3600000,metry:7310,czas:2580,wersja:0,potwierdzam:true}
 const send=(s,m)=>x.s.post('zapiszReczny',{...q,metry:m},s)
 const pair=await Promise.all([send(a,7310),send(b,9100)])
 console.log('race',pair.map(o=>o.s))
 assert.deepEqual(pair.map(o=>o.s).sort(),[200,409])
 const win=pair[0].s===200?7310:9100
 await x.restart()
 const fresh=await x.wejdz('ania')
 const replay=await send(fresh,win)
 console.log('repeat',replay.s)
 assert.ok([200,409].includes(replay.s))
 assert.deepEqual((await x.s.ok('treningi',{},fresh)).wpisy.map(w=>w.metry),[win])
})
test('Lokalny pośrednik traci potwierdzenie po zapisie',async t=>{
 const {createServer}=await import('node:http')
 const x=await swiat(t,{teraz:now,srodowisko:{beta:'Zamknięta Beta'}})
 const a=await x.wejdz('ania')
 const q={utc:now-3600000,metry:7310,czas:2580,wersja:0,potwierdzam:true}
 let status
 const proxy=createServer(async(req,res)=>{
  status=(await x.s.post('zapiszReczny',q,a)).s
  res.destroy()
 })
 await new Promise(resolve=>proxy.listen(0,'127.0.0.1',resolve))
 t.after(()=>proxy.close())
 await assert.rejects(fetch('http://127.0.0.1:'+proxy.address().port,{method:'POST'}))
 assert.equal(status,200)
 await x.restart()
 const fresh=await x.wejdz('ania')
 assert.equal((await x.s.post('zapiszReczny',q,fresh)).s,200)
 assert.deepEqual((await x.s.ok('treningi',{},fresh)).wpisy.map(w=>w.metry),[7310])
})
