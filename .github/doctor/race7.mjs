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
const {swiat}=await import(pathToFileURL(resolve('one/convergence/swiat-fit.mjs')))
console.log(sha)
const id=n=>String(n).padStart(32,'0')
test('Z35 · wynik, korekta, DNF i przywrócenie we wszystkich podsumowaniach',async t=>{
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}})
 const user=await x.wejdz('ania'),coach=await x.wejdz('piotr','trener'),other=await x.wejdz('ela')
 const ask=(typ,q={})=>x.s.ok(typ,q,user)
 const key=id(1)
 await ask('zapiszStart',{id:key,wersja:0,nazwa:'Próba 10 km',dzien:'2026-10-10',metry:10000,cel:null})
 let wersja=1
 for(const wynik of [2710,2650,null,2700]){
  const body={id:key,wersja,stan:wynik===null?'DNF':'ukończony',wynik}
  assert.equal(await x.st('zapiszWynik',body,other),404)
  assert.equal((await ask('zapiszWynik',body)).ponowienie,false)
  assert.equal((await ask('zapiszWynik',body)).ponowienie,true)
  const stats=await ask('statystykiStartow'),own=await ask('analiza'),team=await x.s.ok('analiza',{cel:'ania'},coach)
  const times=a=>a.rekordy.filter(r=>r.dystans==='10 km').flatMap(r=>r.wyniki.filter(w=>w.skad==='zawody').map(w=>w.czas))
  const result=[stats.rekordy.map(w=>w.czas),times(own),times(team)]
  const source=own.prognozy.find(w=>w.dystans==='5 km')?.zrodlo?.czas??null
  console.log(JSON.stringify({wersja,wynik,result,source}))
  const wanted=wynik===null?[]:[wynik]
  assert.deepEqual(result,[wanted,wanted,wanted])
  assert.equal(source,wynik)
  wersja++
 }
})
