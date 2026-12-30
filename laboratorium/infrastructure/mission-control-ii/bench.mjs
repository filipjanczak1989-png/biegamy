import {fork,spawn} from 'node:child_process'
import {once} from 'node:events'
import {readFileSync as read,writeFileSync as write,cpSync,readdirSync,statSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {setTimeout as delay} from 'node:timers/promises'
const [home,base,choice='N',rounds='10',file='results.json']=process.argv.slice(2)
const dir=mkdtempSync(tmpdir()+'/growth-')
if(base!=='seed')cpSync(base,dir,{recursive:true})
const child=fork(home+'/server.mjs',[dir,base==='seed'?'seed':'cold'],{execArgv:['--no-warnings']})
let limiter
const rpc=async m=>{const out=once(child,'message');child.send(m);return (await out)[0]}
const size=()=>Object.fromEntries(readdirSync(dir).filter(x=>x.endsWith('.sqlite')).map(x=>[x,statSync(dir+'/'+x).size]))
const io=()=>Object.fromEntries(read('/proc/'+child.pid+'/io','utf8').trim().split('\n').map(l=>l.split(': ')).map(([k,v])=>[k,+v]))
const records=[]
try{
const [{url,sessions}]=await Promise.race([once(child,'message'),once(child,'exit')])
assert.equal(new URL(url).hostname,'127.0.0.1')
if(base==='seed')write(file,dir)
else {
const limits={A:[.5,1],B:[.75,3],C:[1,4],D:[2,12]}
let counter=0
for(const profile of choice){
if(profile!=='N'){
 limiter=spawn('python3',[import.meta.dirname+'/limit.py',child.pid,...limits[profile]],{stdio:['pipe','pipe','inherit']})
 const [ready]=await Promise.race([once(limiter.stdout,'data'),once(limiter,'exit')])
 assert.equal(String(ready).trim(),'ready')
}
async function call(i,typ,q={}){
 const t=performance.now()
 const r=await fetch(url+'/v1',{method:'POST',headers:{origin:url,'content-type':'application/json'},body:JSON.stringify({typ,q,...sessions[i]}),signal:AbortSignal.timeout(60000)})
 const body=await r.text(),data=JSON.parse(body),ms=performance.now()-t
 assert.equal(r.status,200,typ+' '+r.status+' '+body.slice(0,90))
 if(typ==='zestawienieZespolu')assert.equal(data.osoby.length,50)
 return {ms,bytes:Buffer.byteLength(body),data}
}
const db=size()
async function wave(kind,j){
 const a=await rpc('stats'),disk=io(),start=performance.now()
 let backup
 if(kind==='backup'){
   const proc=spawn('python3',[import.meta.dirname+'/backup.py',dir],{stdio:['ignore','pipe','inherit']})
   let out=''
   proc.stdout.on('data',d=>out+=d)
   backup=once(proc,'close').then(([code])=>{assert.equal(code,0);return JSON.parse(out)})
 }
 const reports=kind==='idle'?[]:Array.from({length:10},(_,k)=>call(500+k,'zestawienieZespolu',j%2?{od:'2027-01-01',do:'2027-01-01'}:{od:'2026-12-28',do:'2027-01-03'}))
 const extra=[]
 if(kind!=='only'){
   await delay(10)
   for(let z=0;z<5;z++){
     const i=counter++%500,id=counter.toString(16).padStart(32,'0')
     extra.push(Promise.all([call((i+200)%500,'kontekst'),call(i,'zapiszBol',{id,wersja:0,dzien:'2027-01-01',miejsce:'Kolano',strona:'lewa',nasilenie:'Silny',wplyw:'Trenuję mniej',opis:'LAB',stan:'trwa',koniec:null,dlaTrenera:true})]).then(([light,pain])=>({light:light.ms,pain:pain.ms,i,id})))
   }
 }
 const list=await Promise.all(reports),other=await Promise.all(extra),elapsed=performance.now()-start
 const copy=await backup,b=await rpc('stats'),end=io()
 assert.equal(b.errors,0)
 const row={kind,j,elapsed,report:list.map(x=>x.ms),bytes:list.reduce((s,x)=>s+x.bytes,0),light:other.map(x=>x.light),pain:other.map(x=>x.pain),cpu:(b.cpu.user+b.cpu.system-a.cpu.user-a.cpu.system)/1000,rss:b.rss/1024,io:Object.fromEntries(Object.keys(end).map(k=>[k,end[k]-disk[k]])),copy}
 records.push(row)
 for(const x of other)assert.ok(JSON.stringify((await call(x.i,'bol')).data).includes(x.id))
 console.log(profile,kind,j,Math.round(elapsed),Math.round(row.cpu),Math.round(row.rss))
 write(file+profile+".json",JSON.stringify({profile,db,records}))
}
records.length=0
const n=profile==='N'?+rounds:2
for(const k of ['only','idle','mixed','backup'])for(let j=0;j<(k==='backup'?Math.min(n,3):k==='only'?n:k==='idle'||k==='mixed'?n*2:n);j++)await wave(k,j)
if(limiter){const done=once(limiter,'exit');limiter.stdin.end();assert.equal((await done)[0],0);limiter=null}
}
}
}finally{
 if(limiter){const done=once(limiter,'exit');limiter.stdin.end();assert.equal((await done)[0],0)}
 if(child.connected){const done=once(child,'exit');child.send('end');assert.equal((await done)[0],0)}
}
