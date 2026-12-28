import * as glosTelefon from './glos-telefon.mjs'
import {sprawdz,zgodne,zweryfikuj,kolejnosc} from './kontrakt.mjs'
import {zainstalowana,mozeInstalowac,zainstaluj} from '/pwa.mjs'

const meta=document.querySelector('meta[name="one-alpha"]')
const current={sha:meta.dataset.sha,version:meta.content,sequence:Number(meta.dataset.sequence),api:Number(meta.dataset.api),build:meta.dataset.build}
const panel=document.createElement('details')
panel.id='one-mobile'
panel.innerHTML=`<summary><span>BiegaMy · ${current.version}</span><b>Aktualizacje</b></summary>
<div><strong role="status"></strong><p id="a-data"></p><p id="a-wersje"></p><ul></ul>
<div id="a-postep" hidden><label>Sprawdzanie plików <span></span><progress></progress></label></div>
<div class="a-actions"><button type="button" class="glowny" hidden>Aktualizuj</button>
<button type="button">Sprawdź teraz</button><button type="button">Później</button></div>
<p id="a-install"></p><button id="a-add" type="button" hidden>Zainstaluj BiegaMy</button>
<details><summary>Diagnostyka telefonu</summary><p id="a-info"></p></details></div>`
;(document.querySelector('body>aside[role=status]')??document.querySelector('header')).after(panel)
const el=s=>panel.querySelector(s)
const [apply,check,later]=panel.querySelectorAll('button')
const info=s=>el('strong').textContent=s
const online=()=>navigator.onLine!==false
const stan=document.createElement('div')
stan.id='one-sync'
stan.setAttribute('role','status')
panel.after(stan)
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
  if(!['zapis','trening','plan','glos','sync','notatka'].includes(d?.typ))return
  if(d.aktywna)prace.add(d.typ)
  else prace.delete(d.typ)
  if(d.typ==='sync')stan.textContent=d.aktywna?'Oczekiwanie na synchronizację. Nie zamykaj aplikacji.':ryzyko
})
addEventListener('one-alpha-wynik',({detail:kod})=>{
  const stany={401:'Sesja wygasła. Zaloguj się ponownie.',409:'Dane się zmieniły. Porównaj stan przed ponowieniem.',426:'Wymagana zgodna wersja aplikacji. Otwórz aktualizacje.',400:'Zapis odrzucony. Sprawdź pola.',403:'Brak uprawnień. Zapis nie został wykonany.'}
  if(kod==='trwa'){stan.textContent='Wysyłam zmiany. Czekam na potwierdzenie.';return}
  if(kod==='potwierdzono'){stan.textContent=ryzyko||'Zapis potwierdzony przez serwer.';return}
  ryzyko=stany[kod]||'Nie znam wyniku operacji. Po połączeniu sprawdź stan przed ponowieniem.'
  stan.textContent=ryzyko
})
function bezpiecznie(){
  if(!online())throw Error('Brak internetu. Wróć do kontroli po połączeniu.')
  if(document.hidden||window.speechSynthesis?.speaking||glos?.isConnected||prace.size||document.querySelector('dialog[open],main[aria-busy=true],main[inert],main input[type=file]:valid:required')||
    !dispatchEvent(new Event('one-przed-aktualizacja',{cancelable:true})))
    throw Error('Dokończ edycję, trening, rozmowę i synchronizację. Potem ponów aktualizację.')
}
function komunikat(e){
  if(e.name==='QuotaExceededError')return 'Za mało miejsca. Zwolnij miejsce bez usuwania danych BiegaMy.'
  if(e.name==='TimeoutError')return 'Serwer nie odpowiada. Spróbuj za chwilę.'
  return e.name==='Error'?e.message:'Nie udało się połączyć. Sprawdź sieć i spróbuj ponownie.'
}
const pobierz=(url,partia)=>{
  const limit=AbortSignal.timeout(12000)
  const signal=partia&&AbortSignal.any?AbortSignal.any([partia,limit]):limit
  return fetch(url,{cache:'no-store',credentials:'same-origin',redirect:'error',signal})
}
async function wydanie(){
  const r=await pobierz('/alpha/release')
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
  apply.disabled=check.disabled=v
  later.disabled=wgrywam
}
function czas(ok){
  el('#a-data').textContent='Ostatnia kontrola · '+new Date().toLocaleString('pl-PL')+(ok?'':' · nieudana')
}
let pole
document.addEventListener('input',e=>{
  if(e.target.matches('main textarea,main input,main select,main [contenteditable=true]'))pole=e.target
})
addEventListener('one-przed-aktualizacja',e=>{if(pole?.isConnected)e.preventDefault()})
let cel=''
try{cel=sessionStorage.getItem('one-alpha-cel')||'';sessionStorage.removeItem('one-alpha-cel')}catch{}
async function kontrola(reczna=false){
  if(sprawdzam||wgrywam||document.hidden)return
  sprawdzam=true;blokuj(true);opis()
  try{
    const m=await wydanie()
    czas(true)
    oferta=m.build!==current.build?m:null
    apply.hidden=!oferta
    lista(m)
    el('#a-wersje').textContent=oferta?'Na urządzeniu '+current.version+' → '+m.version+' · API '+m.api+(m.sha?' · Git '+m.sha.slice(0,12):''):''
    if(oferta){
      const t=(m.rollback?'Dostępny powrót do BiegaMy ':'Dostępna aktualizacja BiegaMy ')+m.version
      apply.textContent=m.rollback?'Przywróć wersję':'Aktualizuj'
      el('b').textContent='Nowa wersja '+m.version
      info(t+(zgodne(m,current.api)?'':' · Obecna wersja nie obsługuje API. Wstrzymaj zapisy.'))
      if(reczna||odlozona!==m.build)panel.open=true
    }else{
      el('b').textContent='Aktualizacje'
      info('Uruchomiono BiegaMy '+current.version+' · wersja aktualna.')
    }
    if(cel){panel.open=true;if(cel!==current.build)info('Wydanie zmieniło się podczas uruchamiania. Sprawdź wersję ponownie.');cel=''}
  }catch(e){
    oferta=null;el('#a-wersje').textContent='';apply.hidden=true;czas(false);el('ul').replaceChildren()
    el('b').textContent='Kontrola nieudana'
    info(komunikat(e))
  }finally{sprawdzam=false;blokuj(false)}
}
apply.onclick=async()=>{
  if(wgrywam||sprawdzam||!oferta)return
  const m=oferta
  const pasek=el('#a-postep'),licznik=el('#a-postep span'),postep=el('progress')
  let aktywny=true
  wgrywam=true;blokuj(true)
  try{
    bezpiecznie()
    const przed=ryzyko
    if(przed&&!confirm(przed+' Czy po sprawdzeniu chcesz przeładować tę kartę?'))return
    info('Sprawdzam pliki wydania '+m.version+'…')
    pasek.hidden=false
    postep.max=Object.keys(m.files).length
    postep.value=0
    licznik.textContent='0 / '+postep.max
    await zweryfikuj(m,pobierz,(n,ile)=>{
      if(!aktywny)return
      postep.value=n
      licznik.textContent=n+' / '+ile
    })
    info('Pliki zgodne. Sprawdzam stronę i stan pracy…')
    // Nie zapisujemy dokumentu. Stary HTML, nawet przy poprawnych JS/CSS, blokuje przejście.
    const html=await pobierz(location.pathname==='/genesis'?'/genesis':'/')
    const tekst=await html.text()
    if(!html.ok||m.sha&&!tekst.includes('data-sha="'+m.sha+'"')||!tekst.includes('data-build="'+m.build+'"')||!tekst.includes('/alpha/v/'+m.build+'/mobile.mjs'))
      throw Error('Nieaktualna strona startowa. Spróbuj ponownie.')
    const koniec=await wydanie()
    if(JSON.stringify(koniec)!==JSON.stringify(m))throw Error('Wydanie zmieniło się. Sprawdź ponownie.')
    bezpiecznie()
    if(przed!==ryzyko)throw Error('Sprawdź wynik ostatniej operacji.')
    sessionStorage.setItem('one-alpha-cel',m.build)
    location.reload()
  }catch(e){info(komunikat(e))}
  finally{aktywny=false;pasek.hidden=true;wgrywam=false;blokuj(false)}
}
check.onclick=()=>kontrola(true)
later.onclick=()=>{odlozona=oferta?.build;panel.open=false}
panel.addEventListener('toggle',opis)
addEventListener('offline',()=>{opis();stan.textContent='Brak sieci. Brak automatycznej wysyłki. '+ryzyko})
addEventListener('online',()=>{stan.textContent=ryzyko||'Sieć wróciła. Sprawdź stan na serwerze.';kontrola()})
addEventListener('pageshow',e=>{if(e.persisted)kontrola()})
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
  globalThis.BM_GLOS_LOKALNY=glosTelefon
