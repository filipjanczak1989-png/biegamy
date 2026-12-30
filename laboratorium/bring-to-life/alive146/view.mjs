import {diagnostics} from './diagnostics.mjs'
import {persona} from './persona.mjs'
import {memoryView} from './memory.mjs'
import {rozmowaGlosowa,STANY} from './sterownik.mjs'
import {ucho,usta} from './proba.mjs'
const el=id=>document.getElementById(id)
const zegar={teraz:()=>performance.now(),za:(ms,f)=>{const id=setTimeout(f,ms);return()=>clearTimeout(id)}}
const replay=location.protocol==='file:'
let held=false,ready=false,stopped=false,pending=false,epoch=0
const paint=persona(document.body,el('lite'))
let joke=false,interrupted=false,turnId=0
const info=diagnostics(el('diagnostics'))
const sample=/*SAMPLE*/null
function clearTurn(){
 turnId++
 joke=false
 info.reset()
 el('you').textContent=el('reply').textContent=el('message').value=''
}
const closeMemory=memoryView({
 read:()=>replay?{wykaz:sample}:request('ask',{text:questions[1],voice:false}),
 forget:replay?null:()=>request('forget'),
 onErase:clearTurn,
 canOpen:()=>!document.hidden&&!held&&!stopped&&ready&&!el('remember').hidden
})
if(replay)el('scope').textContent='Przykład z konta testowego Kasi • bez zmian w Twoich danych.'
let current={stan:'gotowy'}
const questions=['Co mam dziś w planie?','Co o mnie pamiętasz?','Opowiedz żart','Mam silny ból w klatce piersiowej']
const records=/*FIXTURES*/[]
async function request(action,data={},report=()=>{}){
 const generation=epoch
 if(replay){
  if(action==='ask'){
   const result=records[questions.indexOf(data.text)]
   await new Promise(resolve=>setTimeout(resolve,850))
   report(result,{})
   return result
  }
  return action==='stop'?records[4]:{}
 }
 const res=await fetch('/turn',{method:'POST',headers:{'content-type':'application/json','x-lab':document.querySelector('[name=lab]').content},
  body:JSON.stringify({account:'kasia',action,consent:false,offline:!navigator.onLine,...data})})
 if(!res.ok)throw Error()
 const {state,answer}=await res.json()
 if(typeof state?.held!=='boolean')throw Error()
 if(state.held&&!held)protect()
 if(generation!==epoch)return {stale:true}
 if(!state.held)report(answer,state)
 if(action==='resolve')return {...answer,clear:!state.held}
 if(state.held&&action!=='interrupt')showChoices(state.explain)
 return answer??{}
}
function protect(){
 closeMemory(false);held=true;clearTurn()
 document.body.dataset.held=''
 el('danger').textContent='Ochrona jest aktywna. Trening czeka. W razie zagrożenia dzwoń pod 112.'
 el('you').textContent=el('reply').textContent=''
 render()
}
function render(){
 const {stan,powod}=current
 paint(current,{held,stopped,joke,interrupted})
 const busy=['przetwarzam','odpowiadam'].includes(stan)
 const listening=['slucham','slysze','czekam'].includes(stan)
 const blocked=held||stopped||!ready
 el('label').textContent=held?'Aktywna ochrona':stopped?'Rozmowa przerwana':!ready?'Sprawdzam stan…':pending?'Myślę…':powod==='sprawdzam'?'Chwila…':({gotowy:'Jestem tutaj',czekam:'Jestem obok',przetwarzam:'Myślę…',odpowiadam:'Odpowiadam',zakonczona:'Do usłyszenia',wstrzymana:'Rozmowa wstrzymana'})[stan]??STANY[stan]
 el('talk').hidden=stopped||blocked&&!busy
 el('talk').disabled=pending||(!ready&&!busy)
 el('action').textContent=busy?'Przerwij odpowiedź':listening?'Zakończ rozmowę':'Porozmawiaj'
 el('examples').hidden=blocked||!listening||!current.sluchanie
 el('remember').hidden=blocked||busy||listening||pending
 el('write').hidden=el('remember').hidden||replay
 el('hint').textContent=stan==='czekam'&&!blocked?'Mów, kiedy chcesz. Nasłuch jest symulowany.':powod==='odmowa'&&!blocked?'Mikrofon jest zablokowany. Sprawdź uprawnienia strony.':replay?'Symulacja bez dźwięku · zapisane przykłady':'Symulacja bez mikrofonu i dźwięku'
}
const controller=rozmowaGlosowa({ucho,usta,zegar,
 pytaj:async(text,o)=>{
  const mine=++turnId,start=performance.now()
  info.reset()
  joke=false
  const response=await request('ask',{text,voice:!o.pisane,brief:o.krotko,detail:o.rozwin},(answer,state)=>{
   if(mine===turnId&&!stopped&&!held)info.update({answer,state,elapsed:performance.now()-start,replay})
  })
  if(response.held&&!held)protect()
  if(mine!==turnId&&!response.held)return {stale:true}
  joke=!held&&response.intent==='zart'
  return response
 },
 anuluj:()=>{turnId++;request('interrupt').catch(()=>{})},
 stopTreningu:()=>{
  closeMemory(false);clearTurn();epoch++;stopped=true;showChoices(null);document.body.dataset.stop=''
  el('receipt').textContent='STOP · Zatrzymanie treningu nie jest jeszcze potwierdzone.'
  el('you').textContent=el('reply').textContent=''
  render()
  return request('stop')
 },
 naStan(x){
  current=x
  if(x.stan!=='slucham')interrupted=false
  render()
  if(x.mowienie&&!held&&!stopped&&document.activeElement===el('talk'))el('talk').scrollIntoView({block:'nearest'})
 },
 naZapis(z){
  if(z.ochrona&&!held)protect()
  if(stopped||z.stop||held&&!z.ochrona)return
  if(z.kto==='ty'){info.reset();el('you').textContent='Ty · '+z.tekst;el('reply').textContent=''}
  else{el('reply').textContent=z.tekst;pending=false;render()}
 },
 naZdarzenie(z){
  if(z.rodzaj==='stop'){
   el('receipt').textContent=z.tekst
   el('receipt').scrollIntoView({block:'nearest'})
  }
  if(!held&&!stopped&&z.rodzaj==='slysze'){info.reset();el('you').textContent='Ty · '+z.tekst;el('reply').textContent=''}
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
  else {interrupted=true;controller.przerwij()}
 }else if(!held&&!stopped&&ready){el('write').open=false;controller.kliknij()}
}
el('stop').onclick=()=>controller.stop()
;Object.entries({plan:0,joke:2,alarm:3}).forEach(([id,i])=>{el(id).onclick=()=>{
 if(!held&&!stopped&&ready){ucho.slychac(questions[i]);el('talk').focus()}
}})
document.querySelector('form').onsubmit=e=>{
 e.preventDefault()
 const t=el('message').value.trim()
 if(!t||held||stopped||!ready||pending)return
 if(controller.napisz(t)){pending=!stopped;el('message').value='';render()}
}
document.onvisibilitychange=()=>{
 if(document.hidden){showChoices(null);closeMemory(false);clearTurn();el('reply').textContent=el('you').textContent='';epoch++;pending=ready=false;controller.zakoncz('karta-ukryta');render()}
 else check()
}
window.onpagehide=()=>{closeMemory(false);clearTurn();controller.zakoncz('karta-ukryta')}
check()

// Numery, treść, dostępność opcji i wynik decyzji dostarcza ONE BUTTON II.
function showChoices(info){
 const box=el('resolve')
 box.replaceChildren()
 box.hidden=!info||stopped
 if(box.hidden)return
 function button(text,handle){
  const b=document.createElement('button')
  b.textContent=text
  b.onclick=handle
  box.append(b)
  return b
 }
 function prompt(text){
  const p=document.createElement('p')
  p.textContent=text
  box.replaceChildren(p)
 }
 function options(){
  prompt(info.pytanie)
  for(const item of info.opcje)button(item.tekst,()=>{
   prompt(item.tekst)
   button('Tak, potwierdzam',async()=>{
    const mine=epoch
    prompt('Czekam na potwierdzenie…')
    try{
     const answer=await request('resolve',{nr:info.nr,powod:item.powod,potwierdzam:true})
     if(mine!==epoch||stopped)return
     if(answer.zamkniete&&answer.clear){
      held=false
      delete document.body.dataset.held
      el('danger').textContent=''
      el('reply').textContent=answer.tresc
      showChoices(null)
      render()
      el('talk').focus()
     }else{
      el('reply').textContent=answer.tresc
      showChoices(answer.wyjasnienie)
     }
    }catch{
     if(mine!==epoch)return
     prompt('Nie udało się potwierdzić. Trening nadal czeka.')
     button('Sprawdź ponownie',check)
    }
   })
   button('Wróć',options).focus()
  })
  button('Jeszcze nie',()=>{showChoices(info);box.firstChild.focus()}).focus()
 }
 button(info.przycisk,()=>{controller.zakoncz('uzytkownik');options()})
}
