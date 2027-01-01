import {zapytaj} from '../../pytanie.mjs'
import * as plan from '/bez-internetu.mjs'
import * as glosTelefon from './glos-telefon.mjs'
import {sprawdz,zgodne,zweryfikuj,kolejnosc,ostrzezenieSzkicu} from './kontrakt.mjs'
import {zainstalowana,mozeInstalowac,zainstaluj} from '/pwa.mjs'

const meta=document.querySelector('meta[name="one-alpha"]')
const current={sha:meta.dataset.sha,version:meta.content,sequence:Number(meta.dataset.sequence),api:Number(meta.dataset.api),build:meta.dataset.build}
const panel=document.createElement('details')
panel.id='one-mobile'
panel.innerHTML=`<summary><span>BiegaMy · ${current.version}</span><b>Aktualizacje</b></summary>
<div><strong role="status"></strong><p id="a-data"></p><p id="a-wersje"></p><ul></ul>
<div id="a-postep" hidden><label>Sprawdzanie plików <span></span><progress></progress></label></div>
<div class="a-actions"><button type="button" class="glowny" hidden>Aktualizuj teraz</button>
<button type="button">Sprawdź teraz</button><button type="button">Później</button></div>
<button id="a-co" type="button" aria-expanded="false" hidden>Zobacz, co się zmieniło</button>
<button id="a-stop" type="button" hidden>Anuluj pobieranie</button><small id="a-czas"></small><p id="a-install"></p><button id="a-add" type="button" hidden>Zainstaluj BiegaMy</button>
<details><summary>Diagnostyka telefonu</summary><p id="a-info"></p></details></div>`
;(document.querySelector('body>aside[role=status]')??document.querySelector('header')).after(panel)
const el=s=>panel.querySelector(s)
const [apply,check,later]=panel.querySelectorAll('button')
const co=el('#a-co')
// Lista zmian czeka na pytanie. Najważniejsze są dwa pierwsze przyciski.
const zmiany=tak=>{el('ul').hidden=!tak;co.setAttribute('aria-expanded',String(tak));co.textContent=tak?'Ukryj listę zmian':'Zobacz, co się zmieniło'}
co.onclick=()=>zmiany(el('ul').hidden)
const info=s=>el('strong').textContent=s
const online=()=>navigator.onLine!==false
const stan=document.createElement('div')
stan.id='one-sync'
stan.setAttribute('role','status')
panel.after(stan)
// Numer wydania nie zabiera miejsca nad każdym ekranem. Pasek stoi na dole strony, a na górę wraca, gdy jest co zrobić.
const gora=document.createComment('one-mobile')
panel.before(gora)
function ustawPasek(){
  const wazny=Boolean(oferta||nieudana||wgrywam)
  if(wazny===(panel.previousSibling===gora))return
  panel.toggleAttribute('data-gora',wazny)
  if(wazny)gora.after(panel)
  else document.querySelector('main')?.after(panel)
}
const prace=new Set()
let oferta,sprawdzam=false,wgrywam=false,odlozona='',ryzyko='',glos
const opis=()=>{
  const wypisz=s=>s?'tak':'brak'
  el('#a-info').textContent='Wydanie '+current.build.slice(0,12)+' · API '+current.api+' · bezpieczny kontekst '+wypisz(isSecureContext)+' · service worker '+wypisz(navigator.serviceWorker?.controller)+' · tryb aplikacji '+wypisz(zainstalowana())+' · sieć '+(online()?'dostępna według systemu':'offline')+'.'
  el('#a-info').dataset.anulowanie=AbortSignal.any?'partia':'kolejka'
  if(current.sha)el('#a-info').textContent+=' Git '+current.sha+' · baza Director III · wydanie testowe.'
  el('#a-install').textContent=zainstalowana()?'BiegaMy działa jako aplikacja.':'Android · menu Chrome → Zainstaluj aplikację. iPhone · Safari → Udostępnij → Do ekranu początkowego.'
  el('#a-add').hidden=zainstalowana()||!mozeInstalowac()
}
el('#a-add').onclick=async()=>{await zainstaluj();opis()}
addEventListener('one-instalacja',opis)
navigator.serviceWorker?.addEventListener('controllerchange',opis)
addEventListener('wieslaw-stan',e=>{
  glos=/Słucham|Rozpoznaję|Odpowiadam|Przygotowuję|Sprawdzam dostęp/.test(e.detail?.stan)?e.target:null
})
addEventListener('one-alpha-praca',({detail:d})=>{
  if(!['zapis','trening','plan','glos','sync','notatka','import','ocr'].includes(d?.typ))return
  if(d.aktywna)prace.add(d.typ)
  else prace.delete(d.typ)
  if(d.typ==='sync')stan.textContent=d.aktywna?'Oczekiwanie na synchronizację. Nie zamykaj aplikacji.':ryzyko
})
addEventListener('one-alpha-wynik',({detail:kod})=>{
  const stany={401:'Wymagane ponowne logowanie. Sesja wygasła. Zaloguj się ponownie.',409:'Konflikt zmian. Dane się zmieniły. Porównaj stan przed ponowieniem.',426:'Wymagana zgodna wersja aplikacji. Otwórz aktualizacje.',400:'Zapis odrzucony. Sprawdź pola.',403:'Brak uprawnień. Zapis nie został wykonany.'}
  if(kod==='trwa'){stan.textContent='Wysyłanie. Wysyłam zmiany. Czekam na potwierdzenie.';return}
  if(kod==='sesja'){stan.textContent=ryzyko||'Sesja wygasła. Zaloguj się ponownie.';return}
  if(kod==='potwierdzono'){ryzyko='';stan.textContent='Zapis potwierdzony przez serwer.';return}
  ryzyko=stany[kod]||'Nieznany wynik zapisu. Nie znam wyniku operacji. Po połączeniu sprawdź stan przed ponowieniem.'
  stan.textContent=ryzyko
})
const stop=el('#a-stop')
// Powód ostatniej nieudanej próby zostaje na ekranie, dopóki człowiek nie spróbuje ponownie. Kontrola w tle dawniej zastępowała go samą ofertą.
let ponowienie,transfer,ostatnia=0,bladKontroli=false,nieudana=''
stop.onclick=()=>transfer?.abort()
// Wysyłany zapis i trwający odczyt kończą się same. Czekamy na nie do ośmiu sekund, zamiast odsyłać człowieka do pracy, której nie widzi.
const CHWILOWE=new Set(['synchronizacja','operacja','praca aplikacji'])
async function gotowe(signal){
  for(const koniec=performance.now()+8000;;){
    try{return bezpiecznie()}
    catch(e){
      if(!CHWILOWE.has(panel.dataset.blokada)||performance.now()>=koniec||signal.aborted)throw e
      info('Kończę bieżący zapis i odczyt…')
      await new Promise(ok=>setTimeout(ok,250))
    }
  }
}
function bezpiecznie(){
  delete panel.dataset.blokada
  if(!online())throw Error('Brak internetu. Wróć do kontroli po połączeniu.')
  const e=new Event('one-przed-aktualizacja',{cancelable:true})
  const powod=document.hidden?'ukryte okno':window.speechSynthesis?.speaking||glos?.isConnected?'głos':
    prace.size?[...prace].join(', '):document.querySelector('dialog[open]')?'otwarty formularz':
    document.querySelector('main[aria-busy=true],main[inert],main input[type=file]:valid:required')?'praca aplikacji':
    !dispatchEvent(e)?e.powod||'edycja':''
  if(powod){
    panel.dataset.blokada=powod
    throw Error('Dokończ pracę przed aktualizacją ('+powod+'). Potem ponów.')
  }
}
function komunikat(e){
  if(e.name==='QuotaExceededError')return 'Za mało miejsca. Zwolnij miejsce bez usuwania danych BiegaMy.'
  if(e.name==='TimeoutError')return 'Serwer nie odpowiada. Spróbuj za chwilę.'
  return e.name==='Error'?e.message:'Nie udało się połączyć. Sprawdź sieć i spróbuj ponownie.'
}
const pobierz=(url,partia)=>{
  const limit=AbortSignal.timeout(12000)
  const signal=partia?(AbortSignal.any?AbortSignal.any([partia,limit]):partia):limit
  // Adres pliku zawiera numer wydania, więc jego treść się nie zmienia. Sprawdzony plik zostaje w pamięci przeglądarki i nowa wersja nie pobiera go drugi raz.
  return fetch(url,{cache:url.startsWith('/alpha/v/')?'reload':'no-store',credentials:'same-origin',redirect:'error',signal})
}
async function wydanie(signal){
  const r=await pobierz('/alpha/release',signal)
  if(r.status===503)throw Error('Serwer wydań niedostępny (HTTP 503). Ponów ręcznie.')
  if(!r.ok||!r.headers.get('content-type')?.includes('application/json'))throw Error('Serwer wydań niedostępny. Spróbuj ponownie.')
  const m=sprawdz(await r.json(),current)
  if(m.sha)kolejnosc(m,localStorage)
  return m
}
function lista(m){
  el('ul').replaceChildren()
  for(const s of m.changes){
    const li=document.createElement('li')
    li.textContent=s
    el('ul').append(li)
  }
}
function blokuj(v){
  ustawPasek()
  apply.disabled=check.disabled=v
  later.disabled=wgrywam
}
function czas(ok){
  el('#a-data').textContent='Ostatnia kontrola · '+new Date().toLocaleString('pl-PL')+(ok?'':' · nieudana')
}
// Pracą jest pole o innej treści niż na początku. Puste pole rozmowy po wysłaniu pytania dawniej wstrzymywało aktualizację bez końca.
const POLA='main textarea,main input,main select,main [contenteditable=true]',poczatkowe=new WeakMap(),zmienione=new Set()
const tresc=f=>['checkbox','radio'].includes(f.type)?String(f.checked):f.value??f.textContent
document.addEventListener('focusin',e=>{if(e.target.matches?.(POLA)&&!poczatkowe.has(e.target))poczatkowe.set(e.target,tresc(e.target))})
document.addEventListener('input',e=>{if(e.target.matches(POLA)&&!e.target.matches('[type=search]'))zmienione.add(e.target)})
addEventListener('one-przed-aktualizacja',e=>{
  // Wybór pliku nie zawsze daje focusin/input (np. systemowy picker).
  if([...document.querySelectorAll('main input[type=file]')].some(f=>f.files?.length)){
    e.preventDefault()
    e.powod='import'
  }
  for(const f of zmienione)if(!f.isConnected)zmienione.delete(f)
  if([...zmienione].some(f=>tresc(f)!==poczatkowe.get(f)))e.preventDefault()
})
let cel=''
try{cel=sessionStorage.getItem('one-alpha-cel')||'';sessionStorage.removeItem('one-alpha-cel')}catch{}
async function kontrola(reczna=false){
  if(sprawdzam||wgrywam||document.hidden)return
  if(!reczna&&(!online()||powrotWydania.czeka()))return
  const wiek=performance.now()-ostatnia
  if(!reczna&&ostatnia&&wiek<(bladKontroli?30000:1500)){
    if(!bladKontroli&&!ponowienie)ponowienie=setTimeout(()=>{
      ponowienie=null
      if(performance.now()-ostatnia>=1450)kontrola()
    },1550-wiek)
    return
  }
  powrotWydania.anuluj()
  sprawdzam=true;blokuj(true);opis()
  if(reczna)nieudana=''
  if(!nieudana)info('Sprawdzam dostępność wydania…')
  try{
    const m=await wydanie()
    bladKontroli=false
    czas(true)
    oferta=m.build!==current.build?m:null
    apply.hidden=!oferta
    lista(m)
    zmiany(!oferta)
    co.hidden=!oferta
    later.hidden=!oferta
    // Przy ofercie ręczne sprawdzanie schodzi na dalszy plan, ale zostaje: tak wraca się po nieudanej próbie.
    check.toggleAttribute('data-cicho',!!oferta)
    el('#a-wersje').textContent=oferta?'Na urządzeniu '+current.version+' → '+m.version+' · API '+m.api+(m.sha?' · Git '+m.sha.slice(0,12):''):''
    if(oferta){
      const t=m.rollback?'Dostępny jest powrót do BiegaMy '+m.version+'.':'Dostępna jest nowa wersja BiegaMy.'
      apply.textContent=m.rollback?'Przywróć wersję':'Aktualizuj teraz'
      el('b').textContent='Nowa wersja '+m.version
      info([t,ostrzezenieSzkicu(m)].filter(Boolean).join(' ')+(zgodne(m,current.api)?'':' · Obecna wersja nie obsługuje API. Wstrzymaj zapisy.')+(nieudana?' · Ostatnia próba: '+nieudana:''))
      if(reczna||odlozona!==m.build)panel.open=true
    }else{
      el('b').textContent='Aktualizacje'
      info('Uruchomiono BiegaMy '+current.version+' · wersja aktualna.')
    }
    if(cel){panel.open=true;if(cel!==current.build)info('Wydanie zmieniło się podczas uruchamiania. Sprawdź wersję ponownie.');cel=''}
  }catch(e){
    bladKontroli=true
    oferta=null;el('#a-wersje').textContent='';apply.hidden=true;czas(false);el('ul').replaceChildren();co.hidden=later.hidden=true;check.removeAttribute('data-cicho')
    el('b').textContent='Kontrola nieudana'
    info(komunikat(e))
    if(reczna)nieudana=komunikat(e)
  }finally{ostatnia=performance.now();sprawdzam=false;blokuj(false)}
}
apply.onclick=async()=>{
  if(wgrywam||sprawdzam||!oferta)return
  const m=oferta
  const pasek=el('#a-postep'),licznik=el('#a-postep span'),postep=el('progress')
  let aktywny=true,nawigacja=false
  transfer=new AbortController()
  const {signal}=transfer
  wgrywam=true;blokuj(true)
  nieudana=''
  try{
    await gotowe(signal)
    const ostrzezenie=ostrzezenieSzkicu(m)
    if(ostrzezenie&&!await zapytaj(ostrzezenie+' Czy mimo to przywrócić starszą wersję?'))return
    const przed=ryzyko
    if(przed&&!await zapytaj(przed+' Czy po sprawdzeniu chcesz przeładować tę kartę?'))return
    info('Sprawdzam pliki wydania '+m.version+'…')
    stop.hidden=pasek.hidden=false
    postep.max=Object.keys(m.files).length
    postep.value=0
    licznik.textContent='0 / '+postep.max
    const pomiar=await zweryfikuj(m,pobierz,(n,ile,pobrane)=>{
      if(!aktywny)return
      postep.value=n
      licznik.textContent='Pobrano '+pobrane+' · zgodne '+n+' / '+ile
    },{signal})
    el('#a-czas').textContent='Pobieranie '+pomiar.pobieranieMs+' ms · suma SHA-256 '+pomiar.shaSumaMs+' ms'
    info('Pliki zgodne. Sprawdzam stronę i stan pracy…')
    // Nie zapisujemy dokumentu. Stary HTML, nawet przy poprawnych JS/CSS, blokuje przejście.
    const html=await pobierz(location.pathname==='/genesis'?'/genesis':'/',signal)
    const tekst=await html.text()
    if(!html.ok||m.sha&&!tekst.includes('data-sha="'+m.sha+'"')||!tekst.includes('data-build="'+m.build+'"')||!tekst.includes('/alpha/v/'+m.build+'/mobile.mjs'))
      throw Error('Nieaktualna strona startowa. Spróbuj ponownie.')
    const koniec=await wydanie(signal)
    if(signal.aborted)throw Error('Anulowano.')
    if(JSON.stringify(koniec)!==JSON.stringify(m))throw Error('Wydanie zmieniło się. Sprawdź ponownie.')
    await gotowe(signal)
    if(przed!==ryzyko)throw Error('Sprawdź wynik ostatniej operacji.')
    sessionStorage.setItem('one-alpha-cel',m.build)
    sessionStorage.setItem('one-alpha-czas',JSON.stringify({...pomiar,od:Date.now(),build:m.build}))
    el('#a-czas').dataset.transfer=JSON.stringify(pomiar)
    nawigacja=true
    stop.hidden=true
    info('Pliki zgodne. Uruchamiam wersję '+m.version+'…')
    setTimeout(()=>{
      wgrywam=false;blokuj(false);pasek.hidden=true
      info('Nawigacja nie została potwierdzona. Sprawdź wersję przed ponowieniem.')
    },15000)
    location.reload()
  }catch(e){nieudana=signal.aborted?'Anulowano. Zachowano otwartą wersję.':komunikat(e);info(nieudana)}
  finally{aktywny=false;stop.hidden=true;if(!nawigacja){pasek.hidden=true;wgrywam=false;blokuj(false)}}

}
check.onclick=()=>kontrola(true)
later.onclick=()=>{odlozona=oferta?.build;panel.open=false}
panel.addEventListener('toggle',opis)
try{
  const t=JSON.parse(sessionStorage.getItem('one-alpha-czas'))
  if(t?.build===current.build){
    t.nawigacjaMs??=Date.now()-t.od
    sessionStorage.setItem('one-alpha-czas',JSON.stringify(t))
    el('#a-czas').dataset.pomiar=JSON.stringify(t)
    el('#a-czas').textContent='Pliki '+t.pliki+' · pobieranie '+t.pobieranieMs+' ms · suma SHA-256 '+t.shaSumaMs+' ms · start '+t.nawigacjaMs+' ms'
  }
}catch{}
addEventListener('offline',()=>{opis();stan.textContent='Oczekiwanie na połączenie. Brak sieci. Brak automatycznej wysyłki. '+ryzyko})
// Otwarta i używana aplikacja też ma się dowiedzieć o wydaniu i o powrocie do poprzedniego. Raz na 20 sekund pyta tylko o numer, a cały wykaz
// pobiera dopiero, gdy numer jest inny niż ten, o którym już wie. Instalacja dalej wymaga kliknięcia.
setInterval(async()=>{
  if(document.hidden||!online()||sprawdzam||wgrywam)return
  try{
    const r=await pobierz('/alpha/numer')
    if(r.ok&&(await r.json()).build!==(oferta??current).build)kontrola()
  }catch{}
},20000)
// Kolejne krótkie powroty zasięgu łączymy w jedno odświeżenie.
// Natychmiastowe kontrole uprawnień i sesji w panelu pozostają niezależne.
function poUstabilizowaniuSieci(akcja){
  let timer
  function anuluj(){
    clearTimeout(timer)
    timer=undefined
  }
  addEventListener('offline',anuluj)
  addEventListener('pagehide',anuluj)
  addEventListener('online',()=>{
    anuluj()
    timer=setTimeout(()=>{
      timer=undefined
      if(online()&&!document.hidden)akcja()
    },2500)
  })
  return {anuluj,czeka:()=>timer!==undefined}
}
const powrotWydania=poUstabilizowaniuSieci(()=>kontrola())
addEventListener('online',()=>{
  bladKontroli=false
  stan.textContent=ryzyko||'Sieć wróciła. Sprawdź stan na serwerze.'
})
addEventListener('pageshow',e=>{if(e.persisted)kontrola()})
// Android bywa wznawiany bez pageshow. Po długiej przerwie w pracy zegara
// tylko sprawdzamy manifest. Instalacja nadal wymaga potwierdzenia.
let tlo=false,ostatniImpuls=Date.now()
setInterval(()=>{
  const teraz=Date.now(),przerwa=teraz-ostatniImpuls
  ostatniImpuls=teraz
  if(przerwa>45000&&!document.hidden)kontrola()
},15000)
document.addEventListener('freeze',()=>{tlo=true})
addEventListener('blur',()=>{tlo=true})
addEventListener('focus',()=>{if(tlo){tlo=false;kontrola()}})
document.addEventListener('resume',()=>kontrola())
document.addEventListener('visibilitychange',()=>{if(!document.hidden)kontrola()})
window.visualViewport?.addEventListener('resize',()=>{
  const f=document.activeElement
  if(f?.matches('input,textarea,[contenteditable=true]')&&f.getBoundingClientRect().bottom>visualViewport.height+visualViewport.offsetTop)
    f.scrollIntoView({block:'center'})
})
kontrola()

