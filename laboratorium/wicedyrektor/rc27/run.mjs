import {fork} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {ids,trainers,now} from './team.mjs'
import {field} from './field.mjs'
import assert from 'node:assert/strict'
const dir=mkdtempSync(tmpdir()+'/rc27-'),A=ids.map((_,i)=>i),T=trainers.map((_,i)=>i),tr=i=>500+Math.floor(i/50)
let child,url,sessions,stats
async function start(mode,minute){
 child=fork('./server.mjs',[dir,mode,String(minute)])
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
const by=k=>A.filter(i=>field[i].kind===k),W=by('watchFirst'),P=by('phoneFirst'),L=by('late'),D=by('dnf')
const date='2026-09-27'
const phone=(i,t=field[i].t)=>[i,'telefonBiegu',{typ:'plik',tekst:JSON.stringify({v:1,typ:'biegamy-podsumowanie',trening:t})}]
const read=i=>[i,'treningi']
const state=i=>[i,'telefonBiegu',{typ:'stan'}]
const alarms=()=>T.map(k=>[500+k,'noweBole'])
const pain=i=>[i,'zapiszBol',{id:(i+555).toString(16).padStart(32,'0'),wersja:0,dzien:date,miejsce:'Kolano',strona:'lewa',nasilenie:'Silny',wplyw:'Trenuję mniej',opis:'Boli przy schodzeniu',stan:'trwa',koniec:null,dlaTrenera:true}]
const rows=[],waves=[]
async function wave(name,qs){
 const begin=performance.now()
 const res=await Promise.all(qs.map(async(q,k)=>{
  const o=await call(q)
  if(name==='crash'&&o.s===200&&!child.killed)child.kill('SIGKILL')
  rows.push([name,k,q[0],q[1],o.s,Math.round(o.ms),o.j?.stan??'',o.j?.powtorzenie??o.j?.ponowienie??''])
  return o
 }))
 const elapsed=Math.round(performance.now()-begin),ms=res.filter(r=>r.s===200).map(r=>r.ms).sort((a,b)=>a-b)
 const counts={}
 for(const r of res)counts[r.s]=(counts[r.s]||0)+1
 const w={name,n:qs.length,elapsed,counts,ms200:[.5,.95,.99,1].map(f=>Math.round(ms[Math.ceil(f*ms.length)-1])||null)}
 waves.push(w);console.log(JSON.stringify(w))
 writeFileSync('waves.json',JSON.stringify(waves,null,2))
 writeFileSync('requests.csv',['wave,k,account,op,status,ms,state,repeat',...rows.map(r=>r.join(','))].join('\n')+'\n')
 return res
}
const rpc=async m=>{const out=once(child,'message');child.send(m);return (await out)[0]}
const results={cpu:[]}
async function checkpoint(){
 const end=await rpc('stats')
 results.cpu.push({userMs:(end.cpu.user-stats.cpu.user)/1000,systemMs:(end.cpu.system-stats.cpu.system)/1000,maxRssKiB:end.rss,errors:end.errors})
 stats=end
}

const stop=async()=>{const done=once(child,'exit');child.send('end');assert.equal((await done)[0],0)}
const next=async m=>{await rpc(m);sessions=await rpc('renew')}
const get=(name,qs)=>wave(name,qs).then(a=>a.map(x=>x.j))
const coach=k=>[500+k,'zestawienieZespolu',{od:date,do:date}]
const pair=async group=>{await rpc(group);await rpc('wait')}
const save=()=>writeFileSync('audit.json',JSON.stringify(results,null,2))
try{
await start('seed',0)
await wave('gun',A.map(i=>[i,'telefonBiegu',{typ:'stan'}]))
await checkpoint()
await next(90)
const dead=once(child,'exit')
const attempts=await wave('crash',D.map(pain))
results.exit=await dead
await start('recovery',91)
const before=await get('pending',alarms())
results.confirmed=attempts.flatMap((o,k)=>o.s===200?[D[k]]:[])
results.recovered=before.flatMap(o=>o.osoby.map(v=>ids.indexOf(v.id)))
await wave('painRetry',D.map(pain))
await checkpoint()
await next(270)
await pair(W)
await wave('phone',A.filter(i=>!L.includes(i)).map(i=>phone(i)))
await pair(P)
await checkpoint()
const double=[...W,...P]
const sample=async name=>{
 const a=await get(name,double.map(read))
 results[name]=double.map((i,k)=>[i,a[k]?.wpisy?.map(w=>[w.dostawca,w.metry]),a[k]?.ile])
 console.log(name,results[name][0],results[name][50])
}
await sample('sources')
const states=await get('status',double.map(state))
const qs=states.flatMap((o,k)=>o.czekaja.map(w=>[double[k],'telefonBiegu',{typ:'rozstrzygnij',wybor:'duplikat',dziennik:o.dziennik,sesja:w.sesja}]))
console.log('questions',qs.length)
await wave('resolve',qs)
const watchState=await get('watchState',double.map(i=>[i,'zegarek',{typ:'stan'}]))
results.watches=watchState.map((w,k)=>[double[k],w.czekaja.length,w.liczby.wDzienniku,w.polaczenie.blad])
const ws=watchState.flatMap((o,k)=>o.czekaja.map(w=>[double[k],'zegarek',{typ:'rozstrzygnij',id:w.id,wybor:'duplikat',dziennik:o.dziennik}]))
await wave('resolveWatch',ws)
await wave('watchRetry',double.map(i=>[i,'zegarek',{typ:'synchronizuj'}]))
await rpc('wait')
const after=await get('watchAfter',double.map(i=>[i,'zegarek',{typ:'stan'}]))
results.watchAfter=after.map((o,k)=>[double[k],o.czekaja.length,o.liczby.wDzienniku,o.polaczenie.blad])
await wave('fileRetry',A.filter(i=>!L.includes(i)).map(i=>phone(i)))
await wave('conflict',by('clean').slice(0,10).map(i=>phone(i,{...field[i].t,metry:50000})))
await wave('invalid',by('clean').slice(10,20).map(i=>phone(i,{...field[i].t,metry:-1})))
await sample('resolved')
save()
await checkpoint()
await next(1710)
await wave('late',L.map(i=>phone(i)))
await wave('lateRetry',L.map(i=>phone(i)))
await checkpoint()
await stop()
await start('cold',1711)
const runs=await get('final',A.map(read))
const other=await wave('other',T.map(k=>[500+k,'treningi',{cel:ids[(k*50+50)%500]}]))
const coaches=await get('coach',T.map(coach))
const notices=await get('painCold',alarms())
results.notices=notices.map(o=>o.osoby.map(v=>[ids.indexOf(v.id),v.nowe,v.trwa]))
results.teams=coaches.map(o=>o.osoby.length)
results.rows=A.map(i=>{
 const o=coaches[Math.floor(i/50)].osoby.find(x=>x.id===ids[i])
 return [i,field[i].kind,field[i].t.metry,runs[i]?.ile,runs[i]?.wpisy?.map(w=>w.metry).join('+'),o?.treningi,o?.bieg?.metry]
})
await checkpoint()
save()
console.log('multiple',results.rows.filter(r=>r[3]!==1).length,'missing',results.rows.filter(r=>!r[3]).length)
}finally{if(child?.connected)child.send('end')}
