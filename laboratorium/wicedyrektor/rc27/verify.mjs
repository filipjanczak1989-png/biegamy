import {field} from './field.mjs'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
const json=p=>JSON.parse(readFileSync(p+'.json'))
const a=json('audit'),w=json('waves'),orders=json('order')
const r=readFileSync('requests.csv','utf8').trim().split('\n').slice(1).map(l=>l.split(','))
assert.equal(field.length,500)
assert.equal(a.exit[1],'SIGKILL')
assert.ok(a.confirmed.length>0&&a.confirmed.length<50)
assert.ok(a.confirmed.every(i=>a.recovered.includes(i)))
assert.equal(a.rows.length,500)
assert.ok(a.cpu.every(v=>!v.errors))
assert.deepEqual(a.teams,Array(10).fill(50))
assert.equal(a.notices.length,10)
for(const [k,list] of a.notices.entries())assert.deepEqual(list.sort((x,y)=>x[0]-y[0]),[15,16,17,18,19].map(i=>[i+k*50,1,1]))
for(const [k,[i,kind,phone,n,m,count,coach]] of a.rows.entries()){
 const f=field[k],expected=kind==='watchFirst'?42195:phone
 assert.deepEqual([i,kind,phone,n,+m,count,coach],[k,f.kind,f.t.metry,1,expected,1,expected])
 if(['tunnel','shortGPS'].includes(kind))assert.ok(f.lost&&f.back)
 if(kind==='tunnel')assert.ok(f.t.szacowaneM>0)
 if(kind==='shortGPS')assert.equal(f.t.szacowaneM,0)
}
for(const v of w){
 const rows=r.filter(x=>x[0]===v.name)
 assert.equal(rows.length,v.n)
 if(v.name!=='crash')assert.deepEqual(v.counts,{[({invalid:400,other:403})[v.name]??200]:v.n},v.name)
}
assert.equal(a.watchAfter.length,100)
for(const [i,n,m,e] of a.watchAfter)assert.deepEqual([n,m,e],[0,Number(i%50<5),null])
for(const name of ['resolve','resolveWatch'])assert.equal(r.filter(x=>x[0]===name&&x[6]==='duplikat').length,50)
assert.equal(r.filter(x=>x[0]==='conflict'&&x[6]==='inna-tresc').length,10)
assert.deepEqual(orders.map(o=>o.marathon),[true,false])
writeFileSync('finish.csv',['i,group,phone,athleteCount,athleteMeters,coachCount,coachMeters',...a.rows.map(v=>v.join(','))].join('\n')+'\n')
console.log('PASS',r.length,'requests',Math.round(Math.max(...a.cpu.map(c=>c.maxRssKiB))/1024),'MiB',field.reduce((n,f)=>n+f.events,0),'events')
