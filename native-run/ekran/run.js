// Zrzuty laboratoryjne. Aplikacja nie pobiera pomiarów.
const plans = ['Interwały','Bieg swobodny','Spacer','Marszobieg']
const intervals = [
 ['Rozgrzewka','2 km','0,00','00:00','—','800 m · 3:56/km','Zacznij spokojnie'],
 ['Rozgrzewka','100 m','1,90','10:27','5:30','800 m · 3:56/km','Za 100 m przyspiesz'],
 ['Odcinek 1/6','400 m','2,40','12:34','3:56','400 m truchtu','W punkt · utrzymaj'],
 ['Trucht','200 m','3,00','15:21','6:00','Odcinek 2/6','Złap oddech'],
 ['Odcinek 2/6','400 m','3,60','18:07','4:08','400 m truchtu','Za wolno · przyspiesz'],
 ['Trucht','200 m','4,20','20:57','6:00','Odcinek 3/6','Złap oddech'],
 ['Odcinek 3/6','400 m','4,80','23:37','3:45','400 m truchtu','Za szybko · zwolnij'],
 ['Trucht','200 m','5,40','26:22','6:00','Odcinek 4/6','Złap oddech'],
 ['Odcinek 4/6','400 m','6,00','29:09','3:56','400 m truchtu','W punkt · utrzymaj'],
 ['Trucht','200 m','6,60','31:57','6:00','Odcinek 5/6','Złap oddech'],
 ['Odcinek 5/6','400 m','7,20','34:44','3:56','400 m truchtu','W punkt · utrzymaj'],
 ['Trucht','200 m','7,80','37:32','6:00','Odcinek 6/6','Złap oddech'],
 ['Odcinek 6/6','400 m','8,40','40:19','3:56','1 km schłodzenia','Ostatni · utrzymaj'],
 ['Schłodzenie','1 km','8,80','41:54','5:50','Koniec planu','Rozluźnij ramiona'],
 ['Plan wykonany','0 m','9,80','47:44','5:50','Podsumowanie','Gotowe · odpocznij']
]
const samples=[intervals,...plans.slice(1).map((name,i)=>[
 [name,i===2?'3 min':'Bez limitu','0,00','00:00','—',i===2?'Marsz · 2 min':'Własny rytm','Ruszaj spokojnie'],
 [
 ['Bieg swobodny','Bez limitu','3,00','16:30','5:26','Własny rytm','Swobodny krok'],
 ['Spacer','Bez limitu','2,00','22:00','11:08','Własny rytm','Spokojny oddech'],
 ['Marsz','1 min','0,60','04:00','10:00','Bieg · 3 min','Złap oddech']
 ][i]
])]
const issues={
 gps:'Brak GPS. Czas biegnie podczas ruchu. Tempo i nowe metry są niedostępne.',
 net:'Bez sieci. Zapis na urządzeniu. Wysyłka po odzyskaniu sieci i za zgodą.',
 battery:'Bateria 9%. Wygasz ekran lub zakończ trening.',
 audio:'Słuchawki odłączone. Głos wyciszony, wskazówki na ekranie.',
 voice:'Głos niedostępny. Czytaj wskazówki na ekranie.',
 space:'Brak miejsca na zapis. Zwolnij miejsce i ponów próbę.',
 conflict:'Dwie wersje treningu. Zachowano obie do porównania.'
}
const icons={
 gps:'M12 2v4m0 12v4M2 12h4m12 0h4M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0M10 12h4',
 heart:'M12 21 3 12C-2 5 7 0 12 6 17 0 26 5 21 12Z',
 audio:'M3 16v-5a9 9 0 0 1 18 0v5M3 13h4v8H3ZM17 13h4v8h-4Z',
 lock:'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
 mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 11a7 7 0 0 0 14 0M12 18v4',
 pause:'M8 5v14M16 5v14',play:'M6 4v16l13-8Z',lap:'M5 21V4h14l-3 5 3 5H5',
 sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0'
}
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${k==='pause'?4:2}" stroke-linejoin="round" stroke-linecap="round"><path d="${icons[k]}"/></svg>`
const b=(action,text,cls='',attrs='')=>`<button data-a="${action}" class="${cls}" ${attrs}>${text}</button>`
const option=(action,text,on)=>b(action,text,'',`aria-pressed="${on}"`)
const main=document.querySelector('main'), dialog=document.querySelector('dialog')
let mode=0,index=0,screen='start',tab=0,guide=readGuide(),locked=false,issue='',laps=[],feeling='Bez oceny',note='',hr=true
function readGuide(){try{return localStorage.getItem('nr03.guide')!=='off'}catch{return true}}
const sample=()=>samples[mode][index]
const done=()=>!mode&&index===14
const silent=()=>['audio','voice'].includes(issue)
const lost=()=>issue==='gps'
const active=()=>screen==='run'
const lab='Dane laboratoryjne'
const stats=(a,x,c,y)=>`<div class="pair"><div><div class="num">${a}</div>${x}</div><div><div class="num">${c}</div>${y}</div></div>`
const route=()=>`<svg class="map" role="img" aria-label="Trasa syntetyczna wokół parku, bez lokalizacji" viewBox="0 0 360 202">
 <defs><pattern id="grid" width="62" height="43" patternTransform="rotate(-22)" patternUnits="userSpaceOnUse"><path d="M0 43V0H62M21 0V43" fill="none" stroke="#45514e" stroke-width="3"/></pattern></defs>
 <rect width="360" height="202" fill="url(#grid)"/><path fill="#34523e" d="M83 94 225 33 267 128 117 181Z"/>
 <path d="M282 -10Q270 62 325 92T308 215" fill="none" stroke="#366787" stroke-width="26"/>
 <path d="M64 150 45 102 140 63 148 79 242 40 277 124 201 156 189 132 81 177Z" fill="none" stroke="#111" stroke-width="10" stroke-linejoin="round"/>
 <path d="M64 150 45 102 140 63 148 79 242 40 277 124 201 156 189 132 81 177Z" fill="none" stroke="#ff792f" stroke-width="5" stroke-linejoin="round"/><circle cx="64" cy="150" r="7" stroke="#111" stroke-width="3" fill="white"/></svg><small>Przykładowa pętla · tylko dla Ciebie</small>`
