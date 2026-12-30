import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const json=p=>JSON.parse(readFileSync(p+'.json'))
const csv=p=>readFileSync(p+'.csv','utf8').trim().split('\n').slice(1).map(l=>l.split(','))
const a=json('audit'),w=json('waves'),s=json('season'),r=csv('requests'),d=csv('totals')
assert.equal(s.n,500)
assert.equal(a.errors.length,0)
assert.ok(a.cpu.every(c=>c.errors===0))
assert.deepEqual(a.before,a.after)
assert.equal(a.after.length,50)
for(const [k,[i,entries]] of a.after.entries()){
 assert.equal(i,k*10)
 assert.deepEqual(entries,[[1400+i,'2027-01-01'],[1200+i,'2026-12-31']])
}
assert.equal(r.length,3640)
for(const v of w){
 const rows=r.filter(x=>x[0]===v.name)
 assert.equal(rows.length,v.n)
 assert.equal(new Set(rows.map(x=>x[2])).size,v.n)
 assert.ok(rows.every(x=>x[4]===(v.name==='expired'?'401':'200')))
}
assert.equal(r.filter(x=>x[6]==='true').length,950)
assert.equal(d.length,500)
assert.equal(csv('records').length,500)
const sum=k=>d.reduce((n,x)=>n+Number(x[k]),0)
for(const [i,row] of d.entries()){
 assert.equal(+row[0],i)
 for(const j of [1,3,5,7])assert.equal(+row[j],+row[j+1])
}
console.log({requests:r.length,yearMeters:sum(2),janMeters:sum(4),weekMeters:sum(6),plannedJan:sum(8),peakMiB:Math.round(Math.max(...a.cpu.map(c=>c.maxRssKiB))/1024)})
