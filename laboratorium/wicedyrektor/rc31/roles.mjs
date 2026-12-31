import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from '../../../one/convergence/swiat-fit.mjs'
test('Dorosły w dwóch rolach i cofnięcie zgody podopiecznej',async t=>{
 const now=Date.UTC(2026,6,6,16)
 const {s,g,wejdz,restart}=await swiat(t,{teraz:now,zakresy:['plan','treningi','odczucia','bol'],srodowisko:{beta:'Zamknięta Beta'}})
 g.nadajRole('ewa',{org:'bm',konto:'piotr',rola:'zawodnik'})
 for(const [id,metry] of [['piotr',7310],['ania',5030]]){
  await s.ok('zapiszReczny',{utc:now-86400000,metry,czas:2200,wersja:0,potwierdzam:true},await wejdz(id))
 }
 const distances=async (a,q={})=>(await s.ok('treningi',q,a)).wpisy.map(w=>w.metry)
 const cel={cel:'ania'}
 const player=await wejdz('piotr'),trainer=await wejdz('piotr','trener')
 assert.deepEqual(await distances(player),[7310])
 assert.deepEqual(await distances(trainer,cel),[5030])
 const other=await s.post('treningi',cel,player)
 console.log('player view',other.s)
 assert.ok(other.s===403 || other.s===400 || (other.s===200&&other.j.wpisy.every(w=>w.metry===7310)))
 g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['treningi']})
 assert.equal((await s.post('treningi',cel,trainer)).s,401)
 await restart()
 assert.equal((await s.post('treningi',cel,await wejdz('piotr','trener'))).s,403)
 assert.deepEqual(await distances(await wejdz('piotr')),[7310])
 assert.deepEqual(await distances(await wejdz('ania')),[5030])
})
