import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const read=f=>readFileSync(f,'utf8')
assert.equal(read('reference.csv'),read('../rc36/restart.csv'))
const results=JSON.parse(read('cases.json'))
assert.deepEqual(results.map(r=>r.name),['supported','fullGrantFirst','fullCloseFirst','missingChanges','short','pending','interrupt','retry'])
assert.deepEqual(results.map(r=>r.status),['VERIFIED_OFFLINE',...Array(6).fill('HOLD'),'VERIFIED_OFFLINE'])
assert.deepEqual(results.map(r=>r.applied),[300,300,300,300,0,0,150,300])
const load=f=>read(f).trim().split('\n').slice(1).map(row=>row.split(','))
const src=load('source.csv'),after=load('after.csv')
assert.equal(src.length,500);assert.equal(after.length,500)
let safety=0,stale=0
for(let i=0;i<500;i++){
 const a=src[i],b=after[i],k=i%5
 assert.equal(+a[1],i);assert.equal(a.length,9)
 const alarm=+(k===0||k===3)
 assert.deepEqual(a.slice(3).map(Number),[alarm,alarm,+(k===4),alarm,[1,2].includes(k)?403:200,403])
 assert.equal(+a[0],k===4?2300:0)
 assert.deepEqual(a.slice(1),b.slice(1));safety++
 if(a[0]!==b[0]){assert.equal(k,4);assert.equal(+b[0],6200);stale++}
}
console.log({safety,stale,full:results[1].status,verdict:'BLOCK'})
assert.equal(stale,100)
process.exitCode=1
