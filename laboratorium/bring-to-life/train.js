// RC XVI · nazwy i aliasy 1d3b0375, klasyfikacja wyłącznie do testów UX.
// nazwa, grupa, poziom, sprzęt, pozowanie, wariant łatwiejszy/trudniejszy, alias
const catalog=[
 ['Przysiady','Uda',1,0,'squat',null,1],
 ['Wykroki','Uda',2,0,'lunge',0,2],
 ['Wykrok z rotacją','Uda',3,0,'turn',1],
 ['Mostek','Pośladki',1,1,'bridge',null,4,'Glute bridge'],
 ['Mostek jednonóż','Pośladki',3,1,'single',3],
 ['Deska','Brzuch',2,1,'hold',null,6,'Plank'],
 ['Deska bokiem','Brzuch',3,1,'side',5,null,'Side plank'],
 ['Martwy robak','Brzuch',2,1,'bug',null,null,'Dead bug'],
 ['Jaskółka','Pośladki',3,0,'balance'],
 ['Wspięcia na palce','Łydki',1,0,'heel'],
 ['Pompki','Klatka piersiowa',2,1,'push',11,13],
 ['Pompki na kolanach','Klatka piersiowa',1,1,'knees',null,10],
 ['Superman','Plecy',2,1,'super'],
 ['Pompki diamentowe','Klatka piersiowa',3,1,'diamond',10],
 ['Brzuszki','Brzuch',1,1,'curl',null,15],
 ['Skręty tułowia','Brzuch',2,1,'twist',14,null,'Russian twist']
]
const levels=['','Łatwy','Średni','Trudny'],gear=['Bez sprzętu','Mata opcjonalna']
const clean=t=>t.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('ł','l').trim()
let filters=['','','',''],chosen=null,guide=false,mirrorView=false,listY=0
function panel(title,html,back='close',label='Wróć'){
 if(!dlg.open)show(title,'')
 dlg.className='sheet'
 dlg.innerHTML=(sessionOpen()?btn('halt','Stop · zatrzymaj trening'):'')+'<div class="sheetHead">'+btn(back,'← '+label)+'<h2 tabindex="-1" id="modal">'+title+'</h2></div>'+html
 $('#modal').focus();dlg.scrollTop=0
}
function library(){
 const groups=[...new Set(catalog.map(x=>x[1]))].sort()
 const select=(title,opts)=>'<label>'+title+'<select><option value="">Wszystkie</option>'+opts.map(t=>'<option>'+t+'</option>').join('')+'</select></label>'
 panel('Ćwiczenia','<input type="search" aria-label="Szukaj ćwiczenia" placeholder="Szukaj, np. deska lub plank"><div class="filters">'+select('Mięśnie',groups)+select('Sprzęt',gear)+select('Poziom',levels.slice(1))+'</div><div class="line"><strong id="total" role="status"></strong>'+btn('resetList','Wyczyść')+'</div><small>Prototyp · filtry i warianty do weryfikacji</small><div class="results"></div>')
 const fields=[...dlg.querySelectorAll('input,select')]
 function draw(){
  filters=fields.map(f=>f.value)
  const [q,g,e,l]=filters
  let n=0
  $('.results').innerHTML=catalog.map(([name,m,d,r,,,,alias],i)=>{
   if(!clean(name+' '+(alias||'')).includes(clean(q))||g&&m!==g||e&&gear[r]!==e||l&&levels[d]!==l)return ''
   n++
   return btn('pick-'+i,'<span>'+name+'<small>'+m+' · '+levels[d]+' · '+gear[r]+'</small></span>›')
  }).join('')||'<p>Brak dopasowań. Zmień filtr lub wyczyść wyszukiwanie.</p>'
  $('#total').textContent='Wyniki · '+n+' / 16'
 }
 fields.forEach((f,i)=>{f.value=filters[i];f.oninput=draw})
 draw();dlg.scrollTop=listY
}
// Dwie umowne pozycje sylwetki. Bez oceny techniki.
function pose(kind,b){
 let head='70,17',spine='70,34 70,65',arm='70,34 78,53 76,70',leg='70,65 70,87 70,110',far=leg,other=arm
 if(['squat','lunge','turn'].includes(kind)&&b){
  head='71,35';spine='67,51 52,80';arm='67,51 90,51 109,51'
  leg='52,80 82,81 82,110';far=kind==='squat'?leg:'52,80 37,106 12,110';other=kind==='turn'?'67,51 48,51 26,51':arm
 }else if(kind==='heel'&&b)return '<g transform="translate(0,-8)">'+pose(kind,false)+'</g>'
 else if(kind==='balance'&&b){
  head='128,65';spine='111,65 70,65';arm=other='111,65 111,84 110,101';far='70,65 46,65 23,65'
 }else if(['push','hold','side','knees','diamond'].includes(kind)){
  const y=b&&!['hold','side'].includes(kind)?91:71
  head='130,'+y;spine='114,'+y+' 73,'+(y+14);leg='73,'+(y+14)+' 48,106 22,89'
  if(kind!=='knees')leg='73,'+(y+14)+' 48,'+((y+124)/2)+' 21,110'
  far=leg;arm='114,'+y+(y===91?' 97,99':' 114,91')+(kind==='diamond'?' 100,110':' 114,110')
  other=kind==='side'?'114,71 114,51 114,32':arm
 }else if(['bridge','single','curl','bug','twist','super'].includes(kind)){
  head='19,99';spine='36,101 77,101';arm=other='36,101 54,106 77,108'
  leg=far='77,101 99,78 120,109'
  if(['bridge','single'].includes(kind)&&b){
   spine='36,101 74,79';leg='74,79 105,79 111,109';far=kind==='single'?'74,79 95,58 116,37':leg
  }
  if(kind==='curl'&&b||kind==='twist'){
   head='42,59';spine='54,72 77,101';arm=other=kind==='twist'&&b?'54,72 40,74 24,76':'54,72 72,76 91,77'
  }
  if(kind==='bug'){
   leg='77,101 77,74 105,74';far=b?'77,101 103,93 129,85':leg
   arm='36,101 36,81 36,60';other=b?'36,101 21,82 6,69':arm
  }
  if(kind==='super'){
   head=b?'41,80':'41,99';spine=b?'56,88 91,102':'56,102 91,102'
   arm=other=b?'56,88 35,74 11,67':'56,102 33,107 10,107'
   leg=far=b?'91,102 117,92 140,77':'91,102 117,104 140,105'
  }
 }
 return '<g fill="none" stroke-width="9" stroke-linecap="round" stroke-linejoin="round">'+[far,other,leg,spine,arm].map((p,i)=>'<polyline points="'+p+'" stroke="'+['#8797ad','#8797ad','#fff6e6','#ff863e','#ffe1b9'][i]+'"/>').join('')+'</g><circle cx="'+head.split(',')[0]+'" cy="'+head.split(',')[1]+'" r="10" fill="#ffd7a3"/>'
}
function drawing(i,b){
 return '<svg aria-hidden="true" viewBox="0 0 152 125"><path d="M5 117H147" stroke="#88a2b4" stroke-width="2"/>'+pose(catalog[i][4],b)+'</svg>'
}
let pick=0
function detail(i){
 pick=i
 const [name,m,l,g,,low,high]=catalog[i]
 panel(name,'<div class="poses">'+drawing(i,false)+drawing(i,true)+'</div><p>'+m+' · '+levels[l]+' · '+gear[g]+'</p><small>Szkic ruchu · bez oceny techniki</small><div class="pair">'+btn('preview','Pokaz')+btn('reflect','Lustro')+'</div><button class="primary" data-a="guide">Prowadź, Wiesławie</button>'+[[low,'Łatwiej'],[high,'Trudniej']].map(([j,t])=>j==null?'':btn('variant-'+j,t+' · '+catalog[j][0])).join(''),'library','Lista')
}
function exercise(type){
 chosen=pick;guide=type==='guide';mirrorView=type==='reflect'
 mount('mirror');run()
 $('[data-a=play]').focus({preventScroll:true})
}
function exerciseFrame(up,end){
 const x=catalog[chosen],step=up?'Druga pozycja':'Pozycja wyjściowa'
 $('.label').textContent=mirrorView?'Lustro · bez kamery':guide?'Prowadzi Wiesław':'Pokaz · szkic ruchu'
 $('h1').textContent=end?'Koniec pokazu':x[0]
 $('.prompt').textContent=end?'Wróć do ćwiczeń lub powtórz.':step
 const art=drawing(chosen,up)
 if($('.presenter').dataset.pose!==art||!$('.presenter svg[aria-hidden]')){
  $('.presenter').innerHTML=art;$('.presenter').dataset.pose=art
 }
 $('#speaker').textContent=guide?'Wiesław':mirrorView?'Lustro':'Pokaz'
}
const regions=[['Dolina Świtu','5 × 5 km',68],['Dolina i okolice','15 × 15 km',340],['Całe pasmo','40 × 40 km',1240]]
let zone=0,download=null,installed=new Set(),mapTimer
function maps(){
 const [name,extent,size]=regions[zone],free=850-[...installed].reduce((s,i)=>s+regions[i][2],0)
 const has=installed.has(zone),busy=download!==null
 panel('Mapy offline','<small>Symulacja · bez lokalizacji i transferu danych</small><div class="terrain"><strong>'+name+'</strong><span>'+extent+'</span><i style="width:'+ [23,51,86][zone]+'%"></i></div><div class="pair">'+regions.map(([n,d,m],i)=>'<button data-a="zone-'+i+'" aria-pressed="'+(i===zone)+'" '+(busy?'disabled':'')+'>'+d+'<br>'+m+' MB</button>').join('')+'</div><p>Wolne miejsce · '+free+' MB z 2 000 MB</p><progress aria-label="Zajęta pamięć" value="'+(2000-free)+'" max="2000"></progress>'+
 (has?'<p role="status">✓ Dostępna offline · '+size+' MB</p>'+btn('deleteMap','Usuń region'):
 busy?'<p id="percent" role="status"></p><progress aria-label="Pobieranie" id="transfer" max="100"></progress><div class="pair">'+btn('pauseMap',download.pause?'Wznów':'Wstrzymaj')+btn('cancelMap','Anuluj')+'</div>':
 free<size?'<p role="status">Brakuje '+(size-free)+' MB. Wybierz mniejszy region.</p>'+btn('zone-0','Wybierz 5 × 5 km'):
 '<p>Po pobraniu zostanie '+(free-size)+' MB.</p><button class="primary" data-a="download">Pobierz · '+size+' MB</button>'))
 progress()
}
function progress(){
 const button=$('[data-a=maps]')
 button.textContent=download?'Mapy · '+download.n+'%':installed.size?'Mapy offline · '+installed.size:'Mapy offline'
 if(download&&$('#transfer')){
  $('#percent').textContent=(download.pause?'Wstrzymano':'Pobieranie')+' · '+download.n+'%'
  $('#transfer').value=download.n
 }
}
function mapAction(a){
 if(a.startsWith('zone-'))zone=+a.slice(5)
 if(a==='deleteMap')return panel('Usunąć region?','<p>'+regions[zone][0]+' · odzyskasz '+regions[zone][2]+' MB.</p>'+btn('remove','Tak, usuń'),'maps','Anuluj')
 if(a==='remove')installed.delete(zone)
 if(a==='pauseMap')download.pause=!download.pause
 if(a==='cancelMap'){clearInterval(mapTimer);download=null}
 if(a==='download'){
  download={n:0,pause:false}
  mapTimer=setInterval(()=>{
   if(download.pause)return
   download.n+=5
   if(download.n===100){
    clearInterval(mapTimer);download=null;installed.add(zone)
    if(dlg.open&&$('#transfer'))maps()
   }
   progress()
  },400)
 }
 maps()
}
function sessionOpen(){return !!$('#session button')&&elapsed<24&&(playing||elapsed>0||document.body.classList.contains('started'))}
function hardStop(){
 if(dlg.open)dlg.close()
 clearTimeout(timer);phase='idle';pause();paint()
 const at=elapsed
 elapsed=24;update()
 $('#caption').textContent='Trening zatrzymany. Możesz rozpocząć pokaz od nowa.'
 show('Trening zatrzymany',btn('resumeNow','Wznów od '+at+' s')+btn('end','Zakończ pokaz'))
 dlg.querySelector('[data-a=resumeNow]').onclick=()=>{elapsed=at;run()}
}
function recognition(){
 const correct=chosen!=null?'Co dalej?':scenes[mode][3]
 show('Sprawdź, co słyszę','<form><label>Możliwa pomyłka · popraw tekst<input required maxlength="120"></label><p>Przykład · '+correct+'</p>'+btn('correct','Użyj przykładu').replace('<button','<button type="button"')+'<button class="primary">Wyślij</button></form>')
 $('input').value=mode==='studio'?'Co mam w pranie':'Co da lej'
 $('[data-a=correct]').removeAttribute('data-a');$('form button').onclick=()=>{$('input').value=correct;$('input').focus()}
 $('form').onsubmit=e=>{
  e.preventDefault()
  const t=$('input').value.trim()
  answer=clean(t).replace(/[?.]/g,'')===clean(correct).replace(/[?.]/g,'')?(chosen!=null?'Wznów pokaz, gdy będziesz gotowy. Kolejna pozycja pojawi się na ekranie.':scenes[mode][4]):'Nie rozpoznaję tej prośby w pokazie. Spróbuj podanego przykładu.'
  dlg.close();respond()
 }
}
dlg.addEventListener('close',()=>{if(!dlg.open)dlg.className=''})
document.addEventListener('click',e=>{
 const a=e.target.closest('button')?.dataset.a
 if(!a)return

 if(a==='halt'){e.stopImmediatePropagation();return hardStop()}
 if(a==='close')return
 if(a==='library'||a==='resetList'||a.startsWith('pick-')||a.startsWith('variant-')||['maps','deleteMap','remove','pauseMap','cancelMap','download'].includes(a)||a.startsWith('zone-')){
  e.stopImmediatePropagation()
  if(a==='resetList'){filters=['','','',''];listY=0}
  if(a==='library'||a==='resetList')return library()
  if(a.startsWith('pick-'))listY=dlg.scrollTop
  if(a.includes('-')&&!a.startsWith('zone-'))return detail(+a.split('-')[1])
  return mapAction(a)
 }
 if(['preview','reflect','guide'].includes(a)){
  e.stopImmediatePropagation();dlg.close();exercise(a);return
 }
 if(Object.hasOwn(names,a)){
  if(sessionOpen()){
   e.stopImmediatePropagation()
   if(dlg.open)dlg.close()
   show('Zmienić scenę?', '<p>Pokaz jest wstrzymany. Przejście zakończy tę sesję.</p>'+btn('switchNow','Przejdź · '+names[a]))
   $('[data-a=switchNow]').onclick=()=>{chosen=null;mount(a)}
   return
  }
  chosen=null
 }
},true)
