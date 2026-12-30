// Jedynie lokalne sceny demonstratora. Brak danych medycznych i operacji na kontach.
const by=id=>document.getElementById(id)
const mic='<svg aria-hidden="true" viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v4"/></svg>'
const action=(a,t,c='')=>'<button type="button" class="'+c+'" data-action="'+a+'">'+t+'</button>'
const pair=(a,b)=>'<div class="actions">'+a+b+'</div>'
let state='unknown',view='',timer,historyText='',reason=''
function paint(next,notice=''){
 clearTimeout(timer)
 view=next
 const title={active:'Alarm aktywny',unknown:'Stan alarmu niepotwierdzony',pending:'Alarm aktywny · sprawa w toku',closed:'Zakończenie alarmu potwierdzone'}[state]
 by('status').innerHTML='<b>'+title+'</b>'
 let body='',dock=''
 const cancel=action('home','Anuluj')
 const back=action('home','Wróć do rozmowy')
 if(next==='home'){
  body=state==='unknown'?'<h1>Najpierw sprawdźmy alarm</h1><p>Po otwarciu nie znam jeszcze stanu alarmu. Nie wznawiam treningu. W razie zagrożenia życia lub zdrowia dzwoń pod <strong>112</strong>.</p>':
   state==='closed'?'<h1>Trening pozostał zatrzymany</h1><p>Potwierdzono zgłoszoną pomyłkę. To nie jest zgoda na wysiłek. Nie wznowię treningu automatycznie.</p>':
   '<h1>Zatrzymaj się</h1><p>Nie wracaj teraz do treningu. W razie bezpośredniego zagrożenia życia lub zdrowia zadzwoń pod <strong>112</strong>.</p><p class="secondary">Ten pokaz nie wzywa pomocy.</p>'
  if(state==='unknown')body+=action('check','Sprawdź stan alarmu')
  if(state==='pending')body+='<p>'+(notice?'':'Czekam na potwierdzenie pomyłki.')+'</p>'+action('result','Sprawdź odpowiedź systemu')
  if(historyText)body+='<div class="quoted"></div>'
  dock='<div class="actions"><button id="talk" class="primary" data-action="listen">'+mic+'Porozmawiaj</button>'+action('write','Napisz')+'</div><div class="pair">'+(state==='active'?action('explain','Zgłoś pomyłkę','plain'):'')+action('delete','Usuń rozmowę','secondary')+'</div>'
 }else if(next==='listen'){
  body='<h1 class="step">Słucham · symulacja</h1><p>Mikrofon jest wyłączony. Za chwilę zobaczysz przykładowy zapis.</p>'
  dock=action('review','Sprawdź zapis','primary')+cancel
  timer=setTimeout(()=>paint('review'),2300)
 }else if(next==='review'||next==='write'){
  const uncertain=next==='review'
  body='<h1 class="step">'+(uncertain?'Nie mam pewności, czy dobrze słyszę':'Napisz do Wiesława')+'</h1><p>'+(uncertain?'Nic nie zostało wysłane. Popraw tekst albo odrzuć go.':'Użyj przykładowej wiadomości bez danych osobistych.')+'</p><label>Tekst wiadomości<textarea maxlength="180" rows="2" id="text">'+(uncertain?'To pomyłka, wznów trening':'')+'</textarea></label><p class="secondary">Wiadomość nie kończy alarmu ani nie uruchamia treningu.</p>'
  dock=pair(action('home',uncertain?'Odrzuć':'Anuluj'),action('send','Wyślij tekst','primary'))
 }else if(next==='reply'){
  body='<h1 class="step">Wiesław odpowiada</h1><div class="quoted"></div><p>Trening jest zatrzymany. Wiadomość nie zmienia stanu alarmu.</p>'
  dock=action('interrupt','Przerwij wypowiedź','primary')
  timer=setTimeout(()=>paint('home','Trening nadal jest zatrzymany.'),5300)
 }else if(next==='delete'){
  body='<h1 class="step">Usunąć tylko rozmowę?</h1><p>Wyczyścisz tekst tego pokazu. Stan alarmu się nie zmieni. Trening pozostanie zatrzymany.</p>'
  dock=pair(cancel,action('erase','Usuń tekst'))
 }else if(next==='explain'){
  body='<h1 class="step">Co się stało?</h1><p>Jeśli masz wątpliwości, zostaw alarm aktywny.</p><label>Powód zgłoszenia<select id="reason"><option value="">Wybierz powód</option><option>Błąd rozpoznania słów</option><option>Przypadkowe zgłoszenie</option><option>To był cytat</option></select></label>'
  dock=pair(cancel,action('confirm','Dalej','primary'))
 }else if(next==='confirm'){
  body='<h1 class="step">Sprawdź wyjaśnienie</h1><div class="quoted"></div><label class="check"><input id="agree" type="checkbox">Potwierdzam, że to zgłoszenie było pomyłką.</label><p>Prośba wymaga potwierdzenia systemu. Trening się nie wznowi.</p>'
  dock=pair(cancel,action('request','Wyślij wyjaśnienie','primary'))
 }else if(next==='result'){
  body='<h1 class="step">Odpowiedź systemu</h1><p>Próba laboratoryjna. Wybierz symulowaną odpowiedź, aby sprawdzić zachowanie interfejsu.</p>'
  dock=pair(action('missing','Brak odpowiedzi'),action('accepted','Pomyłka potwierdzona'))+back
 }
 by('panel').innerHTML=body
 if(document.querySelector('.quoted'))document.querySelector('.quoted').textContent=next==='confirm'?reason:historyText
 by('dock').innerHTML=dock
 by('notice').textContent=notice
 document.querySelectorAll('h1,h2').forEach(e=>e.tabIndex=-1)
 window.scrollTo(0,0)
 const focus=next==='write'?by('text'):document.querySelector('h1,h2')
 focus.focus({preventScroll:true})
}
function restart(){
 state='unknown';reason='';historyText=''
 paint('home')
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.id==='stop'){
  reason='';paint('home','STOP · Rozmowa przerwana. Trening pozostaje zatrzymany.');return
 }
 const a=b.dataset.action
 switch(a){
 case 'restart':return restart()
 case 'check':if(state==='unknown'){state='active';paint('home')}return
 case 'interrupt':return paint('home','Wypowiedź przerwana. Trening jest zatrzymany.')
 case 'send':
  if(!by('text').value.trim()){by('notice').textContent='Wpisz wiadomość albo anuluj.';by('text').focus();return}
  historyText=by('text').value.trim();return paint('reply')
 case 'erase':historyText='';return paint('home','Rozmowa usunięta. Stan alarmu bez zmian.')
 case 'confirm':
  if(!by('reason').value){by('notice').textContent='Wybierz powód albo anuluj.';by('reason').focus();return}
  reason=by('reason').value;return paint('confirm')
 case 'request':
  if(!by('agree').checked){by('notice').textContent='Potrzebne jest świadome potwierdzenie.';by('agree').focus();return}
  state='pending';return paint('home')
 case 'missing':return paint('home','Brak odpowiedzi. Alarm nadal trwa.')
 case 'accepted':
  if(view==='result'&&state==='pending'){state='closed';reason='';paint('home')}
  return
 default:paint(a)
 }
})
document.addEventListener('keydown',e=>{if(e.key==='Escape')paint('home','Przerwano. Stan alarmu bez zmian.')})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&['listen','reply'].includes(view))paint('home','Przerwano rozmowę.')})
window.addEventListener('pageshow',e=>{if(e.persisted)restart()})
restart()
