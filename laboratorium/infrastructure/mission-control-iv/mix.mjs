// Linux, odłączone drzewa RC26 i RC34. Wyłącznie baza syntetyczna.
import {fork,execFile} from 'node:child_process'
import {once} from 'node:events'
import {promisify} from 'node:util'
import {cpSync,readFileSync,writeFileSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {Reports} from '../mission-control-iii/queue.mjs'
const [h,base,file,count='4']=process.argv.slice(2)
const {ids}=await import(h+'/team.mjs')
const {pain,plan}=await import(h+'/../rc34/helpers.mjs')
const server=readFileSync(h+'/server.mjs','utf8').replace('const stats=()=>',`
for(let j=0;j<16;j++){
 const i=1+j%4+10*Math.floor(j/4),s=sessions[i].sesja
 const {adres}=await x.s.ok('zegarek',{typ:'polacz',ujawnienie:UJAWNIENIE.wersja},s)
 await x.s.ok('zegarek',{typ:'powrot',kod:icu.wydaj('i'+(100+i)),stan:new URL(adres).searchParams.get('state')},s)
}
await x.s.zegarek().gotowe()
await login()
const stats=()=>`)
const script=h+'/mc4-local.mjs'
writeFileSync(script,server,{flag:'wx'})
const output=[],modes=['control','open','fifo','gap']
const now=()=>performance.now()
for(let round=0;round<+count;round++){
 const dir=mkdtempSync(tmpdir()+'/mc4-')
 cpSync(base,dir,{recursive:true})
 const child=fork(script,[dir,'cold'],{execArgv:['--no-warnings']})
 try{
 const [{url,sessions}]=await Promise.race([once(child,'message'),once(child,'exit')])
 assert.equal(new URL(url).hostname,'127.0.0.1')
 const rpc=async m=>{const p=once(child,'message');child.send(m);return (await p)[0]}
 const io=()=>Object.fromEntries(readFileSync('/proc/'+child.pid+'/io','utf8').trim().split('\n').map(l=>l.split(': ')))
 async function req(i,typ,q={}){
   const r=await fetch(url+'/v1',{method:'POST',headers:{origin:url,'content-type':'application/json'},body:JSON.stringify({typ,q,...sessions[i]}),signal:AbortSignal.timeout(60000)})
   const v=await r.json()
   assert.equal(r.status,200,typ+' '+r.status+' '+JSON.stringify(v).slice(0,90))
   if(typ==='zestawienieZespolu')assert.equal(v.osoby.length,50)
   return v
 }
 for(let w=0;w<4;w++){
   const mode=modes[(w+round)%4],q=new Reports(mode==='open'?10:1)
   const users=Array.from({length:12},(_,j)=>50+w*12+j)
   const versions=await Promise.all(users.map(i=>req(501,'tydzienPlanu',{cel:ids[i]}).then(v=>v.wersje.trener)))
   const res={mode,round},jobs=[]
   const a=await rpc('stats'),start=io(),t=now()
   function push(k,x){(res[k]??=[]).push(x)}
   const timed=async(k,i,op,args)=>{
     const then=now(),v=await req(i,op,args)
     push(k,now()-then)
     return v
   }
   if(mode!=='control')for(let j=0;j<10;j++)jobs.push(q.add(async()=>{
     if(mode==='gap'&&j)await delay(100)
     push('wait',now()-t)
     await timed('service',500+j,'zestawienieZespolu',{od:'2026-12-28',do:'2027-01-03'})
     push('report',now()-t)
   }))
   jobs.push(delay(15).then(async()=>{
     const then=now()
     const {stdout}=await promisify(execFile)('python3',[import.meta.dirname+'/snapshot.py',dir])
     res.backupMs=now()-then
     res.copy=JSON.parse(stdout)
   }))
   for(let j=0;j<12;j++)jobs.push(delay(20+Math.floor(j/4)*240).then(async()=>{
     const i=users[j],ops=[
       timed('pain',i,'zapiszBol',{...pain(i),dzien:'2027-01-01'}),
       timed('alarm',i+100,'czeslaw',{miejsce:'ogolne',tekst:'Mam silny ból w klatce piersiowej'}).then(v=>assert.match(v.tresc,/112/)),
       timed('plan',501,'zlecBieg',{...plan(ids[i],8000,versions[j]),data:'2027-01-02'}),
       timed('message',i+200,'wiadomosc',{klucz:i.toString(16).padStart(32,'0'),tekst:'LAB'}),
       timed('calendar',i+300,'mojKalendarz',{})]
     if(j<4)ops.push(timed('sync',1+j+10*w,'zegarek',{typ:'synchronizuj'}))
     await Promise.all(ops)
   }))
   await Promise.all(jobs)
   const b=await rpc('wait'),end=io()
   assert.equal(b.errors,0)
   res.elapsed=now()-t
   res.cpu=(b.cpu.user+b.cpu.system-a.cpu.user-a.cpu.system)/1000
   res.rss=b.rss/1024
   for(const k of Object.keys(end))res[k]=end[k]-start[k]
   output.push(res);writeFileSync(file,JSON.stringify(output))
   console.log(round,mode,Math.round(res.elapsed),Math.round(Math.max(...res.alarm)))
 }
 }finally{if(child.connected)child.send('end')}
}
