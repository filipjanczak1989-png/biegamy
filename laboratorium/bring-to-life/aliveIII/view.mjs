import {pocket} from './pocket.mjs'
import {diagnostics} from './diagnostics.mjs'
import {persona} from './persona.mjs'
import {memoryView} from './memory.mjs'
import {rozmowaGlosowa,STANY} from './sterownik.mjs'
import {expression} from './expression.mjs'
const el=id=>document.getElementById(id)
const zegar={teraz:()=>performance.now(),za:(ms,f)=>{const id=setTimeout(f,ms);return()=>clearTimeout(id)}}
const test=document.querySelector('[name=test]').content==='yes'
const screen=pocket(document.body)
const face=expression(document.body)
const {ucho,usta}=test?await import('./proba.mjs'):{
 ucho:(await import('./ucho-chrome.mjs')).uchoChrome(),
 usta:(await import('./usta-chrome.mjs')).ustaChrome(face.port)
}
let account='kasia'
try{if(sessionStorage.getItem('alive-account')==='filip')account='filip'}catch{}
el('account').value=account
el('profile').textContent=el('account').selectedOptions[0].textContent+' · próba'
el('scope').textContent=el('profile').textContent
const auth={'content-type':'application/json','x-lab':document.querySelector('[name=lab]').content}
let silent=false
const help={
 odmowa:'Zezwól na mikrofon w ustawieniach strony albo napisz.',
 mikrofon:'Sprawdź mikrofon. Możesz też napisać.',
 'pakiet-do-pobrania':'Zainstaluj lokalny pakiet mowy polskiej w Chrome albo napisz.',
 'pakiet-pobierany':'Pakiet mowy jeszcze się pobiera. Możesz napisać.',
 pakiet:'Brak polskiego pakietu rozpoznawania mowy. Możesz napisać.',
 'brak-rozpoznawania':'Przeglądarka nie obsługuje lokalnej mowy po polsku. Możesz napisać.',
 lektor:'Odtwarzanie zostało przerwane. Odpowiedź jest na ekranie.',
 bezczynnosc:'Po chwili ciszy mikrofon się wyłączył.',
 halas:'Słabo Cię słyszę. Spróbuj w cichszym miejscu albo napisz.'
}
let held=false,ready=false,stopped=false,pending=false,epoch=0
const paint=persona(document.body,el('lite'))
let joke=false,uncertain=false,serious=false,turnId=0
const info=diagnostics(el('diagnostics'))

