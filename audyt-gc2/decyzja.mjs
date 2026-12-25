import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import {resolve} from 'node:path'
const {swiat,utc}=await import(resolve('one/convergence/swiat-fit.mjs'))
const {zlecenie}=await import(resolve('one/convergence/fit-probny.mjs'))
test('Po przeniesieniu planu',async t=>{
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),s=x.s
 let a=await x.wejdz('ania'),tr=await x.wejdz('piotr','trener'),st=await x.wejdz('ewa','wlasciciel')
 await s.ok('zapiszReczny',{utc:utc('2026-12-22T07:00:00Z'),metry:8000,czas:2700,wersja:0,potwierdzam:true},a)
 await s.ok('zapiszStart',{id:'1'.padStart(32,'0'),wersja:0,nazwa:'Bieg Wiosny',dzien:'2027-03-21',metry:10000,cel:2700},a)
 await s.ok('zapiszRekord',{dystans:'10 km',wersja:0,czas:2800,dzien:'2026-10-04'},a)
 await s.ok('zlecBieg',zlecenie('ania','2026-12-24'),tr)
 const ask=async tekst=>(await s.ok('czeslaw',{tekst,miejsce:'ogolne'},a)).tresc
 const plan=async()=>JSON.stringify((await s.ok('mojKalendarz',{},a)).wpisy)
 console.log(await ask('Co mam jutro w planie?'))
 const przed=await plan()
 console.log('przed',przed)
 console.log(await ask('Przesuń jutrzejszy trening na piątek.'))
 const [{id}]=(await s.ok('czeslawStart',{miejsce:'ogolne'},a)).propozycje
 assert.equal(przed,await plan())
 const z=await s.post('czeslawZatwierdz',{id},await x.wejdz('ela'))
 console.log('obce zatwierdzenie',z.s)
 assert.notEqual(z.s,200)
 assert.equal(przed,await plan())
 await s.ok('czeslawZatwierdz',{id},a)
 assert.equal((await s.post('czeslawZatwierdz',{id},a)).s,409)
 console.log('po',await plan())
 const po=await ask('Co mam jutro w planie?')
 console.log('jutro po zatwierdzeniu',po)
 await x.restart()
 a=await x.wejdz('ania')
 console.log('restart',await plan(),await ask('Co mam jutro w planie?'))
 assert.match(await plan(),/2026-12-25/)
 assert.doesNotMatch(po,/Interwały 12 km/i)
})
