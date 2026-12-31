import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const rows=file=>readFileSync(file+'.log','utf8').split('\n').filter(l=>l.startsWith('{')).map(l=>JSON.parse(l))
const list=rows('month')
assert.equal(list.length,6)
for(const [r,v] of list.entries()){
 assert.deepEqual([v.round,v.runs,v.metres,v.badges],[r,1500,11749500,4500])
 assert.ok(Object.values(v.issues).every(x=>x===0))
 if(!r)continue
 assert.equal(v.before,[0,1500,1000,500,1000,500][r])
 assert.equal(v.refilled,1500-v.before)
 assert.deepEqual([v.fitRepeat,v.confirmed,v.oldDenied,v.newAllowed,v.plans],[300,500,200,100,300])
 assert.deepEqual(v.fitHTTP,{200:300,403:100,404:100})
}
for(const version of ['before','after']){
 const log=rows('clock-'+version)
 assert.deepEqual(log[0].warsaw,['02:10','02:10'])
 for(const k of ['dst','shift2','shift3','edge'])assert.equal(log.find(v=>v.kind===k).counts[version==='before'?'inny':'moze'],500)
 for(const k of ['phone','outside','separate'])assert.equal(log.find(v=>v.kind===k).counts.inny,500)
 assert.equal(log.find(v=>v.kind==='same').counts['ten sam'],500)
 assert.deepEqual(log.filter(v=>v.j===1).map(v=>v.metres.length),version==='before'?[2,2]:[1,1])
 if(version==='after')assert.deepEqual(log.filter(v=>v.wybor).map(v=>v.afterFiveRetries.length),[1,2])
}
assert.deepEqual(rows('safety').map(v=>[v.d,v.active,v.closed]),[1,10,20,29,30].map(d=>[d,d<30,false]))
console.log('Reproduced the reported observations including the risks.')