// Jedna jawna preferencja urządzenia. Bez identyfikatora osoby i bez danych treningu.
const motyw=document.getElementById('ds-jasny')
if(motyw&&current.sha){
  const klucz='one-alpha-wyglad'
  try{
    const zapis=localStorage.getItem(klucz)
    if(zapis){motyw.checked=zapis==='jasny';sessionStorage.setItem('one.design.motyw',zapis)}
  }catch{}
  motyw.addEventListener('change',()=>{
    try{localStorage.setItem(klucz,motyw.checked?'jasny':'ciemny')}
    catch{stan.textContent='Wygląd zmieniono tylko na teraz. Brak miejsca lub dostępu do pamięci.'}
  })
}

// Korzystaj z jednego kontraktu montowania także w widoku Astry II.
// Zainstalowane okno Director na tym komputerze nadal korzysta z lokalnego STT.
const desktopDirector=location.hostname==='127.0.0.1'&&self===top&&document.documentElement.hasAttribute('data-director')
if(!globalThis.BM_GLOS_LOKALNY&&!desktopDirector&&(location.hostname!=='127.0.0.1'||matchMedia('(pointer: coarse)').matches||matchMedia('(display-mode: standalone)').matches))
  // Dyktowanie na telefonie tylko pod adresem, który podpisała brama tego domu (zywe/brama.mjs). Moduł sam jeszcze raz porównuje go z adresem okna.
  globalThis.BM_GLOS_LOKALNY=document.documentElement.dataset.glosOrigin?glosTelefon.zatwierdzonyTelefon(document.documentElement.dataset.glosOrigin):glosTelefon

