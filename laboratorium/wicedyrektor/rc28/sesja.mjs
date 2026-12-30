import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from '../../../one/convergence/swiat-fit.mjs'
test('Zgoda Ani a odczyt Eli',async t=>{
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}})
 const piotr=()=>x.wejdz('piotr','trener'),p=await piotr()
 const read=async s=>(await x.s.post('treningi',{cel:'ela'},s)).s
 assert.equal(await read(p),200)
 x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['treningi']})
 assert.equal(await read(p),401)
 assert.equal(await read(await piotr()),200)
})
