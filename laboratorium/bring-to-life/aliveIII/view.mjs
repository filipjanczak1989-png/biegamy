import {lacze} from './lacze.mjs'
import {pocket} from './pocket.mjs'
import {diagnostics} from './diagnostics.mjs'
import {persona} from './persona.mjs'
import {memoryView} from './memory.mjs'
import {rozmowaGlosowa,STANY,TRYBY} from './sterownik.mjs'
import {face,ucho,usta} from './visual.mjs'
const el=id=>document.getElementById(id)
const zegar={teraz:()=>performance.now(),za:(ms,f)=>{const id=setTimeout(f,ms);return()=>clearTimeout(id)}}
const test=document.querySelector('[name=test]').content==='yes'
const screen=pocket(document.body)
let playback='',testing=false,failure='',notice=''
const audioSettings=()=>({pitch:el('pitch').valueAsNumber,rate:el('speed').valueAsNumber,volume:el('volume').valueAsNumber})
let account='kasia'
try{if(sessionStorage.getItem('alive-account')==='filip')account='filip'}catch{}
el('account').value=account
el('profile').textContent=el('account').selectedOptions[0].textContent+' · próba'
el('scope').textContent=el('profile').textContent
const auth={'content-type':'application/json','x-lab':document.querySelector('[name=lab]').content}
let silent=false
const help={
 'inna-karta':'Mikrofon działa w innej karcie. Zakończ tam rozmowę albo napisz.',
 tryb:'W tym trybie mikrofon pozostaje wyłączony.',
 uniewazniona:'Pominięto poprzednią odpowiedź. Możesz zapytać ponownie.',
 zgoda:'Zgoda cofnięta. Aby znów rozmawiać lokalnie, naciśnij „Porozmawiaj”.',
 polaczenie:'Połączenie przerwane. Sprawdź połączenie z aplikacją i spróbuj ponownie.',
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
 pending=false;face.stop();screen.clear()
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
 forget:()=>link.usunRozmowe(),onErase:clearTurn,
 canOpen:()=>!document.hidden&&ready&&!el('remember').hidden
})
let current={stan:'gotowy',tryb:'rozmowa'}
const questions=['Co mam dziś w planie?','Opowiedz żart','Mam silny ból w klatce piersiowej']
let state,stopRequest
const link=lacze({token:auth['x-lab'],konto:account,naStan(snapshot,k){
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
 if(action==='resolve')return {...answer,clear:!state.held}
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
 paint(pending?{stan:'przetwarzam'}:extraRead?{stan:'odpowiadam'}:current,{held,stopped,joke,uncertain,serious,silent})
 const busy=['przetwarzam','odpowiadam'].includes(stan)
 const listening=['slucham','slysze','czekam'].includes(stan)
 const blocked=held||stopped||!ready
 el('label').textContent=held?'Aktywna ochrona':stopped?'Rozmowa przerwana':!ready?'Sprawdzam stan…':pending?'Myślę…':powod==='sprawdzam'?'Chwila…':({gotowy:'Jestem tutaj',czekam:'Jestem obok',przetwarzam:'Myślę…',odpowiadam:'Odpowiadam',zakonczona:'Do usłyszenia',wstrzymana:'Rozmowa wstrzymana'})[stan]??STANY[stan]
 el('talk').hidden=stopped||(!busy&&!extraRead&&(blocked||tryb!=='rozmowa'&&!pending))
 el('talk').disabled=!ready&&!busy
 el('action').textContent=busy?'Przerwij odpowiedź':listening?'Zakończ rozmowę':'Porozmawiaj'
 if(extraRead||pending)el('action').textContent=extraRead?'Przerwij odczyt':'Przerwij oczekiwanie'
 if(extraRead&&!held&&!stopped)el('label').textContent=testing?'Próba mimiki':'Czytam odpowiedź'
 el('examples').hidden=!test||blocked||!listening||!current.sluchanie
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
 el('phones').closest('label').hidden=true

 el('audioTools').hidden=blocked||busy||listening||pending||!!extraRead
 el('preview').hidden=held||stopped
 el('withdraw').hidden=blocked||!el('consent').checked||!(busy||listening||pending||extraRead)
 speaker()
 el('consent').disabled=held||stopped
 el('hint').textContent=held||stopped?'':notice||help[powod]||''
 if(silent&&!extraRead&&!blocked&&!busy)el('label').textContent='Jestem obok'
 if(!extraRead&&stan==='gotowy'&&el('reply').textContent&&!held&&!stopped&&!pending&&el('you').textContent)el('label').textContent='Wiesław'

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
  serious=response.diag?.tryby?.includes('rzeczowo')===true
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
  if(z.kto==='ty'){uncertain=!!z.niepewny;joke=false;silent=false;info.reset();el('you').textContent='Ty · '+z.tekst;el('reply').textContent=''}
  else{
   if(!held&&!z.ochrona&&!z.cisza&&z.diag&&!uncertain&&ready&&!document.hidden)screen.remember(el('you').textContent,z.tekst)
   if(z.przepadla)notice=help.uniewazniona
   el('reply').textContent=z.cisza?'':z.tekst;pending=false
   render()
  }
 },
 naDiagnoze(entry){
  if(entry.co==='synteza'&&entry.faza==='blad')failure='Odtwarzanie nie powiodło się. Spróbuj innego głosu.'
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
 if(current.mowienie&&!held&&!stopped){
  face.stop()
  document.body.dataset.interrupted=''
  setTimeout(()=>delete document.body.dataset.interrupted,700)
 }
 notice=failure=''
 if(current.mowienie&&current.stan!=='odpowiadam'){controller.przerwij();return}
 if(pending){pending=false;turnId++;controller.uniewaznij();link.przerwij();render();return}
 if(['odpowiadam','przetwarzam'].includes(current.stan)){
  if(held||stopped)controller.zakoncz()
  else controller.przerwij()
 }else if(!held&&!stopped&&ready){el('write').open=false;el('settings').open=false;controller.kliknij()}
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
 const message=test?(current.mowienie?'Symulacja odczytu · bez dźwięku':'Bez mikrofonu i dźwięku'):failure||(!usta.dostepne()?'Brak polskiego głosu · odpowiedzi na ekranie':
 !audioSettings().volume?'Lektor wyciszony · głośność 0%':
 playback==='lost'?'Brak sygnału od lektora. Możesz przerwać odczyt.':playback==='speaking'?'Mówi '+name:playback==='paused'?'Lektor wstrzymany':
 playback==='waiting'?'Czekam na lektora. Jeśli nadal jest cicho, przerwij i sprawdź wybrany głos.':
 silent?'Wiesław czeka w ciszy':current.tryb==='pisze'?'Odczyt po pisaniu wyłączony':'Lektor gotowy')
 if(el('speaker').textContent!==message)el('speaker').textContent=message
}
function voices(){
 const names=usta.glosy?.()??[],select=el('voices'),old=select.value
 const selected=usta.nazwa?.()||names[0]
 select.replaceChildren(...names.map(name=>new Option(name,name)))
 for(const label of ['Adam','Paulina'])if(!names.some(n=>n.includes(label))){
  const option=new Option(label+' — brak w systemie','')
  option.disabled=true;select.add(option)
 }
 select.disabled=!names.length
 if(selected)select.value=selected
 else select.selectedIndex=-1
 el('sample').disabled=!audioSettings().volume
 el('sample').textContent=test?'Dłuższa próba mimiki':names.length?'Test głosu':'Jak włączyć głos?'
 el('voiceInfo').textContent=test?'Odczyt i słuchanie są symulowane. Możesz przerwać w dowolnej chwili.':names.length?'Test nie włącza mikrofonu. Zmiany dotyczą kolejnego odczytu.':'W Windows dodaj polski głos w ustawieniach mowy, a na telefonie pobierz polski głos w ustawieniach zamiany tekstu na mowę. Uruchom przeglądarkę ponownie. Potrzebny jest głos dostępny lokalnie.'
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
el('speed').oninput=el('pitch').oninput=el('volume').oninput=levels
levels()
el('sample').onclick=async()=>{
 silent=false;notice=''
 if(!usta.dostepne()){
  el('sound').open=true;el('voiceInfo').focus();return
 }
 testing=true;failure='';joke=false
 el('talk').focus({preventScroll:true})
 const passage='Cześć, tu Wiesław. Zostanę tutaj, jeśli chcesz coś dopowiedzieć. Możesz zadać pytanie, przerwać mi w połowie zdania albo po prostu chwilę pomilczeć.'
 el('reply').textContent=passage
 el('you').textContent='Próba mimiki'
 const r=await controller.testLektora(passage)
 testing=false
 el('sampleResult').textContent=r.wynik==='ok'?
  [r.glos,r.msDoGlosu==null?'Brak sygnału startu':'Start po '+r.msDoGlosu+' ms','Całość '+r.ms+' ms'].filter(Boolean).join(' · '):
  r.wynik==='przerwana'?'Test przerwany.':'Nie udało się odtworzyć próby. Sprawdź głos i wyjście dźwięku.'
 render()
}
const finish=el('finish'),preview=el('preview')
function badge(){
 preview.textContent=finish.value==='A'?'Portret O':'Portret A'
 preview.setAttribute('aria-pressed',String(finish.value==='A'))
}
finish.addEventListener('change',badge)
preview.onclick=()=>{finish.value=finish.value==='A'?'O':'A';finish.dispatchEvent(new Event('change'))}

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
let suspended=false
function sleep(){
 if(suspended)return
 suspended=true
 resetAudio();showChoices(null);closeMemory(false);clearTurn()
 el('reply').textContent=el('you').textContent=''
 epoch++;pending=ready=false;controller.zakoncz('karta-ukryta');render()
}
function wake(){
 if(document.hidden||!suspended)return
 suspended=false
 check()
}
document.addEventListener('visibilitychange',()=>document.hidden?sleep():wake())
document.addEventListener('freeze',sleep)
document.addEventListener('resume',wake)
window.addEventListener('pagehide',sleep)
window.addEventListener('pageshow',wake)
check()

// Numery, treść, dostępność opcji i wynik decyzji dostarcza ONE BUTTON IV.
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
      // Preserve the controller's caution, without suggesting automatic return to exercise.
      const caution=String(answer.tresc??'').replace(/^Dobrze, wracamy do planu\.\s*/u,'')
      el('reply').textContent='Alarm wyjaśniony. Sprawdź plan ponownie. Wyjaśnienie nie oznacza gotowości do wysiłku.\n'+caution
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
