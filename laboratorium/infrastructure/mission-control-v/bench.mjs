import {fork} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,readFileSync,writeFileSync,copyFileSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {setTimeout as delay} from 'node:timers/promises'
const [h,season,out,trace]=process.argv.slice(2)
const dir=mkdtempSync(tmpdir()+'/one-146-')
if(season!=='fresh')copyFileSync(season,dir+'/klub.sqlite')
const stress=trace==='stress'
const child=fork(h+'/server.mjs',[dir,'seed','0'],{env:{...process.env,MC5_LOCAL_FAULT:stress?'yes':'no'},execArgv:['--no-warnings',stress?'--max-old-space-size=160':'--max-old-space-size=384',...(trace?['--import',import.meta.dirname+'/trace.mjs']:[])]})
const exited=once(child,'exit')
const read=()=>readFileSync('/proc/'+child.pid+'/stat','utf8').split(' ')
const rows=[]
let peak=0
const watch=setInterval(()=>{
 try{peak=Math.max(peak,+read()[23]*4096/2**20);if(peak>1024)child.kill('SIGKILL')}catch{}
},25)
try{
 const [{url,sessions}]=await Promise.race([once(child,'message'),once(child,'exit')])
 assert.equal(new URL(url).hostname,'127.0.0.1')
 const call=async(i,typ,q,signal)=>{
   const start=performance.now()
   const r=await fetch(url+'/v1',{method:'POST',headers:{origin:url,'content-type':'application/json'},body:JSON.stringify({typ,q,...sessions[i]}),signal:signal??AbortSignal.timeout(60000)})
   const v=await r.json()
   return {ms:performance.now()-start,status:r.status,v}
 }
 const report=(i,q={od:'2026-12-26',do:'2026-12-31'},signal)=>call(500+i,'zestawienieZespolu',q,signal)
 if(stress){
   assert.equal((await report(0,{labFail:true})).status,500)
   const start=performance.now()
   const batch=Array.from({length:115},(_,i)=>report(i%10).then(x=>x.status))
   const ordinary=[]
   for(let j=0;j<20;j++){
     await delay(50)
     ordinary.push(call(j,'mojKalendarz',{}).then(x=>{assert.equal(x.status,200);return x.ms}))
   }
   const maxCalendar=Math.max(...await Promise.all(ordinary)),elapsedOrdinary=performance.now()-start
   const statuses=await Promise.all(batch)
   const counts=Object.groupBy(statuses,String)
   console.log(JSON.stringify({ok:counts[200]?.length,denied:counts[503]?.length,peak,maxCalendar,elapsedOrdinary,total:performance.now()-start}))
   assert.ok(counts[200]?.length&&counts[503]?.length)
   assert.ok(statuses.every(k=>k===200||k===503))
   assert.equal((await report(0)).status,200)
   console.log('PASS after HTTP 500 and saturation')
 }else if(trace){
   const c=new AbortController()
   const pending=Array.from({length:10},(_,i)=>report(i,i===3?{od:'bad'}:undefined,i===8?c.signal:undefined).then(r=>r.status,e=>e.name))
   await delay(25);c.abort()
   const statuses=await Promise.all(pending)
   console.log('failure/abort',statuses)
   assert.equal(statuses[8],'AbortError')
   assert.ok(statuses[3]>=400)
   assert.equal((await report(1)).status,200)
   console.log('PASS after failure')
 }else{
   const counts=[0,1,2,5,10]
   for(let round=0;round<5;round++)for(let wave=0;wave<5;wave++){
     const n=counts[(wave+round)%5],base=rows.length*30
     const before=read(),start=performance.now()
     const jobs=Array.from({length:n},(_,i)=>report(i).then(x=>{
       assert.equal(x.status,200);assert.equal(x.v.osoby.length,50);return x.ms
     }))
     const pain=await Promise.all(Array.from({length:30},async(_,j)=>{
       const i=(base+j)%500
       const x=await call(i,'zapiszBol',{id:(base+j+555).toString(16).padStart(32,'0'),wersja:0,dzien:'2026-12-31',miejsce:'Kolano',strona:'lewa',nasilenie:'Silny',wplyw:'Trenuję mniej',opis:'RC29-'+(base+j),stan:'trwa',koniec:null,dlaTrenera:true})
       assert.equal(x.status,200);return x.ms
     }))
     const reports=await Promise.all(jobs)
     const end=read(),cpuTicks=+end[13]+ +end[14]-before[13]-before[14]
     rows.push({round,n,pain,reports,peak,cpuTicks,elapsed:performance.now()-start,bytes:statSync(dir+'/klub.sqlite').size})
     writeFileSync(out,JSON.stringify(rows))
     console.log(round,n,Math.round(Math.max(...pain)),Math.round(peak))
   }
 }
}finally{
 clearInterval(watch)
 if(child.connected)child.send('end')
 assert.equal((await exited)[0],0)
}
