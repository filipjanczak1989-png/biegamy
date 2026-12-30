// Tester HTTP RC XXII (wicedyrektor/rc22 @ ced69355, http.mjs) na tej gałęzi: cztery anulowania w trakcie odczytu drugiego czytnika.
// Zmiany: importy, kształt żądania (messages), pokój z duszą (albo „ii” dla starego pokoju) i dodatkowe twierdzenie: zero spóźnionych wywołań.
import {lab} from '../lets-talk/lab.mjs'
import {serve} from '../lets-talk/server.mjs'
import {widok} from '../one-button/serwer.mjs'
import {dusza} from '../dusza/umysl.mjs'
const III=process.argv[2]!=='ii'
import assert from 'node:assert/strict'
import {once} from 'node:events'
const results=[]
for(const action of ['revoke','forget','stop','interrupt']){
 const ready=Promise.withResolvers(),wait=Promise.withResolvers(),calls=[]
 const app=lab({engine:{live:false,model:'fake',async ask(body){
   calls.push(body.messages)
   return {text:'Opowiadaj dalej.',cost:0}
 }},...(III?{soul:dusza()}:{}),host:{async secondReader(){ready.resolve();await wait.promise;return {state:'clear'}}}})
 if(III)for(const z of ['trwala','kontekst'])app.open('filip').memory.ustawZgode(z,true)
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
 assert.equal(late,0)
 results.push({action,late,answer,zapisaneWPamieci:III?app.open('filip').memory.wykaz().wpisy.some(w=>w.tresc.includes('Piorun')):null,previousTextInNext:JSON.stringify(calls.at(-1)).includes('Piorun'),calls})
 }finally{wait.resolve();s.close();app.close()}
}
console.log(JSON.stringify(results,null,2))
