// Wyłącznie prezentacja. Bez zapisu, doboru kontekstu lub decyzji o transmisji.
export function pocket(root){
 const get=id=>root.querySelector('#'+id)
 const lines=get('lines'),history=get('transcript'),button=get('history')
 let top=0
 function close(restore=true){
  if(history.hidden)return
  history.hidden=true
  get('conversation').hidden=false
  if(restore){window.scrollTo(0,top);button.focus({preventScroll:true})}
 }
 function clear(){
  close(false);lines.replaceChildren()
 }
 function remember(question,reply){
  if(!question||!reply)return
  const li=document.createElement('li'),q=document.createElement('strong'),a=document.createElement('p')
  q.textContent=question;a.textContent='Wiesław · '+reply
  li.append(q,a);lines.prepend(li)
  while(lines.childElementCount>30)lines.lastChild.remove()
 }
 button.onclick=()=>{
  top=scrollY
  history.hidden=false;get('conversation').hidden=true
  get('historyTitle').focus();window.scrollTo(0,0)
 }
 get('closeHistory').onclick=()=>close()
 document.addEventListener('keydown',e=>{if(e.key==='Escape')close()})
 const reading=root.querySelector('.reading')
 const outside=get('outside')
 outside.onclick=()=>{
  const run=root.toggleAttribute('data-outside')
  if(run){reading.tabIndex=0;reading.setAttribute('role','region');reading.setAttribute('aria-label','Rozmowa w biegu')}
  else for(const key of ['tabindex','role','aria-label'])reading.removeAttribute(key)
  outside.setAttribute('aria-pressed',String(run))
  outside.textContent=run?'Wróć':'W biegu'
  if(run){
   close(false)
   reading.append(get('hint'))
   reading.scrollTop=0
   for(const node of root.querySelectorAll('details'))node.open=false
  }else get('settings').before(get('hint'))
  window.scrollTo(0,0)
 }
 const show=(id,text)=>{if(get(id).textContent!==text)get(id).textContent=text}
 function refresh({state,blocked,pending}){
  const {sluchanie}=state
  button.hidden=blocked||get('remember').hidden
  show('mic',sluchanie?'Symulacja słuchania':'Mikrofon wyłączony')
  show('mode',(get('consent').checked?'Symulator lokalny':'Próba lokalna')+(root.hasAttribute('data-local')?' · lokalny lektor · 0 USD':' · bez dźwięku · 0 USD'))
  root.toggleAttribute('data-mic',Boolean(sluchanie))
  root.toggleAttribute('data-pending',pending)
 }
 return {clear,remember,refresh}
}

export function permissions(w,record,model){
 const list=document.createElement('dl')
 list.className='rights'
 function row(k,v){
  const key=document.createElement('dt'),value=document.createElement('dd')
  key.textContent=k;value.textContent=v;list.append(key,value)
 }
 row('Zapis',record.trwaly?'Do wyłączenia serwera':'Do końca rozmowy')
 row('Użycie lokalne',record.aktualnosc||record.stan)
 if(record.zgoda?.kiedy)row('Data zgody',new Date(record.zgoda.kiedy).toLocaleDateString('pl-PL'))
 if(record.nieaktualneOd)row('Nieaktualne od',new Date(record.nieaktualneOd).toLocaleDateString('pl-PL'))
 if(record.zgoda)row('Dostęp modelu do wpisu',record.zgoda.model?'Zależny od zgody na wspomnienia':'Zablokowany')
 row('Blokada wpisu',record.lokalne?'Tylko lokalnie':'Brak blokady w danych')
 row('Zgoda na wspomnienia',w.zgody.kontekst?'Włączona':'Wyłączona')
 row('Dane sportowe',w.zgody.sport?'Zgoda włączona':'Zgoda wyłączona')
 row('Model rozmowy',model?'Symulator lokalny':'Wyłączony')
 row('Chmura','Niepodłączona')
 return list
}
