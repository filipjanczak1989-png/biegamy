'use strict'
const $=q=>document.querySelector(q)
const main=$('main'),dlg=$('dialog')
const paths={
 back:'M20 12H4m7-7-7 7 7 7',settings:'M4 7h6m4 0h6M4 17h11m4 0h1M10 5h4v4h-4zM15 15h4v4h-4z',
 history:'M3 4v6h6M4 9a9 9 0 1 1 1 9M12 7v5l4 2',
 mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 11a7 7 0 0 0 14 0M12 18v4',
 talk:'M5 4h14q2 0 2 2v10q0 2-2 2h-9l-5 3v-3q-2 0-2-2V6q0-2 2-2M8 11v1m4-3v5m4-3v1',
 write:'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2M6 9h.2M10 9h.2M14 9h.2M18 9h.2M7 14h10',
 today:'M2 12h5l4-9 3 18 3-9h5',plan:'M4 5h16v16H4zM8 3v5m8-5v5M4 11h16',
 me:'M8 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0M4 21a8 7 0 0 1 16 0',
 people:'M5 9a3 3 0 1 0 6 0 3 3 0 1 0-6 0M2 20a6 5 0 0 1 12 0m1-14a3 3 0 0 1 0 6m2 3q5 0 5 5',
 training:'M3 9v6m3-9v12m12-12v12m3-9v6M6 12h12',
 sound:'M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8m3-11q6 7 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m0-6-6 6',
 stop:'M6 6h12v12H6Z', diary:'M4 4h16v16H4ZM8 9h8m-8 5h6'
}
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
const btn=(a,t,c='',extra='')=>`<button type="button" class="${c}" data-a="${a}" ${extra}>${t}</button>`
const tool=(a,t,i=a)=>btn(a,icon(i),'icon',`aria-label="${t}" title="${t}"`)
const item=(a,t,s)=>btn(a,`<span>${t}<small>${s}</small></span>`,'item')
const modes=(a,labels,n)=>`<div class="modes">${labels.map((t,i)=>btn(a+i,t,'',`aria-pressed="${i===n}"`)).join('')}</div>`
const menu={today:'Dzisiaj',plan:'Plan',diary:'Dziennik',talk:'Wiesław',people:'Ludzie',me:'Ja'}
const lessons=[
 ['Rozgrzewka','Marsz w miejscu','Krążenia ramion'],
 ['Mobilność','Skręty tułowia','Ruch barków'],
 ['Stabilizacja','Równowaga','Zmiana strony'],
 ['Wzmacnianie','Przysiad','Wspięcie na palce'],
 ['Rozciąganie','Łydki','Barki'],
 ['Oddech i regeneracja','Spokojny oddech','Chwila ciszy']]
const log=[
 ['Trening siłowy','Dziś · plan 45 min','Nogi i tułów w studiu','Siła'],
 ['Bieg ciągły','Wczoraj · 10 km','52:57 · plan 10 km','Bieg'],
 ['Spokojny bieg','Poniedziałek · 7,9 km','44:31 · plan 8 km','Bieg'],
 ['Bieg ciągły','Jutro · plan 10 km','Zaplanowano','Bieg'],
 ...Array.from({length:18},(_,i)=>[i%3?'Bieg spokojny':'Spacer',(26-i)+' grudnia · '+(i%3?'5 km':'22 min'),i%3?'28:00':'2 km',i%3?'Bieg':'Spacer'])]
const phases={idle:'Gotowy',nasluch:'Słucham',oczekiwanie:'Myślę',synteza:'Odpowiadam',blad:'Brak głosu',end:'Gotowe',stop:'Przerwano'}
const examples=[
 ['Co mam dziś w planie?','Dziś w planie trening siłowy. 45 minut w studiu.'],
 ['Jak mi wczoraj poszło?','10 km w 52:57, czyli 100% planu.'],
 ['Co jutro?','Jutro bieg ciągły. W planie masz 10 km.']]