if(document.querySelector('meta[name=one-plan-alpha]')?.content==='tak'){
  const blok=document.createElement('details')
  blok.id='one-plan'
  blok.innerHTML='<summary>Plan bez internetu</summary><div></div><p role="status"></p><section hidden></section>'
  blok.hidden=true
  // Ustawienie, a nie wiadomość: stoi na dole ekranu Ja i nie zabiera miejsca nad każdym innym.
  document.querySelector('main')?.after(blok)
  const [naglowek,opcje,komunikat,kopia]=blok.children
  let sesja=null,numer=0,trwa=false,widok=null
  // Nie przechowuj danych treningowych ani numerów wersji po zamknięciu sesji.
  let ostatniaKopia=null
  const ostrzezenie=document.createElement('p')
  ostrzezenie.setAttribute('role','alert')
  ostrzezenie.hidden=true
  komunikat.after(ostrzezenie)
  function zapomnijWersje(){
    ostatniaKopia=null
    ostrzezenie.hidden=true
    ostrzezenie.replaceChildren()
  }
  function zamknij(){
    numer++
    widok=null
    kopia.hidden=true
    kopia.replaceChildren()
    komunikat.textContent=''
    opcje.replaceChildren()
  }
  const powrotPlanu=poUstabilizowaniuSieci(()=>void pobierz())
  function koniec(){
    powrotPlanu.anuluj()
    zamknij()
    sesja=null
    zapomnijWersje()
    blok.hidden=true
  }
  function pokaz(){
    zamknij()
    if(!sesja)return
    const w=plan.aktualna()
    if(w&&(w.konto!==sesja.k.konto||w.org!==sesja.k.org))return koniec()
    if(w?.id!==ostatniaKopia?.id)zapomnijWersje()
    blok.hidden=false
    naglowek.textContent='Plan bez internetu'+(w?' · '+new Date(w.zapisano).toLocaleString('pl-PL',{timeZone:'Europe/Warsaw',dateStyle:'short',timeStyle:'short'}):'')
    if(plan.wspolne()){
      komunikat.textContent='Wspólne urządzenie. Kopia planu jest wyłączona.'
      return
    }
    if(!navigator.locks||!crypto.subtle||!navigator.serviceWorker){
      komunikat.textContent='Ta przeglądarka nie obsługuje chronionego planu.'
      return
    }
    if(w){
      opcje.innerHTML='<p>Kopia z ostatniej synchronizacji może być nieaktualna.</p><button type="button">Odśwież plan</button> <button type="button">Zobacz kopię</button> <button type="button">Wyłącz i usuń plan</button>'
      const [odswiez,podglad,usun]=opcje.querySelectorAll('button')
      odswiez.onclick=()=>void pobierz()
      podglad.onclick=()=>{
        kopia.hidden=false
        widok=plan.widokKopii(kopia,pokaz)
      }
      usun.onclick=async()=>{
        numer++
        const ok=await plan.usunPlan()
        pokaz()
        if(!ok)komunikat.textContent='Nie potwierdzono usunięcia kopii. Ponów próbę.'
      }
      return
    }
    opcje.innerHTML='<p>Zgadzam się na automatyczny zapis zaszyfrowanego planu na tym prywatnym urządzeniu na 14 dni od odświeżenia.</p><p>Tylko rodzaj, pora dnia, dystans, czas i odcinki. Wylogowanie i nowe logowanie usuwają kopię. Do otwarcia bez sieci ustaw osobne hasło, co najmniej 12 znaków. Nie używaj hasła konta.</p>'
    const haslo=plan.poleHasla(opcje,'Nowe hasło do planu')
    const tak=document.createElement('button')
    tak.type='button'
    tak.textContent='Zgadzam się i włączam'
    tak.onclick=()=>{
      if(haslo.value.trim().length<12){komunikat.textContent='Użyj co najmniej 12 znaków.';return}
      void pobierz(haslo.value)
      haslo.value=''
    }
    opcje.append(tak)
  }
  async function pobierz(haslo){
    powrotPlanu.anuluj()
    if(!sesja||trwa||plan.wspolne()||!haslo&&!plan.aktualna())return
    if(!online()){komunikat.textContent='Bez sieci. Nie odświeżono planu.';return}
    const start=numer,{k,api}=sesja
    trwa=true
    komunikat.textContent='Pobieram plan…'
    try{
      const nowa=haslo?await plan.zgoda(k,haslo):null
      let wersja
      const ok=await plan.synchronizuj(k,api,nowa,{wazne:()=>start===numer,potwierdzono:v=>{wersja=v}})
      if(start!==numer)return
      if(!ok)throw Error()
      pokaz()
      const id=plan.aktualna()?.id
      if(!id)return
      if(ostatniaKopia?.id===id&&ostatniaKopia.wersja!==wersja){
        ostrzezenie.textContent='Zmieniła się wersja planu. Porównaj dzisiejszy trening z nową kopią. W wyniku wpisz to, co udało się wykonać. '
        const zamknij=document.createElement('button')
        zamknij.type='button'
        zamknij.textContent='Rozumiem'
        zamknij.onclick=()=>{ostrzezenie.hidden=true}
        ostrzezenie.append(zamknij)
        ostrzezenie.hidden=false
        blok.open=true
      }
      ostatniaKopia={id,wersja}
      komunikat.textContent=navigator.serviceWorker.controller?'Zapisano plan na tym urządzeniu.':'Kopia zapisana. Sprawdź ponowne otwarcie po instalacji strony offline.'
    }catch(e){
      if(start!==numer)return
      if(['401','403'].includes(e.message)){plan.usunPlan();koniec();return}
      komunikat.textContent='Nie potwierdzono odświeżenia. Sprawdź połączenie, wersję i wolne miejsce.'
    }finally{trwa=false}
  }
  plan.przyPolaczeniu((k,api)=>{
    sesja={k,api}
    pokaz()
    return pobierz()
  })
  addEventListener('one-przed-aktualizacja',e=>{
    if(trwa||blok.querySelector('input')?.value){e.preventDefault();e.powod='plan'}
  })
  for(const typ of ['one-wyjscie','one-wygasla'])addEventListener(typ,()=>{plan.usunPlan();koniec()})
  addEventListener('one-tryb-planu',pokaz)
  addEventListener('one-alpha-wynik',e=>{
    if(['401','sesja'].includes(e.detail)&&sesja){
      if(plan.wlaczony(sesja.k.konto))plan.usunPlan()
      koniec()
    }
  })
  addEventListener('storage',e=>{if(!e.key||e.key==='one-plan-bez-internetu')pokaz()})
  addEventListener('pagehide',koniec)
  addEventListener('offline',()=>{if(sesja&&plan.aktualna()){blok.open=true;komunikat.textContent='Bez sieci. Możesz otworzyć ostatnią kopię.'}})
  const powrot=()=>{if(!document.hidden&&!powrotPlanu.czeka())void pobierz()}
  document.addEventListener('resume',powrot)
  document.addEventListener('visibilitychange',()=>document.hidden?widok?.zablokuj():powrot())
  setInterval(()=>{widok?.sprawdz();if(sesja&&opcje.querySelector('button')&&!opcje.querySelector('input')&&!plan.aktualna())pokaz()},1000)
}
