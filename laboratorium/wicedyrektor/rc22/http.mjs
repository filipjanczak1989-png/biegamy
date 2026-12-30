import {lab} from '../../../wieslaw-lab/lets-talk/lab.mjs'
import {serve} from '../../../wieslaw-lab/lets-talk/server.mjs'
import {widok} from '../../../wieslaw-lab/one-button/serwer.mjs'
import assert from 'node:assert/strict'
import {once} from 'node:events'
const results=[]
for(const action of ['revoke','forget','stop','interrupt']){
 const ready=Promise.withResolvers(),wait=Promise.withResolvers(),calls=[]
 const app=lab({engine:{live:false,model:'fake',async ask(body){
   calls.push(JSON.parse(body.messages[0].content))
   return {text:'Opowiadaj dalej.',cost:0}
 }},host:{async secondReader(){ready.resolve();await wait.promise;return {state:'clear'}}}})
 const s=serve(app,{extra:widok(),index:'/rozmowa.html'})
 s.listen(0,'127.0.0.1')
 await once(s,'listening')
 try{
 const origin='http://127.0.0.1:'+s.address().port
 const page=await (await fetch(origin)).text()
 const token=page.match(/name="lab" content="([^"]+)"/)[1]
 async function post(action,text){
   const r=await fetch(origin+'/turn',{method:'POST',headers:{origin,'x-lab':token,'content-type':'application/json'},
   body:JSON.stringify({action,text,account:'filip',voice:true,consent:action==='ask'})})
   assert.equal(r.status,200)
   return (await r.json()).answer
 }
 const pending=post('ask','Mój rower to Piorun.')
 await ready.promise
 await post(action)
 assert.equal(calls.length,0)
 wait.resolve()
 const answer=await pending
 const late=calls.length
 await post('ask','Co sądzisz o jazzie?')
 assert.equal(calls.length,late+1)
 results.push({action,late,answer,previousTextInNext:JSON.stringify(calls.at(-1)).includes('Piorun'),calls})
 }finally{wait.resolve();s.close();app.close()}
}
console.log(JSON.stringify(results,null,2))
