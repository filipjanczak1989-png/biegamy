import {Reports} from './queue.mjs'
import assert from 'node:assert/strict'
import {setTimeout as delay} from 'node:timers/promises'
const q=new Reports(1,20),order=[]
let release
const blocked=q.add(()=>new Promise(r=>{release=r}))
const backlog=Array.from({length:20},(_,i)=>q.add(async()=>{order.push(i);await delay(1)}))
for(let n=0;n<100;n++)await assert.rejects(q.add(()=>42),/busy/)
await delay(25)
assert.equal(order.length,0)
release()
await blocked
for(let n=20;n<120;n++){
 await backlog[n-20]
 backlog.push(q.add(()=>order.push(n)))
}
await Promise.all(backlog)
assert.deepEqual(order,Array.from({length:120},(_,i)=>i))
await assert.rejects(q.add(()=>42,()=>false),/expired/)
let valid=true
await assert.rejects(q.add(()=>{valid=false},()=>valid),/expired/)
await assert.rejects(q.add(()=>{throw Error('failure')}),/failure/)
assert.equal(await q.add(()=>99),99)
console.log('PASS FIFO 120, blokada za wiszącym zadaniem, 100 odmów, anulowanie, błąd i powrót')
