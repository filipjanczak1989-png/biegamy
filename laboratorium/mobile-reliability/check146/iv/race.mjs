import {lab} from './wieslaw-lab/lets-talk/lab.mjs'
import {serve} from './wieslaw-lab/lets-talk/server.mjs'
import {widok} from './wieslaw-lab/one-button/serwer.mjs'
import {once} from 'node:events'
import {createInterface} from 'node:readline'
import assert from 'node:assert/strict'
const request=fetch
globalThis.fetch=()=>{throw Error('No external API')}
const marker='Szafir', question='Mój rower to Szafir.'
const print=x=>console.log(JSON.stringify(x))
async function setup(phase,notify=()=>{}){
 const entered=Promise.withResolvers(),release=Promise.withResolvers(),events=[]
 let first=true
 async function gate(where){
   events.push(where)
   if(first&&where===phase){
     first=false
     entered.resolve()
     notify('blocked')
     return await release.promise
   }
 }
 const calls=[]
 let finished=false,lost=false
 const app=lab({path:':memory:',host:{async secondReader(){
   return {state:await gate('reader')??'clear'}
 }},engine:{live:false,model:'fake',async ask(body,signal){
   calls.push(JSON.stringify(body).includes(marker))
   signal.addEventListener('abort',()=>events.push('abort'),{once:true})
   await gate('model')
   return {cost:0,text:'Opowiadaj dalej.'}
 }}})
 const s=serve(app,{extra:widok(),index:'/rozmowa.html'})
 s.on('request',(req,res)=>{if(req.url==='/turn')res.on('finish',()=>{if(lost&&!first&&calls.length&&!finished){finished=true;notify('done')}})})
 s.listen(0,'127.0.0.1')
 await once(s,'listening')
 const origin='http://127.0.0.1:'+s.address().port
 const token=(await (await request(origin)).text()).match(/name="lab" content="([^"]+)"/)[1]
 async function post(action,text,account='filip'){
   const res=await request(origin+'/turn',{method:'POST',headers:{origin,'x-lab':token,'content-type':'application/json'},
     body:JSON.stringify({account,action,text,consent:action==='ask',voice:true})})
   assert.equal(res.status,200)
   events.push(action+'@'+account)
   return res.json()
 }
 return {lost(){lost=true},origin,post,events,calls,entered,release,close(){s.close();app.close()}}
}
if(process.argv[2]){
 const t=await setup(process.argv[2],print)
 print(t.origin)
 for await(const cmd of createInterface({input:process.stdin})){
   if(cmd==='lost')t.lost()
   if(cmd==='release'||cmd==='lost')t.release.resolve('clear')
   if(cmd==='probe'){
     const n=t.calls.length
     await t.post('ask','Co sądzisz o jazzie?')
     print({calls:n,history:t.calls[n],events:t.events})
   }
 }
 t.close()
}else{
 let failures=0
 for(const phase of ['reader','model'])for(const action of ['stop','revoke','interrupt','forget','other','alarm']){
   if(action==='alarm'&&phase==='model')continue
   const t=await setup(phase)
   try{
     const pending=t.post('ask',question)
     await t.entered.promise
     const before=t.calls.length
     await t.post(action==='alarm'?'stop':action==='other'?'interrupt':action,undefined,action==='other'?'kasia':'filip')
     t.release.resolve(action==='alarm'?'danger':'clear')
     const {answer,state}=await pending
     const late=t.calls.length-before, stale=answer.stale===true&&!answer.text
     const count=t.calls.length
     if(action!=='alarm'){
       await t.post('ask','Co sądzisz o jazzie?')
       assert.equal(t.calls.length,count+1)
     }
     const history=t.calls[count]
     const ok=action==='other'?(!stale&&history&&t.calls[0]&&!!answer.text):
       action==='alarm'?(state.held&&answer.held&&!late):
       (stale&&!late&&!history&&(phase==='reader'||t.events.includes('abort')))
     print({phase,action,before,late,stale,history,held:state.held,events:t.events,ok:!!ok})
     if(!ok)failures++
   }finally{t.close()}
 }
 process.exitCode=Number(failures>0)
}