function start(){
 return `<section class="hero"><span class="kicker">${mode?'Własny trening':'Dzisiaj · 9,8 km'}</span><h1>${mode?plans[mode]:'6 × 800 m'}</h1>${['3:56/km · przerwy 400 m truchtu','Bez celu dystansowego','Spacer w Twoim tempie','3 min biegu · 2 min marszu'][mode]}</section>
 <div class="grid">${plans.map((p,i)=>option('mode'+i,i?p:'Plan dnia',i===mode)).join('')}</div>
 ${mode?'':b('plan','2 km rozgrzewki · 1 km schłodzenia ›','link')}
 <div class="device"><span>${icon('gps')}GPS ${lost()?'szuka':'gotowy'}</span><span>${icon('heart')}${hr?'Pulsometr':'Bez tętna'}</span><span>${icon('audio')}${issue==='audio'?'Odłączone':'Słuchawki'}</span><span>Lektor ${silent()?'niedostępny':guide?'włączony':'wyłączony'}</span></div>
 <label class="row between"><b>Wiesław prowadzi</b><input type="checkbox" id="guide" ${guide?'checked':''}></label>
 <small>${issue==='net'?'Bez sieci':'Działa też bez sieci'} · zapis na telefonie</small>
 <footer>${b('go',icon('play')+(lost()?'Start bez GPS':'Zacznij trening'),'cta')}</footer>`
}
function live(){
 const [stage,left,km,time,pace,next,hint]=sample()
 const pause=!active()
 const meters=(state.metryRazem/1000).toFixed(2).replace('.',',')
 const elapsed=clock(state.czasAktywnyMs/1000)
 const steps=mode?'':`<div class="track" aria-hidden="true">${Array.from({length:13},(_,i)=>`<i class="${i<index-1?'done':i===Math.max(0,index-1)?'current':''}" style="flex:${i===0?10:i===12?5:i%2?4:2}"></i>`).join('')}</div>`
 const panel=[
 `<div class="center"><div class="kicker">Tempo · min/km</div><div class="big">${clock(state.tempoChwilowe)}</div>
 <strong class="accent">${lost()?'Czekam na sygnał':guide?hint:'Prowadzenie wyłączone'}</strong>${stage.startsWith('Odcinek')?' · cel 3:56':''}</div>
 ${stats(meters,'Dystans · km',elapsed,'Czas aktywny')}`,
 stats(lost()?'—':average(),'Śr. min/km',hr&&index?'146':'—','Tętno · bpm')+stats(index?'168':'—','Kroki/min',index?'12 m':'—','Podejście')+`GPS · ${lost()?'brak':'dobry'} ${mode?'':' · Ukończono '+completed()+'/6'}`,
 route()][tab]
 return `<section class="stage"><div class="row"><h1>${pause?'Pauza':stage}</h1>${locked?'':b('lock',icon('lock')+' Blokuj','link')}</div>
 ${steps}<div>${pause?stage+' · ':''}<strong>${lost()&&!mode?'Brak dystansu':left==='Bez limitu'?left:'Zostało '+left}</strong></div>
 <div class="sub">Dalej · ${next}</div></section>
 <section class="readout">${panel}</section>
 <footer>${locked?b('unlock','Odblokuj','cta'):`
 <nav aria-label="Widok treningu">${['Tempo','Dane','Mapa'].map((t,i)=>option('tab'+i,t,i===tab)).join('')}</nav>
 <div class="dock">${pause?b('resume',icon('play')+'Wznów','cta')+b('finish','Zakończ')+b('talk','Wiesław'):
 b('pause',icon('pause')+'Pauza','cta')+b('lap',icon('lap')+(laps.length?'Okr. '+laps.length:'Okrążenie'))+b('talk',icon('mic')+(silent()?'Napisy':'Wiesław'))}</div>
 ${pause?b('discard','Odrzuć trening','link full'):b('next',index===samples[mode].length-1?'Lab · zakończ próbę →':'Lab · kolejna próbka →','link full')}`}</footer>`
}
const completed=()=>mode?0:[0,0,0,1,1,2,2,3,3,4,4,5,5,6,6][index]
const sampleAverage=(mode,index)=>!index?'—':mode?['','5:30','11:00','6:40'][mode]:
 ['—','5:30','5:14','5:07','5:02','4:59','4:55','4:53','4:52','4:50','4:49','4:49','4:48','4:46','4:52'][index]
