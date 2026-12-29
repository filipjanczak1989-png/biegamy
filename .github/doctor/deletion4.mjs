import {DatabaseSync} from 'node:sqlite'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const sha=process.argv[2]
assert.match(sha,/^[a-f0-9]{40}$/)
assert.equal(git('rev-parse','HEAD'),sha)
assert.equal(git('status','--porcelain'),'')
import test from 'node:test'
const {miasto}=await import(pathToFileURL(resolve('one/miasto/fabianka.mjs')))
const {SYSTEM}=await import(pathToFileURL(resolve('one/genesis/genesis.mjs')))
console.log(sha)
for(const revoke of [false,true])for(const refresh of [false,true])for(const action of ['add','withdraw']){
 test(JSON.stringify({revoke,refresh,action}),async t=>{
  const {s,ja,g}=await miasto(t)
  const read=async()=> (await s.ok('udzialUlica',{op:'plan'},ja)).ulice[0].metry
  const user=await s.zaloguj('ola','bm','zawodnik')
  await s.ok('udzialUlica',{op:'dolacz',id:'fabianka',wersja:1,zgoda:true},user)
  const base=await read()
  assert.equal(base,86000)
  const w=await s.ok('zapiszReczny',{utc:Date.UTC(2026,11,21,8),metry:4257,czas:1337,wersja:0,potwierdzam:true},user)
  if(action==='withdraw'){
   assert.equal(await read(),base+4257)
   await s.ok('koryguj',{id:w.id,dostawca:'reczny',operacja:'wycofaj',wersja:1},user)
  }
  const expected=action==='add'?4257:0
  if(refresh)assert.equal(await read(),base+expected)
  if(revoke)g.odbierzRole('ewa',{org:'bm',konto:'ola',rola:'zawodnik',powod:'test'})
  g.usunKonto(SYSTEM,{konto:'ola',powod:'decyzja-operatora'})
  const result=await read()
  assert.ok(Number.isInteger(result))
  const actual=result-base
  console.log(JSON.stringify({revoke,refresh,action,expected,actual,missing:Math.max(0,expected-actual),excess:Math.max(0,actual-expected)}))
  assert.equal(actual,expected)
 })
}
