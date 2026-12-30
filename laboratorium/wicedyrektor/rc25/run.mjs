import {fork} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {ids,trainers,now} from './team.mjs'
import {plik,okrazenia,zlecenie} from '../../../one/convergence/fit-probny.mjs'
import assert from 'node:assert/strict'
const dir=mkdtempSync(tmpdir()+'/rc25-'),A=ids.map((_,i)=>i),T=trainers.map((_,i)=>i),tr=i=>500+Math.floor(i/50)
let child,url,sessions,stats
async function start(mode){
 child=fork('./server.mjs',[dir,mode])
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
const date='2026-12-28',run=(i,v=0)=>[i,'zapiszReczny',{utc:now-(v+1)*3600000,metry:5000+i+v*1000,czas:1600,wersja:v,potwierdzam:true}]
const plan=i=>[tr(i),'zlecBieg',zlecenie(ids[i],date)]
const fit=i=>[i,'importFit',plik(okrazenia(now-7200000+i*1000))]
const pain=i=>[i,'zapiszBol',{id:(i+555).toString(16).padStart(32,'0'),wersja:0,dzien:date,miejsce:'Kolano',strona:'lewa',nasilenie:'Silny',wplyw:'Trenuję mniej',opis:'Boli przy schodzeniu',stan:'trwa',koniec:null,dlaTrenera:true}]
await start('seed')
const rows=[],waves=[]
async function wave(name,qs,mode){
 const begin=performance.now(),abort=new AbortController()
 let cut=false
 const res=await Promise.all(qs.map(async(q,k)=>{
  const o=await call(q,mode==='drop'?abort.signal:undefined)
  if(mode&&!cut&&o.s===200){
    cut=true
    if(mode==='drop')abort.abort()
    else child.kill('SIGKILL')
  }
  rows.push([name,k,q[0],q[1],o.s,Math.round(o.ms),o.j?.powtorzenie??o.j?.ponowienie??''])
  return o
 }))
 const elapsed=Math.round(performance.now()-begin),ms=res.filter(r=>r.s===200).map(r=>r.ms).sort((a,b)=>a-b)
 const counts={}
 for(const r of res)counts[r.s]=(counts[r.s]||0)+1
 const w={name,n:qs.length,elapsed,counts,ms200:[.5,.95,.99,1].map(f=>Math.round(ms[Math.ceil(f*ms.length)-1])||null)}
 waves.push(w);console.log(JSON.stringify(w))
 writeFileSync('waves.json',JSON.stringify(waves,null,2))
 writeFileSync('requests.csv',['wave,k,account,op,status,ms,repeat',...rows.map(r=>r.join(','))].join('\n')+'\n')
 return res
}
const rpc=async m=>{const out=once(child,'message');child.send(m);return (await out)[0]}
const results={cpu:[]}
async function checkpoint(){
 const end=await rpc('stats')
 results.cpu.push({userMs:(end.cpu.user-stats.cpu.user)/1000,systemMs:(end.cpu.system-stats.cpu.system)/1000,maxRssKiB:end.rss,errors:end.errors})
 stats=end
}
const F=A.filter(i=>i%50<10),P=A.filter(i=>i%50>=10&&i%50<15),R=A.filter(i=>i%50>=15)
const revoke=T.map(k=>k*50+49),targets=T.map(k=>k*50+20)
const read=i=>[i,'treningi'],byCoach=i=>[tr(i),'treningi',{cel:ids[i]}]
const modify=(i,m)=>[tr(i),'zlecBieg',{cel:ids[i],id:1,wersja:1,typ:'Spokojny bieg',metry:m,data:date}]
const del=i=>[tr(i),'decyzjaBiegu',{cel:ids[i],id:1,wersja:1,decyzja:'odwołano'}]
try{
await wave('setup',F.map(plan))
await checkpoint()
const peak=await wave('18h', [...A.map(i=>F.includes(i)?fit(i):P.includes(i)?pain(i):run(i)),...targets.map(plan)])
await checkpoint()
const replay=await wave('retry',A.map(i=>F.includes(i)?fit(i):P.includes(i)?pain(i):run(i)))
const conflicts=await wave('race',targets.flatMap((i,k)=>k%2?[del(i),modify(i,5300)]:[modify(i,5300),del(i)]))
await wave('allowed',revoke.map(byCoach))
const parallel=wave('inflight',R.map(byCoach))
await rpc('revoke')
await parallel
await wave('revoked',revoke.map(byCoach))
async function reboot(){
 const done=once(child,'exit')
 child.send('end')
 assert.equal((await done)[0],0)
 await start('cold')
}
await reboot()
await wave('renewed',revoke.map(byCoach))
await wave('control',targets.map(byCoach))
await wave('wrongTeam',revoke.map(i=>[(tr(i)-499)%10+500,'treningi',{cel:ids[i]}]))
const D=R.slice(0,100),K=R.slice(100)
await wave('lost',D.map(i=>run(i,1)),'drop')
await wave('retryLost',D.map(i=>run(i,1)))
await checkpoint()
const death=once(child,'exit')
const before=await wave('crash',K.map(i=>run(i,1)),'kill')
console.log('exit',await death)
await start('restart')
const prior=await wave('recovered',K.map(read))
const has=(o,i)=>o.j?.wpisy?.filter(w=>w.metry===6000+i).length
results.crash=K.map((i,k)=>[i,before[k].s,has(prior[k],i)])
await wave('retryCrash',K.map(i=>run(i,1)))
const runs=await wave('runs',R.map(read))
const fits=await wave('fits',F.map(i=>[i,'rejestrFit']))
const pains=await wave('pain',T.map(k=>[500+k,'noweBole']))
const plans=await wave('plans',targets.map(i=>[tr(i),'historiaBiegow',{cel:ids[i],kalendarz:true}]))
const denied=await wave('revokedCold',revoke.map(byCoach))
results.badRuns=R.filter((i,k)=>JSON.stringify(runs[k].j?.wpisy?.map(w=>w.metry).sort())!==JSON.stringify([5000+i,6000+i]))
results.badFits=F.filter((i,k)=>{let a=fits[k].j?.wpisy;return a?.length!==1||a[0].start!==now-7200000+i*1000||a[0].metry!==12000})
results.badPain=T.filter(k=>{const o=pains[k].j;return o?.nowe!==5||P.filter(i=>tr(i)===500+k).some(i=>!o.osoby.some(v=>v.id===ids[i]&&v.nowe===1&&v.trwa===1))})
results.race=targets.map((i,k)=>[i,conflicts[k*2+k%2].s,conflicts[k*2+1-k%2].s,plans[k].j?.biegi?.wersja,plans[k].j?.biegi?.plan.map(x=>x.metry),plans[k].j?.biegi?.odwolane.length])
results.badAccess=denied.filter(o=>o.s===200||o.j?.wpisy?.length).length
const corrections=R.slice(0,40).map((i,k)=>[i,'koryguj',{id:runs[k].j.wpisy.find(w=>w.metry===5000+i).id,dostawca:'reczny',wersja:2,...(k%2?{operacja:'wycofaj'}:{operacja:'dystans',metry:7200+i})}])
await wave('edits',corrections)
await checkpoint()
await reboot()
const edited=await wave('checkEdits',R.slice(0,40).map(read))
results.badEdits=edited.flatMap((o,k)=>{
 const i=R[k],m=o.j?.wpisy?.map(w=>w.metry).sort()
 return JSON.stringify(m)===JSON.stringify(k%2?[6000+i]:[6000+i,7200+i])?[]:[[i,m]]
})
await checkpoint()
writeFileSync('audit.json',JSON.stringify(results,null,2))
console.log({...results,crash:results.crash.filter(r=>r[1]===200&&r[2]!==1)})
}finally{if(child.connected)child.send('end')}
