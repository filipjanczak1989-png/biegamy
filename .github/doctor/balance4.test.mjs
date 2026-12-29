import test from 'node:test'
import assert from 'node:assert/strict'
import {compare} from './balance4.mjs'
const original=[['a','2026-10-26',1792970100000,3200,960,'intervals'],['b','2026-11-02',1793574900000,4200,1260,'intervals']]
test('kolejność nie wpływa na zgodność',()=>assert.deepEqual(compare(original,original.toReversed()),[]))
for(const [field,change] of Object.entries({
 total:x=>x[0][3]++,day:x=>x[0][1]='2026-10-27',week:x=>x[0][1]='2026-10-25',
 month:x=>x[1][1]='2026-10-31',source:x=>x[1][5]='strava',duplicate:x=>x.push(x[0]),
 identity:x=>x[1][4]++
}))test('mutacja '+field,()=>{
 const copy=structuredClone(original)
 change(copy)
 assert.ok(compare(original,copy).includes(field))
})
