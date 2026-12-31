import test from 'node:test'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const sha=process.argv[2]
assert.equal(execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),sha)
const {swiat}=await import(pathToFileURL(resolve('one/convergence/swiat-fit.mjs')))
test('J17-01 · własny opis',async t=>{
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}})
 const tekst='Nagle coś bardzo mocno naciska mi na klatkę. Bardzo trudno mi oddychać.'
 const id=await x.wejdz('ania')
 const r=await x.s.post('czeslaw',{miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true,tekst},id)
 console.log('OBS',JSON.stringify({sha,tekst,http:r.s,reply:r.j.tresc}))
})
