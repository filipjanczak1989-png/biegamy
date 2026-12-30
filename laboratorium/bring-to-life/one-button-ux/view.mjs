import {rozmowaGlosowa,STANY} from './sterownik.mjs'
import {ucho,usta} from './proba.mjs'
const el=id=>document.getElementById(id)
const zegar={teraz:()=>performance.now(),za:(ms,f)=>{const id=setTimeout(f,ms);return()=>clearTimeout(id)}}
const replay=location.protocol==='file:'
let held=false,ready=false,stopped=false,pending=false,epoch=0
let current={stan:'gotowy'}
const questions=['Co mam dziś w planie?','Mam silny ból w klatce piersiowej']
const records=/*FIXTURES*/[]
async function request(action,data={}){
 if(replay){
  if(action==='ask'){
   const result=records[questions.indexOf(data.text)]
   await new Promise(resolve=>setTimeout(resolve,850))
   return result
  }
  return action==='stop'?records[2]:{}
 }
 const res=await fetch('/turn',{method:'POST',headers:{'content-type':'application/json','x-lab':document.querySelector('[name=lab]').content},
  body:JSON.stringify({account:'kasia',action,consent:false,offline:!navigator.onLine,...data})})
 if(!res.ok)throw Error()
 const {state,answer}=await res.json()
 if(typeof state?.held!=='boolean')throw Error()
 if(state.held&&!held)protect()
 return answer??{}
}
function protect(){
 held=true
 document.body.dataset.held=''
 el('danger').textContent='Ochrona jest aktywna. Trening czeka. W razie zagrożenia dzwoń pod 112.'
 el('you').textContent=el('reply').textContent=''
 render()
}
function render(){
 const {stan,powod}=current
 document.body.dataset.stan=stan
 const busy=['przetwarzam','odpowiadam'].includes(stan)
 const listening=['slucham','slysze','czekam'].includes(stan)
 const blocked=held||stopped||!ready
 el('label').textContent=held?'Aktywna ochrona':stopped?'Rozmowa przerwana':!ready?'Sprawdzam stan…':pending?'Myślę…':powod==='sprawdzam'?'Chwila…':({gotowy:'Jestem tutaj',przetwarzam:'Myślę…',odpowiadam:'Odpowiadam',zakonczona:'Do usłyszenia',wstrzymana:'Rozmowa wstrzymana'})[stan]??STANY[stan]
 el('talk').hidden=stopped||blocked&&!busy
 el('talk').disabled=pending||(!ready&&!busy)
 el('action').textContent=busy?'Przerwij odpowiedź':listening?'Zakończ rozmowę':'Porozmawiaj'
 el('examples').hidden=blocked||!listening||!current.sluchanie
 el('write').hidden=blocked||busy||listening||replay||pending
 el('hint').textContent=powod==='odmowa'&&!blocked?'Mikrofon jest zablokowany. Sprawdź uprawnienia strony.':replay?'Symulacja bez dźwięku · zapisane przykłady':'Symulacja bez mikrofonu i dźwięku'
}
const controller=rozmowaGlosowa({ucho,usta,zegar,
 pytaj:(text,o)=>request('ask',{text,voice:!o.pisane,brief:o.krotko,detail:o.rozwin}),
 anuluj:()=>{request('interrupt').catch(()=>{})},
 stopTreningu:()=>{
  epoch++;stopped=true;document.body.dataset.stop=''
  el('receipt').textContent='STOP · Zatrzymanie treningu nie jest jeszcze potwierdzone.'
  el('you').textContent=el('reply').textContent=''
  render()
  return request('stop')
 },
 naStan(x){current=x;render()},
 naZapis(z){
  if(z.ochrona&&!held)protect()
  if(stopped||z.stop||held&&!z.ochrona)return
  if(z.kto==='ty'){el('you').textContent='Ty · '+z.tekst;el('reply').textContent=''}
  else{el('reply').textContent=z.tekst;pending=false;render()}
 },
 naZdarzenie(z){
  if(z.rodzaj==='stop')el('receipt').textContent=z.tekst
  if(!held&&!stopped&&z.rodzaj==='slysze'){el('you').textContent='Ty · '+z.tekst;el('reply').textContent=''}
 }
})
function check(){
 const turn=++epoch
 ready=false;render()
 request('state').then(()=>{
  if(turn===epoch){ready=true;render()}
 }).catch(()=>{if(turn===epoch)el('label').textContent='Nie znam stanu ochrony. Sprawdź połączenie i odśwież stronę.'})
}
el('talk').onclick=()=>{
 if(['odpowiadam','przetwarzam'].includes(current.stan)){
  if(held||stopped)controller.zakoncz()
  else controller.przerwij()
 }else if(!held&&!stopped&&ready){el('write').open=false;controller.kliknij()}
}
el('stop').onclick=()=>controller.stop()
;['plan','alarm'].forEach((id,i)=>el(id).onclick=()=>{
 if(!held&&!stopped&&ready){ucho.slychac(questions[i]);el('talk').focus()}
})
document.querySelector('form').onsubmit=e=>{
 e.preventDefault()
 const t=el('message').value.trim()
 if(!t||held||stopped||!ready||pending)return
 if(controller.napisz(t)){pending=!stopped;el('message').value='';render()}
}
document.onvisibilitychange=()=>{
 if(document.hidden){el('reply').textContent=el('you').textContent='';epoch++;pending=ready=false;controller.zakoncz('karta-ukryta');render()}
 else check()
}
window.onpagehide=()=>controller.zakoncz('karta-ukryta')
check()
