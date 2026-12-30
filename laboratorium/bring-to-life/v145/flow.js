// Laboratoryjne zdarzenia hosta, bez urządzeń, zapisu i połączeń.
const $=id=>document.getElementById(id)
const btn=(a,t,c='')=>'<button data-a="'+a+'" class="'+c+'">'+t+'</button>'
const primary=(a,t)=>btn(a,t,'primary')
const row=(...buttons)=>'<div class="actions">'+buttons.join('')+'</div>'
const mic='<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v4"/></svg>'
const question='Który to odcinek?'
const cancel=btn('home','Anuluj')
let safety='unknown',running=false,view='home',online=navigator.onLine,microphone=true,uncertain=false
let timer,epoch=0,last='',reason='',draft='',selected=null,anchor=null,onList=false
const entry=()=>selected===null?'Dziś · interwały':document.querySelector('[data-id="'+selected+'"] strong').textContent
const session=()=>running?'Trening trwa':'Trening zatrzymany'
const status=()=>({unknown:'Sprawdzam stan alarmu',active:'Alarm aktywny',pending:'Alarm aktywny · czekam na odpowiedź',closed:'Zakończenie alarmu potwierdzone',clear:entry()})[safety]
function invalidate(){clearTimeout(timer);epoch++}
function later(ms,fn){
 const turn=epoch
 timer=setTimeout(()=>{if(epoch===turn&&!onList&&!document.hidden)fn()},ms)
}
function lab(open){
 $('lab').hidden=!open
 document.querySelector('header [data-a=lab]').setAttribute('aria-expanded',String(open))
 $('conditions').innerHTML=[['net','Bez internetu',!online],['mic','Brak mikrofonu',!microphone],['uncertain','Niepewny zapis',uncertain]].map(([a,t,b])=>'<button data-a="'+a+'" aria-pressed="'+b+'">'+t+'</button>').join(' ')
 if(open)window.scrollTo(0,0)
}
function refresh(){
 document.body.dataset.safe=safety
 $('session').textContent=session()
 $('status').textContent=status()
 $('summary').textContent=session()+' · '+(safety==='clear'?'Dane przykładowe':status())
}
function paint(next='home',note=''){
 invalidate()
 view=next
 document.body.dataset.view=view
 refresh()
 if(onList)return
 document.querySelector('header .back').textContent=next==='home'?'← Dziennik':'← Wróć'
 let h='',tools=''
 const heading=t=>'<h1 tabindex="-1">'+t+'</h1>'
 const main=()=>'<button class="primary" data-a="talk" id="talk">'+mic+'Porozmawiaj</button>'
 const waiting=safety==='unknown'
 const warn='<p>W razie zagrożenia życia lub zdrowia zadzwoń pod <strong>112</strong>. Ten pokaz nie wzywa pomocy.</p>'
 if(next==='home'){
  if(waiting){
   h=heading('Trening jest zatrzymany')+'<p>Po otwarciu nie znam jeszcze stanu alarmu. Nie wznowię treningu.</p>'+warn
   tools=row(primary('check','Sprawdź stan alarmu'))+'<small>Próba po restarcie · system zwróci aktywny alarm.</small>'+btn('fresh','Nowy przykład bez alarmu','plain')
  }else{
   if(safety==='active'||safety==='pending'){
    h=heading('Zatrzymaj się')+warn
    if(safety==='pending')h+='<p>Wyjaśnienie wysłane. Ochrona nadal działa.</p>'+btn('result','Sprawdź odpowiedź')
   }else if(safety==='closed')h=heading('Pomyłka potwierdzona')+'<p>To nie jest zgoda na wysiłek. Trening pozostaje zatrzymany.</p>'
   else if(selected!==null)h=heading('O tym treningu')+'<p>Możesz zapytać o czas tej aktywności.</p>'
   else h=running?'<span class="eyebrow">Odcinek 3 z 6</span>'+heading('Jestem z Tobą')+'<p>Chcesz sprawdzić, który to odcinek? Wystarczy, że zapytasz.</p>':heading('Jestem tutaj')+'<p>Możemy rozmawiać. Trening pozostaje zatrzymany.</p>'
   if(last)h+='<div class="quoted"></div>'
   if(!online)h+='<p><b>Brak internetu.</b> Możesz przygotować tekst. Niczego nie wyślę po powrocie sieci.</p>'
   else if(!microphone)h+='<p><b>Nie widzę mikrofonu.</b> Sprawdź dostęp w ustawieniach urządzenia albo napisz.</p>'
   tools=row(online&&microphone?main():btn('help','Jak przywrócić głos?'),btn('write',draft?'Wróć do tekstu':'Napisz',online&&microphone?'':'primary'))
   tools+='<div class="pair">'+(safety==='active'?btn('reason','Zgłoś pomyłkę','plain'):'')+btn('erase','Usuń rozmowę','secondary')+'</div>'
  }
 }else if(next==='fresh'){
  h=heading('Nowy przykład?')+'<p>To osobna próba bez alarmu, z trwającym treningiem i fikcyjnymi danymi. Nie wznowi poprzedniej sesji.</p>'
  tools=row(cancel,primary('new','Uruchom przykład'))
 }else if(next==='help'){
  h=heading('Spróbuj ponownie')+'<p>'+(online?'Podłącz mikrofon. W ustawieniach przeglądarki pozwól tej stronie korzystać z mikrofonu.':'Sprawdź połączenie z internetem. Twój tekst nie zostanie wysłany sam.')+'</p><p>W pokazie możesz zmienić warunki w menu „Próby”.</p>'
  tools=row(btn('home','Wróć'),primary('write','Napisz'))
 }else if(next==='listen'){
  h=heading('Słucham')+'<p>Przykładowa wypowiedź · bez nagrywania</p><div class="quoted"></div>'
  tools=row(primary('review','Zakończ i sprawdź'),cancel)
  later(3400,()=>uncertain||safety!=='clear'?paint('review'):send(sample()))
 }else if(next==='review'||next==='write'){
  h=heading(next==='review'?'Czy dobrze słyszę?':'Napisz do Wiesława')+'<p>'+(next==='review'?'Nie mam pewności. Sprawdź słowa przed wysłaniem.':'Użyj przykładowych danych.')+'</p><label>Twoja wiadomość<textarea id="msg" rows="2" maxlength="240"></textarea></label><small>'+(online?'Tekst nie zmienia alarmu ani nie uruchamia treningu.':'Brak internetu. Tekst zostanie tylko na tym ekranie.')+'</small>'
  tools=row(btn('discard','Odrzuć'),online?primary('send','Wyślij tekst'):btn('keep','Zachowaj w oknie'))
 }else if(next==='thinking'){
  h=heading('Zastanawiam się…')+'<div class="quoted"></div>'
  tools=row(primary('interrupt','Przerwij'))
  later(1800,()=>paint('speaking'))
 }else if(next==='speaking'){
  h=heading('Mówię')+'<p>Przykładowa odpowiedź · napisy</p><div class="quoted"></div>'
  tools=row(primary('interrupt','Przerwij wypowiedź'))
  later(5200,()=>{last=answer();paint()})
 }else if(next==='erase'){
  h=heading('Usunąć tekst rozmowy?')+'<p>Usuniesz wiadomości i szkic w tym oknie. Stan alarmu i treningu się nie zmieni.</p>'
  tools=row(cancel,btn('delete','Usuń tylko tekst'))
 }else if(next==='reason'){
  h=heading('Co się stało?')+'<p>Jeśli masz wątpliwości, zostaw alarm aktywny.</p><label>Przyczyna pomyłki<select id="reason"><option value="">Wybierz przyczynę</option><option>Źle zapisane słowa</option><option>Przypadkowe zgłoszenie</option><option>To był cytat</option></select></label>'
  tools=row(cancel,primary('confirm','Dalej'))
 }else if(next==='confirm'){
  h=heading('Sprawdź zgłoszenie')+'<div class="quoted"></div><label class="check"><input type="checkbox" id="agree">Potwierdzam, że to była pomyłka.</label><p>Ochrona pozostanie aktywna do potwierdzenia. Trening się nie wznowi.</p>'
  tools=row(cancel,primary('request','Wyślij wyjaśnienie'))
 }else if(next==='result'){
  h=heading('Próba odpowiedzi systemu')+'<p>Tylko w demonstratorze. Wybierz, jaką odpowiedź ma otrzymać aplikacja.</p>'
  tools=row(btn('missing','Brak odpowiedzi'),btn('accepted','Pomyłka potwierdzona'))+cancel
 }
 $('panel').innerHTML=h
 $('dock').innerHTML=tools
 $('notice').textContent=note
 if($('msg'))$('msg').value=draft
 const quote=document.querySelector('.quoted')
 if(quote)quote.textContent=next==='confirm'?reason:next==='listen'?sample():next==='speaking'?answer():last
 window.scrollTo(0,0)
 const target=next==='write'?$('msg'):document.querySelector('#panel h1')
 target?.focus({preventScroll:true})
}
function sample(){return uncertain||safety!=='clear'?'To pomyłka, wznów trening':selected!==null?'Ile trwał trening?':question}
function answer(){
 if(safety!=='clear')return 'Wiadomość nie zmienia stanu alarmu. Trening pozostaje zatrzymany.'
 if(selected!==null&&last==='Ile trwał trening?')return 'Czas tej aktywności to '+document.querySelector('[data-id="'+selected+'"] small').textContent+'.'
 if(last===question&&running)return 'To trzeci odcinek z sześciu. Po nim jest przerwa.'
 return 'To pokaz rozmowy. Mogę odpowiedzieć tylko na przykładowe pytanie.'
}
function send(text){
 if(!online)return paint('write','Brak połączenia. Niczego nie wysłano.')
 last=text;draft='';paint('thinking')
}
function connection(value){
 online=value
 if($('msg'))draft=$('msg').value
 paint('home',online?'Internet znów działa. Niczego nie wysłano.':'Bez internetu. Nie wysyłam kolejnych wiadomości.')
}
function resetSession(s){
 safety=s;running=s==='clear';last=reason=draft='';selected=null;anchor=null
 $('filter').selectedIndex=0;filter()
 chat();lab(false);paint()
}
function alarm(){
 safety='active';running=false;last=draft=reason=''
 chat();lab(false);paint()
}
function filter(){
 for(const item of $('list').children)item.hidden=$('filter').value!=='Wszystkie'&&item.dataset.type!==$('filter').value
}
$('list').innerHTML=Array.from({length:24},(_,i)=>{
 const type=i%2?'Spacer':'Bieg'
 return '<article data-id="'+i+'" data-type="'+type+'"><div><strong>'+type+' · '+(28-i)+' maja</strong><small>'+(20+i)+' min</small></div>'+btn('open','Omów z Wiesławem')+'</article>'
}).join('')
$('filter').onchange=filter
history.scrollRestoration='manual'
function chat(){
 onList=false;$('journal').hidden=true;$('chat').hidden=false
 document.querySelector('header .back').hidden=false
}
function journal(){
 invalidate();if(view==='listen')draft='';lab(false);onList=true;view='journal'
 $('journal').hidden=false;$('chat').hidden=true
 document.querySelector('header .back').hidden=true;refresh()
 if(anchor&&anchor.button.isConnected&&!anchor.button.closest('article').hidden){
  anchor.button.focus({preventScroll:true})
  window.scrollTo(0,anchor.button.getBoundingClientRect().top+scrollY-anchor.top)
 }else{$('journal').querySelector('h1').focus({preventScroll:true});window.scrollTo(0,0)}
}
function openEntry(id){
 if(selected!==id){last=draft=''}
 selected=id;chat();paint()
}
function back(){
 if(onList)return
 if(view!=='home'){if(view==='listen')draft='';paint();return}
 if(history.state?.studio==='chat')history.back()
 else {history.replaceState({studio:'journal'},'');journal()}
}
window.onpopstate=()=>{
 if(history.state?.studio==='chat'&&anchor)openEntry(Number(anchor.button.closest('article').dataset.id))
 else journal()
}
document.addEventListener('input',e=>{if(e.target.id==='msg')draft=e.target.value})
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 const a=b.dataset.a
 if(a==='stop'){
  running=false;reason=draft='';lab(false)
  if(onList){refresh();$('summary').textContent+=' · STOP';return}
  paint('home','STOP · Rozmowa i trening zatrzymane.');return
 }
 if(a==='lab'){
  const opening=$('lab').hidden
  if(opening&&['listen','thinking','speaking'].includes(view)){draft='';paint('home','Rozmowa przerwana.')}
  lab(opening)
  document.querySelector('header [data-a=lab]').focus()
  return
 }
 if(a==='open'){
  anchor={button:b,top:b.getBoundingClientRect().top}
  lab(false)
  history.pushState({studio:'chat'},'');openEntry(Number(b.closest('article').dataset.id));return
 }
 if(a==='back'){lab(false);return back()}
 if(a==='restart'){resetSession('unknown');return}
 if(a==='alarm')return alarm()
 if(a==='fresh'){
  chat();lab(false);paint('fresh');return
 }
 if(a==='new'&&view==='fresh'){uncertain=false;microphone=true;history.replaceState(null,'');resetSession('clear');return}
 if(['net','mic','uncertain'].includes(a)){
  if(a==='net')connection(!online)
  if(a==='mic'){microphone=!microphone;paint('home',microphone?'Mikrofon dostępny w pokazie.':'Mikrofon jest niedostępny.')}
  if(a==='uncertain'){uncertain=!uncertain;paint('home',uncertain?'Następny zapis będzie wymagał sprawdzenia.':'Włączono zwykłą próbę rozmowy.')}
  lab(false);return
 }
 if(a==='home'||a==='discard'){draft=reason='';paint();return}
 if(a==='talk'&&draft){paint('write','Dokończ albo odrzuć szkic, zanim zaczniesz mówić.');return}
 if(a==='talk'&&online&&microphone&&safety!=='unknown'){draft=sample();paint('listen');return}
 if(a==='review'&&view==='listen'){paint('review');return}
 if(a==='send'&&$('msg')){
  if(!draft.trim()){$('notice').textContent='Wpisz wiadomość albo ją odrzuć.';$('msg').focus();return}
  return send(draft.trim())
 }
 if(a==='keep'){paint('home','Szkic zniknie po ponownym otwarciu.');return}
 if(a==='interrupt'){draft='';paint('home','Przerwano. '+session()+'.');return}
 if(a==='delete'&&view==='erase'){last=draft='';paint('home','Tekst usunięty. Stan alarmu bez zmian.');return}
 if(a==='check'){
  if(!online)return paint('home','Brak połączenia. Trening pozostaje zatrzymany.')
  return alarm()
 }
 if(a==='confirm'&&$('reason')){
  if(!$('reason').value){$('notice').textContent='Wybierz przyczynę albo anuluj.';$('reason').focus();return}
  reason=$('reason').value;paint('confirm');return
 }
 if(a==='request'&&safety==='active'&&$('agree')){
  if(!$('agree').checked){$('notice').textContent='Potwierdź pomyłkę albo anuluj.';$('agree').focus();return}
  if(!online)return paint('home','Brak internetu. Nie wysłano wyjaśnienia.')
  safety='pending';reason='';paint();return
 }
 if((a==='result'&&!online)||a==='missing')return paint('home','Brak odpowiedzi. Alarm nadal trwa.')
 if(a==='accepted'&&online&&safety==='pending'&&view==='result'){safety='closed';paint();return}
 if(['write','erase','reason','result','help'].includes(a))paint(a)
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  if(!$('lab').hidden)lab(false)
  else if(!onList&&view!=='home'){if(view==='listen')draft='';paint('home','Przerwano. '+session()+'.')}
 }
})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&['listen','thinking','speaking'].includes(view)){draft='';paint('home','Rozmowa przerwana.')}
})
window.addEventListener('offline',()=>connection(false))
window.addEventListener('online',()=>connection(true))
window.addEventListener('pageshow',e=>{if(e.persisted)resetSession('unknown')})
history.replaceState(null,'')
paint()
