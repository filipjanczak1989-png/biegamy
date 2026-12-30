'use strict'
const $=q=>document.querySelector(q), body=document.body, dlg=$('dialog')
const names={studio:'Studio',robot:'Czesław',world:'World',mirror:'Lustro',breath:'Oddech'}
const scenes={
 studio:['Studio · Wiesław','Cześć, tu Wiesław!','Omówimy trening czy ruszamy w trasę?','Co mam dziś w planie?','Dziś w planie spokojny bieg. W World czeka górska pętla.'],
 robot:['Studio · Czesław','Czas na ruch?','Mogę pokazać ćwiczenia przed Lustrem.','Co możemy zrobić?','Mamy dwa pokazy. Ruch przed Lustrem albo spokojny rytm oddechu.'],
 world:['World · Dolina Świtu','Spokojny bieg','Dalej · pierwszy odcinek za 100 m','Co dalej?','Po rozgrzewce pierwszy odcinek. Jego cel zobaczysz na ekranie.'],
 mirror:['Lustro · bez kamery','Ręce wzdłuż ciała','Dalej · ramiona w bok','Co pokazuje Lustro?','To przykładowy ruch. Czesław pokazuje zmianę pozycji, bez oceny Twojego ciała.'],
 breath:['Studio · wyciszenie','Twój rytm','Przykładowy cykl bez zatrzymywania oddechu.','Co oznacza koło?','Większe koło oznacza wdech. Mniejsze oznacza wydech. Możesz zatrzymać pokaz.']
}
const paths={mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 11a7 7 0 0 0 14 0M12 18v4',stop:'M6 6h12v12H6Z',write:'M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2M6 9h.2M10 9h.2M14 9h.2M18 9h.2M7 14h10',sound:'M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8m3-11q6 7 0 14',mute:'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m0-6-6 6'}
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`
const btn=(a,t)=>`<button data-a="${a}">${t}</button>`
const landscape=()=>`<svg viewBox="0 0 1200 560" preserveAspectRatio="none" aria-hidden="true">
<defs>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#44668c"/><stop offset=".32" stop-color="#ffab70"/><stop offset=".6" stop-color="#ffdc95"/><stop offset="1" stop-color="#72626b"/></linearGradient>
<linearGradient id="asphalt" x2="0" y2="1"><stop stop-color="#996753"/><stop offset="1" stop-color="#342c37"/></linearGradient>
<path id="pine" d="M0 0l-11 35 6-4-10 23 10-6-15 30h17v18h6V78h17L6 47l10 7L6 31l6 4Z"/>
</defs>
<rect width="1200" height="560" fill="url(#sky)"/>
<circle cx="935" cy="169" r="95" fill="#ffce83" opacity=".27"/><circle cx="935" cy="169" r="68" fill="#fff5c3"/>
<path d="M0 192L169 45 383 169 484 104 637 204 713 137 849 240 1023 159 1098 176 1200 98V470H0Z" fill="#ad6b61"/>
<path d="M688 159L713 137 775 184 726 164 720 177 711 151Z M951 195L1023 159 1098 176 1022 170 1009 185 1004 176Z" fill="#ffcb91"/>
<path d="M0 190L400 111 547 207 642 165 710 241 834 277 980 240 1124 145 1200 183V500H0" fill="#714e56"/>
<path d="M0 186L405 205 543 282 804 328 1002 283 1200 216V560H0" fill="#374455"/>
<path d="M0 297L617 313 847 357 1200 275V560H0Z" fill="#162e37"/>
<g fill="#152933">${Array.from({length:34},(_,i)=>`<use href="#pine" transform="translate(${i*37} ${245+Math.sin(i)*17-Math.abs(22-i)*4}) scale(${1.15+Math.sin(i*7)*.4})"/>`).join('')}</g>
<path d="M0 368L1200 344V560H0Z" fill="#203d40"/>
<path d="M803 350C1030 351 803 389 845 426Q873 465 1110 560H486Q794 456 786 420C769 371 990 366 803 350Z" fill="url(#asphalt)"/>
<path d="M803 350C1030 351 803 389 845 426Q873 465 1110 560M486 560Q794 456 786 420C769 371 990 366 803 350Z" stroke="#fead6a" stroke-width="4" fill="none"/>
<g fill="#0c202a"><use href="#pine" transform="translate(1152 40) scale(5)"/><use href="#pine" transform="translate(1078 151) scale(2.9)"/><use href="#pine" transform="translate(539 165) scale(3)"/></g>
${['studio','robot','mirror'].includes(mode)?`<g fill="#18202c"><path d="M0 0h1200v33H0zM0 440h1200v120H0zM468 0h18v450h-18zM1020 0h18v450h-18z"/><path d="M0 430h1200v5H0Z" fill="#ff9047"/><path d="M0 454H1200M0 502H1200M370 560L623 440M1000 440L1160 560" stroke="#3b4956" stroke-width="3"/></g>`:''}
</svg>`
const figures={
 world:`<svg viewBox="0 0 200 330" aria-label="Biegacz na trasie" role="img">
 <ellipse cx="100" cy="313" rx="66" ry="8" fill="#191c2770"/>
 <g stroke="#0c1a28" stroke-width="24" fill="none" stroke-linecap="round" stroke-linejoin="round"><path class="runleg" d="M100 169L119 235 116 296 133 304"/><path class="runleg other" d="M100 169L86 226 62 260 40 256"/></g>
 <path d="M67 83L39 132 15 108M133 77L159 124 181 92" fill="none" stroke="#d48b67" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>
 <path d="M69 147L66 204 97 209 101 183 108 208 140 203 131 148Z" fill="#13252f"/>
 <path fill="#fa702a" d="M82 54H118L146 69 143 101 126 97 135 162H64L75 97 57 103 52 73Z"/>
 <path fill="#ffebce" d="M71 83L128 64 130 74 71 93Z"/>
 <path d="M87 60V32H113V60" fill="#c17d56"/><circle cx="100" cy="30" r="22" fill="#271e21"/><path d="M77 26H123" stroke="#ff782d" stroke-width="9"/>
 </svg>`,
 mirror:`<svg viewBox="0 0 410 430" role="img" aria-label="Czesław pokazuje ruch ramion">
 <ellipse cx="205" cy="406" rx="130" ry="17" fill="#0b151e88"/>
 <g fill="none" stroke="#ededdd" stroke-width="34" stroke-linecap="round"><path d="M177 249L165 387M233 249L245 387"/>
 <path class="arm left" d="M137 143v123"/><path class="arm right" d="M273 143v123"/></g>
 <path d="M142 391h36M232 391h36" stroke="#ff7629" stroke-width="26" stroke-linecap="round"/>
 <path d="M152 138Q205 104 258 138L244 265H166Z" fill="#263544" stroke="#ff853e" stroke-width="10"/>
 <rect x="134" y="12" width="142" height="108" rx="55" fill="#f3e5d7"/><rect x="144" y="32" width="122" height="76" rx="37" fill="#172333"/>
 <path d="M134 45Q205 20 276 45" stroke="#ff7522" stroke-width="16" fill="none"/>
 <path d="M183 64v12M227 64v12" stroke="#fff1bc" stroke-width="12" stroke-linecap="round"/>
 <path d="M197 87Q205 95 213 87" stroke="#ff8723" stroke-width="5" fill="none"/>
 <text x="205" y="185" text-anchor="middle" fill="#fffcf1" font-family="Sport, sans-serif" font-size="24">BiegaMy</text></svg>`
}
let mode='studio',phase='idle',quiet=false,playing=false,elapsed=0,frame=null,timer=null,phrase='',answer=''
let light=!!window.LEKKI||navigator.deviceMemory<=4||/SM-M127/i.test(navigator.userAgent)
const active=()=>['listen','think','speak'].includes(phase)
const host=()=>['robot','mirror'].includes(mode)?'Czesław':'Wiesław'
function stage(){
 delete $('.presenter').dataset.pose
 $('#scene').classList.toggle('poseMode',chosen!=null)
 body.dataset.mode=mode
 body.classList.toggle('lite',light)
 $('[data-a=light]').setAttribute('aria-pressed',String(light))
 $('.land').innerHTML=light?'':landscape()
 $('.presenter').innerHTML=figures[mode]??(mode==='breath'?'':$(mode==='robot'?'#robot':'#wieslaw').innerHTML)
 if(chosen!=null)exerciseFrame(body.classList.contains('up'),elapsed>=24)
 $('.badge').textContent=light?'Tryb lekki':'Koncepcja'
}
function mount(next){
 clearTimeout(timer);clearInterval(frame)
 body.classList.remove('started');mode=next;phase='idle';elapsed=0;playing=false
 $('nav').innerHTML=Object.keys(names).map(k=>btn(k,names[k])).join('')
 $('nav [data-a='+mode+']').setAttribute('aria-current','page')
 stage()
 $('.label').textContent=scenes[mode][0]
 $('#speaker').textContent=host()
 $('#session').innerHTML=['studio','robot'].includes(mode)?'':btn('play','Zacznij')+btn('halt','Stop')
 update();paint()
 $('h1').tabIndex=-1
}
function update(){
 const world=mode==='world',mirror=mode==='mirror',breath=mode==='breath',up=elapsed%8<4&&elapsed<24&&(playing||elapsed>0)
 const end=elapsed>=24
 body.classList.toggle('playing',playing)
 body.classList.toggle('up',up)
 const part=Math.floor(elapsed/8)
 const run=[['Spokojny bieg','Dalej · pierwszy odcinek za 100 m','1,90 km','5:30/km'],['Odcinek 1/6','Cel 3:56/km · dalej 400 m truchtu','2,40 km','3:56/km'],['Trucht','Dalej · drugi odcinek','3,00 km','6:00/km']][Math.min(2,part)]
 const title=world?run[0]:mirror?(up?'Ramiona w bok':'Ręce wzdłuż ciała'):breath&&(elapsed||playing)?(up?'Wdech':'Wydech'):scenes[mode][1]
 $('h1').textContent=end?'Koniec pokazu':title
 $('.prompt').textContent=end?'Powtórz pokaz lub wybierz inną scenę.':world?run[1]:mirror&&up?'Dalej · opuść ręce':scenes[mode][2]
 $('.numbers').innerHTML=world?`<div><b class="big">${run[2]}</b><small>Dystans</small></div><div><b class="big">${run[3]}</b><small>Tempo</small></div>`:mirror||breath?`<div><b class="big">${24-elapsed} s</b><small>Do końca</small></div>`:''
 if(chosen!=null)exerciseFrame(up,end)
 body.classList.toggle('workout',!end&&body.classList.contains('started'))
 const play=$('[data-a=play]')
 if(play)play.textContent=end?'Powtórz':playing?'Pauza':body.classList.contains('workout')?'Wznów':'Zacznij'
}
function pause(){
 clearInterval(frame);playing=false;update()
 if(!active()){phase='idle';paint()}
}
function run(){
 if(playing)return pause()
 if(elapsed>=24)elapsed=0
 body.classList.add('started');playing=true;update()
 if(!active()){phase='idle';paint()}
 frame=setInterval(()=>{
  elapsed++
  if(elapsed>=24){clearTimeout(timer);phase='idle';pause()}
  else update()
  if(!active()&&elapsed%4===0){phase='idle';paint()}
 },1000)
}
function paint(){
 $('[data-a=write]').innerHTML=icon('write')
 body.dataset.phase=phase
 const talk=$('[data-a=talk]'),mute=$('[data-a=quiet]')
 talk.innerHTML=icon(active()?'stop':'mic')+(active()?'Przerwij':'Porozmawiaj')
 mute.innerHTML=icon(quiet?'mute':'sound')
 mute.setAttribute('aria-pressed',String(quiet))
 mute.title=quiet?'Wyłącz ciszę':'Cisza'
 const start={studio:'Powiedz, o czym chcesz porozmawiać. Możesz też napisać.',robot:'Wybierz Lustro albo Oddech. Do obu pokazów wystarczy ekran.',world:'Trzy próbki treningu w 24 sekundy. Bez pomiaru GPS.',mirror:'Pokaz ruchu bez kamery i oceny techniki.',breath:'Koło pokazuje przykładowy rytm. Tempo wybierasz samodzielnie.'}
 $('#phase').textContent=({idle:quiet?'Cisza':playing?'W toku':'Gotowy',listen:'Słucham',think:'Zastanawiam się',speak:'Odpowiadam',stop:'Przerwano',done:quiet?'Tylko napisy':'Odpowiedź'})[phase]
 if(chosen!=null)start.mirror=elapsed===24?'Pokaz zakończony.':!playing?'Pauza · wznów, gdy chcesz.':guide?(elapsed%8<4?'Spójrz na drugą pozycję. Za chwilę wrócimy do pierwszej.':'Wracamy do pozycji wyjściowej.'):'Szkic ruchu · bez kamery i oceny techniki.'
 $('#caption').textContent=({idle:start[mode],listen:'„'+phrase+'”',think:'Już sprawdzam…',speak:answer,done:answer,stop:'Zatrzymano wypowiedź.'})[phase]
}
function stop(){clearTimeout(timer);phase='stop';paint()}
function respond(){
 phase='think';paint()
 timer=setTimeout(()=>{
  phase=quiet?'done':'speak';paint()
  if(!quiet)timer=setTimeout(()=>{phase='done';paint()},3800)
 },950)
}
function talk(){
 if(active())return stop()
 phrase=scenes[mode][3];answer=scenes[mode][4]
 phase='listen';paint()
 if(sessionOpen()||chosen!=null||mode==='studio'){
  phrase=mode==='studio'?'Co mam w pranie…':'Co da lej…';paint()
  timer=setTimeout(()=>{phase='idle';paint();recognition()},1500)
 }else timer=setTimeout(respond,2050)
}
function show(title,html){
 if(active())stop()
 if(playing)pause()
 dlg.className=''
 dlg.innerHTML=(sessionOpen()?btn('halt','Stop · zatrzymaj trening'):'')+`<h2 id="modal" tabindex="-1">${title}</h2>${html}${btn('close','Zamknij')}`
 dlg.showModal();$('#modal').focus()
}
function write(){
 if(sessionOpen()||chosen!=null)return recognition()
 show('Napisz · '+host(),`<form><label>Pytanie próbne<input maxlength="120" required></label><small>Odpowiedź dostępna dla podanego przykładu. Bez połączenia z AI.</small><button class="primary">Wyślij</button></form>`)
 $('input').value=scenes[mode][3];$('input').select()
 $('form').onsubmit=e=>{
  e.preventDefault()
  const q=$('input').value.trim()
  answer=q.toLowerCase()===scenes[mode][3].toLowerCase()?scenes[mode][4]:'Poza zakresem pokazu. Przykładowe pytanie brzmi „'+scenes[mode][3]+'”'
  dlg.close();respond()
 }
}
document.addEventListener('click',e=>{
 const a=e.target.closest('button')?.dataset.a
 if(!a)return
 if(dlg.open)dlg.close()
 if(Object.hasOwn(names,a)){mount(a);$('nav [aria-current]').focus();return}
 switch(a){
 case 'light':light=!light;stage();break
 case 'quiet':quiet=!quiet;if(quiet&&phase==='speak'){clearTimeout(timer);phase='done'}paint();break
 case 'talk':talk();break
 case 'play':run();break
 case 'write':write();break
 case 'hosts':show('Prowadzący',`<p>Autorskie koncepcje do zatwierdzenia.</p>${btn('studio','Wiesław · rozmowa i World')}${btn('robot','Czesław · robot w Studiu')}<div class="line">Filip <small>W przygotowaniu</small></div><div class="line">Kasia <small>W przygotowaniu</small></div>`);break
 }
})
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(active())stop();if(playing)pause()}})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dlg.open&&active())stop()})
window.addEventListener('DOMContentLoaded',()=>{mount('studio')
 if(location.hash==='#library')library()})