function clearTurn(){
 screen.clear()
 turnId++
 joke=false;uncertain=false;serious=false;silent=false;face.stop()
 info.reset()
 el('you').textContent=el('reply').textContent=el('message').value=''
}
const closeMemory=memoryView({
 request:async(action,data)=>{
  const mine=epoch
  const res=await fetch('/memory',{method:'POST',headers:auth,body:JSON.stringify({account,action,...data})})
  if(!res.ok)throw Error()
  const {wynik}=await res.json()
  if(mine!==epoch||wynik?.konto&&wynik.konto!==account)throw Error()
  if(wynik?.held&&!held){protect();check();throw Error()}
  return wynik
 },
 forget:()=>request('forget'),onErase:clearTurn,
 canOpen:()=>!document.hidden&&ready&&!el('remember').hidden
})
let current={stan:'gotowy'}
const questions=['Co mam dziś w planie?','Opowiedz żart','Mam silny ból w klatce piersiowej']
async function request(action,data={},report=()=>{}){
 const generation=epoch
 const res=await fetch('/turn',{method:'POST',headers:auth,
  body:JSON.stringify({account,action,consent:el('consent').checked,offline:!navigator.onLine,...data})})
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
 el('danger').textContent='Ochrona jest aktywna. Sprawdź stan treningu na urządzeniu. W razie zagrożenia dzwoń pod 112.'
 el('you').textContent=el('reply').textContent=''
 render()
}
function render(){
 const {stan,powod}=current
 paint(current,{held,stopped,joke,uncertain,serious,silent})
 const busy=['przetwarzam','odpowiadam'].includes(stan)
 const listening=['slucham','slysze','czekam'].includes(stan)
 const blocked=held||stopped||!ready
 el('label').textContent=held?'Aktywna ochrona':stopped?'Rozmowa przerwana':!ready?'Sprawdzam stan…':pending?'Myślę…':powod==='sprawdzam'?'Chwila…':({gotowy:'Jestem tutaj',czekam:'Jestem obok',przetwarzam:'Myślę…',odpowiadam:'Odpowiadam',zakonczona:'Do usłyszenia',wstrzymana:'Rozmowa wstrzymana'})[stan]??STANY[stan]
 el('talk').hidden=stopped||blocked&&!busy
 el('talk').disabled=pending||(!ready&&!busy)
 el('action').textContent=busy?'Przerwij odpowiedź':listening?'Zakończ rozmowę':'Porozmawiaj'
 el('examples').hidden=!test||blocked||!listening||!current.sluchanie
 el('remember').hidden=!ready||busy||listening||pending
 screen.refresh({state:current,blocked,pending})
 el('return').hidden=!stopped
 el('memoryAlert').textContent=held?'Ochrona jest aktywna. Sprawdź stan treningu na urządzeniu. W razie zagrożenia dzwoń pod 112.':'Rozmowa przerwana. Możesz usuwać wpisy i cofać zgody.'
 el('memoryAlert').hidden=!held&&!stopped
 el('write').hidden=held||stopped||el('remember').hidden
 el('settings').hidden=busy||listening||pending
 el('consent').disabled=held||stopped
 el('hint').textContent=held||stopped?'':help[powod]??(test?'Próba głosu · bez sprzętu':!usta.dostepne()?'Brak lokalnego głosu PL. Odpowiedzi przeczytasz na ekranie.':current.sluchanie?'Mikrofon włączony':'Mikrofon wyłączony · głos lokalny')
 if(!test&&!blocked&&!help[powod])el('hint').textContent=!usta.dostepne()?'Brak głosu PL. Odpowiedzi są na ekranie.':''
 if(silent&&!blocked&&!busy)el('label').textContent='Jestem obok'
 if(stan==='gotowy'&&el('reply').textContent&&!held&&!stopped&&!pending&&el('you').textContent)el('label').textContent='Wiesław'

}
const controller=rozmowaGlosowa({ucho,usta,zegar,ustawienia:{przerywanieGlosem:true},
 pytaj:async(text,o)=>{
  const mine=++turnId,start=performance.now()
  info.reset()
  joke=false
  const response=await request('ask',{text,voice:!o.pisane,brief:o.krotko,detail:o.rozwin},(answer,state)=>{
   if(mine===turnId&&!stopped&&!held)info.update({answer,state,elapsed:performance.now()-start})
  })
  if(response.held&&!held)protect()
  if(mine!==turnId&&!response.held)return {stale:true}
  joke=!held&&(response.diag?.zamiar??response.intent)==='zart'&&!response.diag?.tryby?.includes('rzeczowo')
  serious=response.diag?.tryby?.includes('rzeczowo')===true
  silent=response.silent===true
  return response
 },
 anuluj:()=>{turnId++;request('interrupt').catch(()=>{})},
 stopTreningu:()=>{
  closeMemory(false);clearTurn();pending=false;epoch++;stopped=true;showChoices(null);document.body.dataset.stop=''
  el('receipt').textContent='STOP · Zatrzymanie treningu nie jest jeszcze potwierdzone.'
  el('you').textContent=el('reply').textContent=''
  render()
  return request('stop')
 },
 naStan(x){
  current=x
  if(!x.mowienie)face.stop()
  render()
  if(x.mowienie&&!held&&!stopped&&document.activeElement===el('talk'))el('talk').scrollIntoView({block:'nearest'})
 },
 naZapis(z){
  if(z.ochrona&&!held)protect()
  if(stopped||z.stop||held&&!z.ochrona)return
  if(z.kto==='ty'){uncertain=!!z.niepewny;joke=false;silent=false;info.reset();el('you').textContent='Ty · '+z.tekst;el('reply').textContent=''}
  else{
   if(!held&&!z.ochrona&&!z.cisza&&z.diag&&!uncertain&&ready&&!document.hidden)screen.remember(el('you').textContent,z.tekst)
   el('reply').textContent=z.cisza?'':z.tekst;pending=false;render()
  }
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
  else controller.przerwij()
 }else if(!held&&!stopped&&ready){el('write').open=false;el('settings').open=false;controller.kliknij()}
}
el('stop').onclick=()=>controller.stop()
el('return').onclick=()=>location.reload()
function resetAudio(){
 ucho.ustawEcho?.(false)
 el('phones').checked=false
 face.stop()
}
el('phones').onchange=()=>{
 if(el('phones').checked)ucho.ustawEcho?.(true)
 else{resetAudio();controller.zakoncz('uzytkownik')}
}
el('lite').addEventListener('click',()=>{if(document.body.hasAttribute('data-lite'))face.stop()})
el('consent').onchange=()=>{
 render()
 if(!el('consent').checked){
  clearTurn()
  request('revoke').catch(()=>{el('hint').textContent='Brak potwierdzenia cofnięcia zgody.'})
 }
}
el('account').onchange=()=>{
 resetAudio()
 controller.zakoncz('zmiana-konta')
 closeMemory(false);clearTurn();epoch++
 try{sessionStorage.setItem('alive-account',el('account').value)}catch{}
 location.reload()
}
function voices(){
 const names=usta.glosy?.()??[]
 el('voices').replaceChildren(...(names.length?names:['Brak głosu PL']).map(name=>new Option(name,name)))
 el('voices').disabled=!names.length
 render()
}
el('voices').onchange=()=>usta.wybierz?.(el('voices').value)
window.speechSynthesis?.addEventListener('voiceschanged',voices)
voices()
navigator.mediaDevices?.addEventListener('devicechange',()=>{resetAudio();controller.zakoncz('uzytkownik')})
el('message').onkeydown=e=>{
 if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();e.target.form.requestSubmit()}
}
;Object.entries({plan:0,joke:1,alarm:2}).forEach(([id,i])=>{el(id).onclick=()=>{
 if(!held&&!stopped&&ready){ucho.slychac(questions[i]);el('talk').focus()}
}})
document.querySelector('form').onsubmit=e=>{
 e.preventDefault()
 const t=el('message').value.trim()
 if(!t||held||stopped||!ready||pending)return
 if(controller.napisz(t)){el('settings').open=false;pending=!stopped;el('message').value='';render()}
}
document.onvisibilitychange=()=>{
 if(document.hidden){resetAudio();showChoices(null);closeMemory(false);clearTurn();el('reply').textContent=el('you').textContent='';epoch++;pending=ready=false;controller.zakoncz('karta-ukryta');render()}
 else check()
}
window.onpagehide=()=>{resetAudio();closeMemory(false);clearTurn();controller.zakoncz('karta-ukryta')}
check()

// Numery, treść, dostępność opcji i wynik decyzji dostarcza ONE BUTTON III.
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
