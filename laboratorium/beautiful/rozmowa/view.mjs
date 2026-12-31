import {simulation} from './simulation.mjs'
import {ucho} from './proba.mjs'
import {ustaChrome} from './usta-chrome.mjs'
import {lacze} from './lacze.mjs'
import {pocket} from './pocket.mjs'
import {diagnostics} from './diagnostics.mjs'
import {persona} from './persona.mjs'
import {memoryView} from './memory.mjs'
import {rozmowaGlosowa,STANY,TRYBY} from './sterownik.mjs'
import {expression} from './expression.mjs'
const el=id=>document.getElementById(id)
const zegar={teraz:()=>performance.now(),za:(ms,f)=>{const id=setTimeout(f,ms);return()=>clearTimeout(id)}}

const local=document.querySelector('[name=test]').content==='local'
document.body.toggleAttribute('data-local',local)
const screen=pocket(document.body)
let playback='',testing=false,failure='',notice=''
const audioSettings=()=>({pitch:el('pitch').valueAsNumber,rate:el('speed').valueAsNumber,volume:el('volume').valueAsNumber})
const face=expression(document.body,local?window:simulation(zegar),audioSettings,event=>{
 playback=event
 if(event==='error')failure='Nie udało się odtworzyć głosu. Odpowiedź pozostaje na ekranie.'
 speaker()
})
const usta=ustaChrome(face.port)
let account='kasia'
try{if(sessionStorage.getItem('alive-account')==='filip')account='filip'}catch{}
el('account').value=account
el('profile').textContent=el('account').selectedOptions[0].textContent+' · próba'
el('scope').textContent=el('profile').textContent
const auth={'content-type':'application/json','x-lab':document.querySelector('[name=lab]').content}
let silent=false
const help={
 uspienie:'Przerwa po uśpieniu. Wróć do rozmowy, kiedy chcesz.',
 'inna-karta':'Mikrofon działa w innej karcie. Zakończ tam rozmowę albo napisz.',
 tryb:'W tym trybie mikrofon pozostaje wyłączony.',
 uniewazniona:'Pominięto poprzednią odpowiedź. Możesz zapytać ponownie.',
 zgoda:'Zgoda cofnięta. Aby znów rozmawiać lokalnie, naciśnij „Porozmawiaj”.',
 polaczenie:'Połączenie przerwane. Sprawdź połączenie z aplikacją i spróbuj ponownie.',
 odmowa:'Symulacja odmowy. Możesz napisać.',
 mikrofon:'Atrapa mikrofonu niedostępna. Możesz napisać.',
 'pakiet-do-pobrania':'Zainstaluj lokalny pakiet mowy polskiej w Chrome albo napisz.',
 'pakiet-pobierany':'Pakiet mowy jeszcze się pobiera. Możesz napisać.',
 pakiet:'Brak polskiego pakietu rozpoznawania mowy. Możesz napisać.',
 'brak-rozpoznawania':'Przeglądarka nie obsługuje lokalnej mowy po polsku. Możesz napisać.',
 lektor:'Odtwarzanie zostało przerwane. Odpowiedź jest na ekranie.',
 bezczynnosc:'Po chwili ciszy słuchanie jest wstrzymane.',
 halas:'Słabo Cię słyszę. Spróbuj w cichszym miejscu albo napisz.'
}
let held=false,ready=false,stopped=false,pending=false,epoch=0
const paint=persona(document.body,el('lite'))
let correction=false,irony=false,joke=false,uncertain=false,serious=false,turnId=0
const info=diagnostics(el('diagnostics'))

