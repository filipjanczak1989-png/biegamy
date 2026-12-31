import {permissions} from './pocket.mjs'
// Widok korzysta tylko z /memory i /turn dostawy III.
export function memoryView({request,forget,canOpen,onErase}){
 const get=id=>document.getElementById(id)
 const known=get('known'),page=get('memory'),status=get('status')
 let generation=0,top=0
 function close(restore=true){
  generation++
  known.replaceChildren()
  status.textContent=''
  if(page.hidden)return
  page.hidden=true;get('conversation').hidden=false
  if(restore){window.scrollTo(0,top);get('remember').focus({preventScroll:true})}
 }
 function add(parent,tag,text){
  const node=document.createElement(tag)
  node.textContent=text;parent.append(node)
  return node
 }
 function button(parent,title,fn){
  const b=add(parent,'button',title);b.onclick=fn
  return b
 }
 function confirm(parent,title,yes,fn){
  const box=add(parent,'div','')
  const start=button(box,title,()=>{
   start.hidden=true
   const choices=add(box,'div','')
   add(choices,'p',yes)
   button(choices,'Potwierdzam',fn)
   button(choices,'Anuluj',()=>{choices.remove();start.hidden=false;start.focus()}).focus()
  })
 }
 async function run(action='list',data={},message=''){
  const mine=++generation
  const valid=()=>mine===generation&&!page.hidden&&canOpen()
  known.inert=true
  status.textContent='Chwila…'
  try{
   if(action!=='list'&&action!=='export')onErase()
   if(action==='forget'){
    const a=await forget()
    if(!a?.text||a.stale||a.held)throw Error()
    if(!valid())return
    message=a.text;action='list'
   }
   const w=await request(action,data)
   if(!valid())return
   if(w.blad){
    status.textContent=w.blad==='zdrowie'?'Nie zapisuję informacji o zdrowiu.':'Nie udało się potwierdzić zmiany. Sprawdź pamięć ponownie.'
    return
   }
   if(action==='export'){
    if(!w.kopia)throw Error()
    const url=URL.createObjectURL(new Blob([JSON.stringify(w.kopia,null,2)],{type:'application/json'}))
    const a=document.createElement('a');a.href=url;a.download='Wieslaw-kopia.json';a.click()
    setTimeout(()=>URL.revokeObjectURL(url),2000)
   }else show(w)
   status.textContent=message
   if(message)status.focus()
  }catch{if(valid())status.textContent='Brak potwierdzenia. Otwórz pamięć ponownie, żeby sprawdzić wynik.'}
  finally{if(valid())known.inert=false}
 }
 function section(title,details=false){
  const node=add(known,details?'details':'article','')
  add(node,details?'summary':'h2',title)
  return node
 }
 function entry(parent,x,w,trash=false){
  const a=add(parent,'div','');a.className='fact'
  add(a,'p',x.tresc)
  const origin={polecenie:'Na Twoje polecenie',rozmowa:'Z rozmowy',podsumowanie:'Z podsumowania',model:'Ze streszczenia',ekran:'Po edycji'}
  add(a,'small',(origin[x.zrodlo]||x.zrodlo)+' · '+new Date(x.od).toLocaleDateString('pl-PL')+' · '+x.wazne)
  if(x.aktualnosc)add(a,'small','Stan wpisu · '+x.aktualnosc)
  if(x.zmiana)add(a,'small','Ostatnia zmiana · '+new Date(x.zmiana).toLocaleDateString('pl-PL'))
  const id=x.id
  if(trash){
   if(get('memoryAlert').hidden)button(a,'Przywróć',()=>run('restore',{id},'Przywrócono wpis.'))
   confirm(a,'Usuń od razu','Tej operacji nie można cofnąć.',()=>run('delete',{id},'Usunięto wpis.'))
   return
  }
  const details=add(a,'details','')
  add(details,'summary','Sprawdź uprawnienia')
  details.append(permissions(w,x,get('consent').checked))
  add(details,'small','To ustawienia odczytane z silnika. Brak blokady nie oznacza, że udzielono świadomej zgody. Użycie w danej odpowiedzi sprawdzisz w jej diagnostyce.')
  if(get('memoryAlert').hidden===false){button(a,'Usuń',()=>run('delete',{id},'W koszu.'));return}
  if(x.aktualnosc==='do sprawdzenia')button(a,'To nadal prawda',()=>run('confirm',{id},'Potwierdzono aktualność.'))
  if(x.stan==='czeka'){
   add(a,'strong','Czeka na potwierdzenie')
   button(a,'Potwierdź wpis',()=>run('confirm',{id},'Potwierdzono wpis.'))
  }
  add(a,'small',x.lokalne?'Wpis zablokowany dla modelu':'Silnik nie oznaczył wpisu jako lokalnego')
  button(a,'Popraw',()=>{
   if(a.querySelector('textarea'))return
   const box=add(a,'div',''),field=add(box,'textarea','')
   field.maxLength=300;field.value=x.tresc;field.setAttribute('aria-label','Treść wpisu');field.focus()
   button(box,'Zapisz',()=>run('edit',{id,text:field.value},'Zapisano zmianę.'))
   button(box,'Anuluj',()=>box.remove())
  })
  button(a,'Usuń',()=>run('delete',{id},'W koszu. Możesz cofnąć przez 10 minut.'))
  if(x.lokalne)confirm(a,'Odblokuj dla modelu','Usuniesz lokalną blokadę tego wpisu. Przy aktywnej zgodzie na wspomnienia i model będzie mógł trafić do symulatora. Chmura pozostanie wyłączona.',()=>run('share',{id,value:true},'Odblokowano wpis.'))
  else button(a,'Zostaw lokalnie',()=>run('share',{id,value:false},'Włączono blokadę wpisu.'))
 }
 function show(w){
  known.replaceChildren()
  const restricted=!get('memoryAlert').hidden
  const consent=section('Twoje zgody')
  add(consent,'p','W tej próbie wpisy znikają po wyłączeniu serwera. Wiesław może korzystać z nich lokalnie. O dostępie modelu do wspomnień i sportu decydujesz osobno.')
  for(const [name,title] of Object.entries({trwala:'Pamiętaj między rozmowami do wyłączenia serwera',kontekst:'Pozwól przekazywać pasujące wspomnienia do modelu',sport:'Pozwól przekazywać dane sportowe z One do modelu'})){
   const label=add(consent,'label',''),c=add(label,'input','')
   c.disabled=restricted&&!w.zgody[name];c.type='checkbox';c.checked=w.zgody[name];c.id='z-'+name
   label.append(title)
   c.onchange=()=>{
    const value=c.checked;c.checked=!value
    run('consent',{name,value},!value&&name==='trwala'?'Wspomnienia w koszu przez 10 minut.':'Zaktualizowano zgodę.')
   }
  }
  add(consent,'small','Cofnięcie pierwszej zgody przeniesie wpisy do kosza na 10 minut. Model w tej próbie działa lokalnie.')
  const warning=add(consent,'details','')
  add(warning,'summary','Dlaczego chmura jest wyłączona?')
  add(warning,'p','Wpis zapisany bez zgody na model pozostaje lokalny również po późniejszym włączeniu modelu. Odblokowanie dotyczy wyłącznie tego wpisu. W tej próbie działa wyłącznie lokalny symulator. Używaj danych przykładowych.')
  if(!restricted&&w.styl){
   const label=add(consent,'label','Styl rozmowy '),style=add(label,'select','')
   for(const [key,name] of Object.entries({zwykly:'Zwykły',kumpel:'Kumpel',konkret:'Konkretnie',sluchacz:'Słuchacz',trener:'Trener'}))style.add(new Option(name,key))
   style.value=w.styl
   style.onchange=()=>run('style',{value:style.value},'Styl zmieniony. Ochrona pozostaje bez zmian.')
  }
  const saved=section('Zapisane na później'),now=section('Tylko w tej rozmowie')
  for(const [key,title] of Object.entries(w.rodzaje)){
   for(const box of [saved,now]){
    const rows=w.wpisy.filter(x=>x.rodzaj===key&&Boolean(x.trwaly)===(box===saved))
    if(rows.length)add(box,'h3',title)
    for(const x of rows)entry(box,x,w)
   }
  }
  if(saved.children.length===1)add(saved,'p','Nie ma jeszcze trwałych wpisów.')
  add(now,'p',w.rozmowa.wymian?'Liczba wymian: '+w.rozmowa.wymian+'. '+(w.rozmowa.naDysku?'Kontekst do końca rozmowy.':'Kontekst w pamięci programu.'):'Nie ma otwartej rozmowy.')
  add(now,'small','Po 30 minutach ciszy rozmowa się zamyka. Przy włączonej pamięci trwałej może pozostać podsumowanie.')
  if(!restricted&&w.rozmowa.wymian)button(now,'Zamknij rozmowę',()=>run('finish',{},'Rozmowa zamknięta.'))
  confirm(now,'Usuń rozmowę','Zostaną ustawienia, zapisane wspomnienia i ochrona.',()=>run('forget'))
  if(w.kosz.length){
   const bin=section('Kosz · do 10 minut')
   for(const x of w.kosz)entry(bin,x,w,true)
  }
  const sport=section('Dane sportowe z One',true)
  for(const line of restricted?['Dane ukryte.']:w.sport.length?w.sport:['Brak danych.'])add(sport,'p',line)
  const more=section('Kopia i usuwanie',true)
  if(!restricted)button(more,'Pobierz prywatną kopię',()=>run('export'))
  confirm(more,'Usuń całą pamięć','Usuniesz pamięć tego profilu. Alarm pozostanie aktywny.',()=>run('deleteAll',{confirm:true},'Pamięć usunięta.'))
 }
 get('back').onclick=()=>close()
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!page.hidden)close()})
 get('remember').onclick=()=>{
  if(!canOpen())return
  top=window.scrollY
  get('conversation').hidden=true;page.hidden=false
  window.scrollTo(0,0);get('heading').focus({preventScroll:true})
  run()
 }
 return close
}
