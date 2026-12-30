import fs from 'node:fs'
import assert from 'node:assert/strict'
let baseline
const report=[]
for(const file of process.argv.slice(2)){
 const {sha,cfg,log,memories}=JSON.parse(fs.readFileSync(file))
 const bank=log.map(({name,id,user,consent,time,text})=>({name,id,user,consent,time,text}))
 assert.equal(bank.length,130)
 if(baseline)assert.deepEqual(bank,baseline)
 baseline=bank
 fs.writeFileSync((cfg==='krotka'?'short':sha.slice(0,8))+'.jsonl',log.map(x=>JSON.stringify(x)).join('\n')+'\n')
 const probes={}
 for(const id of ['now','aside','month','other']){
  const rows=log.filter(x=>x.id===id)
  assert.equal(rows.length,memories.length)
  probes[id]=rows.filter(x=>JSON.stringify(x.messages??[]).includes(x.name)).map(x=>x.name)
 }
 const long=log.filter(x=>x.name==='maraton')
 const cost=rows=>{
  const calls=rows.filter(x=>x.input),chars=calls.reduce((n,x)=>n+x.input,0)
  const monthly=(ratio,output)=>30*(chars/ratio*.1+calls.length*output*.5)/1e6
  return {calls:calls.length,chars,monthlyUSD:monthly(2.2,60),low:monthly(3,30),high:monthly(1.6,100)}
 }
 report.push({sha,mode:sha.startsWith('37')?'II':cfg,probes,total:cost(log),long:cost(long),first12:cost(long.slice(0,12)),last12:cost(long.slice(-12)),held:log.filter(x=>x.name==='safety').map(x=>x.held),filters:log.filter(x=>x.id==='filter').map(({name,output,silent})=>({name,output,silent}))})
}
fs.writeFileSync('summary.json',JSON.stringify(report,null,2)+'\n')
