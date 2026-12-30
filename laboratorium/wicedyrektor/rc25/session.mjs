import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from '../../../one/convergence/swiat-fit.mjs'
import {now} from './team.mjs'
test('RC25 — ponowienie po cofnięciu zgody',async t=>{
 const x=await swiat(t,{teraz:now,srodowisko:{beta:'Zamknięta Beta'}})
 const z=await x.wejdz('ania'),other=await x.wejdz('ela'),tr=await x.wejdz('piotr','trener')
 const q={utc:now-3600000,metry:5400,czas:1600,wersja:0,potwierdzam:true}
 x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['treningi']})
 const old=await x.st('zapiszReczny',q,z)
 const control=await x.st('treningi',{},other)
 const oldCoach=await x.st('treningi',{cel:'ela'},tr)
 const fresh=await x.wejdz('ania')
 const before=(await x.s.ok('treningi',{},fresh)).wpisy.length
 const retry=await x.st('zapiszReczny',q,fresh)
 const again=await x.st('zapiszReczny',q,fresh)
 const meters=(await x.s.ok('treningi',{},fresh)).wpisy.map(w=>w.metry)
 const coach=await x.wejdz('piotr','trener')
 const blocked=await x.st('treningi',{cel:'ania'},coach)
 const allowed=await x.st('treningi',{cel:'ela'},coach)
 console.log({old,control,oldCoach,before,retry,again,meters,blocked,allowed})
 assert.deepEqual([old,control,oldCoach,before,retry,again,meters,blocked,allowed],[401,200,401,0,200,200,[5400],403,200])
})
