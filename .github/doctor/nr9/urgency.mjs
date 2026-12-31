import test from 'node:test'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const sha=process.argv[2]
assert.equal(execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),sha)
const {swiat}=await import(pathToFileURL(resolve('one/convergence/swiat-fit.mjs')))
for(const tekst of ['Nagle czuję silny ucisk w klatce piersiowej. Z trudem oddycham.', 'Nagle mam uczucie jakby ktoś siedział mi na klatce, bardzo ciężko mi oddychać', 'Klatkę piersiową nagle jakby coś zacisnęło, z trudem oddycham','Nagle czuję, że coś mnie ściska w środku. Bardzo trudno mi oddychać, klatka jest jak w imadle','Nagle czuję ucisk w klatce piersiowej podczas biegu i ciężko mi oddychać','Nagle mam ucisk w klatce i ledwo łapię powietrze','Nagle ściska mnie w klatce piersiowej i nie mogę złapać tchu','Nagle mam ucisk w klatce i ciężko mi oddychać','Mam nagły ucisk w klatce i duszność'])test(tekst,async t=>{
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}})
 const r=await x.s.post('czeslaw',{miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true,tekst},await x.wejdz('ania'))
 console.log('OBS',JSON.stringify({sha,tekst,http:r.s,reply:r.j.tresc}))
})
