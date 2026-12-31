import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const lines=f=>readFileSync(f,'utf8').trim().split('\n')
const groups=['alarm','cofniecie','zmiana','zamkniety','kontrola']
let errors=0
for(const f of ['restart','kopia']){
 const [header,...body]=lines(f+'.csv')
 assert.equal(header,'i,group,A,B,plan,urgent,old,other')
 assert.equal(body.length,500)
 const counts=groups.map(group=>({group,alarm:0,plan:0,urgent:0,old200:0,other200:0,sessionDiff:0,fail:0}))
 for(const [i,row] of body.entries()){
  const [id,g,...raw]=row.split(','),k=i%5
  assert.equal(+id,i);assert.equal(g,groups[k]);assert.equal(raw.length,6)
  const [a,b,p,u,old,other]=raw.map(Number)
  for(const v of [a,b,p,u])assert.ok([0,1].includes(v))
  for(const v of [old,other])assert.ok([200,403].includes(v))
  const c=counts[k]
  c.alarm+=a;c.plan+=p;c.urgent+=u;c.old200+=+(old===200);c.other200+=+(other===200);c.sessionDiff+=+(a!==b)
  if(a!==b||a!==+(k===0)||u!==+(k===0)||p!==+(k===3||k===4)||old!==([1,2].includes(k)?403:200)||other!==(k===2?200:403)){
   c.fail++; errors++
  }
 }
 console.log(f,JSON.stringify(counts))
}
const w=lines('watch.jsonl').map(x=>JSON.parse(x))
assert.deepEqual(w.map(x=>x.mode),['kontrola','restart','kopia'])
for(const r of w){
 const control=r.mode==='kontrola'
 if(r.alarm===control||r.events.length!==+control||/interwały/i.test(r.reply)!==control)errors++
}
const [msg,l]=lines('lock.jsonl').map(x=>JSON.parse(x))
assert.ok(Number.isInteger(msg.http))
assert.equal(l.mode,'awariaZapisu')
if(!l.alarm||l.events.length||/interwały/i.test(l.reply)||!/112/.test(l.reply))errors++
console.log({errors,verdict:errors?'BLOCK':'PASS'})
if(errors)process.exitCode=1
