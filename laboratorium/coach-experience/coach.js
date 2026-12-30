'use strict'
const $=q=>document.querySelector(q), main=$('main'), dialog=$('dialog')
const paths={
 home:'M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v6H3zM14 15h7v6h-7z',
 clock:'M3 4v6h6M4 9a9 9 0 1 1 1 9M12 7v5l4 2',
 batch:'M5 6h14v14H5zM9 4h6v4H9zM8 14l3 3 5-6',
 next:'M5 12h14m-6-6 6 6-6 6',back:'M19 12H5m6-6-6 6 6 6',
 search:'M18 10a7 7 0 1 0-14 0 7 7 0 1 0 14 0M16 15l5 6',
 cols:'M3 5h18v14H3zM9 5v14m6-14v14',
 folder:'M4 4h16v17l-8-5-8 5Z',plus:'M4 12h16M12 4v16',
 watch:'M8 6V2h8v4M8 18v4h8v-4M5 6h14v12H5zM12 9v3h3',
 chat:'M3 4h18v13H9l-6 4ZM7 9h10M7 13h6',people:'M5 9a3 3 0 1 0 6 0 3 3 0 1 0-6 0M2 20a6 5 0 0 1 12 0m1-14a3 3 0 0 1 0 6m2 3q5 0 5 5',
 plan:'M4 5h16v16H4zM8 3v5m8-5v5M4 11h16'
}
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`
const btn=(a,t,c='',extra='')=>`<button data-a="${a}" class="${c}" ${extra}>${t}</button>`
const sel=(id,name,items,value)=>`<select id="${id}" aria-label="${name}">${items.map(([v,t])=>`<option value="${v}" ${v==value?'selected':''}>${t}</option>`).join('')}</select>`
const escapeText=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const list=a=>a.map((v,i)=>[i,v])
const weeks=['28 gru – 3 sty','4 – 10 sty','11 – 17 sty']
const groups=['Wszystkie grupy','Maraton','Debiut','10 km']
const filters=['Cały zespół','Do kontaktu','Bez planu','Zegarki do sprawdzenia','Ograniczone zgody']
const columns={team:'Grupa',plan:'Plan tygodnia',last:'Ostatni trening',watch:'Zegarek',task:'Priorytet',access:'Uprawnienia'}
const first=['Alicja','Jan','Maja','Piotr','Lena','Oskar','Nina','Karol','Iga','Filip']
const family=['Nowak','Mazur','Zając','Kowal','Kruk','Wójcik','Kaczmarek','Witkowska','Wilk','Kalinowski']
const programs=['Bieg spokojny','Bieg z odcinkami']
const levels=[['6 km · 5:40/km','4 km · 6:20/km','5 km · 5:55/km'],['5 × 800 m · 4:10/km','4 × 400 m · 5:40/km','5 × 600 m · 4:50/km']]
const storeKey='coach.life.sandbox.v1'
let memory={}
try{memory=JSON.parse(localStorage.getItem(storeKey)||'{}')}catch{}
function persist(){try{localStorage.setItem(storeKey,JSON.stringify(memory))}catch{notify('Zapis dostępny wyłącznie w tej karcie.')}}
const initial={size:15,page:'home',week:0,group:0,filter:0,q:'',ids:[],depth:0,y:0,id:1}
const recentKey=storeKey+'.view'
let recent=null
try{recent=JSON.parse(localStorage.getItem(recentKey))}catch{}
if(!history.state?.coach)history.replaceState({...initial,...recent,depth:0,coach:true},'')
history.scrollRestoration='manual'
let s=history.state,db,team,toast,tick,scrollTimer
function remember(){
 if(s.page!=='home')return
 const {size,week,group,filter,q,y,focus}=s
 try{localStorage.setItem(recentKey,JSON.stringify({size,week,group,filter,q,y,focus}))}catch{}
}
function set(patch){s={...s,...patch};history.replaceState(s,'');remember()}
function load(){
 db=memory[s.size]??={cols:['team','plan','last','watch','task'],sets:[],contacted:[],approved:[],edits:[],batches:[]}
 db.alerts??=[]
 team=Array.from({length:s.size},(_,i)=>{
 const group=i%3+1,limited=i%11===4,read=i%9===3
 const name=first[i%10]+' '+family[(Math.floor(i/10)+i)%10]
 const missing=[i%4===1||i%9===3,i%3!==1,i%5!==2][s.week]
 const changed=db.edits.find(v=>v.id===i+1&&v.week===s.week)
 const history=i%3===0&&!limited
 const contacted=db.contacted.includes(i+1)
 const fresh=db.alerts.includes(i+1)
 const reason=fresh?'Nowe zgłoszenie':db.inbox?.includes(i+1)?'Prośba o rozmowę':i%5===0?'Prośba o rozmowę':i%7===2?'Pytanie o plan':''
 const watch=limited?'Brak zgody':i%6===2?'Błąd połączenia':i%7===3?'Czeka od wczoraj':'Dziś · 06:12'
 return {id:i+1,name,group,limited,read,history,contacted,reason,fresh,
  task:reason&&!contacted?reason:contacted?'Kontakt oznaczony':'—',
  team:groups[group],plan:limited?'Niewidoczny':changed?.after??(missing?'Bez planu':history?'Bieg ciągły · 8 km':'Bieg lekki · 5 km'),
  last:limited?'Niewidoczny':['8 km · 42:16','Spacer · 22 min','5 km · 27:10'][i%3],
  watch,access:limited?'Tylko kontakt':read?'Tylko odczyt':'Plan i odczyt'}
 })
}
const who=id=>team[id-1]
const needs=p=>!!p.reason&&!p.contacted
const sync=p=>!p.limited&&!p.watch.startsWith('Dziś')
const rules=[()=>true,needs,p=>p.plan==='Bez planu',sync,p=>p.limited||p.read]
const visible=()=>team.filter(p=>rules[s.filter](p)&&(!s.group||p.group===s.group)&&p.name.toLocaleLowerCase('pl').includes(s.q.toLocaleLowerCase('pl').trim()))
const chosen=()=>s.ids.map(who).filter(Boolean)
const skip=p=>p.limited?'Brak zgody na plan':p.read?'Tylko odczyt':p.plan!=='Bez planu'?'Plan już istnieje':''
const proposal=(p,type)=>programs[type]+' · '+levels[type][p.group-1]
function notify(t){
 $('#status').textContent=t;clearTimeout(toast)
 toast=setTimeout(()=>$('#status').textContent='',2400)
}
function openBox(title,html){
 dialog.innerHTML=`<h2 id="modal" tabindex="-1">${title}</h2>${html}${btn('close','Zamknij','ghost full')}`
 if(!dialog.open)dialog.showModal();$('#modal').focus()
}
function go(page,patch={}){
 clearTimeout(scrollTimer);set({y:scrollY,focus:document.activeElement?.dataset?.a||''})
 s={...s,page,focus:'',...patch,depth:s.depth+1,y:0}
 history.pushState(s,'');render()
}
function back(){if(s.depth)history.back();else{set({page:'home',y:0});render()}}
window.addEventListener('popstate',()=>{clearTimeout(scrollTimer);if(dialog.open)dialog.close();s=history.state||initial;render();runBatch()})
window.addEventListener('scroll',()=>{clearTimeout(scrollTimer);scrollTimer=setTimeout(()=>set({y:scrollY}),110)},{passive:true})
window.addEventListener('pagehide',()=>set({y:scrollY}))
const person=p=>`<span class="avatar a${p.id%4}">${p.name.split(' ').map(v=>v[0]).join('')}</span><span>${p.name}<small>${p.access}</small></span>`
const head=(title,desc)=>`<section class="top">${btn('back',icon('back')+'Wróć','ghost back')}<div class="tag orange">${weeks[s.week]} · Dane syntetyczne</div><h1 tabindex="-1">${title}</h1><p class="hint">${desc}</p></section>`
function nav(){
 const running=db.batches.find(x=>x.running)
 return `<div class="bar"><div class="logo">Biega<em>My</em><span>COACH</span></div>
 <div class="nav" role="navigation" aria-label="Menu trenera">${[['home','Pulpit','home'],['history','Zmiany','clock'],['batches','Partie','batch']].map(([a,t,i])=>btn(a,icon(i)+t+(a==='batches'&&running?' •':''),'',s.page===a?'aria-current="page"':'')).join('')}</div>
 <div class="events push"><span class="announcement" role="status"></span>${btn('simulate','+ Zgłoszenie','ghost','title="Symuluj nowe zgłoszenie"')}${btn('alerts',icon('chat')+'Nowe · '+db.alerts.length,db.alerts.length?'primary':'')}</div><span class="tag orange lab">Symulacja</span>${sel('size','Wielkość zespołu',[5,15,50,100].map(n=>[n,'Zespół · '+n]),s.size)}</div>`
}
function home(){
 const n=team.filter(needs).length,unplanned=team.filter(rules[2]).length
 return `<section class="hero"><span class="tag orange">Poniedziałek · 28 grudnia · 07:15</span>
 <h1 tabindex="-1">Poranny przegląd</h1>
 <p>${n?'Najpierw kontakt z zawodnikami.':'Kontakty sprawdzone.'} ${unplanned?'Potem uzupełnij plany.':'Wszystkie widoczne plany są gotowe.'}</p>
 <div class="row">${n?btn('first',icon('chat')+'Pierwszy kontakt','primary'):''}${btn('missing',icon('plan')+'Uzupełnij plany',n?'':'primary')}</div></section>
 <div class="metrics">${[1,2,3,4].map((k,i)=>btn('priority'+k,`<b>${team.filter(rules[k]).length}</b><span>${['Do kontaktu','Bez planu','Zegarki','Ograniczone zgody'][i]}<small>${['Czekają na odpowiedź',weeks[s.week],'Wymagają uwagi','Sprawdź zakres'][i]}</small></span>${icon(['chat','plan','watch','people'][i])}`,'metric',`aria-pressed="${s.filter===k}"`)).join('')}</div>
 <section id="roster"><div class="spread"><div class="inline"><h2>${filters[s.filter]}</h2><span id="count" class="hint"></span></div>
 ${sel('week','Wybrany tydzień',list(weeks),s.week)}</div>
 <div class="tools">
 <label class="search">${icon('search')}<input type="search" id="search" placeholder="Szukaj zawodnika" aria-label="Szukaj zawodnika" value="${escapeText(s.q)}"></label>
 ${sel('group','Grupa',list(groups),s.group)}
 ${sel('filter','Priorytet',list(filters),s.filter)}
 ${btn('sets',icon('folder')+'Zestawy')}${btn('columns',icon('cols')+'Kolumny')}
 ${btn('clear','Wyczyść','ghost')}</div>
 <div id="rows"></div></section>`
}
function cell(p,k){
 const t=p[k]
 const css=(k==='task'&&needs(p)||k==='watch'&&sync(p)||k==='plan'&&rules[2](p))?'orange':k==='watch'&&!p.limited?'green':''
 return `<td data-label="${columns[k]}" class="${css}">${t}</td>`
}
function rows(){
 const people=visible()
 $('#count').textContent=people.length+' / '+team.length
 const all=people.length&&people.every(p=>s.ids.includes(p.id))
 $('#rows').innerHTML=people.length?`<table aria-label="Zawodnicy"><thead><tr>
 <th><label class="check"><input aria-label="Zaznacz widocznych" id="all" type="checkbox" ${all?'checked':''}></label></th>
 <th>Zawodnik</th>${db.cols.map(k=>`<th>${columns[k]}</th>`).join('')}<th>Działanie</th></tr></thead>
 <tbody>${people.map(p=>`<tr data-row="${p.id}" class="${p.fresh?'fresh':''}"><td class="select"><label class="check"><input type="checkbox" data-id="${p.id}" aria-label="Wybierz · ${p.name}" ${s.ids.includes(p.id)?'checked':''}></label></td>
 <td>${btn('person'+p.id,person(p),'person')}</td>${db.cols.map(k=>cell(p,k)).join('')}
 <td>${btn('quick'+p.id,p.fresh?'Nowe ›':'Podgląd ›','ghost '+(needs(p)?'orange':''))}</td></tr>`).join('')}</tbody></table>`:
 `<div class="empty"><h2>Brak osób w tym widoku</h2><p>${s.filter===2?'Osoby bez zgody na podgląd planu są pomijane.':'Sprawdź grupę lub wyczyść filtry.'}</p>${btn('clear','Pokaż cały zespół')}</div>`
 if(s.filter===2)$('#rows').insertAdjacentHTML('beforeend','<small>Poza listą pozostają osoby bez zgody na podgląd planu.</small>')
 tray()
}
function tray(){
 const n=s.ids.length,eligible=chosen().filter(p=>!p.limited).length
 const blocked=eligible!==n||n<2||n>4
 $('aside').innerHTML=n?`<div class="tray"><strong>Wybrano ${n}</strong>
 <small>${eligible!==n?'Porównanie wymaga dostępu do danych każdej osoby.':'Porównanie · 2–4 osoby'}</small>
 <div class="row">${btn('deselect','Odznacz','ghost')}${btn('compare','Porównaj','',blocked?'disabled':'')}${btn('preview','Wdróż plan','primary')}</div></div>`:''
}
function changes(id){
 const logs=db.edits.filter(v=>v.week===s.week&&(!id||v.id===id))
 if(!s.week)team.filter(p=>p.history&&(!id||p.id===id)).forEach(p=>logs.push({id:p.id,before:'Bieg ciągły · 10 km',after:'Bieg ciągły · 8 km',by:'Trener · niedziela 18:30'}))
 return logs.length?logs.map(v=>`<div class="line"><strong>${who(v.id).name}</strong> <small>${v.by}</small><div class="split"><div>Przed · ${v.before}</div><div class="green">Po · ${v.after}</div></div></div>`).join(''):'<p class="hint">Brak widocznych zmian w tym tygodniu.</p>'
}
function detail(){
 const p=who(s.id)
 return head(p.name,p.team+' · '+p.access)+`<div class="split"><section class="card"><h2>Kontakt</h2><p>${p.reason||'Brak otwartych pytań.'}</p>
 ${p.reason?btn('contact',p.contacted?'Cofnij oznaczenie':'Oznacz kontakt jako wykonany','primary'):''}
 <small>Symulacja nie wysyła wiadomości.</small></section>
 <section class="card"><h2>${p.limited?'Ograniczony dostęp':'Tydzień zawodnika'}</h2>
 ${p.limited?'Zawodnik udostępnia tylko możliwość kontaktu. Treningi, plan i zegarek są ukryte.':`<p>${p.plan}</p><p>Ostatnio · ${p.last}</p><p>Zegarek · ${p.watch}</p>${sync(p)?'<small>Sprawdź połączenie z zawodnikiem. Brak synchronizacji nie oznacza braku treningu.</small>':''}
 ${!skip(p)?btn('single','Podgląd planu'):''} ${btn('studioLibrary','Ćwiczenia Studia')}`}</section></div>
 ${p.limited?'':'<h2>Historia zmian</h2>'+changes(p.id)}`
}
function compare(){
 const all=chosen()
 if(all.length<2||all.length>4||all.some(p=>p.limited))return head('Porównanie niedostępne','Wybierz 2–4 osoby ze zgodą na odczyt.')
 return head('Porównanie zawodników','Ostatnie aktywności mogą dotyczyć różnych dyscyplin. Zestawienie nie ustala rankingu.')+
 `<div class="comp">${all.map(p=>`<section class="card">${btn('person'+p.id,person(p),'person')}
 <dl>${Object.entries(columns).map(([k,t])=>`<dt>${t}</dt><dd>${p[k]}</dd>`).join('')}</dl></section>`).join('')}</div>`
}
function preview(){
 const recipients=chosen().filter(p=>!s.excluded.includes(p.id)&&!skip(p))
 return head('Podgląd indywidualny','Tylko puste plany. Parametry przykładowe przypisane do grupy, bez przeliczania obciążeń.')+
 `<div class="spread">${sel('program','Szablon planu',list(programs),s.program)}
 ${btn('report','Sprawdź raport · '+recipients.length,'primary',recipients.length?'':'disabled')}</div>
 <p class="notice">Wybrano ${s.ids.length} · Do wdrożenia ${recipients.length} · Pominięto ${s.ids.length-recipients.length}</p>
 ${recipients.length?'':'<p>Nie ma odbiorców do wdrożenia. Sprawdź tydzień, uprawnienia lub wybór osób.</p>'}
 ${chosen().map(p=>`<div class="line spread"><strong>${p.name}<small>${p.team} · ${p.access}</small></strong>
 <span>${skip(p)?'Pominięto · '+skip(p):proposal(p,s.program)}</span>
 ${skip(p)?'':`<label class="inline"><input type="checkbox" data-include="${p.id}" ${s.excluded.includes(p.id)?'':'checked'}>Włącz</label>`}</div>`).join('')}`
}
function getDraft(){
 return chosen().map(p=>({id:p.id,reason:skip(p)||(s.excluded.includes(p.id)?'Decyzja trenera':''),plan:skip(p)?'':proposal(p,s.program)}))
}
function summary(items){
 return `<div class="split"><section class="card"><h2>Do wdrożenia · ${items.filter(x=>!x.reason).length}</h2>
 ${items.filter(x=>!x.reason).map(x=>`<div class="line"><strong>${who(x.id).name}</strong><small>Bez planu → ${x.plan}</small></div>`).join('')}</section>
 <section class="card"><h2>Pominięto · ${items.filter(x=>x.reason).length}</h2>
 ${items.filter(x=>x.reason).map(x=>`<div class="line">${who(x.id).name}<small>${x.reason}</small></div>`).join('')||'Nikt nie został pominięty.'}</section></div>`
}
function report(){
 const items=getDraft(),n=items.filter(x=>!x.reason).length
 const blocked=!n||db.batches.some(x=>x.running)
 return head('Raport przed zatwierdzeniem',programs[s.program]+' · '+weeks[s.week]+' · bez nadpisywania planów.')+
 `<div class="card"><div class="spread"><div><strong>Do wdrożenia ${n} z ${items.length}</strong><small>${blocked?'Sprawdź dostępnych odbiorców i trwającą partię.':'Zatwierdzenie zmieni tylko dane tej symulacji.'}</small></div>
 ${btn('approve','Zatwierdź partię · '+n,'primary',blocked?'disabled':'')}</div></div>`+summary(items)+btn('back','Wróć do podglądu')
}
function batches(){
 return head('Partie planów','Historia symulacji tego zespołu.')+
 (db.batches.map((x,i)=>`<div class="line spread"><strong>Partia ${x.number} · ${weeks[x.week]}<small>${programs[x.type]} · ${x.running?'W toku':'Zakończona'} · ${x.done} wdrożono</small></strong>${btn('job'+i,'Pokaż raport')}</div>`).join('')||'<p>Nie uruchomiono jeszcze żadnej partii.</p>')+btn('home','Przejdź do pulpitu','primary')
}
function job(){
 const x=db.batches.find(v=>v.number===s.job)
 if(!x)return batches()
 const total=x.items.filter(v=>!v.reason).length
 return head('Partia '+x.number+' · '+(x.running?'W toku':'Zakończona'),weeks[x.week]+' · '+programs[x.type])+`
 <div class="card"><div class="spread"><div class="figure">${x.done} / ${total}</div>${btn('home','Wróć do pulpitu','primary')}</div>
 <progress value="${x.done}" max="${total}" aria-label="Postęp wdrożenia"></progress>
 <p role="status">Wdrożono ${x.done} · Oczekuje ${total-x.done} · Pominięto ${x.items.length-total}</p>
 <small>Symulacja działa w tej karcie. Po odświeżeniu ruszy od zapisanego miejsca.</small></div>`+
 x.items.map(v=>`<div class="line spread"><strong>${who(v.id).name}</strong><span class="${v.sent?'green':''}">${v.reason?'Pominięto · '+v.reason:v.sent?'Wdrożono · '+v.plan:'Oczekuje'}</span></div>`).join('')
}
function runBatch(){
 clearInterval(tick)
 const x=db.batches.find(v=>v.running)
 if(!x)return
 tick=setInterval(()=>{
  const v=x.items.find(y=>!y.sent&&!y.reason)
  if(v){
   v.sent=true;x.done++
   db.edits.unshift({id:v.id,week:x.week,after:v.plan,before:'Bez planu',by:'Trener · partia '+x.number})
  }
  x.running=x.items.some(y=>!y.sent&&!y.reason)
  persist();load()
  if(!x.running)clearInterval(tick)
  if(!dialog.open&&['job','home','batches','report','preview','history','detail','compare'].includes(s.page)){
   if(s.page==='job'){
    const y=scrollY,selected=document.activeElement?.dataset?.a
    main.innerHTML=job()
    if(selected)main.querySelector('[data-a="'+selected+'"]')?.focus({preventScroll:true})
    if(!x.running)$('header').innerHTML=nav()
    scrollTo(0,y)
   }else if(!x.running){
    const active=document.activeElement?.id
    render(true)
    if(active)document.getElementById(active)?.focus({preventScroll:true})
   }
  }
 },650)
}
function render(keep=false){
 const y=keep?scrollY:s.y
 const focused=keep&&document.activeElement?.dataset?.a
 load()
 $('header').innerHTML=nav();$('aside').innerHTML=''
 main.innerHTML=({home,detail,compare,preview,report,batches,job,history:()=>head('Zmiany planu','Kolejność od najnowszej zmiany. Tylko osoby z prawem odczytu.')+sel('week','Wybrany tydzień',list(weeks),s.week)+changes()})[s.page]()
 if(s.page==='home'){restoreSelection();remember()}
 const h=$('h1')
 document.title=h.textContent+' · BiegaMy Coach'
 if(!keep){
  const button=s.focus&&Array.from(main.querySelectorAll('button')).find(b=>b.dataset.a===s.focus)
  ;(button||h).focus({preventScroll:true})
 }
 else if(focused)document.querySelector('[data-a="'+focused+'"]')?.focus({preventScroll:true})
 scrollTo(0,y||0)
}
function resetFilter(patch={},scroll=false){
 set({q:'',filter:0,group:0,ids:[],...patch})
 render(true)
 if(scroll){$('#roster').scrollIntoView();$('#roster h2').tabIndex=-1;$('#roster h2').focus({preventScroll:true})}
}
function restoreSelection(){
 const visibleIds=visible().map(x=>x.id)
 set({ids:s.ids.filter(i=>visibleIds.includes(i))})
 rows();checkAll()
}
function checkAll(){
 const el=$('#all')
 if(!el)return
 el.checked=s.ids.length===visible().length
 el.indeterminate=s.ids.length>0&&!el.checked
}
document.addEventListener('input',e=>{
 if(e.target.id==='search'){set({q:e.target.value,ids:[]});rows()}
})
document.addEventListener('change',e=>{
 const el=e.target,id=el.id,num=Number(el.value)
 if(id==='size'){
  clearInterval(tick);clearTimeout(scrollTimer)
  set({...initial,size:num});render();runBatch();return
 }
 if(['group','filter','week'].includes(id)){set({[id]:num,ids:[]});render(true);$('#'+id).focus({preventScroll:true});return}
 if(id==='program'){set({program:num});render(true);$('#program').focus();return}
 if(id==='all'){set({ids:el.checked?visible().map(p=>p.id):[]});rows();$('#all')?.focus({preventScroll:true});return}
 if(el.hasAttribute('data-id')){
  const k=+el.dataset.id
  set({ids:el.checked?[...s.ids,k]:s.ids.filter(v=>v!==k)});checkAll();tray()
 }
 if(el.hasAttribute('data-include')){
  const k=+el.dataset.include
  set({excluded:el.checked?s.excluded.filter(x=>x!==k):[...s.excluded,k]})
  render(true);$('[data-include="'+k+'"]').focus({preventScroll:true})
 }
})
document.addEventListener('click',e=>{
 const a=e.target.closest('button')?.dataset.a
 if(!a)return
 if(a==='close'){dialog.close();return}
 if(a==='studioLibrary'&&s.page==='detail'&&!who(s.id).limited){
  dialog.classList.add('studioLibrary')
  dialog.innerHTML='<button data-a="close" id="modal">← Wróć do zawodnika</button><iframe title="Ćwiczenia Studia · bez danych zawodnika" sandbox="allow-scripts"></iframe>'
  const frame=dialog.querySelector('iframe')
  const demo=document.querySelector('#studioDemo')
  if(demo)frame.srcdoc=demo.content.textContent
  else frame.src='../bring-to-life/index.html#library'
  dialog.addEventListener('close',()=>{frame.remove();dialog.classList.remove('studioLibrary')},{once:true})
  dialog.showModal();return
 }
 if(a==='simulate')return simulate()
 if(a==='alerts')return alerts()
 if(a.startsWith('quick'))return quick(+a.slice(5))
 if(a.startsWith('read-')){
  const id=+a.slice(5)
  db.alerts=db.alerts.filter(i=>i!==id)
  db.inbox??=[]
  if(!db.inbox.includes(id))db.inbox.push(id)
  persist();dialog.close();render(true);return
 }
 if(dialog.open&&a.startsWith('person'))dialog.close()
 if(['home','history','batches'].includes(a)){
  if(s.page!==a)go(a,s.page==='job'?{ids:[]}:{})
  else if(a==='home')scrollTo(0,0)
  return
 }
 if(a.startsWith('priority')){const k=+a.slice(-1);return resetFilter({filter:s.filter===k?0:k,group:s.group,q:s.q},true)}
 if(a.startsWith('person'))return go('detail',{id:+a.slice(6)})
 if(a.startsWith('job'))return go('job',{job:db.batches[+a.slice(3)].number})
 if(a.startsWith('use-')){
  const view=db.sets[+a.slice(4)]
  db.cols=view.cols.slice();persist();dialog.close();resetFilter(view.filters,true);return
 }
 if(a.startsWith('delete-')){
  db.sets.splice(+a.slice(7),1);persist();dialog.close();showSets();return
 }
 switch(a){
 case 'back':back();break
 case 'first':go('detail',{id:team.find(needs).id});break
 case 'contact':{
  const id=s.id;if(db.alerts.includes(id)){db.alerts=db.alerts.filter(i=>i!==id);db.inbox??=[];db.inbox.push(id)}db.contacted=db.contacted.includes(id)?db.contacted.filter(v=>v!==id):[...db.contacted,id]
  persist();render(true);notify('Zmieniono status kontaktu w symulacji.');break}
 case 'missing':resetFilter({filter:2,group:s.group,q:s.q},true);break
 case 'clear':resetFilter({},true);break
 case 'deselect':set({ids:[]});rows();break
 case 'compare':go('compare');break
 case 'preview':go('preview',{program:0,excluded:[]});break
 case 'single':go('preview',{ids:[s.id],program:0,excluded:[]});break
 case 'report':go('report');break
 case 'approve':{
  const items=getDraft()
  if(!items.some(x=>!x.reason)||db.batches.some(x=>x.running))return
  const number=db.batches.length+1
  db.batches.unshift({number,week:s.week,type:s.program,items,done:0,running:true})
  persist();set({page:'job',job:number,ids:[],y:0});render();runBatch();break}
 case 'sets':showSets();break
 case 'columns':openBox('Widoczne kolumny',Object.entries(columns).map(([k,t])=>`<label><input type="checkbox" data-col="${k}" ${db.cols.includes(k)?'checked':''}>${t}</label>`).join('')+btn('apply','Zastosuj','primary full'));break
 case 'apply':db.cols=Array.from(dialog.querySelectorAll('input:checked'),el=>el.dataset.col);persist();dialog.close();rows();break
 }
})
function simulate(){
 const p=team.find(p=>!p.reason&&!p.limited)
 if(!p)return notify('Wszystkie dostępne osoby mają już zgłoszenie.')
 db.alerts.unshift(p.id)
 persist();load()
 // Nie przestawiaj listy w trakcie czytania. Dodaj tylko znacznik.
 const row=$('[data-row="'+p.id+'"]')
 if(row){
  row.classList.add('fresh')
  const b=row.querySelector('[data-a^=quick]')
  b.textContent='Nowe ›';b.classList.add('orange')
  const cell=row.querySelector('[data-label="Priorytet"]')
  if(cell){cell.textContent='Nowe zgłoszenie';cell.classList.add('orange')}
 }
 const badge=$('[data-a=alerts]')
 badge.innerHTML=icon('chat')+'Nowe · '+db.alerts.length;badge.classList.add('primary')
 const count=$('[data-a=priority1] b')
 if(count)count.textContent=team.filter(needs).length
 $('.announcement').textContent='Nowe zgłoszenie · '+p.name
}
function alerts(){
 openBox('Nowe zgłoszenia',db.alerts.length?db.alerts.map(id=>btn('quick'+id,who(id).name+' · sprawdź ›','full')).join(''):'<p>Brak nowych zgłoszeń. Przycisk „+ Zgłoszenie” symuluje wpływ prośby.</p>')
}
function quick(id){
 const p=who(id),ids=visible().map(x=>x.id),i=ids.indexOf(id)
 openBox(p.name,`<p>${p.team} · ${p.access}</p><p class="orange">${p.task==='—'?'Brak zgłoszeń':p.task}</p>
 ${p.limited?'Tylko kontakt':`<p>${weeks[s.week]} · ${p.plan}</p><p>Ostatnio · ${p.last}</p><p>Zegarek · ${p.watch}</p>`}
 ${p.fresh?btn('read-'+id,'Oznacz jako przeczytane','full'):''}
 ${btn('person'+id,'Otwórz kartę','primary full')}
 ${i<0?'':`<div class="spread">${i?btn('quick'+ids[i-1],'← Poprzedni'):''}<small>${i+1} / ${ids.length}</small>${i+1<ids.length?btn('quick'+ids[i+1],'Następny →'):''}</div>`}`)
}
function showSets(){
 openBox('Zestawy filtrów',`<p class="hint">Zapis obejmuje grupę, priorytet, tydzień i kolumny w tym zespole. Wyszukiwanie i zaznaczenia pozostają poza zestawem.</p>
 ${db.sets.map((v,i)=>`<div class="spread">${btn('use-'+i,escapeText(v.title))}${btn('delete-'+i,'Usuń','ghost')}</div>`).join('')}
 <form><label for="label">Nazwa zestawu</label><input id="label" maxlength="36" required placeholder="Np. Maraton · kontakt"><button class="primary full">Zapisz zestaw</button></form>`)
 $('form').onsubmit=e=>{
  e.preventDefault();const title=$('#label').value.trim()
  if(!title||db.sets.some(v=>v.title===title)){$('#label').setCustomValidity('Wpisz inną nazwę.');$('#label').reportValidity();return}
  db.sets.push({title,cols:db.cols.slice(),filters:{week:s.week,group:s.group,filter:s.filter}})
  persist();dialog.close();notify('Zapisano zestaw.')
 }
 $('#label').oninput=e=>e.target.setCustomValidity('')
}
render()
runBatch()
