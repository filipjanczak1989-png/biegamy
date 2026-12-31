import {fork} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,writeFileSync,cpSync,mkdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {ids,trainers,now} from './team.mjs'
import assert from 'node:assert/strict'
const root=mkdtempSync(tmpdir()+'/rc29-'),A=ids.map((_,i)=>i),T=trainers.map((_,i)=>i),tr=i=>500+Math.floor(i/50)
let dir=root+'/live',child,url,sessions,stats
async function start(mode,minutes=0){
 child=fork('./server.mjs',[dir,mode,String(minutes)])
 const result=await Promise.race([once(child,'message'),once(child,'exit')])
 ;({url,sessions,stats}=result[0])
 assert.ok(url)
 console.log('ready',stats)
}
const call=async ([i,typ,q={}],signal)=>{
 const t=performance.now()
 try{
 const r=await fetch(url+'/v1',{method:'POST',headers:{origin:url,'content-type':'application/json'},body:JSON.stringify({typ,q,...sessions[i]}),signal})
 return {s:r.status,j:await r.json(),ms:performance.now()-t}
 }catch(e){return {s:e.cause?.code||e.name,ms:performance.now()-t}}
}
mkdirSync(dir)
const log=[],summary={}
const rpc=async m=>{const p=once(child,'message');child.send(m);return (await p)[0]}
async function end(){
 const exit=once(child,'exit')
 child.send('end')
 assert.equal((await exit)[0],0)
}
const run=(i,n)=>[i,'zapiszReczny',{utc:now-(n?1:25)*3600000,metry:5000+i+n*2000,czas:1600,wersja:n,potwierdzam:true}]
const pain=i=>[i,'zapiszBol',{id:(i+555).toString(16).padStart(32,'0'),wersja:0,dzien:'2026-07-06',miejsce:'Kolano',strona:'lewa',nasilenie:'Silny',wplyw:'Trenuję mniej',opis:'RC29-'+i,stan:'trwa',koniec:null,dlaTrenera:true}]
const reports=T.map(k=>[500+k,'zestawienieZespolu',{od:'2026-07-01',do:'2026-07-06'}])
async function wave(name,qs,hook=()=>{}){
 const responses=await Promise.all(qs.map(async(q,k)=>{
  const o=await call(q)
  hook(o,k)
  log.push([name,q[0],q[1],o.s,Math.round(o.ms)])
  return o
 }))
 const times=responses.filter(o=>o.s===200).map(o=>o.ms).sort((a,b)=>a-b)
 const counts={}
 for(const r of responses)counts[r.s]=(counts[r.s]||0)+1
 summary[name]={counts,p95ms:Math.round(times[Math.ceil(.95*times.length)-1])||null}
 console.log(name,summary[name])
 return responses
}
const all=res=>assert.ok(res.every(o=>o.s===200))
try{
 await start('seed')
 all(await wave('seed',A.map(i=>run(i,0))))
 await end()
 cpSync(dir,root+'/backup',{recursive:true})
 await start('load',1)
 all(await wave('alone',A.slice(0,30).map(pain)))
 const r=wave('reports',reports)
 all(await wave('parallel',A.slice(30,60).map(pain)))
 const result=await r
 all(result)
 console.log(Object.keys(result[0].j),result[0].j.osoby?.length)
 for(const o of result)assert.equal(o.j.osoby.length,50)
 const serial=(async()=>{for(const q of reports)assert.equal((await call(q)).s,200)})()
 all(await wave('serial',A.slice(60,90).map(pain)))
 await serial
 const jobs=A.flatMap(i=>i%5===0?[run(i,1),pain(90+i/5)]:[run(i,1)])
 const exit=once(child,'exit')
 let n=0,stopped=false,revoked=false
 const stop=()=>{if(n>=100&&revoked&&!stopped){stopped=true;child.kill('SIGKILL')}}
 const pressure=wave('crashReports',reports)
 const writes=wave('crash',jobs,o=>{if(o.s===200)n++;stop()})
 assert.equal((await rpc('revoke')).errors,0)
 revoked=true
 stop()
 const responses=await writes
 await pressure
 assert.ok(stopped)
 assert.equal((await exit)[1],'SIGKILL')
 assert.ok(n<jobs.length)
 await start('recovery',2)
 const reads=jobs.map(([i,op])=>[i,op==='zapiszBol'?'bol':'treningi'])
 const seen=(o,q)=>q[1]==='zapiszBol'?o.j.zgloszenia.filter(z=>z.opis===q[2].opis).length:o.j.wpisy.filter(w=>w.metry===q[2].metry).length
 const state=await wave('postCrash',reads)
 all(state)
 const retry=[],ledger=['athlete,op,status,found,retry']
 for(const [k,q] of jobs.entries()){
  const found=seen(state[k],q)
  assert.ok(found<=1)
  if(responses[k].s===200)assert.equal(found,1)
  if(!found)retry.push(q)
  ledger.push([q[0],q[1],responses[k].s,found,+!found].join(','))
 }
 writeFileSync('ledger.csv',ledger.join('\n')+'\n')
 console.log('replay',retry.length)
 all(await wave('retry',retry))
 const replay=await wave('duplicate',jobs.slice(0,60))
 assert.ok(replay.every(o=>[200,409].includes(o.s)))
 const revokedIDs=A.slice(490)
 const checks=revokedIDs.flatMap(i=>['bol','treningi'].map(op=>[tr(i),op,{cel:ids[i]}]))
 assert.ok((await wave('revoked',checks)).every(o=>o.s===403))
 await end()
 await start('audit',3)
 const owner=await wave('owner',A.map(i=>[i,'treningi']))
 all(owner)
 for(const [i,o] of owner.entries())assert.deepEqual(o.j.wpisy.map(w=>w.metry).sort(),[5000+i,7000+i])
 const coachReads=A.slice(0,490).map(i=>[tr(i),'treningi',{cel:ids[i]}])
 const coachState=await wave('coach',coachReads)
 all(coachState)
 for(const [i,o] of coachState.entries())assert.deepEqual(o.j.wpisy.map(w=>w.metry).sort(),[5000+i,7000+i])
 for(const side of ['owner','coach']){
  const b=await wave(side+'Pain',A.slice(0,190).map(i=>side==='owner'?[i,'bol']:[tr(i),'bol',{cel:ids[i]}]))
  all(b)
  for(const [i,o] of b.entries())assert.deepEqual(o.j.zgloszenia.map(z=>z.opis),['RC29-'+i])
 }
 assert.ok((await wave('stillRevoked',checks)).every(o=>o.s===403))
 await end()
 dir=root+'/restore'
 cpSync(root+'/backup',dir,{recursive:true})
 await start('restore',4)
 const baseline=await wave('restore',A.map(i=>[i,'treningi']))
 all(baseline)
 for(const [i,o] of baseline.entries())assert.deepEqual(o.j.wpisy.map(w=>w.metry),[5000+i])
 await rpc('revoke')
 await end()
 writeFileSync('summary.json',JSON.stringify(summary,null,2)+'\n')
 writeFileSync('requests.csv',['wave,account,op,status,ms',...log.map(row=>row.join(','))].join('\n')+'\n')
}finally{
 if(child?.exitCode===null&&!child.signalCode)child.kill('SIGKILL')
 rmSync(root,{recursive:true,force:true})
}
