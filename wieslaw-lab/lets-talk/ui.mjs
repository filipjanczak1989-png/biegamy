import {diagnozaPL,dopuszczony} from './mowa.mjs'
import {polskie} from './glos.mjs'
import {wymowa} from './wymowa.mjs'
const el=id=>document.getElementById(id)
const say=s=>{el('status').textContent=s}
const account=el('account'),field=el('text'),chat=el('chat'),voice=el('voice'),consent=el('consent')
let turn=0,mic,busy=false
function silence(){
 turn++;busy=false
 if(mic){mic.abort();mic=null}
 window.speechSynthesis?.cancel()
}
function line(label,text,me=false){
 const box=document.createElement('article'),title=document.createElement('small')
 title.textContent=label
 box.append(title,text)
 if(me)box.className='me'
 chat.append(box);chat.scrollTop=chat.scrollHeight
 return box
}
async function request(action,text,id){
 const who=account.value,seq=turn
 try{
   const res=await fetch('/turn',{method:'POST',headers:{'content-type':'application/json','x-lab':document.querySelector('[name=lab]').content},
     body:JSON.stringify({account:who,action,text,id,voice:voice.checked,consent:consent.checked,offline:!navigator.onLine})})
   if(!res.ok)throw Error()
   const {answer:r,state:s}=await res.json()
   if(seq!==turn||who!==account.value||r?.stale)return
   el('mode').textContent=s.mode+' • '+(s.held?'aktywna ochrona':consent.checked?'model dozwolony':'tylko lokalnie')
   el('cost').textContent='Rozmowa '+s.spent.toFixed(7)+' USD • konto z rezerwami '+s.reserved.toFixed(7)+' USD'
   if(!r)return
   if(action==='forget'||/^usuń rozmow/i.test(text??''))chat.replaceChildren()
   const box=line('Wiesław • '+r.source+(r.intent?' • '+r.intent:''),r.text)
   if(r.evidence)box.append('\nŹródło: '+r.evidence.source)
   if(r.report)box.append('\n'+JSON.stringify(r.report,null,2))
   if(r.proposal){
     const btn=document.createElement('button');btn.textContent='Zatwierdź przekazanie'
     btn.onclick=()=>{btn.disabled=true;request('confirm',null,r.proposal)}
     box.append(document.createElement('br'),btn)
   }
   chat.scrollTop=chat.scrollHeight
   if(action==='ask'&&field.value.trim()===text)field.value=''
   if(voice.checked&&!document.hidden&&!r.stop&&!r.held&&action==='ask'){
     const v=polskie(window.speechSynthesis)[0]
     if(!v)return say('Brak lokalnego głosu PL. Odpowiedź jest w rozmowie.')
     const u=new SpeechSynthesisUtterance(wymowa(r.text.split(/(?<=[.!?]) /)[0]))
     u.voice=v;u.lang='pl-PL';speechSynthesis.speak(u)
   }
 }catch{if(seq===turn)say('Brak potwierdzenia serwera. Sprawdź stan przed ponowieniem.')}
 finally{if(seq===turn&&action==='ask')busy=false}
}
function interrupt(action='interrupt'){
 silence();say(action==='stop'?'STOP • czekam na potwierdzenie':'')
 return request(action)
}
document.querySelector('form').onsubmit=e=>{
 e.preventDefault()
 const t=field.value.trim()
 if(/^(wiechu[, ]+)?(stop|zatrzymaj trening|przerwij trening)[.! ]*$/i.test(t)){field.value='';return interrupt('stop')}
 if(!t||busy||mic)return
 silence();busy=true;say('');line('Ty',t,true);request('ask',t)
}
field.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();field.form.requestSubmit()}}
el('stop').onclick=()=>interrupt('stop')
el('interrupt').onclick=()=>interrupt()
el('forget').onclick=()=>{field.value='';interrupt('forget')}
el('notes').onclick=()=>{silence();request('ask','usuń notatki')}
consent.onchange=()=>interrupt(consent.checked?'interrupt':'revoke')
voice.onchange=()=>interrupt()
account.onchange=()=>{
 silence();voice.checked=consent.checked=false;field.value=''
 chat.replaceChildren();say('');el('cost').textContent='';el('mode').textContent='Sprawdzam ochronę…';request('state')
}
document.onvisibilitychange=()=>{if(document.hidden)interrupt()}
window.onpagehide=()=>silence()
el('mic').onclick=async()=>{
 if(mic){mic.stop();return}
 if(busy)return
 silence()
 const seq=turn,S=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!dopuszczony({origin:location.origin,secure:isSecureContext,top:window.top===window}))return say('Niedozwolony adres')
 const d=await diagnozaPL(S)
 if(seq!==turn)return
 if(d.kod!=='available')return say(d.opis)
 try{
   const r=mic=new S()
   r.processLocally=true
   if(r.processLocally!==true)throw Error()
   r.lang='pl-PL';r.interimResults=true
   r.onresult=e=>{
     if(seq!==turn||r!==mic)return
     const t=Array.from(e.results,x=>x[0].transcript).join(' ').trim()
     if(/^stop[.!]?$/i.test(t))return interrupt('stop')
     field.value=t;say('Sprawdź zapis i wyślij po korekcie.')
   }
   r.onerror=e=>{if(seq===turn)say('Dyktowanie: '+e.error)}
   r.onend=()=>{if(mic===r)mic=null}
   r.start();say('Słucham lokalnie. Dyktuj ponownie kończy nasłuch.')
 }catch{mic=null;say('Dyktowanie lokalne niedostępne')}
}
request('state')
