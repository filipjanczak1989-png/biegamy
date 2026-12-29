import {test} from 'node:test'
import assert from 'node:assert/strict'
import {periods,reconcile} from './periods5.mjs'
const original=[['a','2025-12-31',1767221700000,4257,1337,'intervals'],['b','2026-01-05',1767600000000,4257,1337,'manual']]
test('granica roku kalendarzowego wewnątrz tygodnia',()=>{
 const x=reconcile(original,[['a','2026-01-01',1767225700000,4257,1337,'intervals'],original[1]])
 assert.equal(x.delta,0)
 assert.equal(x.falseMatch,true)
 assert.deepEqual([...new Set(x.differences.map(r=>r[0]))],['day','month','year'])
})
test('zmiana niedziela–poniedziałek przy równych sumach',()=>{
 const x=reconcile(original,[original[0],['b','2026-01-04',1767540000000,4257,1337,'manual']])
 assert.ok(x.falseMatch)
 assert.deepEqual(x.differences.filter(d=>d[0]==='week'),[['week','2025-12-29',4257],['week','2026-01-05',-4257]])
})
for(const [what,i] of [['id',0],['UTC',2],['czas',4],['źródło',5]])test('podmiana '+what+' bez zmiany salda',()=>{
 const copy=structuredClone(original)
 copy[0][i]=[1,2,4].includes(i)?copy[0][i]+1:'inny'
 assert.equal(reconcile(original,copy).falseMatch,true)
})
test('brak metra i odwrócona kolejność',()=>{
 assert.equal(reconcile(original,original.toReversed()).falseMatch,false)
 const copy=structuredClone(original)
 copy[0][3]--
 assert.equal(reconcile(original,copy).delta,-1)
})
test('nieprawidłowy dzień i ułamek metra nie dają zgodności',()=>{
 assert.throws(()=>periods([[0,'2026-02-29',0,1]]))
 assert.throws(()=>periods([[0,'2026-02-28',0,1.1]]))
})
