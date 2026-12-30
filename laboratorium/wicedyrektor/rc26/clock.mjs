import test from 'node:test'
import {swiat} from '../../../one/convergence/swiat-fit.mjs'
import {now} from './team.mjs'
import assert from 'node:assert/strict'
for(const start of [now-86400000,now])test(new Date(start).toISOString(),async t=>{
 const x=await swiat(t,{teraz:start,srodowisko:{beta:'Zamknięta Beta'}})
 const id=await x.wejdz('ania')
 for(const offset of [60000,1799999,1800000,1800001,2460000]){
  x.czas(start+offset)
  const {s}=await x.s.surowe('kontekst',{},id)
  console.log(offset,s)
  assert.equal(s,offset<1800000?200:401)
 }
})
