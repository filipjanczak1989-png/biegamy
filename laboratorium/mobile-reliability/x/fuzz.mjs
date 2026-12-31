import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
globalThis.fetch=()=>{throw Error('network prohibited')}
const load=n=>import(pathToFileURL(process.env.d+'/vi-alive/core/wieslaw-lab/'+n+'.mjs'))
const {lab}=await load('lets-talk/lab'),{dusza}=await load('dusza/umysl'),{rozmowaGlosowa}=await load('one-button/sterownik'),{uchoAtrapa,ustaAtrapa}=await load('one-button/atrapy')
const {portySportsBrain3}=await load('sports-brain/most3'),{zrodloSyntetyczne}=await load('rdzen/dane'),source=zrodloSyntetyczne(),{ports}=portySportsBrain3(source)
const seed=Number(process.argv[2]||20261231)
let s=seed
const rand=n=>{s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)%n}
const pick=a=>a[rand(a.length)]
const flush=()=>new Promise(r=>setImmediate(r))
for(let i=0;i<Number(process.argv[3]||1000);i++){
 const initial=s>>>0,phase=pick(['reader','model']),n=pick([2,3,5]),kind=pick(process.argv[4]==='stress'?['voice','pisze','pisze-glos']:['control','voice','pisze','pisze-glos'])
 const actions=kind==='control'?[]:Array.from({length:1+rand(6)},()=>pick(['deleteAll','stop','revoke','profile','disconnect','sleepDelete','close','reconnect','interrupt']))
 if(kind!=='control'&&actions.every(x=>x==='reconnect'))actions.push('stop')
 const gate=Promise.withResolvers(),calls=[],writes=[],lock={},tabs=[]
 let peakMic=0,online=true,valid=true,wall=0,now=0,tasks=[],pending,blocked=false
 const clock={...(process.argv[4]==='stress'?{sciana:()=>wall}:{}),teraz:()=>now,za(ms,f){let o={at:now+ms,f};tasks.push(o);return()=>tasks=tasks.filter(x=>x!==o)}}
 async function tick(ms){
  now+=ms;wall+=ms
  for(let j=0;j<100;j++){
   await flush()
   const t=tasks.sort((a,b)=>a.at-b.at)[0]
   if(!t||t.at>now)return
   tasks.shift();t.f()
  }throw Error('timer loop')
 }
 const wait=async where=>{if(phase===where&&!blocked){blocked=true;await gate.promise}}
 const app=lab({source,ports,soul:dusza({konfiguracja:'dluga'}),host:{async secondReader(){await wait('reader');return {state:'clear'}}},engine:{live:true,model:'claude-haiku-4-5-20251001',async ask(body){calls.push(JSON.stringify(body).includes('Szafir'));await wait('model');return {cost:0,text:'Opowiadaj dalej.'}}}})
 const room=app.open('kasia'),q='Mój rower to Szafir.'
 function cancel(){valid=false;if(online)room.cancel()}
 for(let k=0;k<n;k++){
  const ucho=uchoAtrapa({blokada:lock}),usta=ustaAtrapa({zegar:clock})
  const c=rozmowaGlosowa({ucho,usta,zegar:clock,pytaj:text=>pending=room.run({text,voice:true,consent:true,present:async()=>valid&&online}),anuluj:cancel,stopTreningu:async()=>room.stop(),naZapis:e=>writes.push(e)})
  tabs.push({ucho,usta,c})
 }
 const {ucho,c}=tabs[0]
 if(kind.startsWith('pisze')){c.ustawTryb(kind);c.napisz(q)}
 else{c.kliknij();await flush();await tick(400);for(const t of tabs.slice(1))t.c.kliknij();await flush();peakMic=tabs.filter(t=>t.ucho.aktywne()).length;assert.equal(peakMic,1);assert(ucho.slychac(q));await tick(1600)}
 await flush()
 assert(blocked,JSON.stringify({i,kind,phase,state:c.stan(),calls}))
 const before=room.state().reserved
 for(const a of actions){
  await tick(rand(150))
  switch(a){
   case 'revoke':room.revoke();c.uniewaznij();break
   case 'deleteAll':room.memory.usunWszystko();break
   case 'stop':c.stop();break
   case 'profile':c.zakoncz();room.cancel();app.open('filip');break
   case 'disconnect':online=false;valid=false;c.uniewaznij();break
   case 'reconnect':online=true;break
   case 'sleepDelete':wall+=120000;room.memory.usunWszystko();await tick(2100);break
   case 'close':case 'interrupt':cancel();c.zakoncz();break
  }
 }
 gate.resolve();await pending;await flush();await tick(250)
 const hist=JSON.stringify(room.memory.historia()).includes('Szafir'),book=room.state().reserved,tts=tabs.reduce((a,t)=>a+t.usta.powiedziane.length,0),mic=tabs.filter(t=>t.ucho.aktywne()).length
 const count=calls.length,visible=writes.some(e=>e.tekst.includes('Opowiadaj'))
 await room.run({text:'Co sądzisz o jazzie?',consent:true,voice:true})
 const next=calls[count]??null
 const expected=kind==='control'
 const ok=count===+(expected||phase==='model')&&hist===expected&&next===expected&&visible===expected&&tts===+expected&&!book&&!mic
 console.log(JSON.stringify({seed,i,initial,phase,n,kind,peakMic,actions,before,count,hist,next,visible,tts,mic,book,ok}))
 app.close()
}
