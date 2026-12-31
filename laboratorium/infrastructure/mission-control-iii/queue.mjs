// Wyłącznie lokalny generator ruchu RC26. Limit dotyczy raportów.
import {fork,spawn} from 'node:child_process'
import {once} from 'node:events'
import {cpSync,mkdtempSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'
export class Reports {
 constructor(n,cap=20){
   assert(Number.isInteger(n)&&n>=1&&n<=10)
   this.n=n;this.cap=cap;this.running=0;this.jobs=[];this.peak=0
 }
 add(work,valid=()=>true){
   if(this.jobs.length>=this.cap)return Promise.reject(Error('busy'))
   return new Promise((ok,no)=>{this.jobs.push({work,valid,ok,no});this.next()})
 }
 next(){
   while(this.jobs.length && this.running<this.n){
     const x=this.jobs.shift()
     this.running++;this.peak=Math.max(this.running,this.peak)
     Promise.resolve().then(()=>{if(!x.valid())throw Error('expired');return x.work()})
       .then(v=>{if(!x.valid())throw Error('expired');return v}).then(x.ok,x.no)
       .finally(()=>{this.running--;this.next()})
   }
 }
}
if(import.meta.main){
 const [home,base,file,rounds='5']=process.argv.slice(2)
 const {schedule}=await import(pathToFileURL(home+'/season.mjs'))
 const dir=mkdtempSync(tmpdir()+'/ec-q-')
 cpSync(base,dir,{recursive:true})
 const child=fork(home+'/server.mjs',[dir,'cold'],{execArgv:['--no-warnings']})
 let guard
 try{
 const [{url,sessions}]=await Promise.race([once(child,'message'),once(child,'exit')])
 assert.equal(new URL(url).hostname,'127.0.0.1')
 guard=spawn('python3',[import.meta.dirname+'/../mission-control-ii/limit.py',child.pid,'.5','1'],{stdio:['pipe','pipe','inherit']})
 assert.equal(String((await Promise.race([once(guard.stdout,'data'),once(guard,'exit')]))[0]).trim(),'ready')
 const rpc=async()=>{const p=once(child,'message');child.send('stats');return (await p)[0]}
 async function request(i,typ,q={}){
   const t=performance.now()
   const r=await fetch(url+'/v1',{method:'POST',headers:{origin:url,'content-type':'application/json'},body:JSON.stringify({typ,q,...sessions[i]}),signal:AbortSignal.timeout(60000)})
   const data=await r.json()
   assert.equal(r.status,200,typ+' '+r.status+' '+JSON.stringify(data).slice(0,100))
   if(typ==='zestawienieZespolu')assert.equal(data.osoby.length,50)
   return performance.now()-t
 }
 const rows=[],limits=[1,2,3,5,10]
 let k=0
 async function wave(limit,round){
   const id=rows.length,queue=new Reports(limit||1),from=await rpc(),t=performance.now()
   const result={limit,round,wait:[],service:[],total:[],messages:[],pain:[],calendar:[],training:[]}
   const jobs=Array.from({length:limit?10:0},(_,j)=>queue.add(async()=>{
     result.wait.push(performance.now()-t)
     result.service.push(await request(500+j,'zestawienieZespolu',id%2?{od:'2027-01-01',do:'2027-01-01'}:{od:'2026-12-28',do:'2027-01-03'}))
     result.total.push(performance.now()-t)
   }))
   for(const at of [20,550,1100,1650])jobs.push(delay(at).then(async()=>{
     const all=[]
     for(let z=0;z<4;z++){
       const i=1+k+Math.floor(k/9);k++
       assert(i<500)
       const key=(10000+k).toString(16).padStart(32,'0')
       const go=(field,index,op,q)=>all.push(request(index,op,q).then(ms=>result[field].push(ms)))
       go('training',i,'zapiszReczny',{utc:Date.parse('2026-12-31T15:00:00Z'),metry:3333+i,czas:1050,wersja:schedule(i).runs.length+2,potwierdzam:true})
       go('messages',(i+100)%500,'wiadomosc',{klucz:key,tekst:'LAB '+k})
       go('pain',(i+200)%500,'zapiszBol',{id:key,wersja:0,dzien:'2027-01-01',miejsce:'Kolano',strona:'lewa',nasilenie:'Silny',wplyw:'Trenuję mniej',opis:'LAB',stan:'trwa',koniec:null,dlaTrenera:true})
       go('calendar',(i+300)%500,'mojKalendarz',{})
     }
     await Promise.all(all)
   }))
   await Promise.all(jobs)
   const end=await rpc()
   assert.equal(end.errors,0);assert.equal(queue.peak,limit)
   result.cpu=(end.cpu.user+end.cpu.system-from.cpu.user-from.cpu.system)/1000;result.rss=end.rss/1024
   console.log(limit,round,Math.round(Math.max(...result.pain)),Math.round(Math.max(0,...result.total)))
   rows.push(result);writeFileSync(file,JSON.stringify(rows))
 }
 await wave(0,0)
 for(let j=0;j<+rounds;j++)for(let i=0;i<5;i++)await wave(limits[(j+i)%5],j)
 await wave(0,1)
 }finally{
   if(guard)guard.stdin.end()
   if(child.connected)child.send('end')
 }
}
