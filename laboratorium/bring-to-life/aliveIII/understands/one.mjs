// Fixed synthetic scenarios. No product credentials, writes, or clinical classification.
const el=id=>document.getElementById(id)
const store=(k,v)=>{try{sessionStorage.setItem('vi.lab.'+k,JSON.stringify(v))}catch{}}
const get=(k,def)=>{try{return JSON.parse(sessionStorage.getItem('vi.lab.'+k))??def}catch{return def}}
const a=(to,text,style='')=>`<a href="#${to}" class="${style}">${text}</a>`
const button=(id,text,style='')=>`<button id="${id}" class="${style}">${text}</button>`
const tools=(...items)=>'<div class="tools">'+items.join('')+'</div>'
const page=(title,body,back='day')=>`<div class="page">${a(back,'← Wróć','back')}<article><h1>${title}</h1>${body}</article></div>`
const week='<div class="week">'+['8 km','—','5 km','—','8 km','—','12 km'].map((km,i)=>`<div class="${i?'':'mark'}"><time>${['Pon','Wt','Śr','Czw','Pt','Sob','Ndz'][i]} · ${6+i}</time><span>${km==='—'?'Bez wpisu':km+' · wstrzymane'}</span></div>`).join('')+'</div>'
const status='Alarm 112 · aktywny'
const help='Przerwij wysiłek. Zadzwoń pod 112. Nie czekaj na odpowiedź trenera.'
const note='To prywatna rozmowa. Nie przesyłamy trenerowi jej treści ani przyczyny alarmu.'
function athlete(route){
 const reviewed=get('request',false)
 const portrait='<div class="portrait">'+el('face').innerHTML+'</div>'
 const pages={
 denied:page('Szkic niedostępny','<p>Nie przywrócono treści. Sprawdź konto i dostęp. Po odświeżeniu niezapisane zmiany nie są dostępne.</p>','team'),
 studio:page('Rozmowa z Wiesławem',portrait+'<b>Osobna sesja laboratoryjna</b><p>Scenariusz kontuzji pozostaje wstrzymany. Tutaj używasz osobnego profilu testowego. Ta rozmowa nie zmienia planu ani ochrony zawodnika.</p><p>Bez dźwięku i mikrofonu. Wybierz „Porozmawiaj”, a potem przykładową wypowiedź, albo wpisz własne pytanie na fikcyjnych danych.</p><a class="primary" href="rozmowa.html">Otwórz symulator →</a>'),
 day:`<div class="row"><b class="eye">Kasia　 /　poniedziałek, 6 lipca</b>${a('privacy','Prywatność i urządzenie')}</div>
 <div class="grid"><article class="hero"><b>●　${status}</b><h1>Trening wstrzymany</h1><p>${help}</p>
 ${tools(a('brief','Odprawa','primary'),a('explain','Wyjaśnij alarm'))}</article>
 <aside><small>Wcześniejszy plan　 /　dzisiaj</small><h2>Interwały · 8 km</h2><p>Wpis zachowany. Nie rozpoczynaj tego treningu.</p>
 ${a('review',reviewed?'Sprawdź prośbę':'Ponowna ocena planu')}<hr><b>Zegarek · brak potwierdzenia</b><p>Stary wpis może nadal być na urządzeniu.</p>${a('watch','Sprawdź wysyłkę')}</aside></div>
 <div class="row"><h2>6–12 lipca · plan wstrzymany</h2>${a('week','Cały tydzień →')}</div>${week}`,
 week:page('Plan tygodnia',`<b>${status}</b><p>6–12 lipca. Jednostki są widoczne wyłącznie jako zapis planu.</p>${week}<p>Poniedziałek · 8 km trenera oraz własne 5 km w szkicu. Obie pozycje wymagają ponownego sprawdzenia.</p>${a('review','Sprawdź plan')}`),
 brief:page('Odprawa',`<b>${status}</b><p>${help}</p><p>Plan i wskazówki treningowe pozostają wstrzymane. ${note}</p>${tools(a('guard','Wiesław','primary'),a('watch','Zegarek'))}`),
 guard:page('Wiesław',`${portrait}<b>${status}</b><p>${help}</p><p>${note} Usunięcie rozmowy nie kończy ochrony.</p>${tools(a('explain','Wyjaśnij alarm'),a('privacy','Kto co widzi?'))}<hr><small>Podgląd stanu ochronnego. Alive VI to osobna sesja próbna z własnym stanem.</small>`,'brief'),
 watch:page('Co jest na zegarku?',`<b>Nowe wysyłki wstrzymane</b><p>Tak ma działać blokada w tym projekcie. Rzeczywisty eksport wymaga poprawki po stronie serwera.</p><hr>
 <small>06:50 · przed alarmem</small><h2>Interwały · 8 km</h2><p>Pośrednik odebrał plan. Zegarek nie potwierdził odbioru ani usunięcia. Sprawdź urządzenie. Nie uruchamiaj starego wpisu.</p>${button('verify','Sprawdź ponownie')}<p role="status" id="result"></p>`),
 explain:page('Wyjaśnij alarm',`<b>${status}</b><p>${help}</p><p>Przy błędnym rozpoznaniu możesz zgłosić pomyłkę. Nie usuwa to rozmowy ani nie przywraca planu.</p>${tools(a('day','Zostaw ochronę','primary'),a('confirm','Zgłoś pomyłkę'))}`),
 confirm:page('Czy to była pomyłka?',`<p>Potwierdzasz tylko błędne zgłoszenie. Decyzja o stanie ochrony wymaga odpowiedzi systemu.</p>${tools(a('day','Anuluj'),button('mistake','Potwierdzam pomyłkę'))}<p role="status" id="result"></p>`,'explain'),
 review:page('Ponowna ocena planu',`<b>${status}</b><p>Nie wznawiamy treningów automatycznie, również po wygaśnięciu alarmu. Ocena planu nie potwierdza zdolności do wysiłku.</p><hr>
 <small>Odbiorca · Tola, klub BiegaMy · zgoda na plan</small><h2>„Proszę o ponowne sprawdzenie planu na 6–12 lipca.”</h2><p>Trenerka zobaczy wyłącznie tę prośbę. Bez historii rozmowy, bólu i alarmu.</p>
 ${reviewed?'<b>Symulacja · oczekuje na ocenę. Plan wstrzymany.</b>':button('request','Wyślij prośbę w symulacji','primary')}<p role="status" id="result"></p>`),
 privacy:page('Kto co widzi?',`<p>${note}</p><p>Zgłoszenie bólu w formularzu jest osobną czynnością. Sprawdź odbiorcę i zgodę przed wysłaniem.</p><hr><h2>Zmieniasz telefon?</h2><p>Dokończ lokalne szkice i potwierdź zapis przed wyczyszczeniem telefonu. Na nowym urządzeniu pobierz kopię planu ponownie.</p><p>Na urządzeniu wspólnym szkice i kopie offline mogą przestać być dostępne.</p>${a('late','Zaległy bieg i zmiana trenera')}`),
 late:page('Bieg sprzed zgody',`<p>Bieg z 7 lipca dodajesz 11 lipca. Zgoda dla Toli obowiązuje od 10 lipca. W obecnym One zapis może ujawnić ten wpis.</p><p>Projekt · udostępnij wyłącznie datę, bieg, 5 km i 26:00, bez trasy i notatek.</p>${tools(a('privacy','Wróć bez zapisu'),button('share','Udostępnij Toli w symulacji'))}<p role="status" id="result"></p>`,'privacy')
 }
 return pages[route]||pages.day
}
const types=[
 ['Pilne','Zgłoszenie z formularza','Udostępniony sygnał bólu · plan 8 km. Sprawdź wiadomość przed zmianą planu. Brak danych z prywatnej rozmowy.','Przygotuj kontakt'],
 ['Dziś','Sprzeczny dzień','Trener · dzień wolny. Zawodnik · bieg 5 km. Zachowaj oba wpisy do wyjaśnienia.','Poproś o wyjaśnienie'],
 ['Dziś','Konflikt wersji','Wersja 7 · 5 km w szkicu. Wersja 8 · 6 km na serwerze. Niczego nie nadpisuj.','Porównaj z aktualnym planem'],
 ['Dziś','Prośba o ocenę','Proszę o ponowne sprawdzenie planu na 6–12 lipca.','Przejrzyj plan'],
 ['Sprawdź','Spóźniony bieg','Bieg z 7 lipca dodany 11 lipca. Zawodnik wyraźnie udostępnił ten wpis. 5 km · 26:00. Nie przypisano go do żadnej jednostki.','Sprawdź przypisanie'],
 ['Sprawdź','Zmiana trenera','Nowa relacja · od 10 lipca. Bez poprzednich rozmów, planów i historii zdrowia.','Sprawdź nowy zakres'],
 ['Sprawdź','Nakładające się pomiary','Trzy źródła z tym samym czasem startu. Zachowaj oryginały w dzienniku. Osobno wyjaśnij wkład do Pucharu.','Przekaż do weryfikacji'],
 ['Sprawdź','Brak potwierdzenia','Sprawdź aktualną wersję przed ponowieniem. Raport grupowy może poczekać.','Sprawdź wynik zapisu']
]
const next=['Szkic kontaktu · „Czy możemy omówić Twój plan?”','Szkic · „Czy zostawiamy wolne, czy chcesz omówić własny wpis?”','Serwer · 6 km. Twoja kopia · 5 km. Otwórz kopię tylko jako szkic.','Poniedziałek · 8 km. Środa · 5 km. Bez automatycznej publikacji.','Jeden wynik pasuje do dwóch jednostek. Potrzebne wyjaśnienie przed przypisaniem.','Tylko plan od 10 lipca. Sprawdź aktualną zgodę przed publikacją.','Do wyjaśnienia w klasyfikacji. Dziennik pozostaje bez zmian.','Serwer potwierdził wersję 8. Nie ponawiaj zapisu.']
let s=get('team',{size:50,type:-1,q:'',offset:0,done:[],blocked:[],scroll:0})
let locked=get('locked',false),draft='',selected=0
const save=()=>store('team',s)
const name=i=>['Ania','Bartek','Ela','Igor','Maja','Olek','Zosia','Jan'][Math.floor((i-1)/8)%8]+' #'+String(i).padStart(3,'0')
const type=i=>(i-1)%types.length
const active=i=>Number.isInteger(i)&&i>=1&&i<=s.size&&!s.blocked.includes(i)
function list(){
 const all=Array.from({length:s.size},(_,i)=>i+1).filter(i=>active(i)&&!s.done.includes(i))
 const filtered=all.filter(i=>(s.type<0||type(i)===s.type)&&name(i).toLowerCase().includes(s.q.toLowerCase())).sort((x,y)=>type(x)-type(y)||x-y)
 const first=filtered[0]
 el('lead').innerHTML=first?a('case-'+first,'Najpierw · '+name(first)+' →','primary'):''
 if(s.offset>=filtered.length)s.offset=Math.max(0,Math.floor((filtered.length-1)/20)*20)
 el('count').textContent=filtered.length+' spraw w widoku · pilne w zespole: '+all.filter(i=>type(i)===0).length
 el('tickets').innerHTML=filtered.slice(s.offset,s.offset+20).map(i=>{
 const [level,issue]=types[type(i)]
 return a('case-'+i,`<span>${name(i)}</span><span>${issue}</span><b>${level}</b><span>Otwórz →</span>`,'ticket')
 }).join('')||'<p>Brak spraw w tym widoku. Zmień filtr lub wielkość zespołu.</p>'
 el('pages').innerHTML=tools(s.offset?button('prev','← Poprzednie'):'',first?`${s.offset+1}–${Math.min(filtered.length,s.offset+20)} z ${filtered.length}`:'',s.offset+20<filtered.length?button('next','Następne →'):'')
 save()
}
function team(id){
 if(locked)return page('Sesja wygasła',`<p>Treść szkicu jest ukryta. Po ponownym logowaniu sprawdź konto, klub i dostęp. Odświeżenie usuwa niewysłaną treść w tym laboratorium.</p>${tools(button('same','Piotr · ten sam klub','primary'),button('other','Inne konto lub brak praw'))}`,'day')
 if(id){
 if(!active(id))return page('Brak dostępu','Wybierz inną sprawę.','team')
 const [priority,title,desc,action]=types[type(id)]
 return page(title,`<b>${priority} · ${name(id)}</b><p>${desc}</p>
 ${button('open',action,'primary')}<section id="step" hidden><hr><p>${next[type(id)]}</p><label>Robocza notatka<textarea id="draft" maxlength="400"></textarea></label>
 <small>Tylko w tym widoku. Bez wysyłki i publikacji.</small>${button('done','Oznacz jako przejrzane')}</section>
 <hr><small>Sprawdź przerwanie pracy · symulacja</small>${tools(button('expire','Utrata sesji'),button('revoke','Cofnięcie zgody'),button('change','Zmiana trenera'))}`,'team')
 }
 return `<section class="team"><div class="row"><h1>Sprawy zespołu</h1><div id="lead"></div></div>
 <div class="tools"><label>Zespół<select id="size">${[50,100,500].map(n=>`<option>${n}</option>`).join('')}</select></label>
 <label>Sprawy<select id="filter"><option value="-1">Wszystkie</option>${types.map((t,i)=>`<option value="${i}">${t[1]}</option>`).join('')}</select></label>
 <label>Szukaj<input type="search" placeholder="Imię lub numer" id="search"></label>${button('clear','Wyczyść filtry')}</div>
 <div class="row"><b id="count" role="status"></b><small>Piotr · trener / BiegaMy</small></div>
 <div id="tickets"></div><div id="pages"></div></section>`
}
let route='',id=0
function render(){
 route=location.hash.slice(1)||'day'
 id=/^case-\d+$/.test(route)?Number(route.slice(5)):0
 const coach=route==='team'||!!id
 if(!coach&&locked){draft='';selected=0}
 if((id!==selected||!coach)&&!locked){draft='';selected=id}
 document.querySelectorAll('nav a').forEach(l=>{if(l.hash===(coach?'#team':route==='studio'?'#studio':'#day'))l.setAttribute('aria-current','page');else l.removeAttribute('aria-current')})
 el('view').innerHTML=coach?team(id):athlete(route)
 el('notice').textContent=''
 if(el('tickets')){
 el('size').value=s.size;el('filter').value=s.type;el('search').value=s.q
 el('size').onchange=el('filter').onchange=el('search').oninput=()=>{
 s.size=+el('size').value;s.type=+el('filter').value;s.q=el('search').value.slice(0,80);s.offset=s.scroll=0;list()}
 list()
 }
 const h=document.querySelector('h1');h.tabIndex=-1;h.focus({preventScroll:true})
 scrollTo(0,el('tickets')?s.scroll:0)
}
document.addEventListener('click',e=>{
 const k=e.target.closest('button')?.id
 if(!k)return
 const note=t=>el('notice').textContent=t
 if(['verify','share','request','mistake'].includes(k)){
 if(!navigator.onLine){el('result').textContent='Brak sieci. Nie wysłano. Spróbuj ponownie po odzyskaniu połączenia.';return}
 if(k==='request'){store('request',true);render();return}
 el('result').textContent={verify:'Nadal brak potwierdzenia z urządzenia.',share:'Symulacja · wybrano jeden bieg dla Toli.',mistake:'Symulacja · oczekujemy na weryfikację. Alarm pozostaje aktywny.'}[k]
 return
 }
 if(k==='clear'){s.type=-1;s.q='';s.scroll=s.offset=0;render()}
 if(['prev','next'].includes(k)){s.offset+=k==='next'?20:-20;s.scroll=0;render()}
 if(k==='open'){el('step').hidden=false;el('draft').focus()}
 if(k==='expire'){draft=el('draft').value;locked=true;store('locked',true);render()}
 if(k==='same'||k==='other'){
 if(k==='same'&&!navigator.onLine){note('Brak sieci. Nie można potwierdzić dostępu.');return}
 const restore=k==='same'&&selected&&active(selected)
 locked=k==='other';store('locked',locked)
 if(!restore){draft='';selected=0;location.hash='denied';render();return}
 location.hash='case-'+selected;render()
 if(draft){el('step').hidden=false;el('draft').value=draft;el('draft').focus();note('Przywrócono kopię do sprawdzenia. Porównaj z bieżącą wersją przed zapisem.')}
 }
 if(['revoke','change','done'].includes(k)){
 if(k!=='done'){s.blocked.push(id);s.q=''}else s.done.push(id)
 draft='';save();location.hash='team'
 }
})
history.scrollRestoration='manual'
function position(){if(el('tickets')&&location.hash==='#team'){s.scroll=scrollY;save()}}
window.addEventListener('scroll',position)
window.addEventListener('pagehide',position)
window.addEventListener('hashchange',render)
function network(){el('network').textContent=navigator.onLine?'':'Offline · widzisz symulację. Bez wysyłki i potwierdzeń.'}
for(const event of ['offline','online','pageshow'])window.addEventListener(event,network)
network();render()
