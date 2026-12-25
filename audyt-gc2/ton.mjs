import {resolve} from 'node:path'
import test from 'node:test'
import assert from 'node:assert/strict'
const {swiat,utc}=await import(resolve('one/convergence/swiat-fit.mjs'))
const {zatwierdzenie}=await import(resolve('one/convergence/fit-probny.mjs'))
test('Po rzeczywistym zatwierdzeniu syntetycznego FIT fakty i wskazówki nie zależą od żartów',async t=>{
 const x=await swiat(t,{zakresy:['plan','treningi','odczucia','tetno'],srodowisko:{beta:'Zamknięta Beta'}}),s=x.s
 let a=await x.wejdz('ania')
 await s.her(a,zatwierdzenie(await x.bieg('ania',a,utc('2026-12-22T06:00:00Z'),{wersja:0,plan:1}),'k1'))
 a=await x.wejdz('ania')
 const ask=tekst=>s.ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one'},a)
 const q='Jak mi wczoraj poszło?'
 await ask('tryb kumpel')
 const before=await ask(q)
 await ask('Bez żartów.')
 const after=await ask(q)
 for(const r of [before,after]){
  console.log(JSON.stringify(r.czesci))
  assert.ok(r.czesci.length>=2)
  assert.match(r.czesci[0].tekst,/12 km w 56:38/)
 }
 assert.deepEqual(before.czesci,after.czesci)
 assert.deepEqual(before.propozycja,after.propozycja)
 assert.ok(!after.puenta&&!after.prezentacja.emocja.humor)
 assert.deepEqual(Object.keys(after.prezentacja.emocja).sort(),['emotion','gesture','humor','intensity','pauseBeforeMs','speechStyle'])
})