let stage=0,phase='idle',muted=false,subtitles=true,problem=0,answer=0,persona=0,voice=0
let cycle,clock,remaining=20,part=0,paused=true
let last='',question='',hint=''
let page=history.state?.page||'talk'
const initial={page:'talk',depth:0,y:0,filter:0,id:0,lesson:0}
history.scrollRestoration='manual'
if(!history.state?.page)history.replaceState(initial,'')
if(history.state.modal)history.back()
const state=()=>history.state
function save(changes){history.replaceState({...state(),...changes},'')}
function cancel(){clearTimeout(cycle);clearInterval(clock);paused=true;phase='idle'}
function go(next,params={}){
 clearTimeout(scrollTimer)
 save({y:scrollY})
 history.pushState({...state(),focus:null,page:next,step:0,left:20,depth:state().depth+1,y:0,...params},'')
 render()
}
function back(){if(state().depth)history.back();else {save({page:'today',focus:null,y:0});render()}}
let afterDialog=null
function dismiss(fn=null){
 afterDialog=fn
 if(state().modal)history.back()
 else {dlg.close();afterDialog=null;fn?.()}
}
dlg.addEventListener('cancel',e=>{e.preventDefault();dismiss()})
window.addEventListener('popstate',()=>{
 if(dlg.open){
  dlg.close();dlg.replaceChildren()
  const fn=afterDialog;afterDialog=null
  fn?.();return
 }
 if(state()?.modal){history.back();return}
 render()
})
window.addEventListener('pagehide',()=>{save({y:scrollY});cancel()})
window.addEventListener('pageshow',e=>{if(e.persisted)render()})
let scrollTimer
window.addEventListener('scroll',()=>{
 clearTimeout(scrollTimer)
 scrollTimer=setTimeout(()=>{if(!dlg.open)save({y:scrollY})},80)
},{passive:true})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&page==='exercise'){paused=true;tick()}
 if(document.hidden&&page==='talk'&&busy())interrupt()
})
function openBox(title,body,close='Zamknij'){
 if(page==='exercise'){paused=true;tick()}
 dlg.innerHTML=`<h2 id="modal" tabindex="-1">${title}</h2>${body}${btn('close',close,'full quiet')}`
 if(!dlg.open){
  save({y:scrollY})
  history.pushState({...state(),modal:true},'')
  dlg.showModal()
 }
 $('#modal').focus()
}
const busy=()=>['nasluch','oczekiwanie','synteza'].includes(phase)
function scenery(){
 return `<section class="scene" data-phase="idle"><div class="brand">Biega<em>My</em><span>STUDIO</span></div>
 ${$('#robot').innerHTML}<div class="signal">Gotowy</div><small>Wiesław · projekt koncepcyjny</small></section>`
}
function talk(){
 return `<div class="studio">${scenery()}<section class="console">
 ${modes('studio',['Bieżnia','Świt','Mini'],stage)}
 <div><h1 tabindex="-1">Cześć, tu Wiesław!</h1>
 <p class="caption" role="status" aria-atomic="true"></p></div>
 <div class="action">${btn('voice','','primary')}${tool('mute','Wycisz',muted?'mute':'sound')}</div>
 <div class="tools">${btn('text',icon('write')+'Napisz','quiet')}${btn('training',icon('training')+'Ćwiczenia','quiet')}</div>
 </section></div>`
}
function paint(){
 const label={idle:'Cześć, tu Wiesław!',nasluch:'Słucham Cię',oczekiwanie:'Już sprawdzam…',synteza:'Wiesław mówi',blad:'Zostańmy przy tekście',end:'Wiesław',stop:'Przerwano'}
 $('.scene').dataset.phase=phase
 $('.signal').textContent=phases[phase]
 $('h1').textContent=label[phase]
 $('.caption').textContent=({
 idle:'Dziś masz 45 minut na trening siłowy. Omówimy plan?',
 nasluch:'„'+question+'”',oczekiwanie:'Sprawdzam przykładowy plan.',synteza:subtitles||muted?hint:'Napisy wyłączone · symulacja bez dźwięku.',
 end:hint,stop:'Możemy wrócić do rozmowy, kiedy chcesz.',
 blad:problem===1?'Brak zgody na mikrofon. Sprawdź uprawnienia lub napisz.':'Nie ma pakietu polskiego. Możesz napisać lub zmienić próbę.'
 })[phase]
 const action=$('[data-a=voice]')
 action.innerHTML=icon(busy()?'stop':'mic')+(busy()?'Przerwij':phase==='blad'?'Sprawdź głos':'Porozmawiaj')
 const mute=$('[data-a=mute]')
 mute.innerHTML=icon(muted?'mute':'sound')
 mute.setAttribute('aria-label',muted?'Włącz dźwięk':'Wycisz')
 mute.title=mute.getAttribute('aria-label')
 mute.setAttribute('aria-pressed',String(muted))
}
function interrupt(){clearTimeout(cycle);phase='stop';paint()}
function respond(){
 phase='oczekiwanie';paint()
 cycle=setTimeout(()=>{
  last=question+'\n'+hint
  phase=muted?'end':'synteza';paint()
  if(!muted)cycle=setTimeout(()=>{phase='end';paint()},[3600,5400][voice])
 },1250)
}
function speak(){
 if(busy())return interrupt()
 if(phase==='blad')return settings()
 if(problem){phase='blad';paint();return}
 ;[question,hint]=examples[answer]
 if(persona&&answer===1)hint+=' Zapas zostawiony na koniec, a nie na starcie.'
 phase='nasluch';paint()
 cycle=setTimeout(respond,2300)
}
function settings(){
 const pick=(id,label,arr,i)=>`<label>${label}<select id="${id}">${arr.map((x,j)=>`<option ${j===i?'selected':''}>${x}</option>`).join('')}</select></label>`
 const check=(id,t,on)=>`<label class="row">${t}<input id="${id}" type="checkbox" ${on?'checked':''}></label>`
 openBox('Ustawienia studia',`<small>Symulacja bez nagrywania i odtwarzania dźwięku.</small>
 ${page==='talk'?pick('mic','Mikrofon',['Gotowy','Brak zgody','Brak pakietu PL'],problem)+pick('sample','Próbna wypowiedź',examples.map(x=>x[0]),answer)+pick('tempo','Głos · czas prezentacji',['Naturalny','Spokojny'],voice)+pick('persona','Charakter',['Rzeczowy','Z humorem · wczorajszy bieg'],persona)+check('cc','Napisy podczas mówienia',subtitles):''}
 ${check('still','Ogranicz ruch',document.body.classList.contains('still'))}
 ${check('high','Wysoki kontrast',document.body.classList.contains('high'))}
 ${btn('apply','Zastosuj','primary')}`,'Anuluj')
}
function training(){return `<h1>Studio treningowe</h1><p>Samodzielnie · bez kamery</p><small>Przykładowe etapy po 20 s do testu interfejsu. To nie jest instruktaż.</small>${lessons.map(([name,a,b],i)=>item('lesson'+i,name,a+' → '+b)).join('')}<p class="muted">Lustro · miejsce na przyszły tryb z kamerą</p>`}
function exercise(){
 const l=lessons[state().lesson]
 return `<div class="studio">${scenery()}<section class="console">
 <div class="line"><strong class="accent">${l[0]}</strong>${btn('finish','Zakończ','quiet')}</div>
 <h1 tabindex="-1">${l[part+1]}</h1>
 <div class="line"><div class="clock" role="timer"></div><strong>${part+1} / 2</strong></div>
 <progress max="20" value="0" aria-label="Upływ czasu"></progress>
 <div role="status">Wiesław · Dalej ${part?'koniec sesji':l[2]}</div>
 ${btn('pause','Zacznij','primary')}
 <div class="tools">${btn('repeat','Powtórz')}${btn('next',part?'Do końca':'Następne')}</div>
 </section></div>`
}
function tick(){
 if(page!=='exercise')return
 if(!state().modal)save({step:part,left:remaining})
 $('.clock').textContent='0:'+String(remaining).padStart(2,'0')
 $('progress').value=20-remaining
 $('[data-a=pause]').textContent=paused?(remaining===20?'Zacznij':'Wznów'):'Pauza'
 $('.signal').textContent=paused?'Postój':'W toku'
}
function next(){
 if(part){paused=true;remaining=0;tick();return finish()}
 part=1;remaining=20
 main.innerHTML=exercise();tick();$('h1').focus()
}
function finish(){
 openBox('Zakończyć ćwiczenia?','<p>Sesja laboratoryjna nie zapisuje wyniku.</p>'+btn('complete','Zakończ sesję','primary'),'Wróć do ćwiczeń')
}
function daily(){
 const {id,filter}=state(),work=log[id]
 const title=t=>`<h1 tabindex="-1">${t}</h1>`
 const entry=i=>item('entry'+i,log[i][0],log[i][1])
 switch(page){
 case 'today':return `<div class="cover"><strong class="tag">Środa · 30 grudnia</strong>${title('Trening siłowy · 45 min')}${btn('training','Otwórz ćwiczenia','primary')}</div>
 ${entry(3)}${entry(1)}<h2>Twój tydzień</h2><p>17,9 z 62 km biegu</p><progress value="17.9" max="62" aria-label="Cel tygodniowy"></progress>${item('talk','Wiesław','Omówmy plan na dziś')}`
 case 'plan':return title('Plan i wykonanie')+'<h2>Ten tydzień</h2>'+[0,3,1,2].map(entry).join('')+btn('diary','Cały dziennik','full')
 case 'diary':return title('Dziennik')+modes('filter',['Wszystko','Bieg','Spacer'],filter)+log.map((d,i)=>[0,3].includes(i)||filter&&d[3]!==['','Bieg','Spacer'][filter]?'':entry(i)).join('')
 case 'detail':return `<div class="cover">${work[1]}${title(work[0])}<b>${work[2]}</b></div>${id===0?btn('training','Otwórz ćwiczenia','primary full'):''}${btn('talk','Studio Wiesława','full')}${btn('back','Wróć do listy','full quiet')}`
 case 'people':return title('Społeczność')+'<h2>Ania · wczoraj</h2><p>Bieg ciągły · 5 km w 28:10</p>'+btn('like',state().liked?'Brawo wysłane · cofnij':'Brawo','full')+btn('comment','Komentarze','full')+'<small>Fikcyjny wpis i reakcja widoczna wyłącznie w tej próbie.</small>'
 case 'me':return title('Filip')+'<p>60 treningów · 609,17 km</p>'+item('diary','Moje aktywności','Dziennik i filtry')+item('plan','Cel tygodnia','17,9 z 62 km biegu')+item('settings','Wygląd','Kontrast i ograniczenie ruchu')
 case 'training':return training()
 }
}
function render(){
 cancel()
 page=state().page
 part=state().step||0;remaining=state().left??20
 document.title=(menu[page]||({training:'Ćwiczenia',exercise:'Sesja',detail:'Trening'})[page])+' · BiegaMy'
 $('header').innerHTML=`${page==='today'&&!state().depth?'':tool('back','Wróć')}<strong>Biega<em>My</em></strong><span class="tag accent">Symulacja</span>${page==='talk'?tool('history','Historia rozmowy'):''}${tool('settings','Ustawienia')}`
 $('nav').innerHTML=Object.entries(menu).map(([k,v])=>btn(k,icon(k)+v,'',page===k?'aria-current="page"':'')).join('')
 main.innerHTML=page==='talk'?talk():page==='exercise'?exercise():`<section class="content">${daily()}</section>`
 if(page==='talk')paint()
 if(page==='exercise'){
  tick()
  clock=setInterval(()=>{if(!paused&&remaining>0){remaining--;tick();if(!remaining)next()}},1000)
 }
 $('h1').tabIndex=-1
 const focus=state().focus&&Array.from(main.querySelectorAll('button')).find(b=>b.dataset.a===state().focus)
 ;(focus||$('h1')).focus({preventScroll:true})
 scrollTo(0,state().y||0)
}
document.addEventListener('click',e=>{
 const button=e.target.closest('button')
 if(!button?.dataset.a)return
 if(button.dataset.a.startsWith('pick')){$('#message').value=examples[+button.dataset.a.slice(-1)][0];$('#message').focus();return}
 const a=button.dataset.a
 if(!dlg.open&&main.contains(button))save({focus:a})
 if(a==='apply'){
  if(page==='talk'){
   problem=$('#mic').selectedIndex;voice=$('#tempo').selectedIndex;answer=$('#sample').selectedIndex
   persona=$('#persona').selectedIndex;subtitles=$('#cc').checked
   phase=problem?'blad':'idle';paint()
  }
  for(const k of ['high','still'])document.body.classList.toggle(k,$('#'+k).checked)
 }
 if(dlg.open)return dismiss(a==='complete'?back:null)
 if(a==='apply'||a==='close')return
 if(page==='talk'&&busy()&&!['voice','mute'].includes(a)&&!a.startsWith('studio'))interrupt()
 if(a==='back')return back()
 if(a in menu||a==='training'){if(page!==a)go(a);return}
 if(a.startsWith('entry'))return go('detail',{id:+a.slice(5)})
 if(a.startsWith('lesson'))return go('exercise',{lesson:+a.slice(-1)})
 if(a.startsWith('filter')){
  save({filter:+a.slice(-1),y:0});return render()
 }
 if(a.startsWith('studio')){
  stage=+a.slice(-1)
  document.body.classList.toggle('day',stage===1);document.body.classList.toggle('lite',stage===2)
  main.querySelectorAll('.modes button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===stage)))
  return
 }
 switch(a){
 case 'voice':speak();break
 case 'mute':muted=!muted;if(muted&&phase==='synteza'){clearTimeout(cycle);phase='end'}paint();break
 case 'settings':settings();break
 case 'history':
  openBox('Historia rozmowy','<p>Ostatnia wymiana w tej próbie. Po odświeżeniu znika.</p><p id="exchange"></p>')
  $('#exchange').style.whiteSpace='pre-line';$('#exchange').textContent=last||'Nie było jeszcze rozmowy.';break
 case 'text':
  openBox('Napisz do Wiesława',`<form><label>Pytanie<input id="message" maxlength="160" required autocomplete="off"></label><p><small>Symulacja rozpoznaje trzy przykładowe pytania.</small></p><button class="primary" type="submit">Wyślij</button></form>${examples.map(([q],i)=>btn('pick'+i,q,'full')).join('')}`)
  $('#message').focus()
  $('form').onsubmit=event=>{
   event.preventDefault()
   question=$('#message').value.trim()
   hint=examples.find(([q])=>q.toLowerCase()===question.toLowerCase())?.[1]||'Ten przykład nie ma odpowiedzi. Wybierz jedno z trzech pytań w opcji „Napisz”.'
   dismiss(respond)
  }
  break
 case 'pause':if(!remaining)remaining=20;paused=!paused;tick();break
 case 'next':next();break
 case 'repeat':remaining=20;paused=false;tick();break
 case 'finish':finish();break
 case 'complete':back();break
 case 'like':save({liked:!state().liked});render();break
 case 'comment':openBox('Komentarze','<p>Ania · To mój pierwszy bieg na 5 km!</p>');break
 }
})
render()