const bridge=createLabBridge()
let state=null,sync=false
const average=()=>clock(state.tempoSrednie)
function clock(s){
 if(s==null)return '—'
 return String(Math.floor(s/60))+':'+String(Math.floor(s%60)).padStart(2,'0')
}
function apply(st){
 state=st
 if(!st)return
 ;({mode,index,laps,locked}=st.lab)
 locked=!!locked
 if(st.lab.gps)issue='gps'
}
function command(cmd,args){
 const reply=bridge.send(cmd,args)
 if(!reply.ok){modal('Trening',reply.powod);return false}
 apply(reply.stan)
 return true
}
function simulate(patch){apply(bridge.simulate(patch))}
const splits=['3:09','3:13','3:05','3:09','3:09','3:09']
const rows=data=>`<table><thead><tr><th>Etap</th><th>km</th><th>Czas</th></tr></thead><tbody>${data.map(row=>'<tr>'+row.map(v=>`<td>${v}</td>`).join('')+'</tr>').join('')}</tbody></table>`
function report(){
 const [stage,,km,time]=sample()
 const meters=(state.metryRazem/1000).toFixed(2).replace('.',',')
 const elapsed=clock(state.czasAktywnyMs/1000)
 const parts=mode===2&&index?[['Spacer','1,00','11:00'],['Spacer','1,00','11:00']]:
 mode||index<2?[[stage,km,time]]:[['Rozgrzewka','2,00','11:00'],...splits.slice(0,completed()).flatMap((t,i)=>[
 ['Odcinek '+(i+1),'0,80',t],...(i<5&&index>=4+i*2?[['Trucht','0,40','2:24']]:[])]),...(done()?[['Schłodzenie','1,00','5:50']]:[])]
 return `<h1>${screen==='analysis'?'Analiza':plans[mode]}</h1>
 <p>${issue==='space'?'Nie zapisano':issue==='conflict'?'Zapis lokalny · konflikt':sync?'Zapis lokalny · zsynchronizowano':'Zapis lokalny · bez wysyłki'} (symulacja)</p>
 ${stats(meters,'Dystans · km',elapsed,'Czas aktywny')}
 ${stats(lost()?'—':average(),'Aktywne · min/km',state.przerwy.length?'—':done()?'4:58':average(),'Całość · min/km')}
 ${mode?'':`<strong>Ukończone odcinki · ${completed()}/6</strong>`}
 ${screen==='analysis'?`
 <h2>Międzyczasy</h2>${lost()?'Brak sygnału GPS':rows(parts)}
 ${!mode&&index>=2&&!done()?'<p>Ostatni etap w toku · '+stage+'</p>':''}
 <p>Czas całkowity · ${clock(state.czasCalkowityMs/1000)}<br>Pauzy · ${done()?'01:00':'00:00'} (próbka)</p>
 ${laps.length?'<h2>Ręczne okrążenia</h2>'+rows(laps):''}
 ${b('summary','← Wróć do podsumowania','full')}`:`
 <p>${state.czasRuchuMs==null?'Czas ruchu i tempo ruchu · brak pomiaru':'W ruchu · '+clock(state.czasRuchuMs/1000)+' · 4:52 min/km (przykład)'}</p>
 ${!sync&&issue!=='space'&&issue!=='net'&&issue!=='conflict'?b('sync','Synchronizuj z One','full'):''}
 <p class="notice"><b>Wiesław</b><br>${done()?'Sześć odcinków za Tobą. Po szybszym trzecim wracasz do rytmu.':!index||lost()?'Za mało danych do oceny.':mode===2?'22 minuty na nogach. Dobry krok do regularności.':'Masz za sobą część treningu. Jak się czujesz?'}</p>
 ${b('analysis','Pełna analiza i międzyczasy →','full')}
 ${route()}
 <h2>Jak było?</h2>
 <label>Samopoczucie<select id="feeling">${['Bez oceny','Lekko','W sam raz','Ciężko'].map(x=>`<option ${feeling===x?'selected':''}>${x}</option>`).join('')}</select></label>
 <label>Notatka prywatna<textarea id="note" placeholder="Tylko w tej próbie"></textarea></label>
 ${b('share','Karta do udostępnienia','full')}
 ${issue==='space'?b('retry','Ponów zapis','full cta'):b('reset','Gotowe','full cta')}`}`
}
const brand='<div class="logo">Biega<em>My</em></div>'
function render(focus='',message=''){
 const previous=window.scrollY
 main.innerHTML=`<header>${brand}${locked?'<small>'+lab+'</small>':b('lab',lab+' ▾')+b('theme',icon('sun'),'','aria-label="Zmień motyw"')}</header>
 ${state?.metrySzacowane?'<p>W tym 100 m szacowane po prostej. Wynik może być zaniżony.</p>':''}
 ${state?.przerwy.length||state?.stan==='przerwana'?'<p>Przerwa w pomiarze · 1:30</p>':''}
 ${issue?(locked?'<p>'+issues[issue]+'</p>':b('help',issues[issue]+' ›','notice')):''}
 ${screen==='start'?start():active()||screen==='pause'?live():report()}`
 if(document.querySelector('#note'))document.querySelector('#note').value=note
 const h=document.querySelector('h1')
 h.tabIndex=-1
 const target=focus&&main.querySelector('[data-a="'+focus+'"]')
 ;(target||h).focus({preventScroll:true})
 window.scrollTo(0,target?previous:0)
 document.querySelector('[role=status]').textContent=message
}
function modal(title,html,close='Wróć'){
 dialog.innerHTML=`<small>${lab}</small><h2 id="title" tabindex="-1">${title}</h2>${html}${b('back',close,'link')}`
 if(!dialog.open)dialog.showModal()
 dialog.querySelector('h2').focus()
}
function card(){
 return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600" style="width:100%;height:auto" role="img" aria-label="Karta treningu bez mapy">
 <rect width="600" height="600" fill="#101114"/><path d="M290 0H600V280Z" fill="#ff782d"/>
 <g fill="white" font-family="sans-serif" font-weight="bold"><text x="40" y="80" font-size="42" font-style="italic">BiegaMy</text><text x="40" y="206" font-size="36">${plans[mode]}</text>
 <text x="40" y="340" font-size="100">${lost()?'—':sample()[2]} km</text><text x="40" y="430" fill="#ff8943" font-size="64">${sample()[3]}</text><text x="40" y="550" font-size="26">Dane laboratoryjne</text></g></svg>`
}
function change(to){screen=to;tab=0;render()}
function reset(){locked=false;index=0;laps=[];issue='';note='';feeling='Bez oceny';change('start')}
function speak(){
 const answer=lost()?'Brak GPS. Biegnij na wyczucie.':sample()[6]+'. Dalej · '+sample()[5]
 modal('Wiesław · symulacja',`<p>${answer}</p>${silent()?'<p>'+issues[issue]+'</p>':b('listen','Porozmawiaj','cta')}${!active()?'<label>Pytanie próbne<input type="text" value="Co dalej?"></label>'+b('answer','Pokaż przykładową odpowiedź'):''}`)
}
document.addEventListener('change',e=>{
 if(e.target.id==='guide'){guide=e.target.checked;try{localStorage.setItem('nr03.guide',guide?'on':'off')}catch{}render();document.querySelector('#guide').focus()}
 if(e.target.id==='feeling')feeling=e.target.value
})
document.addEventListener('input',e=>{if(e.target.id==='note')note=e.target.value})
document.addEventListener('click',e=>{
 const a=e.target.closest('button')?.dataset.a
 if(!a)return
 if(dialog.open){dialog.close();dialog.replaceChildren()}
 if(a==='back')return
 if(a.startsWith('mode')){mode=+a.slice(-1);render(a);return}
 if(a.startsWith('tab')){tab=+a.slice(-1);render(a,mainText());return}
 if(a.startsWith('style')){document.body.className=a.slice(5);return}
 if(a.startsWith('err-')){
 issue=a.slice(4)
 if(state)simulate({gps:lost()})
 render('lab',issues[issue]||'Przywrócono dostępność')
 return
 }
 switch(a){
 case 'theme':modal('Widoczność',b('style','Ciemny')+b('styleday','Jasny')+b('stylesun','Słońce · wysoki kontrast'));break
 case 'lab':modal('Wybierz próbę','<p>Symulacje bez czujników, mikrofonu i zapisu na serwerze. Jedna sytuacja naraz.</p>'+
 b('err-','Bez utrudnień')+b('hr',hr?'Odłącz pulsometr':'Podłącz pulsometr')+
 Object.keys(issues).map((k,i)=>b('err-'+k,['Utrata GPS','Brak internetu','Niska bateria','Odłączenie słuchawek','Brak głosu','Brak miejsca','Konflikt synchronizacji'][i])).join('')+
 (active()?b('crash','Awaria aplikacji')+(!mode&&!lost()?b('endSample','Próbka z mety'):''):''));break
 case 'hr':hr=!hr;render('lab');break
 case 'crash':simulate({stan:'przerwana'});change('pause');modal('Odzyskano trening',`<p>Przerwa w pomiarze · 1:30. Ostatni punkt · ${sample()[3]}. Przejrzyj dane przed wznowieniem.</p>`+b('resume','Wznów trening','cta'),'Zostań na pauzie');break
 case 'help':modal('Stan treningu',`<p>${issues[issue]}</p>`+(issue==='conflict'?'<p>Telefon · z notatką<br>Serwer · bez ostatniej zmiany</p>'+b('local','Wybierz wersję telefonu')+b('remote','Wybierz wersję serwera'):b('retry','Symuluj przywrócenie')));break
 case 'remote':case 'local':modal('Potwierdź wersję',`<p>Główna kopia · ${a==='local'?'telefon':'serwer'}. Druga pozostanie w archiwum laboratoryjnym.</p>`+b('retry','Potwierdzam'));break
 case 'retry':if(state&&lost())simulate({gps:false,estimated:index>0});issue='';render('lab','Symulacja zakończona');break
 case 'plan':modal('Interwały Filipa','<p>2 km rozgrzewki</p><p>6 × 800 m w tempie 3:56/km</p><p>5 × 400 m truchtu między odcinkami</p><p>1 km schłodzenia</p><strong>Razem 9,8 km</strong>');break
 case 'go':sync=false;if(command('start',{rodzaj:plans[mode],plan:mode?null:planFilipa}))change('run');break
 case 'resume':if(state.stan==='przerwana'?command('wznowPrzerwana',{sesja:state.sesja}):command('wznow'))change('run');break
 case 'sync':modal('Wysłać podsumowanie?', 'Tylko wynik, bez trasy i notatki. Symulacja.'+b('consent','Wyrażam zgodę','cta'));break
 case 'consent':sync=true;render();break
 case 'pause':if(command('pauza'))change('pause');break
 case 'endSample':simulate({index:14});tab=0;render();break
 case 'next':if(lost()){modal('Brak GPS','Przywróć sygnał, żeby zobaczyć próbkę z dystansem.'+b('retry','Przywróć GPS'));break}if(index===samples[mode].length-1){command('pauza');change('pause')}else{simulate({index:index+1});render('next',sample().join(' · '))}break
 case 'lock':simulate({locked:true});render('unlock','Ekran zablokowany');break
 case 'unlock':modal('Odblokować ekran?',b('yes','Tak, odblokuj','cta'),'Zostaw blokadę');break
 case 'yes':simulate({locked:false});render('lock');break
 case 'lap':command('okrazenie')
 render('lap','Okrążenie '+laps.length+' · '+sample()[3]);break
 case 'finish':modal('Zakończyć trening?',`<p>${sample()[3]} · ${plans[mode]}</p>`+b('summary','Zakończ i zapisz','cta'),'Wróć do pauzy');break
 case 'discard':modal('Odrzucić trening?','Utracisz całą próbę.'+b('reset','Tak, odrzuć','danger'),'Zachowaj trening');break
 case 'reset':if(screen==='pause')command('wycofaj',{sesja:state.sesja});state=null;reset();break
 case 'summary':if(screen==='pause'&&!(state.stan==='przerwana'?command('zakonczPrzerwana',{sesja:state.sesja}):command('zakoncz')))break
 change(a);break
 case 'analysis':change(a);break
 case 'share':modal('Tylko czas i dystans',card()+'Bez mapy, tętna i notatek.'+b('download','Pobierz kartę SVG'));break
 case 'download':{const link=document.createElement('a');link.download='BiegaMy-lab.svg';link.href='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(card());link.click();break}
 case 'talk':if(active()&&!silent())modal('Słucham · symulacja','Przykład · „Co dalej?”'+b('answer','Zakończ pytanie'),'Przerwij');else speak();break
 case 'listen':modal('Słucham · symulacja','Przykład · „Co dalej?”'+b('answer','Zakończ pytanie'),'Przerwij');break
 case 'answer':modal('Wiesław · symulacja',lost()?'Brak GPS. Biegnij na wyczucie.':'<p>'+sample()[6]+'. Dalej · '+sample()[5]+'</p>','Przerwij');break
 }
})
function mainText(){return ['Tempo','Dane dodatkowe','Mapa przykładowa'][tab]}
command('stan')
if(state)screen=state.stan==='trwa'?'run':'pause'
render()
