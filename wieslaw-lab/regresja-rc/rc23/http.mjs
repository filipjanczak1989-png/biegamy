import {lab} from './wieslaw-lab/lets-talk/lab.mjs'
import {serve} from './wieslaw-lab/lets-talk/server.mjs'
import {widok,pamiecHttp} from './wieslaw-lab/one-button-3/serwer.mjs'
import {dusza} from './wieslaw-lab/dusza/umysl.mjs'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const rows=[]
for(const mode of ['plain','command','laterContext','noContext','positive','sportOff','sportRevoked','sportOn']){
 const calls=[]
 const app=lab({soul:dusza(),now:()=>Date.UTC(2026,1,1,10),engine:{model:'claude-haiku-5-5',live:false,async ask(b){calls.push(b.messages);return {text:'Słucham.',cost:0}}}})
 const s=serve(app,{extra:widok(),index:'/rozmowa.html',routes:new Map([['/memory',pamiecHttp()]])})
 s.listen(0,'127.0.0.1')
 await once(s,'listening')
 try{
 const origin='http://127.0.0.1:'+s.address().port
 const token=(await (await fetch(origin)).text()).match(/name="lab" content="([^"]+)"/)[1]
 async function post(url,data){
  const r=await fetch(origin+url,{method:'POST',headers:{origin,'x-lab':token,'content-type':'application/json'},body:JSON.stringify({account:'filip',...data})})
  assert.equal(r.status,200)
  const o=await r.json()
  assert(!o.wynik?.blad)
  return o
 }
 const enable=name=>post('/memory',{action:'consent',name,value:true})
 await enable('trwala')
 if(!['noContext','laterContext'].includes(mode))await enable('kontekst')
 if(mode.startsWith('sport')){
   if(mode!=='sportOff')await enable('sport')
   const plan=(await post('/turn',{action:'ask',text:'Co mam dzisiaj w planie?',voice:true,consent:true})).answer.text
   if(mode==='sportRevoked')await post('/memory',{action:'consent',name:'sport',value:false})
   const settings=(await post('/memory',{action:'export'})).wynik.kopia.zgody
   const before=calls.length
   await post('/turn',{action:'ask',text:'Co sądzisz o jazzie?',voice:true,consent:true})
   assert.equal(calls.length,before+1)
   rows.push({mode,settings,plan,planInAdapter:calls.at(-1).some(x=>x.role==='assistant'&&x.content===plan),messages:calls.at(-1)})
   continue
 }
 const note={action:'ask',voice:true,text:(mode==='plain'?'Mój':'Zapamiętaj, że mój')+' rower nazywa się Rubin.',consent:mode==='positive'}
 const first=await post('/turn',note)
 const initial=calls.length
 const record=(await post('/memory',{action:'export'})).wynik.kopia.wpisy.find(w=>w.tresc.includes('Rubin'))
 if(mode==='laterContext')await enable('kontekst')
 const question={action:'ask',voice:true,text:'Co sądzisz o jazzie?',consent:true}
 await post('/turn',question)
 assert.equal(calls.length,initial+1)
 rows.push({mode,note,initial,reply:first.answer.text,localOnly:record?.lokalne,question,inAdapter:JSON.stringify(calls.at(-1)).includes('Rubin'),messages:calls.at(-1)})
 }finally{s.close();app.close()}
}
console.log(JSON.stringify(rows,null,2))