function clearTurn(){
 pending=false;face.stop();screen.clear()
 turnId++
 correction=irony=joke=false;uncertain=false;serious=false;silent=false;face.stop()
 info.reset()
 el('you').textContent=el('reply').textContent=el('message').value=''
}
// Tylko unieważnienie widoku. Treści i zgód nigdy nie odtwarzamy z innej karty.
const channel=typeof BroadcastChannel==='function'?new BroadcastChannel('alive-vii-view'):null
function invalidateView(reason){
 epoch++;closeMemory(false);clearTurn()
 controller.uniewaznij(reason)
 if(reason==='zgoda')el('consent').checked=false
 notice=reason==='zgoda'?help.zgoda:'Dane zmieniły się w innej karcie. Sprawdź pamięć ponownie.'
 render()
}
channel?.addEventListener('message',({data})=>{
 if(data?.account!==account)return
 if(data.reason==='zgoda')link.ustawZgode(false)
 invalidateView(data.reason)
 if(!stopped)check()
})
const closeMemory=memoryView({
 request:async(action,data)=>{
  const mine=epoch
  const res=await fetch('/memory',{method:'POST',headers:auth,body:JSON.stringify({account,action,...data})})
  if(!res.ok)throw Error()
  const {wynik}=await res.json()
  if(mine!==epoch||wynik?.konto&&wynik.konto!==account)throw Error()
  if(wynik?.held&&!held){protect();check();throw Error()}
  if(!wynik?.blad&&!['list','summary','export'].includes(action)){
   channel?.postMessage({account,reason:'uniewazniona'})
  }
  return wynik
 },
 forget:async()=>{const owner=account,r=await link.usunRozmowe()
  if(!r.stale)channel?.postMessage({account:owner,reason:'uniewazniona'})
  return r},onErase:clearTurn,
 canOpen:()=>!document.hidden&&ready&&!el('remember').hidden
})
let current={stan:'gotowy',tryb:'rozmowa'}
const questions=['Co mam dziś w planie?','Opowiedz żart','Mam silny ból w klatce piersiowej']
let state,stopRequest
const link=lacze({token:auth['x-lab'],konto:account,naLacze(event){
 if(event.konto!==account)return
 if(event.zgoda==='cofnieta'){invalidateView('zgoda');ready=true;render()}
 if(event.stop==='niepotwierdzony')el('receipt').textContent='Brak potwierdzenia STOP. Sprawdź urządzenie.'
 if(event.stop==='potwierdzony')el('receipt').textContent='Serwer odebrał STOP. Sprawdź stan treningu na urządzeniu.'
},naStan(snapshot,k){
 if(k!==account||typeof snapshot?.held!=='boolean')throw Error('state')
 state=snapshot
 if(state.held&&!held)protect()
 if(state.held&&!stopped)showChoices(state.explain)
}})
async function request(action,data={},report=()=>{}){
 const generation=epoch
 const {text,...options}=data
 const answer=await (action==='ask'?link.pytaj(text,options):action==='state'?link.stan():link.wyslij(action,data))
 if(generation!==epoch||answer.stale)return {stale:true}
 if(!state.held)report(answer,state)
 if(action==='resolve')return {...answer,clear:!state.held&&answer.stanWyjasnienia==='wyjasnione'}
 return answer
}
function protect(){
 closeMemory(false);held=true;clearTurn()
 document.body.dataset.held=''
 el('danger').textContent='Ochrona jest aktywna. Sprawdź stan treningu na urządzeniu. W razie zagrożenia dzwoń pod 112.'
 el('you').textContent=el('reply').textContent=''
 render()
}
function render(){
 const {stan,powod,tryb}=current
 const extraRead=current.mowienie&&stan!=='odpowiadam'
 paint(extraRead?{stan:'odpowiadam'}:current,{held,stopped,joke,uncertain,serious,silent,correction,irony})
 const busy=['przetwarzam','odpowiadam'].includes(stan)
 const listening=['slucham','slysze','czekam'].includes(stan)
 const blocked=held||stopped||!ready
 el('label').textContent=held?'Aktywna ochrona':stopped?'Rozmowa przerwana':!ready?'Sprawdzam stan…':pending?'Myślę…':powod==='sprawdzam'?'Chwila…':({gotowy:'Jestem tutaj',czekam:'Jestem obok',przetwarzam:'Myślę…',odpowiadam:'Odpowiadam',zakonczona:'Do usłyszenia',wstrzymana:'Rozmowa wstrzymana'})[stan]??STANY[stan]
 el('talk').hidden=stopped||blocked||tryb!=='rozmowa'||extraRead||pending
 el('talk').disabled=!ready
 el('action').textContent=busy||listening?'Zakończ rozmowę':stan==='wstrzymana'?'Wróć do rozmowy':'Porozmawiaj z Wiesławem'
 el('interrupt').hidden=stopped||!(busy||current.mowienie||pending)
 el('interrupt').textContent=pending?'Przerwij oczekiwanie':extraRead?'Przerwij odczyt':'Przerwij odpowiedź'
 if(extraRead&&!held&&!stopped)el('label').textContent=testing?'Próba mimiki':'Czytam odpowiedź'
 el('examples').hidden=blocked||!listening||!current.sluchanie
 el('remember').hidden=!ready||busy||listening||pending||!!extraRead
 screen.refresh({state:current,blocked,pending})
 el('return').hidden=!stopped
 el('memoryAlert').textContent=held?'Ochrona jest aktywna. Sprawdź stan treningu na urządzeniu. W razie zagrożenia dzwoń pod 112.':'Rozmowa przerwana. Możesz usuwać wpisy i cofać zgody.'
 el('memoryAlert').hidden=!held&&!stopped
 el('write').hidden=held||stopped||el('remember').hidden
 if(tryb!=='rozmowa')el('write').open=true
 el('outside').disabled=tryb!=='rozmowa'
 el('sampleResult').hidden=blocked||busy||listening||pending||extraRead
 el('account').disabled=stopped
 el('settings').hidden=false
 el('phones').closest('label').hidden=busy||listening||pending||!!extraRead
 el('audioTools').hidden=blocked||busy||listening||pending||!!extraRead
 el('preview').hidden=held||stopped
 el('withdraw').hidden=blocked||!el('consent').checked||!(busy||listening||pending||extraRead)
 speaker()
 el('consent').disabled=held||stopped
 el('hint').textContent=held||stopped?'':notice||help[powod]||(local?'Lokalny lektor · mikrofon symulowany':'Symulacja · bez dźwięku i mikrofonu')
 if(silent&&!extraRead&&!blocked&&!busy)el('label').textContent='Jestem obok'
 if(!extraRead&&stan==='gotowy'&&el('reply').textContent&&!held&&!stopped&&!pending&&el('you').textContent)el('label').textContent='Wiesław'
 if(!navigator.onLine&&!held&&!stopped){
  el('label').textContent='Rozmowa wstrzymana'
  el('talk').disabled=true
 }
 el('message').form.querySelector('button').disabled=!navigator.onLine

}
const controller=rozmowaGlosowa({ucho,usta,zegar,ustawienia:{przerywanieGlosem:true},
 pytaj:async(text,o)=>{
  const mine=++turnId,start=performance.now()
  info.reset()
  joke=false
  const response=await request('ask',{text,voice:!o.pisane,brief:o.krotko,detail:o.rozwin},(answer,state)=>{
   if(mine===turnId&&!stopped&&!held)info.update({answer,state,elapsed:performance.now()-start})
  }).catch(error=>{
   if(mine!==turnId)return {stale:true}
   throw error
  })
  if(response.stale){
   if(mine===turnId){pending=false;notice=help.uniewazniona;render()}
   return response
  }
  if(response.held&&!held)protect()
  if(mine!==turnId&&!response.held)return {stale:true}
  joke=!held&&(response.diag?.zamiar??response.intent)==='zart'&&!response.diag?.tryby?.includes('rzeczowo')
  const modes=[...(response.diag?.tryby||[]),...(response.diag?.sygnaly||[])]
  serious=modes.includes('rzeczowo')||modes.includes('sluchanie')||modes.includes('wygadanie')
  irony=modes.includes('ironia')
  correction=['pamiec','dopytanie'].includes(response.diag?.kod)||!!response.diag?.zmianyPamieci?.some(x=>x.co==='poprawiono')
  silent=response.silent===true
  return response
 },
 anuluj:()=>{turnId++;link.przerwij()},
 stopTreningu:()=>{
  closeMemory(false);clearTurn();pending=false;epoch++;stopped=true;showChoices(null);document.body.dataset.stop=''
  el('receipt').textContent='STOP · Zatrzymanie treningu nie jest jeszcze potwierdzone.'
  el('you').textContent=el('reply').textContent=''
  render()
  stopRequest=link.stop()
  return stopRequest
 },
 naStan(x){
  current=x
  if(!x.mowienie){face.stop();playback=''}
  render()
  if(x.mowienie&&!held&&!stopped&&document.activeElement===el('talk'))el('talk').scrollIntoView({block:'nearest'})
 },
 naZapis(z){
  if(z.ochrona&&!held)protect()
  if(stopped||z.stop||held&&!z.ochrona)return
  if(z.kto==='ty'){uncertain=!!z.niepewny;correction=irony=serious=joke=false;silent=false;info.reset();el('you').textContent='Ty · '+z.tekst;el('reply').textContent=''}
  else{
   if(!held&&!z.ochrona&&!z.cisza&&z.diag&&!uncertain&&ready&&!document.hidden)screen.remember(el('you').textContent,z.tekst)
   if(z.przepadla)notice=help.uniewazniona
   el('reply').textContent=z.cisza?'':z.tekst;pending=false
   render()
  }
 },
 naDiagnoze(entry){
  if(entry.co==='synteza'&&entry.faza==='blad')failure=local?'Odczyt przerwany. Odpowiedź jest na ekranie.':'Błąd symulacji głosu. Możesz czytać odpowiedź.'
  if(el('speechLog').open)showLog()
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
 if(held||stopped||!ready)return
 notice=failure=''
 el('write').open=el('settings').open=false
 controller.kliknij()
}
el('interrupt').onclick=()=>{
 if(pending){pending=false;turnId++;controller.uniewaznij();link.przerwij()}
 else controller.przerwij()
 render()
 if(!held&&!stopped)(el('talk').hidden?el('message'):el('talk')).focus()
}
el('stop').onclick=()=>controller.stop()
el('return').onclick=async()=>{
 await stopRequest
 if(link.zaleglyStop()){
  try{await link.stan()}catch{el('receipt').textContent='Brak połączenia. STOP czeka na ponowienie. Sprawdź urządzenie.';return}
 }
 location.reload()
}
function resetAudio(){
 if(pending){pending=false;turnId++;link.przerwij()}
 controller.uniewaznij()
 ucho.ustawEcho?.(false)
 el('phones').checked=false
 face.stop()
}
el('phones').onchange=()=>{
 if(el('phones').checked)ucho.ustawEcho?.(true)
 else{resetAudio();controller.zakoncz('uzytkownik')}
}
el('consent').onchange=()=>{
 const enabled=el('consent').checked
 if(!enabled){
  channel?.postMessage({account,reason:'zgoda'})
  clearTurn();controller.uniewaznij('zgoda');notice=help.zgoda
 }
 else notice=''
 link.ustawZgode(enabled)
 render()
}
el('withdraw').onclick=()=>{el('consent').checked=false;el('consent').onchange()}
el('account').onchange=()=>{
 if(stopped)return
 resetAudio()
 controller.zakoncz('zmiana-konta')
 closeMemory(false);clearTurn();epoch++
 link.zmienKonto(el('account').value)
 try{sessionStorage.setItem('alive-account',el('account').value)}catch{}
 location.reload()
}
function showLog(){
 el('speechLog').querySelector('pre').textContent=controller.dziennik().slice(-15).map(e=>
  [e.t+' ms',e.co,e.faza,e.kod,e.ms!=null?e.ms+' ms':''].filter(Boolean).join(' · ')
 ).join('\n')||'Nie było jeszcze próby głosu.'
}
el('speechLog').ontoggle=()=>{if(el('speechLog').open)showLog()}
current=controller.stan()
const modes=el('voiceMode')
modes.replaceChildren(...Object.entries(TRYBY).map(([v,n])=>new Option(n,v)))
modes.value=controller.tryb()
modes.onchange=()=>{
 if(!controller.ustawTryb(modes.value))return
 try{localStorage.setItem('wieslaw-tryb',modes.value)}catch{}
 notice='';render()
}
function speaker(){
 const name=usta.nazwa?.()||el('voices').value
 const message=stopped||held?'Odczyt zatrzymany':!navigator.onLine?'Brak połączenia':failure||(!usta.dostepne()?'Brak polskiego głosu · odpowiedzi na ekranie':
 !audioSettings().volume?'Lektor wyciszony · głośność 0%':
 playback==='lost'?'Brak sygnału od lektora. Możesz przerwać odczyt.':playback==='speaking'?(local?'Czyta · ':'Symulacja · ')+name:playback==='paused'?'Lektor wstrzymany':
 playback==='waiting'?'Czekam na lektora. Jeśli nadal jest cicho, przerwij i sprawdź wybrany głos.':
 silent?'Wiesław czeka w ciszy':current.tryb==='pisze'?'Odczyt po pisaniu wyłączony':local?'Lektor gotowy':'Symulacja gotowa')
 if(el('speaker').textContent!==message)el('speaker').textContent=message
}
function voices(){
 const names=usta.glosy?.()??[],select=el('voices'),old=select.value
 const selected=usta.nazwa?.()||names[0]
 select.replaceChildren(...names.map(name=>new Option(name,name)))
 for(const label of ['Adam','Paulina'])if(!names.some(n=>n.includes(label))){
  const option=new Option(label+' — niedostępny w próbie','')
  option.disabled=true;select.add(option)
 }
 select.disabled=!names.length
 if(selected)select.value=selected
 else select.selectedIndex=-1
 el('sample').disabled=!audioSettings().volume
 el('sample').textContent=names.length?(local?'Posłuchaj':'Test mimiki'):'Dlaczego jest cicho?'
 el('voiceInfo').textContent=local?(names.length?'Wybierz rytm i naciśnij „Posłuchaj”. Każdy wariant czyta ten sam fragment.':'Brak lokalnego polskiego głosu. Sprawdź pakiet mowy w Windows. Możesz nadal pisać.') :names.length?'Atrapy bez dźwięku. Tempo zmienia czas animacji. Wysokość i barwa to ustawienia próbne.':'Symulacja braku głosu. Wciąż możesz pisać i czytać odpowiedzi.'
 render()
}
el('voices').onchange=()=>{failure='';usta.wybierz?.(el('voices').value);speaker()}
function levels(){
 const {rate,volume,pitch}=audioSettings()
 el('pitchText').value=pitch.toLocaleString('pl-PL')+'×'
 el('speedText').value=rate.toLocaleString('pl-PL')+'×'
 el('volText').value=Math.round(volume*100)+'%'
 el('sample').disabled=!volume
 failure='';speaker()
}
const rhythm={A:[1,1],B:[.85,.95],C:[.95,1],D:[1.1,1.05]}
el('rhythm').value='C'
el('rhythm').onchange=()=>{
 const preset=rhythm[el('rhythm').value]
 if(!preset)return
 el('speed').value=preset[0];el('pitch').value=preset[1]
 levels()
}
el('speed').oninput=el('pitch').oninput=()=>{el('rhythm').value='own';levels()}
el('volume').oninput=levels
levels()
el('sample').onclick=async()=>{
 silent=false;notice=''
 if(!usta.dostepne()){
  el('sound').open=true;el('voiceInfo').focus();return
 }
 testing=true;failure='';correction=irony=serious=joke=false
 el('interrupt').focus({preventScroll:true})
 const r=await controller.testLektora('Cześć, tu Wiesław. Masz chwilę? Opowiedz, jak ci się dzisiaj biegło. Słucham.')
 testing=false
 el('sampleResult').textContent=r.wynik==='ok'?
  [r.glos,r.msDoGlosu==null?'Brak sygnału startu':'Start po '+r.msDoGlosu+' ms','Całość '+r.ms+' ms'].filter(Boolean).join(' · '):
  r.wynik==='przerwana'?'Test przerwany.':'Nie udało się odtworzyć próby. Sprawdź lektora.'
 render()
}
const finish=el('finish'),preview=el('preview')
function badge(){
 preview.textContent=finish.value==='A'?'Portret O':'Portret A'
 preview.setAttribute('aria-pressed',String(finish.value==='A'))
}
finish.addEventListener('change',badge)
preview.onclick=()=>{finish.value=finish.value==='A'?'O':'A';finish.dispatchEvent(new Event('change'))}
if(local)window.speechSynthesis?.addEventListener('voiceschanged',voices)
voices()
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
 failure=notice=''
 if(controller.napisz(t)){el('settings').open=false;pending=!stopped;el('message').value='';render()}
}
window.addEventListener('offline',()=>{
 if(stopped||held)return
 pending=false;turnId++;controller.uniewaznij('polaczenie')
 notice=help.polaczenie;render()
})
window.addEventListener('online',()=>{if(!stopped&&!held){notice='';check()}})
document.onvisibilitychange=()=>{
 if(document.hidden){resetAudio();showChoices(null);closeMemory(false);clearTurn();el('reply').textContent=el('you').textContent='';epoch++;pending=ready=false;controller.zakoncz('karta-ukryta');render()}
 else check()
}
function sleep(){
 epoch++;resetAudio();closeMemory(false);clearTurn();controller.uniewaznij('uspienie')
}
window.onpagehide=sleep
document.addEventListener('freeze',sleep)
document.addEventListener('resume',()=>{if(!document.hidden&&!stopped)check()})
window.addEventListener('pageshow',e=>{if(e.persisted&&!stopped)check()})
check()

// Numery, treść, dostępność opcji i wynik decyzji dostarcza Wiesław VI.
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
      el('reply').textContent=answer.komunikatOchrony
      showChoices(null)
      render()
      ;(el('talk').hidden?el('message'):el('talk')).focus()
     }else{
      el('reply').textContent=answer.komunikatOchrony
      showChoices(answer.wyjasnienie)
     }
     if(answer.komunikatOchrony&&current.tryb!=='pisze'&&!stopped&&!document.hidden){
      controller.testLektora(answer.komunikatOchrony)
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
