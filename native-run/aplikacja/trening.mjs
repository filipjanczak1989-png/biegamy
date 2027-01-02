// Ekran treningu na prawdziwym pomiarze. Układ i styl: NR-03 (native-run/ekran). Dane: wyłącznie most-1.
// Ekran niczego nie liczy i niczego nie pamięta o treningu. Można go zamknąć w dowolnej chwili, a po powrocie pyta usługę o stan.
import {TRENINGI} from './plany.mjs'
const $=s=>document.querySelector(s),main=$('main'),dialog=$('dialog')
const wyslij=(typ,x={})=>{try{return JSON.parse(globalThis.NativeRun.wyslij(JSON.stringify({v:1,typ,...x})))}catch{return {v:1,ok:false,powod:'brak-mostu'}}}
const e=t=>String(t??'').replace(/[&<>"']/g,z=>'&#'+z.charCodeAt(0)+';')
const dwie=n=>String(n).padStart(2,'0')
const zegar=ms=>{if(ms==null)return '—';const s=Math.floor(ms/1000);return s>=3600?Math.floor(s/3600)+':'+dwie(Math.floor(s%3600/60))+':'+dwie(s%60):Math.floor(s/60)+':'+dwie(s%60)}
const tempo=s=>s==null?'—':zegar(Math.round(s)*1000)
const liczba=(x,m=2)=>x==null?'—':x.toLocaleString('pl-PL',{minimumFractionDigits:m,maximumFractionDigits:m})
const km=m=>m==null?'—':liczba(Math.floor(m/10)/100)
const dystans=m=>m>=1000?liczba(m/1000,m%1000?1:0)+' km':Math.round(m)+' m'
const razem=s=>s.metryZmierzone+s.metrySzacowane
const ODCINEK={rozgrzewka:'Rozgrzewka',praca:'Szybko',przerwa:'Przerwa',bieg:'Bieg',schlodzenie:'Schłodzenie'}
const ile=o=>o.metry!==undefined?dystans(o.metry):zegar(o.sekundy*1000)
const POWOD={'brak-polaczenia':'Najpierw połącz telefon z BiegaMy. Kod jest w BiegaMy: Moje konto, Telefon.','jest-przerwana':'Najpierw zdecyduj, co z przerwanym treningiem.','trwa-inny':'Trening już trwa.','ekran-niewidoczny':'Otwórz aplikację na ekranie i spróbuj ponownie.','brak-miejsca':'W telefonie brakuje miejsca na zapis. Zwolnij trochę pamięci.','nowsza-wersja':'Ten zapis pochodzi z nowszej wersji aplikacji. Zaktualizuj ją, żeby go otworzyć.','brak-klucza':'Telefon nie oddał klucza do zaszyfrowanego zapisu. Uruchom telefon ponownie i spróbuj jeszcze raz. Jeśli to nie pomoże, przywróć treningi z kopii.','pliki-zajete':'Trwa zapisywanie albo wczytywanie pliku. Poczekaj chwilę.','nie-ma-czego':'Nie ma jeszcze żadnego treningu do skopiowania.','niezakonczony':'Najpierw zakończ ten trening.','brak-mostu':'Ten ekran działa w aplikacji na telefonie.'}
const BLAD={'brak-zapisu':'Telefon nie przyjął zapisu, na przykład z braku miejsca. Pomiar stanął, a to, co zapisane, czeka poniżej.','brak-klucza':'Telefon nie oddał klucza do zaszyfrowanego zapisu, więc pomiar stanął. To, co zapisane, zostaje w telefonie.','pomiar-zatrzymany':'Pomiar zatrzymał się przez błąd. To, co zapisane, jest bezpieczne.','system-odmowil':'System nie pozwolił zacząć pomiaru. Otwórz aplikację na ekranie i spróbuj ponownie.'}
// Droga do BiegaMy. Stan podaje kolejka w telefonie (Wysylka.kt), ekran tylko mówi, co z niego wynika.
const WYSYLKA={oczekuje:{'':'Wysyłam do BiegaMy…','brak-polaczenia-z-one':'Czeka na internet. Wyjdzie sam, gdy wróci połączenie.','one-zajete':'BiegaMy chwilowo nie odpowiada. Wyślę sam trochę później.','dziwna-odpowiedz':'BiegaMy odpowiedziało niezrozumiale. Spróbuję jeszcze raz.','polacz-ponownie':'BiegaMy nie zna już tego telefonu. Połącz go jeszcze raz.','brak-roli':'Konto w BiegaMy nie przyjmuje teraz biegów.','starsze-one':'BiegaMy na serwerze jest starsze niż ta aplikacja. Bieg poczeka na aktualizację.'},
  potwierdzony:{'':'Bieg jest w BiegaMy.',duplikat:'Ten bieg był już w BiegaMy, więc nie liczy się drugi raz.'},
  decyzja:{'czeka-w-one':'W BiegaMy jest podobny bieg z tej pory. Zdecyduj tam, który zostaje.','inne-konto':'Ten bieg był wysyłany na inne konto. Nie przenoszę go.','nowe-liczby':'Nowsza wersja policzyła ten bieg inaczej. Wyślij go jeszcze raz, jeśli liczby się zgadzają.','zla-data':'Data biegu jest z przyszłości. Sprawdź zegar telefonu.','odrzucony':'BiegaMy nie przyjęło tego biegu. Oryginał jest w telefonie.','inna-tresc':'W BiegaMy jest już inny zapis tego biegu.','brak-zapisu':'Nie mogę odczytać zapisu tego biegu.'},
  wycofanie:{'':'Odwołuję wysłany bieg.'},wycofany:{'':'Ten bieg został usunięty w BiegaMy.'}}
const PONOW=['nowe-liczby','odrzucony','zla-data']
const wysylka=()=>wyslij('wysylka').wysylka??{polaczenie:null,sesje:{}}
const GLOS={gotowy:'polski głos gotowy','przygotowuje':'sprawdzam głos','brak-polskiego-glosu':'brak polskiego głosu w telefonie','sluchawki-odlaczone':'cicho po odłączeniu słuchawek'}
const IKONY={pauza:'M8 5v14M16 5v14',start:'M6 4v16l13-8Z',okrazenie:'M5 21V4h14l-3 5 3 5H5',klodka:'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3M12 14v3',glos:'M3 16v-5a9 9 0 0 1 18 0v5M3 13h4v8H3ZM17 13h4v8h-4Z',slonce:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0'}
const ikona=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(k==='pauza'?4:2)+'" stroke-linejoin="round" stroke-linecap="round"><path d="'+IKONY[k]+'"/></svg>'
const b=(a,t,cls='',atr='')=>'<button type="button" data-a="'+e(a)+'" class="'+cls+'" '+atr+'>'+t+'</button>'
const pole=(n,tag='span',cls='')=>'<'+tag+' data-p="'+n+'" class="'+cls+'"></'+tag+'>'
const para=(a,x,c,y)=>'<div class="pair"><div><div class="num" data-p="'+a+'"></div>'+x+'</div><div><div class="num" data-p="'+c+'"></div>'+y+'</div></div>'
const pamiec={czytaj:(k,x)=>{try{return localStorage.getItem('biegamy.'+k)??x}catch{return x}},pisz:(k,x)=>{try{localStorage.setItem('biegamy.'+k,x)}catch{}}}

let wybor=Math.min(TRENINGI.length-1,Math.max(0,+pamiec.czytaj('trening','0')||0)),karta=0,blokada=false,otwarty=null,historia=false,sesja=null,klucz='',ostatniStan=null
const motyw=m=>{document.body.className=m;pamiec.pisz('motyw',m)}
motyw({day:'day',sun:'sun'}[pamiec.czytaj('motyw','')]??'')

// Szkielet widoku powstaje od nowa tylko przy zmianie widoku. Inaczej dotknięcie w chwili odświeżenia by przepadło. Liczby wpisujemy w pola.
function szkielet(k,html){
  if(k===klucz)return false
  const widok=k.split('|')[0]!==klucz.split('|')[0]
  klucz=k
  const aktywny=document.activeElement?.dataset?.a
  main.innerHTML='<header><div class="logo">Biega<em>My</em></div>'+(blokada?'<small>Ekran zablokowany</small>':b('motyw',ikona('slonce'),'','aria-label="Wygląd"'))+'</header>'+html()
  const cel=!widok&&aktywny&&main.querySelector('[data-a="'+aktywny+'"]')
  if(cel)cel.focus({preventScroll:true})
  else{const h=main.querySelector('h1');if(h){h.tabIndex=-1;h.focus({preventScroll:true})};if(widok)scrollTo(0,0)}
  return true
}
function wpisz(pola){for(const [n,t] of Object.entries(pola))for(const x of main.querySelectorAll('[data-p="'+n+'"]')){const nowy=String(t??'');if(x.textContent!==nowy)x.textContent=nowy;const pusty=x.tagName!=='DIV'&&!nowy;if(x.hidden!==pusty)x.hidden=pusty}}
const oglos=t=>{$('[role=status]').textContent=t}
function okno(tytul,html,zamknij='Wróć'){
  dialog.innerHTML='<h2 id="tytul" tabindex="-1">'+tytul+'</h2>'+html+b('zamknij',zamknij,'link')
  if(!dialog.open)dialog.showModal()
  dialog.querySelector('h2').focus()
}
const zamknijOkno=()=>{if(dialog.open)dialog.close();dialog.replaceChildren()}
const wynikPolecenia=r=>{if(!r.ok)okno('Nie udało się',"<p>"+e(POWOD[r.powod]??'Telefon nie wykonał polecenia. Sprawdź stan treningu przed ponowną próbą.')+'</p>');return r.ok}

// Po odłączeniu słuchawek głos milczy, choć jest włączony. Jedno dotknięcie ma go wtedy przywrócić, a nie wyłączyć.
const glosDziala=g=>!!g?.wlaczony&&g.stan!=='sluchawki-odlaczone'
const glosNapis=g=>!g?.wlaczony?'Głos wyłączony':g.stan==='sluchawki-odlaczone'?'Włącz głos':g.stan==='brak-polskiego-glosu'?'Brak głosu':'Głos włączony'
function widokStart(r){
  const t=TRENINGI[wybor],glos=r.glos??{}
  szkielet('start|'+wybor+'|'+!!glos.wlaczony+'|'+(r.blad??''),()=>
    (r.blad?'<p class="notice uwaga">'+e(BLAD[r.blad]??'Pomiar się nie uruchomił. Sprawdź dostęp do lokalizacji.')+'</p>':'')+
    '<section class="hero"><span class="kicker">Pomiar na telefonie</span><h1>'+e(t.skrot)+'</h1>'+e(t.opis)+'</section>'+
    '<div class="grid">'+TRENINGI.map((x,i)=>b('trening'+i,e(x.skrot),'','aria-pressed="'+(i===wybor)+'"')).join('')+'</div>'+
    (t.plan?b('plan','Zobacz odcinki ›','link'):'')+
    '<label class="row between"><b>Wiesław prowadzi głosem</b><input type="checkbox" id="glos" '+(glos.wlaczony?'checked':'')+'></label>'+
    '<small>'+pole('glos')+'</small><small>Zapis w telefonie, bez internetu.</small>'+
    '<footer>'+b('start',ikona('start')+'Zacznij trening','cta')+b('historia','Zapisane treningi','link full')+'</footer>')
  wpisz({glos:glos.wlaczony?(glos.stan?'Głos: '+GLOS[glos.stan]+'.':'Głos włączony. Sprawdzi się przy starcie.'):'Trening będzie bez głosu.'})
}
// Długość kreski na pasku odcinków: czytelny stosunek, nie dokładna skala.
const waga=o=>{const m=o.metry??o.sekundy*3;return m<300?1:m<600?2:m<1000?3:m<2000?5:8}
// Trzy różne rzeczy: pomiar stoi, telefon ma wyłączoną lokalizację, odbiornik szuka satelitów. Pierwszą poznajemy po ciszy w dzienniku, bo takt zapisuje się co sekundę także bez GPS.
const CISZA=6000
function sygnal(s,z){
  if(z?.ciszaMs>CISZA)return 'Pomiar nie odpowiada od '+Math.round(z.ciszaMs/1000)+' s. To, co zapisane, jest bezpieczne. Zakończ trening, a jeśli to nie pomoże, zamknij aplikację i otwórz ją ponownie.'
  if(s.stan==='pauza')return ''
  if(s.sygnal==='brak')return (s.metryZmierzone?'Bez sygnału GPS. Czas biegnie, tempa i nowych metrów teraz nie ma.':'Szukam GPS. Czas już biegnie.')+(z?.lokalizacja===false?' Lokalizacja w telefonie jest wyłączona, włącz ją.':'')
  return s.sygnal==='slaby'?'Słaby sygnał GPS. Te odczyty nie wchodzą do dystansu.':''
}
const CEL={szybciej:'Szybciej niż w planie. Zwolnij trochę.',wolniej:'Wolniej niż w planie.','w-zakresie':'W zakresie. Tak trzymaj.'}
function widokTrwa(r){
  const s=r.stan,x=s.szczegoly,o=x.odcinek,pauza=s.stan==='pauza',lista=karta===2?s.kilometry.length+'.'+s.odcinki.length+'.'+s.okrazenia.length:''
  const rodzaj=r.opis?.rodzaj??'',plan=r.opis?.plan
  szkielet(['trwa',s.stan,karta,blokada,o?.nr??(x.planWykonany?'koniec':''),lista,glosNapis(r.glos),!!s.przerwy.length].join('|'),()=>
    '<section class="stage"><div class="row"><h1>'+(pauza?'Pauza':o?e(ODCINEK[o.rodzaj]):x.planWykonany?'Plan zrobiony':e(rodzaj||'Trening'))+'</h1>'+(blokada||pauza?'':b('blokuj',ikona('klodka')+' Blokuj','link'))+'</div>'+
      (plan?'<div class="track" aria-hidden="true">'+plan.odcinki.map((c,i)=>'<i class="d'+waga(c)+' '+(o?i<o.nr-1?'done':i===o.nr-1?'current':'':'done')+'"></i>').join('')+'</div>':'')+
      (o?'<div><strong>'+pole('zostalo')+'</strong></div><div class="sub">Odcinek '+o.nr+' z '+o.ile+(o.nastepny?'. Dalej: '+e(ODCINEK[o.nastepny.rodzaj].toLowerCase())+', '+ile(o.nastepny):'. Ostatni')+'</div>':x.planWykonany?'<div class="sub">Pomiar trwa, dopóki go nie zakończysz.</div>':'')+
      '<p class="notice" data-p="sygnal"></p>'+(s.przerwy.length?'<p class="sub">Przerwa w pomiarze: '+zegar(s.przerwy.reduce((n,p)=>n+p.ms,0))+'. Nie wchodzi do czasu ani tempa.</p>':'')+'</section>'+
    '<section class="readout">'+[
      '<div class="center"><div class="kicker">Tempo · min/km</div><div class="big" data-p="tempo"></div><strong class="accent">'+pole('cel')+'</strong><div class="sub">'+pole('zakres')+'</div></div>'+para('dystans','Dystans · km','czas','Czas aktywny'),
      para('srednie','Średnie · min/km','ruchu','W ruchu · min/km')+para('postoje','Postoje','caly','Od startu')+'<div class="sub">'+pole('jakosc')+'</div>',
      '<div class="przewijaj">'+tabele(s)+'</div>'][karta]+'</section>'+
    '<footer>'+(blokada?b('odblokuj','Odblokuj','cta'):'<nav aria-label="Widok treningu">'+['Tempo','Dane','Odcinki'].map((t,i)=>b('karta'+i,t,'','aria-pressed="'+(i===karta)+'"')).join('')+'</nav><div class="dock">'+
      (pauza?b('wznow',ikona('start')+'Wznów','cta')+b('zakoncz','Zakończ'):b('pauza',ikona('pauza')+'Pauza','cta')+b('okrazenie',ikona('okrazenie')+'Okrążenie'))+b('glos',ikona('glos')+glosNapis(r.glos),'','aria-pressed="'+glosDziala(r.glos)+'"')+'</div>'+
      (pauza?'':b('zakoncz','Zakończ trening','link full')))+'</footer>')
  const j=x.jakosc
  wpisz({zostalo:o?'Zostało '+(o.zostaloM!=null?(o.zostaloM>=1000?liczba(o.zostaloM/1000,1)+' km':Math.ceil(o.zostaloM/10)*10+' m'):zegar(Math.ceil((o.zostaloMs??0)/1000)*1000)):'',
    sygnal:sygnal(s,r.zdrowie),tempo:s.tempoChwilowe==null?'--:--':tempo(s.tempoChwilowe),cel:o?.wobecCelu?CEL[o.wobecCelu]:'',zakres:o?.cel?'Cel '+tempo(o.cel[0])+'–'+tempo(o.cel[1]):'',
    dystans:km(razem(s)),czas:zegar(s.czasAktywnyMs),srednie:tempo(s.tempoSrednie),ruchu:tempo(x.tempo.wRuchu),postoje:zegar(x.czas.postojeMs),caly:zegar(s.czasCalkowityMs),
    jakosc:'Odczyty GPS: '+j.przyjete+(j.slabe?', słabe: '+j.slabe:'')+(s.metrySzacowane>0?'. Oszacowane bez sygnału: '+km(s.metrySzacowane)+' km, może być więcej.':'.')})
}
const tabela=(glowa,wiersze)=>'<table><thead><tr>'+glowa.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+wiersze.map(w=>'<tr>'+w.map(x=>'<td>'+e(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
function tabele(s){
  const naKm=o=>o.metry>=20?tempo(o.czasAktywnyMs/o.metry):'—'
  return (s.odcinki.length?tabela(['Odcinek','km','Czas','min/km'],s.odcinki.map(o=>[ODCINEK[o.rodzaj],liczba(o.metry/1000),zegar(o.czasAktywnyMs),naKm(o)])):'')+
    (s.kilometry.length?tabela(['Kilometr','Czas','W ruchu'],s.kilometry.map(k=>[k.nr+(k.szacowany?' (bez sygnału)':''),zegar(k.czasAktywnyMs),zegar(k.czasRuchuMs)])):'')+
    (s.okrazenia.length?tabela(['Okrążenie','km','Czas','min/km'],s.okrazenia.map(o=>[o.nr,liczba(o.metry/1000),zegar(o.czasAktywnyMs),naKm(o)])):'')||'<p class="puste">Tu pojawią się kilometry, odcinki i okrążenia.</p>'
}
function widokPrzerwany(r){
  szkielet('przerwany|'+r.przerwana+'|'+(r.blad??''),()=>'<section class="stage"><h1>Trening został przerwany</h1><p>'+e(BLAD[r.blad]??'Telefon zamknął aplikację w trakcie pomiaru. Zapisana część jest bezpieczna i czeka na Twoją decyzję.')+'</p></section>'+
    '<section class="readout">'+para('dystans','Zapisane · km','czas','Czas aktywny')+'<p class="sub">Czas przerwy i droga w tym czasie nie wejdą do wyniku.</p></section>'+
    '<footer class="dwa">'+b('wznowPrzerwana',ikona('start')+'Wznów trening','cta')+b('zakonczPrzerwana','Zakończ i zapisz')+b('usun','Usuń')+'</footer>')
  if(otwarty?.sesja!==r.przerwana)otwarty={sesja:r.przerwana,t:wyslij('trening',{sesja:r.przerwana}).trening}
  const s=otwarty.t?.stan;if(s)wpisz({dystans:km(razem(s)),czas:zegar(s.czasAktywnyMs)})
}
const data=utc=>utc?new Date(utc).toLocaleString('pl-PL',{weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}):''
const OCENA={'pełna':'Dobra. Dystans pochodzi z ciągłego pomiaru.','ograniczona':'Ograniczona. Część dystansu jest mniej pewna: słabszy sygnał, luka, przerwa albo pływanie odbiornika w czasie postoju.','słaba':'Słaba. Ponad piąta część treningu jest bez pewnego pomiaru.','brak':'Brak pomiaru dystansu.'}
function widokWynik(){
  const t=otwarty.t,s=t?.stan,x=s?.szczegoly,p=t?.proba??{},d=wysylka(),w=d.sesje[otwarty.sesja],opis=w?WYSYLKA[w.stan]?.[w.powod??'']??'Sprawdzam wysyłkę.':'',mozna=!!d.polaczenie&&(!w||w.stan==='decyzja'&&PONOW.includes(w.powod))
  szkielet('wynik|'+otwarty.sesja+'|'+!!d.polaczenie+'|'+mozna+'|'+(w?.stan==='potwierdzony'),()=>{
    if(t?.zapis==='brak-klucza')return '<section class="stage"><h1>Zapis bez klucza</h1><p>'+POWOD['brak-klucza']+'</p></section><footer class="dwa">'+b('gotowe','Gotowe','cta')+b('przywroc','Przywróć z kopii')+'</footer>'
    if(!t||!s||t.zapis!=='zakonczona')return '<section class="stage"><h1>'+(t?.zapis==='nowsza-wersja'?'Zapis z nowszej wersji':'Uszkodzony zapis')+'</h1><p>'+(t?.zapis==='nowsza-wersja'?POWOD['nowsza-wersja']:'Plik tego treningu ma błąd. Odczytałem '+(s?km(razem(s))+' km i '+zegar(s.czasAktywnyMs):'0 km')+' sprzed uszkodzenia. Pliku nie zmieniam.')+'</p></section><footer class="dwa">'+b('gotowe','Gotowe','cta')+(t?.zapis==='nowsza-wersja'?'':b('usun','Usuń'))+'</footer>'
    return '<section class="stage"><h1>'+e(t.rodzaj)+'</h1><p class="sub">'+e(data(t.utc))+'</p></section>'+para('dystans','Dystans · km','czas','Czas aktywny')+para('srednie','Średnie · min/km','ruchu','W ruchu · min/km')+
      (s.metrySzacowane>0?'<p class="notice">W tym '+km(s.metrySzacowane)+' km oszacowane po prostej, bez sygnału. Droga mogła być dłuższa.</p>':'')+
      (s.przerwy.length?'<p class="notice">Przerwy w działaniu pomiaru: '+s.przerwy.length+', razem '+zegar(p.przerwaMs)+'. Nie wchodzą do wyniku.</p>':'')+
      tabele(s)+'<p class="sub">Postoje '+zegar(x.czas.postojeMs)+', od startu do końca '+zegar(s.czasCalkowityMs)+'.</p><p class="sub">Jakość pomiaru: '+OCENA[x.jakosc.ocena]+'</p>'+
      '<details><summary>Karta próby terenowej</summary><p class="sub">Same liczniki, bez trasy i daty.</p>'+tabela(['Co','Wartość'],[
        ['Pierwszy odczyt GPS po starcie',p.pierwszyOdczytMs==null?'brak':liczba(p.pierwszyOdczytMs/1000,1)+' s'],['Najdłuższa luka GPS',p.lukaGpsMs==null?'brak':liczba(p.lukaGpsMs/1000,1)+' s'],['Najdłuższa cisza dziennika',liczba((p.ciszaDziennikaMs??0)/1000,1)+' s'],
        ['Odczyty GPS',p.odczytow],['Odczyty słabe i skoki',x.jakosc.slabe+' i '+x.jakosc.skoki],['Przerwy procesu',p.przerw],['Metry zmierzone',liczba(s.metryZmierzone,0)],['Metry oszacowane',liczba(s.metrySzacowane,0)],
        ['Czas od startu, ms',s.czasCalkowityMs],['Bateria na starcie i na końcu',(p.bateriaStart??'?')+' % i '+(p.bateriaKoniec??'?')+' %'],['Zdania zlecone i wypowiedziane',(p.komunikatow??0)+' i '+(p.wypowiedzianych??0)]])+'</details>'+
      '<p class="notice" data-p="wysylka"></p>'+
      '<footer class="dwa">'+(mozna?b('wyslij','Wyślij do BiegaMy','cta')+b('gotowe','Gotowe'):w?.stan==='potwierdzony'?b('otworzOne','Otwórz BiegaMy','cta')+b('gotowe','Gotowe'):b('gotowe','Gotowe','cta')+(d.polaczenie?'':b('polacz','Połącz z BiegaMy')))+b('podsumowanie','Zapisz do pliku')+b('historia','Wszystkie treningi')+b('usun','Usuń trening')+'</footer>'
  })
  if(s)wpisz({wysylka:opis,dystans:km(razem(s)),czas:zegar(s.czasAktywnyMs),srednie:tempo(s.tempoSrednie),ruchu:tempo(x?.tempo.wRuchu)})
}
function widokHistoria(){
  const d=wysylka()
  szkielet('historia|'+(d.polaczenie?.adres??''),()=>{
    const a=wyslij('oAplikacji').aplikacja,l=(wyslij('sesje').sesje??[]),STAN={'brak-klucza':'zapis bez klucza',uszkodzona:'uszkodzony zapis','nowsza-wersja':'zapis z nowszej wersji',przerwana:'przerwany'}
    return '<section class="stage"><h1>Zapisane treningi</h1></section>'+(l.length?'<ul class="lista">'+l.map(o=>'<li>'+b('otworz:'+o.sesja,'<span>'+e(o.rodzaj??'Trening')+'<small>'+e(STAN[o.stan]??data(o.utc))+'</small></span><span>'+km((o.metryZmierzone??0)+(o.metrySzacowane??0))+' km<small>'+zegar(o.czasAktywnyMs)+'</small></span>')+'</li>').join('')+'</ul>':'<p class="puste">Nie ma jeszcze żadnego treningu.</p>')+
      '<section class="stage"><h2>Kopia treningów</h2><p class="sub">Treningi są tylko w tym telefonie. Kopia z hasłem chroni je przed zgubieniem telefonu i odinstalowaniem aplikacji.</p></section>'+
      '<div class="pair">'+(l.length?b('kopia','Zapisz kopię'):'')+b('przywroc','Przywróć z kopii')+'</div>'+
      '<section class="stage"><h2>BiegaMy</h2><p class="sub">'+(d.polaczenie?'Połączone: '+e(d.polaczenie.nazwa)+', '+e(d.polaczenie.adres.replace('https://',''))+'. Wysyłasz każdy bieg sam, po treningu.':'Po połączeniu wyślesz bieg do swojego dziennika jednym przyciskiem. Kod jest w BiegaMy: Moje konto, Telefon.')+'</p></section><div class="pair">'+(d.polaczenie?b('otworzOne','Otwórz BiegaMy')+b('rozlacz','Odłącz'):b('polacz','Połącz z BiegaMy'))+'</div>'+
      (a?'<details><summary>O aplikacji</summary>'+tabela(['Co','Wartość'],[['Wersja',a.wersja+' ('+a.kod+')'],['Podpis',(a.podpis??'brak').slice(0,16).replace(/(.{4})(?=.)/g,'$1 ')],['Telefon',a.telefon],['Android',a.android]])+'</details>':'')+
      '<footer>'+b('gotowe','Wróć do startu','cta')+'</footer>'
  })
}
function pokaz(){
  const r=wyslij('stan')
  if(!r.ok){szkielet('brak|'+r.powod,()=>'<section class="stage"><h1>Brak połączenia z pomiarem</h1><p>'+e(POWOD[r.powod]??'Nie udało się odczytać stanu treningu. Sprawdź połączenie z pomiarem.')+'</p></section>');return}
  if(r.stan){sesja=r.stan.sesja;otwarty=null;historia=false;ostatniStan=r.stan.stan;widokTrwa(r);return}
  // Trening właśnie się skończył: pokazujemy jego wynik policzony z zapisanego dziennika.
  if(sesja){const s=sesja;sesja=null;blokada=false;karta=0;if(s!==r.przerwana){zamknijOkno();otwarty={sesja:s,t:wyslij('trening',{sesja:s}).trening}}}
  if(historia)widokHistoria()
  else if(otwarty&&otwarty.sesja!==r.przerwana)widokWynik()
  else if(r.przerwana)widokPrzerwany(r)
  else widokStart(r)
}
const PYTANIE_USUN='<p>Zniknie zapis razem z trasą. Tego nie da się cofnąć. Bieg, który jest już w BiegaMy, tam zostanie.</p>'
const CZYNNOSCI={
  start:()=>{const t=TRENINGI[wybor];wynikPolecenia(wyslij('start',{rodzaj:t.nazwa,plan:t.plan}))},
  plan:()=>{const t=TRENINGI[wybor];okno(e(t.skrot),tabela(['Odcinek','Ile','Tempo'],t.plan.odcinki.map(o=>[ODCINEK[o.rodzaj],ile(o),o.tempo?tempo(o.tempo[0])+'–'+tempo(o.tempo[1]):'dowolne'])))},
  pauza:()=>wynikPolecenia(wyslij('pauza'))&&oglos('Pauza'),wznow:()=>wynikPolecenia(wyslij('wznow'))&&oglos('Pomiar trwa'),okrazenie:()=>wynikPolecenia(wyslij('okrazenie'))&&oglos('Okrążenie zapisane'),
  glos:()=>wynikPolecenia(wyslij('glos',{wlaczony:!glosDziala(wyslij('stan').glos)})),
  zakoncz:()=>okno('Zakończyć trening?','<p>Wynik zostanie zapisany w tym telefonie.</p>'+b('takZakoncz','Tak, zakończ trening','cta'),'Wróć do treningu'),takZakoncz:()=>wynikPolecenia(wyslij('zakoncz')),
  blokuj:()=>{blokada=true},odblokuj:()=>okno('Odblokować ekran?',b('takOdblokuj','Tak, odblokuj','cta'),'Zostaw blokadę'),takOdblokuj:()=>{blokada=false},
  wznowPrzerwana:()=>wynikPolecenia(wyslij('wznowPrzerwana',{sesja:otwarty.sesja})),
  zakonczPrzerwana:()=>{const s=otwarty.sesja;if(wynikPolecenia(wyslij('zakonczPrzerwana',{sesja:s})))otwarty={sesja:s,t:wyslij('trening',{sesja:s}).trening}},
  usun:()=>okno('Usunąć ten trening?',PYTANIE_USUN+b('takUsun','Tak, usuń','danger'),'Zostaw'),takUsun:()=>{if(wynikPolecenia(wyslij('wycofaj',{sesja:otwarty.sesja}))){otwarty=null;klucz=''}},
  kopia:()=>wynikPolecenia(wyslij('kopia')),przywroc:()=>{if(wynikPolecenia(wyslij('przywroc')))klucz=''},podsumowanie:()=>wynikPolecenia(wyslij('podsumowanie',{sesja:otwarty.sesja})),
  polacz:()=>wynikPolecenia(wyslij('polacz')),rozlacz:()=>wynikPolecenia(wyslij('rozlacz')),otworzOne:()=>wynikPolecenia(wyslij('otworzOne')),wyslij:()=>wynikPolecenia(wyslij('wyslij',{sesja:otwarty.sesja})),
  gotowe:()=>{otwarty=null;historia=false},historia:()=>{otwarty=null;historia=true;klucz=''},
  motyw:()=>okno('Wygląd',b('styl','Ciemny')+b('stylday','Jasny')+b('stylsun','Słońce, wysoki kontrast')),styl:()=>motyw(''),stylday:()=>motyw('day'),stylsun:()=>motyw('sun'),
}
document.addEventListener('click',z=>{
  const a=z.target.closest('button')?.dataset.a
  if(!a)return
  zamknijOkno()
  if(a.startsWith('trening')){wybor=+a.slice(7);pamiec.pisz('trening',wybor)}
  else if(a.startsWith('karta'))karta=+a.slice(5)
  else if(a.startsWith('otworz:')){const s=a.slice(7);otwarty={sesja:s,t:wyslij('trening',{sesja:s}).trening};historia=false}
  else CZYNNOSCI[a]?.()
  pokaz()
})
document.addEventListener('change',z=>{if(z.target.id==='glos'){wynikPolecenia(wyslij('glos',{wlaczony:z.target.checked}));pokaz();$('#glos')?.focus()}})
// Po powrocie z okna plików lista mogła się zmienić.
const odswiez=()=>{if(document.visibilityState!=='visible')return;if(historia)klucz='';pokaz()}
document.addEventListener('visibilitychange',odswiez)
pokaz()
setInterval(()=>{if(document.visibilityState==='visible')pokaz()},1000)
