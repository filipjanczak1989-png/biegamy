import {fork} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,writeFileSync,copyFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {ids,trainers,now} from './team.mjs'
import {schedule,day} from './season.mjs'
import assert from 'node:assert/strict'
const dir=mkdtempSync(tmpdir()+'/rc26-'),A=ids.map((_,i)=>i),T=trainers.map((_,i)=>i),tr=i=>500+Math.floor(i/50)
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
copyFileSync(process.env.RC24+'/klub.sqlite',dir+'/klub.sqlite')
const roster=A.map(schedule), watches=A.filter(i=>i%10===0)
const run=(i,j)=>[i,'zapiszReczny',{utc:now+(j?1:-61)*60000,metry:(j?2000:4500)+i,czas:j?720:1500,wersja:roster[i].runs.length+j,potwierdzam:true}]
const plan=i=>[tr(i),'zlecBieg',{cel:ids[i],id:null,typ:'Spokojny bieg',metry:6200+i,data:day(365),wersja:roster[i].plan.length}]
const sync=i=>[i,'zegarek',{typ:'synchronizuj'}]
await start('seed')
const rows=[],waves=[]
async function wave(name,qs){
 const begin=performance.now()
 const res=await Promise.all(qs.map(async(q,k)=>{
  const o=await call(q)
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

try{
await checkpoint()
const peak=await wave('23-59',[...A.map(i=>run(i,0)),...T.map(k=>plan(k*50))])
await checkpoint()
await rpc(1)
await wave('00-00-retry',A.map(i=>run(i,0)))
await rpc(21)
const next=await wave('00-20',[...A.map(i=>i%10===0?sync(i):run(i,1)),...T.map(k=>plan(k*50+1))])
await rpc('wait')
await checkpoint()
await rpc(41)
await wave('expired',A.map(i=>i%10===0?sync(i):run(i,1)))
sessions=await rpc('renew')
await wave('00-40-replay',A.map(i=>i%10===0?sync(i):run(i,1)))
await rpc('wait')
const inspect=async name=>{
 const z=await wave(name,watches.map(i=>[i,'treningi']))
 results[name]=watches.map((i,k)=>[i,z[k].j?.wpisy?.filter(w=>w.dostawca==='intervals').map(w=>[w.metry,w.dzien])])
}
await inspect('before')
await checkpoint()
const done=once(child,'exit')
child.send('end')
assert.equal((await done)[0],0)
await start('cold')
await inspect('after')
const report=(i,a,b)=>[i,'raportTreningow',{od:day(a),do:day(b)}]
const summary=(k,a,b)=>[500+k,'zestawienieZespolu',{od:day(a),do:day(b)}]
const old=await wave('annual',A.map(i=>report(i,0,364)))
await checkpoint()
const fresh=await wave('january',A.map(i=>report(i,365,365)))
const week=await wave('week',T.map(k=>summary(k,361,367)))
const jan=await wave('january-coach',T.map(k=>summary(k,365,365)))
await checkpoint()
const errors=[]
const csv=['index,expectedDecYear,actualDecYear,expectedJan,actualJan,weekMeters,coachWeekMeters,expectedJanPlan,actualJanPlan']
for(const i of A){
 const {runs,plan}=roster[i],watch=i%10===0
 const prev=4500+i+(watch?1200+i:0),today=(watch?1400:2000)+i
 const total=runs.reduce((n,r)=>n+r.metry,prev),last=runs.filter(r=>r.d>=361)
 const sum=last.reduce((n,r)=>n+r.metry,prev+today)
 const a=old[i].j?.grupy?.bieg,b=fresh[i].j?.grupy?.bieg
 const w=week[Math.floor(i/50)].j?.osoby?.find(o=>o.id===ids[i])
 const j=jan[Math.floor(i/50)].j?.osoby?.find(o=>o.id===ids[i])
 const expected=i%50<2?6200+i:0
 const check=(field,x,y)=>{if(x!==y)errors.push([i,field,x,y])}
 check('year',total,a?.metry);check('runs',runs.length+1+Number(watch),a?.ile)
 check('plans',plan.length,a?.plan.jednostek)
 check('jan',today,b?.metry);check('janCount',1,b?.ile)
 check('janPlan',expected,b?.plan.metry)
 check('date','2027-01-01',fresh[i].j?.dzis)
 check('week',sum,w?.bieg?.metry);check('weekCount',last.length+2+Number(watch),w?.treningi)
 check('coachJan',today,j?.bieg?.metry);check('coachPlan',Number(expected>0),j?.plan?.jednostek)
 csv.push([i,total,a?.metry,today,b?.metry,sum,w?.bieg?.metry,expected,b?.plan.metry].join(','))
}
results.errors=errors
writeFileSync('totals.csv',csv.join('\n')+'\n')
writeFileSync('audit.json',JSON.stringify(results,null,2))
console.log('errors',errors.length,errors.slice(0,5))
}finally{if(child.connected)child.send('end')}
