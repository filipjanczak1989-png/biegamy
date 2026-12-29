import test from 'node:test'
import assert from 'node:assert/strict'
import {director} from './director6.mjs'
import {readFileSync} from 'node:fs'
import {candidate} from './next.mjs'
const baseline=JSON.parse(readFileSync(new URL('base135.json',import.meta.url)))
const sha=baseline.sha
test('brak formalnej nominacji mimo pełnych kontroli',()=>{
 assert.ok(baseline.complete&&!baseline.nominated)
 assert.equal(baseline.status,'BLOCK')
 assert.equal(Object.keys(baseline.checks).length,14)
 assert.ok(Object.values(baseline.checks).every(x=>x.tests>0&&x.status==='PASS'))
})
test('próba nowego wpisu rejestru wyłącznie w pamięci',()=>{
 const r={kandydat:sha,wydania:[{sha,stan:'kandydat',sekwencja:14,wersja:'1.3.5'}]}
 assert.equal(candidate(r,()=>baseline.manifest,()=>true),sha)
 assert.throws(()=>candidate(r,()=>({...baseline.manifest,version:'1.3.2'}),()=>true))
})
test('raport dyrektora rozdziela brak dowodów i niezgodne saldo',()=>{
 const steps=[{name:'setup',status:'PASS'},{name:'meter5-date',status:'FAIL'}]
 assert.match(director({sha,status:'BLOCK',steps}),/Zmiana dat i okresów.*meter5-date.log/)
 assert.match(director({sha,status:'INCOMPLETE',steps}),/Brakuje pełnych wyników/)
})
