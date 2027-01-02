import {zapytaj} from './pytanie.mjs'
import {polskie} from './glos.mjs'
import {wymowa} from './wymowa.mjs'

const pl={langs:['pl-PL'],processLocally:true}
// Samo istnienie plików SODA nie oznacza rejestracji języka w tym profilu.
export function dopuszczony({origin,secure,top},zatwierdzonyOrigin){
  if(!secure||!top)return false
  try{
    const u=new URL(origin)
    return u.origin===origin&&(['http:','https:'].includes(u.protocol)&&['127.0.0.1','localhost'].includes(u.hostname)||
      u.protocol==='https:'&&origin===zatwierdzonyOrigin)
  }catch{return false}
}
const statusy={
  'vosk-model':'Lokalny Vosk nie jest gotowy. Sprawdź model PL i połączenie z Centrum.',
  'no-api':'Brak interfejsu rozpoznawania mowy. Użyj tekstu lub sprawdź aktualną wersję Chrome.',
  'no-local':'Brak potwierdzonego trybu lokalnego. Rozpoznawanie sieciowe wyłączone.',
  'no-check':'Przeglądarka nie sprawdza pakietu lokalnego. Zaktualizuj Chrome.',
  unavailable:'Ten silnik nie obsługuje lokalnego pl-PL. Użyj tekstu.',
  downloadable:'Pakiet PL wymaga instalacji lub ponownej rejestracji w tym profilu Chrome. Otwórz ustawienia głosu.',
  downloading:'Chrome pobiera pakiet PL. Po zakończeniu sprawdź go ponownie.',
  available:'Pakiet PL gotowy. Mikrofon wymaga osobnej zgody.',
  'no-input':'Brak dostępu do interfejsu mikrofonu. Sprawdź HTTPS i obsługę urządzenia.',
  'mic-policy':'Witryna blokuje mikrofon. Sprawdź uprawnienia serwera i okna.',
  'stt-policy':'Witryna blokuje mowę lokalną. Sprawdź politykę on-device-speech-recognition.',
  origin:'Dyktowanie wymaga prywatnego komputera lub zatwierdzonego adresu HTTPS.',
  denied:'Zablokowany mikrofon. Zezwól tej witrynie na mikrofon w przeglądarce i systemie.',
  NotAllowedError:'Odmowa dostępu. Sprawdź uprawnienia witryny i systemu.',
  NotFoundError:'Brak mikrofonu. Podłącz urządzenie i odśwież listę.',
  NotReadableError:'Mikrofon zajęty lub niedostępny. Zamknij inne aplikacje audio.',
  OverconstrainedError:'Wybrane wejście zniknęło. Wybierz dostępny mikrofon.',
  SecurityError:'Polityka przeglądarki blokuje operację. Sprawdź uprawnienia witryny.',
  InvalidStateError:'Okno lub silnik nie są gotowe. Wróć do aktywnej karty i ponów.',
  NotSupportedError:'Ta wersja silnika nie obsługuje wymaganego trybu. Zaktualizuj przeglądarkę.',
  AbortError:'Przerwano operację. Sprawdź, czy okno jest aktywne.',
  TimeoutError:'Silnik nie odpowiedział na czas. Ponów sprawdzenie pakietu.',
  NetworkError:'Usługa pakietu nie odpowiada. Sprawdź stan instalacji w tym profilu.',
  'install-failed':'Chrome nie potwierdził instalacji. Sprawdź wolne miejsce i profil, a następnie ponów.',
  unknown:'Nie udało się ustalić stanu mowy. Sprawdź pakiet i ustawienia witryny.'
}
export const przyczynaPL=k=>Object.hasOwn(statusy,k)?statusy[k]:Object.hasOwn(przyczyny,k)?przyczyny[k]:statusy.unknown
function kodBledu(e){return Object.hasOwn(statusy,e?.name)?e.name:'unknown'}
export async function diagnozaPL(S){
  const wynik=kod=>({kod,opis:przyczynaPL(kod)})
  if(!S)return wynik('no-api')
  let timer
  try{
    if(!S.prototype||!('processLocally' in S.prototype))return wynik('no-local')
    if(typeof S.available!=='function')return wynik('no-check')
    const v=await Promise.race([S.available(pl),new Promise(resolve=>{timer=setTimeout(()=>resolve('TimeoutError'),7000)})])
    return wynik(['downloadable','downloading','available','unavailable','TimeoutError'].includes(v)?v:'unknown')
  }catch(e){return wynik(kodBledu(e))}finally{clearTimeout(timer)}
}
export async function lokalnie(S){
  const {kod}=await diagnozaPL(S)
  return ['downloadable','downloading','available'].includes(kod)?kod:'unavailable'
}
const strony=new Map(Object.entries({
 'otwórz mój plan':'Plan i wykonanie','pokaż dzisiejszy trening':'Mój dzień',
 'pokaż ostatni trening':'Historia','otwórz analizę':'Forma i analiza',
 'pokaż kalendarz':'Kalendarz','pokaż rekordy':'Forma i analiza',
 'otwórz world':'World','pokaż miasto dobra':'Miasto Dobra',
 'pokaż moje odznaki':'Odznaki','wróć do centrum dnia':'Mój dzień'
}))
export function polecenie(t){
  const k=t.toLocaleLowerCase('pl').replace(/[.,!?]/g,'').trim().replace(/^(?:wiesiek|wiesiu|wiesław) +/,'')
  if(strony.has(k))return {strona:strony.get(k)}
  if(/^(?:stop|poczekaj|dobra wystarczy|dobra na dzisiaj wystarczy|kończymy rozmowę|wyłącz głos|wyłącz komentarze)$/.test(k))return 'stop'
  if(/^(powtórz( ostatni komunikat)?|jeszcze raz)$/.test(k))return 'powtorz'
  if(/^(mów )?(trochę )?wolniej$/.test(k))return 'wolniej'
  if(/^(mów )?(trochę )?szybciej$/.test(k))return 'szybciej'
  if(/^(krócej|bez szczegółów)$/.test(k))return 'krotko'
  if(/^(tak|ok|okej|zatwierdź|potwierdzam|zapisz|zgadzam się)$/.test(k))return 'recznie'
  return null
}

let pomiar
function etap(kod){
 if(pomiar&&!(kod in pomiar))pomiar[kod]=Math.round(performance.now()-pomiar.czas)
}
export function stanProby(){return pomiar?{...pomiar}:null}
const przyczyny={
 'local-engine':'Lokalny Vosk nie nadąża lub nie odpowiada. Sprawdź model i połączenie z Centrum.',
 'not-allowed':'Chrome odmówił rozpoznawania po otwarciu mikrofonu. Sprawdź dostęp tej karty do mowy lokalnej.',
 'service-not-allowed':'Chrome zablokował usługę rozpoznawania na urządzeniu. Sprawdź pakiet polski.',
 'audio-capture':'Rozpoznawanie nie odebrało dźwięku. Sprawdź wybrane wejście.',
 'language-not-supported':'Brak obsługi polskiego. Sprawdź pakiet lokalny.',
 'no-speech':'Nie wykryto wypowiedzi. Sprawdź wyciszenie i spróbuj ponownie.',
 'network':'Błąd lokalnej usługi mowy. Spróbuj ponownie lub wpisz pytanie.',
 'aborted':'Chrome przerwał rozpoznawanie. Wróć do rozmowy i ponów próbę.'
}
// Cisza po sygnale i fragmencie tylko prosi o wynik końcowy.
// Nie zatwierdza tekstu częściowego i nie traktuje uśpienia jako ciszy.
export function poCiszy(){
  let ostatnia,od,glosne=0,tekst=false,koniec=false
  return (teraz,rms)=>{
    if(koniec)return false
    if(rms==='tekst'){tekst=true;od=undefined;return false}
    if(!Number.isFinite(rms)||teraz<ostatnia||teraz-ostatnia>350)od=undefined
    ostatnia=teraz
    if(!Number.isFinite(rms))return false
    if(rms>0.008){glosne++;od=undefined;return false}
    if(!tekst||glosne<3)return false
    od??=teraz
    koniec=teraz-od>=1800
    return koniec
  }
}
export function panelMowy({el,pisz,pole,wyslij,rozmowa,idz,doWorld,kompakt,konfiguracja={}}){
  const syn=window.speechSynthesis
  const kandydaci=[window.SpeechRecognition,window.webkitSpeechRecognition].filter(Boolean)
  const chrome=kandydaci.find(c=>c.available&&c.prototype&&'processLocally' in c.prototype)??kandydaci[0]
  const prywatny=dopuszczony({origin:location.origin,secure:isSecureContext,top:self===top})
  const dozwolone=prywatny||dopuszczony({origin:location.origin,secure:isSecureContext,top:self===top},konfiguracja.zatwierdzonyOrigin)
  const polityka=document.permissionsPolicy??document.featurePolicy
  const blokuje=k=>polityka?.features?.().includes(k)&&!polityka.allowsFeature(k)
  const vosk=prywatny?konfiguracja.vosk:null
  let S=chrome,rewizja=0,odmowa=false
  const przeszkoda=()=>!dozwolone?'origin':!navigator.mediaDevices?.getUserMedia?'no-input':
    polityka?.allowsFeature?.('microphone')===false?'mic-policy':S===chrome&&blokuje('on-device-speech-recognition')?'stt-policy':''
  const problem=()=>przeszkoda()||(odmowa?'denied':pakiet!=='available'?pakiet:'')
  const p=el(pisz,'section','','wi-audio')
  if(kompakt)kompakt.opcje.append(p)
  else pisz.prepend(p)
  const pasek=el(p,'div'),ust=el(p,'details'),akcje=el(p,'div'),opis=el(p,'output')
  opis.setAttribute('role','status')
  const kontrola=new AbortController(),opcje={signal:kontrola.signal}
  function guzik(root,label,f){
    const b=el(root,'button',label)
    b.type='button';b.onclick=f
    return b
  }
  el(ust,'summary','⚙ Ustawienia głosu')
  const panel=el(ust,'div')
  const wejscie=el(el(panel,'label','Mikrofon '),'select')
  el(wejscie,'option','Domyślny systemowy').value=''
  const wejscia=guzik(panel,'Odśwież listę mikrofonów',async()=>{
    try{
      const lista=await navigator.mediaDevices.enumerateDevices()
      if(!widac()||mik||sesja)return
      const id=wejscie.value
      wejscie.length=1
      for(const d of lista)if(d.kind==='audioinput'&&d.deviceId&&d.deviceId!=='default')
        el(wejscie,'option',d.label||'Wejście '+wejscie.length).value=d.deviceId
      if(id&&[...wejscie.options].some(o=>o.value===id))wejscie.value=id
      else if(id)stan(przyczynaPL('OverconstrainedError'))
      if(wejscie.length===1)stan('Tylko wejście domyślne. Pełna lista może wymagać zgody na mikrofon.')
    }catch(e){stan(przyczynaPL(kodBledu(e)))}
  })
  wejscie.onchange=()=>stop()
  if(vosk){
    const silnik=el(el(panel,'label','Silnik na tym komputerze '),'select')
    el(silnik,'option','Chrome bez internetu').value='chrome'
    el(silnik,'option','Vosk lokalny w Centrum').value='vosk'
    el(panel,'small','Vosk jest próbny. Może błędnie rozpoznawać liczby. Korzystaj z dyktowania i sprawdzaj tekst.')
    silnik.onchange=()=>{stop();S=silnik.value==='vosk'?vosk:chrome;void sprawdzStan()}
  }
  const dostep=el(panel,'output'),synteza=el(panel,'output')
  const wybor=el(el(panel,'label','Polski głos lokalny'),'select')
  function suwak(label,min,max,value){
    const l=el(panel,'label',label+' '),v=el(l,'span'),i=el(l,'input')
    Object.assign(i,{type:'range',min,max,step:0.05,value})
    i.oninput=()=>{v.textContent=Number(i.value).toLocaleString('pl')}
    i.oninput()
    return i
  }
  const tempo=suwak('Tempo',0.65,1.35,0.95),ton=suwak('Wysokość',0.7,1.3,1),vol=suwak('Głośność',0.05,1,0.85)
  const auto=el(el(panel,'label',kompakt?'Czytaj odpowiedzi na pytania głosowe ':'Czytaj nowe odpowiedzi '),'input')
  auto.type='checkbox'
  auto.checked=!!kompakt
  let sesja=false,wypowiedz=false,oczekuje=false,wznow,swobodna
  const diagnostyka=el(panel,'output')
  const raport=()=>{
    if(!pomiar){diagnostyka.textContent='';return}
    diagnostyka.textContent=Object.entries(pomiar).filter(([k])=>k!=='czas').map(([k,v])=>k+' '+(typeof v==='number'?v+' ms':v)).join(' · ')
  }
  let nr=0,mik,stt,utrata,limit,domkniecie,aktywny,ostatnia='',tryb=0,pakiet='unknown',krotko=false
  let kontekst,klatka,zajety=false
  const miernik=el(kompakt?.miejsce??p,'meter')
  miernik.setAttribute('aria-label','Poziom mikrofonu')
  miernik.hidden=true
  function poziom(stream,probka){
    if(!kompakt||!window.AudioContext)return
    try{
      kontekst=new AudioContext()
      const analizator=kontekst.createAnalyser()
      kontekst.createMediaStreamSource(stream).connect(analizator)
      const probki=new Float32Array(analizator.fftSize)
      const czytaj=()=>{
        if(mik!==stream)return
        miernik.hidden=kontekst.state!=='running'
        analizator.getFloatTimeDomainData(probki)
        miernik.value=Math.sqrt(probki.reduce((s,v)=>s+v*v,0)/probki.length)
        if(miernik.value>0.008)etap('sygnal')
        if(!miernik.hidden)probka(miernik.value)
        if(mik!==stream)return
        klatka=requestAnimationFrame(czytaj)
      }
      czytaj()
    }catch{miernik.hidden=true}
  }
  const widac=()=>p.isConnected&&!document.hidden&&!kontrola.signal.aborted
  function emitujFaze(faza,kod=''){
    const silnik=vosk&&S===vosk?'vosk':!S?'brak':S===window.SpeechRecognition?'standard':'webkit'
    const detail={wersja:1,faza,kod,pakiet,silnik,mikrofon:!!mik,syntezaPL:!!glos(),tryb:sesja?'rozmowa':'dyktowanie'}
    p.dispatchEvent(new CustomEvent('one-glos',{bubbles:true,detail}))
  }
  function stan(t,typ,kod){
    if(typ)emitujFaze(typ,kod)
    const praca=!!(aktywny||mik||oczekuje||sesja||t.startsWith('Sprawdzam dostęp'))
    wejscie.disabled=wejscia.disabled=praca
    if(kompakt)window.dispatchEvent(new CustomEvent('one-alpha-praca',{detail:{typ:'glos',aktywna:praca}}))
    if(kompakt){
      const b=kompakt.mikrofon
      zajety=praca
      b.disabled=!zajety&&!!problem()
      b.dataset.stop=String(zajety)
      b.title=zajety?(sesja?'Zakończ rozmowę swobodną':aktywny?'Przerwij odczyt':oczekuje?'Anuluj odczyt':'Anuluj dyktowanie'):b.disabled?przyczynaPL(problem()):'Dyktuj do pola tekstowego'
      b.setAttribute('aria-label',b.title)
      const info=t.split(' · ')[0]
      kompakt.ustawStan(zajety?(aktywny?(t.startsWith('Przygotowuję')?'Przygotowuję głos · przerwij ■':'Czytam · przerwij ■'):oczekuje?'Przetwarzam · przerwij ■':mik?'Słucham · anuluj ■':info):
        info==='Zastanawiam się'?'Przetwarzam…':/^(Gotowy|Wstrzymano|Odpowiedź gotowa)/.test(t)?(b.disabled?przyczynaPL(problem()):''):info)
      if(t.startsWith('Sprawdzam dostęp'))kompakt.ustawStan('Pytam o dostęp…')
    }
    if(swobodna){
      swobodna.textContent=sesja?'Zakończ rozmowę swobodną':'Rozpocznij rozmowę swobodną'
      swobodna.disabled=!sesja&&((vosk&&S===vosk)||!glos()||!auto.checked||zajety||mow.disabled)
    }
    raport()
    opis.textContent=t
    p.dataset.faza=t.split(' ')[0]
    p.dispatchEvent(new CustomEvent('wieslaw-stan',{bubbles:true,detail:{stan:t,ms:performance.now()}}))
  }
  function zachowajFragment(t,kod='TimeoutError'){
    const tekst=kompakt&&mik&&pole.readOnly&&widac()?pole.value:''
    stop(t,false,'blad',kod)
    if(tekst){pole.value=tekst;pole.focus()}
  }
  function zwolnij(){
    clearTimeout(limit);clearTimeout(domkniecie)
    if(klatka)cancelAnimationFrame(klatka)
    miernik.hidden=true
    kontekst?.close().catch(()=>{})
    kontekst=null
    if(kompakt&&pole.readOnly){pole.readOnly=false;pole.value=''}
    const r=stt;stt=null
    if(r)try{r.abort()}catch{}
    if(mik)etap('zwolniono')
    mik?.getTracks().forEach(x=>x.stop());mik=null
  }
  function stop(t='Wstrzymano · mikrofon wyłączony',kontynuuj=false,typ='stop',kod=''){
    clearTimeout(wznow)
    oczekuje=false
    if(!kontynuuj){sesja=false;wypowiedz=false}
    nr++
    clearTimeout(utrata);zwolnij()
    if(aktywny){aktywny=null;syn.cancel()}
    stan(t,typ,kod)
  }
  const glos=()=>polskie(syn).find(v=>v.voiceURI===wybor.value)
  function gotowy(){
    const k=problem()
    const typ=!k?'gotowy':k==='denied'?'uprawnienie':['downloadable','downloading'].includes(k)?'pakiet':
      ['no-api','no-check','no-local','vosk-model','unavailable','origin','mic-policy','stt-policy','no-input'].includes(k)?'niedostepny':'blad'
    stan(k?przyczynaPL(k):'Gotowy · mikrofon wyłączony',typ,k)
  }
  async function sprawdzSilnik(s){
    const d=await diagnozaPL(s)
    if(vosk&&s===vosk&&d.kod==='unavailable')return {kod:'vosk-model',opis:przyczynaPL('vosk-model')}
    return d
  }
  async function sprawdzStan(){
    const n=++rewizja
    const blokada=przeszkoda()
    const d=blokada?{kod:blokada}:await sprawdzSilnik(S)
    let uprawnienie='nieznane'
    try{if(dozwolone)uprawnienie=(await navigator.permissions?.query({name:'microphone'}))?.state??uprawnienie}catch{}
    if(n!==rewizja||kontrola.signal.aborted)return
    odmowa=uprawnienie==='denied'
    pakiet=d.kod
    dostep.textContent=[vosk&&S===vosk?'Vosk lokalny':S===window.SpeechRecognition&&S?'SpeechRecognition':S?'webkitSpeechRecognition':'Brak API',
      'pl-PL',pakiet,przyczynaPL(pakiet),'Mikrofon '+uprawnienie,odmowa?przyczynaPL('denied'):''].filter(Boolean).join(' · ')
    odswiez()
  }
  function odswiez(){
    const lista=polskie(syn),id=wybor.value
    wybor.replaceChildren()
    for(const v of lista)el(wybor,'option',v.name).value=v.voiceURI
    wybor.value=(lista.find(v=>v.voiceURI===id)??lista.find(v=>/Adam/i.test(v.name))??lista[0])?.voiceURI??''
    synteza.textContent=glos()?'Odczyt lokalny PL dostępny.':'Brak głosu PL na urządzeniu. Dodaj polski głos lokalny do rozmowy swobodnej.'
    test.title=glos()?'Lokalny odczyt PL':'Brak lokalnego głosu PL. Dodaj głos w ustawieniach systemu.'
    test.disabled=!glos();powtorz.disabled=!glos()||!ostatnia
    instaluj.hidden=!!przeszkoda()||S!==chrome||pakiet!=='downloadable'||typeof S?.install!=='function'
    if(!kompakt)mow.disabled=!!problem()
    if(!mik&&!aktywny&&!zajety)gotowy()
  }
  function dalej(){
    etap('gotowy')
    stan(sesja?'Czekam na kolejne pytanie · zakończ ■':'Gotowy · mikrofon wyłączony')
    if(sesja)wznow=setTimeout(()=>{
      if(!sesja||!widac()||syn?.speaking||syn?.pending||pole.value.trim()||!glos())return stop()
      sluchaj(true)
    },500)
  }
  function czytaj(t,kolejna=false){
    stop(undefined,kolejna)
    if(!widac())return stop()
    if(!glos()){if(pomiar)pomiar.blad='brak PL';return stop('Brak lokalnego głosu PL. Odpowiedź jest w rozmowie.')}
    etap('wyborPL')
    const n=nr,tekst=wymowa(t)
    if(!tekst)return stop('Brak treści do odczytu')
    etap('wymowa')
    if(!window.SpeechSynthesisUtterance)return stop('Brak obsługi syntezy mowy')
    const u=new SpeechSynthesisUtterance(tekst)
    aktywny=u
    Object.assign(u,{voice:glos(),lang:'pl-PL',rate:+tempo.value,pitch:+ton.value,volume:+vol.value})
    const start=performance.now()
    stan('Przygotowuję odczyt · mikrofon wyłączony')
    const blad=e=>{
      if(n!==nr||aktywny!==u)return
      if(pomiar)pomiar.blad='tts-'+(e?.error??'timeout')
      stop(e?.error==='not-allowed'?'Odtwarzanie zablokowane. Wybierz Powtórz.':'Nie udało się odczytać. Sprawdź głos lub użyj tekstu.',false,'blad','tts')
    }
    u.onstart=()=>{
      if(n!==nr||aktywny!==u)return
      clearTimeout(utrata);utrata=setTimeout(blad,180000)
      etap('synteza');p.dataset.startMs=Math.round(performance.now()-start)
      stan('Odpowiadam · mikrofon wyłączony','synteza')
    }
    u.onboundary=e=>{if(n===nr)p.dispatchEvent(new CustomEvent('wieslaw-slowo',{bubbles:true,detail:{indeks:e.charIndex,sekundy:e.elapsedTime}}))}
    u.onerror=blad
    u.onend=()=>{if(n===nr&&aktywny===u){clearTimeout(utrata);aktywny=null;etap('koniecTTS');dalej()}}
    utrata=setTimeout(blad,12000)
    try{etap('zleconoTTS');syn.speak(u)}catch{blad({error:'wyjatek'})}
  }
  function rozpoznano(t){
    if(!sesja){
      pole.value=t
      stop('Sprawdź tekst i wyślij ręcznie. Mikrofon wyłączony.')
      pole.focus()
      return
    }
    const k=polecenie(t)
    etap('polecenieLokalne')
    if(k==='stop'){auto.checked=false;return stop()}
    if(k==='powtorz'&&ostatnia)return czytaj(ostatnia)
    if(k==='wolniej'||k==='szybciej'){
      tempo.value=+tempo.value+(k==='wolniej'?-0.1:0.1);tempo.oninput();return dalej()
    }
    if(k==='krotko'){krotko=true;return dalej()}
    pole.value=t;pole.focus()
    if(k?.strona||k==='recznie'||t.length>pole.maxLength){
      return stop(k==='recznie'?'Decyzje zatwierdzaj ręcznie na karcie.':'Sprawdź tekst i wybierz Zapytaj · mikrofon wyłączony')
    }
    if(wyslij.disabled||pole.closest('[inert]'))return stop('Sprawdź tekst przed wysłaniem')
    etap('klik');wypowiedz=true
    wyslij.click()
    queueMicrotask(()=>{if(wypowiedz)stop('Sprawdź tekst przed wysłaniem')})
  }
  async function sluchaj(kolejna=false){
    stop(undefined,kolejna)
    if(syn?.speaking||syn?.pending)return stop('Poczekaj na koniec odczytu')
    if(!widac()||pole.value.trim()||pole.closest('[inert]'))return stop('Dokończ pytanie przed włączeniem mikrofonu.')
    const n=nr
    if(problem()||(sesja&&!glos())){stop();return gotowy()}
    if(!kompakt)auto.checked=true
    pomiar={czas:performance.now(),odsluch:'niepotwierdzony'}
    let faza='pakiet'
    stan('Sprawdzam dostęp do mikrofonu…')
    limit=setTimeout(()=>zachowajFragment('Koniec oczekiwania. Sprawdź tekst przed wysłaniem. Mikrofon wyłączony.'),30000)
    try{
      const r=new S()
      r.processLocally=true
      if(r.processLocally!==true)return stop(przyczynaPL('no-local'),false,'niedostepny','no-local')
      const d=await sprawdzSilnik(S)
      if(n!==nr)return
      if(d.kod!=='available'){pakiet=d.kod;stop(d.opis,false,'blad',d.kod);odswiez();return}
      if(n!==nr||!widac())return
      if(pole.value.trim())return stop('Dokończ pytanie')
      etap('pakiet');faza='wejscie'
      const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,...(wejscie.value?{deviceId:{exact:wejscie.value}}:{})},video:false})
      if(n!==nr||!widac()){stream.getTracks().forEach(x=>x.stop());return}
      mik=stream;stt=r;etap('zgoda');faza='start'
      if(syn?.speaking||syn?.pending||pole.value.trim())return stop('Dokończ pytanie lub poczekaj na koniec odczytu.')
      if(kompakt)pole.readOnly=true
      const track=stream.getAudioTracks()[0]
      if(!track||track.readyState==='ended')return stop('Brak czynnego mikrofonu. Wybierz inne wejście.')
      etap('mikrofon')
      track.onended=()=>{if(r===stt)zachowajFragment('Utracono mikrofon. Sprawdź tekst przed wysłaniem.','audio-capture')}
      Object.assign(r,{lang:'pl-PL',continuous:false,interimResults:true,maxAlternatives:1})
      let wynik='',szkic='',pelny=false,poczatek=performance.now()
      r.onstart=()=>{if(stt===r){etap('start');stan('Słucham · mikrofon włączony','nasluch')}}
      r.onaudiostart=()=>{if(stt===r)etap('audio')}
      r.onspeechstart=()=>{if(stt===r){etap('mowa');stan('Rozpoznaję wypowiedź · mikrofon włączony')}}
      let finalizuje=false
      const cisza=poCiszy()
      r.onspeechend=()=>{
        if(stt!==r||finalizuje)return
        finalizuje=true
        clearTimeout(domkniecie)
        domkniecie=setTimeout(()=>{
          if(stt===r)zachowajFragment('Brak potwierdzenia końca wypowiedzi. Sprawdź tekst przed wysłaniem.')
        },4000)
        emitujFaze('finalizacja')
        poczatek=performance.now();kompakt?.ustawStan('Przetwarzam…')
        try{r.stop()}catch(e){if(e.name!=='InvalidStateError')stop(przyczynaPL(kodBledu(e)),false,'blad',kodBledu(e))}
      }
      r.onresult=e=>{
        if(stt!==r||!widac())return
        wynik=Array.from(e.results).filter(a=>a.isFinal).map(a=>a[0].transcript).join(' ')
        szkic=Array.from(e.results,a=>a[0].transcript).join(' ').trim()
        pelny=e.results.length>0&&Array.from(e.results).every(a=>a.isFinal)
        // Silnik jednokrotny może pominąć speechend po wyniku końcowym.
        if(!finalizuje){
          clearTimeout(domkniecie)
          if(pelny)domkniecie=setTimeout(()=>r.onspeechend(),600)
        }
        if(szkic){
          etap(pelny?'transkrypcja':'fragment')
          cisza(performance.now(),'tekst')
        }
        if(kompakt){
          pole.value=szkic
          pole.scrollLeft=pole.scrollWidth
          emitujFaze(pelny?'finalizacja':'fragment')
        }
      }
      r.onerror=e=>{
        if(stt!==r)return
        const kod=Object.hasOwn(przyczyny,e.error)?e.error:'inne'
        pomiar.blad='stt-'+kod
        const zachowaj=szkic&&widac()&&kompakt
        stop((przyczyny[kod]??'Błąd rozpoznawania na urządzeniu')+(zachowaj?' Sprawdź tekst przed wysłaniem.':'')+' · mikrofon wyłączony',false,kod==='not-allowed'?'uprawnienie':'blad',kod)
        if(zachowaj)pole.value=szkic
      }
      r.onend=()=>{
        if(stt!==r)return
        etap('koniec');stt=null;zwolnij()
        p.dataset.sttMs=Math.round(performance.now()-poczatek)
        if(!widac())return stop()
        if(!wynik.trim()&&!szkic)return stop('Nie rozpoznano słów. Spróbuj ponownie lub wpisz pytanie.',false,'blad','no-speech')
        if(szkic&&!pelny){
          pole.value=szkic
          pole.focus()
          return stop('Sprawdź niepełny tekst i wyślij ręcznie.')
        }
        etap('final')
        rozpoznano(wynik.trim())
      }
      r.start(track)
      if(stt===r)poziom(stream,rms=>{
        if(S===chrome&&stt===r&&cisza(performance.now(),rms))r.onspeechend()
      })
    }catch(e){
      if(n!==nr)return
      if(pomiar)pomiar.blad=faza
      const msg=(faza==='start'?'Start rozpoznawania. ':faza==='wejscie'?'Otwarcie mikrofonu. ':'Sprawdzenie pakietu. ')+przyczynaPL(kodBledu(e))
      stop(msg+' · mikrofon wyłączony',false,e.name==='NotAllowedError'?'uprawnienie':'blad',kodBledu(e))
    }

  }
  const test=guzik(panel,kompakt?'Sprawdź odczyt':'🔊 POSŁUCHAJ WIESŁAWA',()=>czytaj('No cześć. Wiesław jestem. Jak mnie słyszysz, to znaczy, że wreszcie dali mi dojść do głosu.'))
  const mow=kompakt?.mikrofon??guzik(pasek,'🎙️ MÓW DO WIESŁAWA',()=>sluchaj())
  const instaluj=guzik(panel,'Pobierz polski pakiet do pracy bez internetu w Chrome',async()=>{
    if(przeszkoda()||S!==chrome||!widac()||pakiet!=='downloadable'||!await zapytaj('Pobrać przez internet polski pakiet Chrome do rozpoznawania mowy na urządzeniu? To nie włącza mikrofonu.'))return
    instaluj.disabled=true
    stop('Pobieranie pakietu PL · mikrofon wyłączony')
    try{
      const ok=await chrome.install(pl)
      if(!widac()||S!==chrome)return
      await sprawdzStan()
      if(!ok&&pakiet!=='available')stan(przyczynaPL('install-failed'),'blad','install-failed')
    }catch(e){stan('Instalacja PL. '+przyczynaPL(kodBledu(e)),'blad',kodBledu(e))}
    finally{instaluj.disabled=false}
  })
  instaluj.hidden=true
  const powtorz=guzik(akcje,'Powtórz',()=>czytaj(ostatnia))
  if(kompakt){
    ust.open=true
    ust.querySelector('summary').textContent='Głos'
    akcje.append(pasek)
    mow.onclick=()=>{
      if(!zajety)return sluchaj()
      const tekst=!sesja&&mik&&pole.readOnly?pole.value:''
      stop(tekst?'Sprawdź fragment i wyślij ręcznie.':'Anulowano')
      if(tekst){pole.value=tekst;pole.focus()}
    }
    el(panel,'small','Dyktowanie pozostawia tekst do sprawdzenia. Rozmowa wysyła końcowe pytania do One. W rozmowie swobodnej po odczycie znów zaczynam słuchać. Zatrzymasz mnie tym samym przyciskiem.')
    swobodna=guzik(panel,'Rozpocznij rozmowę swobodną',()=>{
      if(sesja)return stop()
      if((vosk&&S===vosk)||!auto.checked||!glos()||!widac())return
      sesja=true
      kompakt.opcje.closest('dialog')?.close()
      sluchaj(true)
    })
    const k=el(el(panel,'label','Krótkie odpowiedzi w treningu '),'input')
    k.type='checkbox'
    k.onchange=()=>{krotko=k.checked}
    const przerwanie=guzik(panel,'Przerwij odczyt',()=>stop())
    przerwanie.hidden=true
    p.addEventListener('wieslaw-stan',()=>{przerwanie.hidden=!aktywny},opcje)
  }
  const przerwij=kompakt?null:guzik(pasek,'■ Stop',()=>stop())
  const tryby=kompakt?[]:['💬 Tekst','🔊 Włącz głos','🏃 Trening'].map((t,i)=>guzik(pasek,t,()=>wybierz(i)))
  if(przerwij)pasek.append(przerwij)
  function wybierz(i){
    stop();tryb=i;krotko=i===2
    auto.checked=i!==0
    tryby.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
    p.classList.toggle('wi-bieg',krotko)
    akcje.hidden=i===0
    pisz.querySelector('.cz-skroty').hidden=i!==0
    gotowy()
  }
  mow.title='Dyktuj do pola. Wyślij po sprawdzeniu.'
  auto.onchange=()=>{stop();odswiez()}
  const koniec=()=>stop()
  const uwaga=el(akcje,'small',kompakt?'Dyktowanie działa lokalnie. Pytanie wyślesz osobno. Odczyt może usłyszeć ktoś obok.':'Głos odczytuje prywatne odpowiedzi na tym urządzeniu. Mikrofon słucha raz, tylko na urządzeniu. Stop przerywa mowę.')
  uwaga.style.flexBasis='100%'
  const sprawdz=guzik(panel,'Sprawdź polski pakiet do pracy bez internetu',async()=>{
    if(!zajety)await sprawdzStan()
  })
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()},opcje)
  window.addEventListener('pagehide',koniec,opcje)
  document.addEventListener('freeze',koniec,opcje)
  navigator.mediaDevices?.addEventListener('devicechange',koniec,opcje)
  syn?.addEventListener('voiceschanged',odswiez,opcje)
  pole.addEventListener('input',()=>{if(!kompakt||zajety)koniec()},opcje)
  const obs=new MutationObserver(()=>{
    if(!p.isConnected){obs.disconnect();kontrola.abort();stop()}
    else if(ostatnia&&!rozmowa.childElementCount){ostatnia='';powtorz.disabled=true;stop()}
  })
  obs.observe(document.body,{subtree:true,childList:true})
  if(!kompakt)wybierz(0)
  odswiez()
  kompakt?.signal.addEventListener('abort',()=>{obs.disconnect();kontrola.abort();stop()},{once:true})
  window.addEventListener('focus',()=>{if(!zajety&&widac())void sprawdzStan()},opcje)
  window.addEventListener('offline',()=>{if(sesja)stop('Rozłączono. Rozpocznij rozmowę ponownie po odzyskaniu sieci.')},opcje)
  void sprawdzStan()
  return {
    przerwij:()=>stop(),
    trasa(t){
      const k=polecenie(t)
      if(!k?.strona)return
      stop()
      return k.strona==='World'?()=>doWorld():()=>idz(k.strona)
    },
    pytanie(){
      const glosowe=wypowiedz
      wypowiedz=false
      stop(undefined,glosowe)
      oczekuje=glosowe
      if(pomiar?.klik!=null&&pomiar.pytanie==null)etap('pytanie')
      else pomiar=null
      const n=nr,start=performance.now()
      stan('Zastanawiam się · mikrofon wyłączony','oczekiwanie')
      let obsluzono=false
      return w=>{
        if(obsluzono)return
        obsluzono=true
        if(!w){if(n===nr){etap('bladOne');stop('Nie udało się odpowiedzieć',false,'blad','one')};return}
        if(!p.isConnected||n!==nr)return
        etap('odpowiedz');emitujFaze('odpowiedz')
        // Mechanizm i zakres odczytów zwraca tylko warsztat. Bez treści, danych i nazw narzędzi.
        if(pomiar){
          const d=w.diagnostyka
          pomiar.intencja=d?.intencja?'rozpoznana':d?'nieustalona':'brak śladu'
          pomiar.kontekst=d?.narzedzia?.length?'odczyty One':d?'bez odczytów':'brak śladu'
          if(Number.isFinite(d?.ms))pomiar.serwer=d.ms
        }
        etap('wyswietlono')
        ostatnia=w.tresc??w.czesci?.map(c=>c.tekst).join(". ")??"";powtorz.disabled=!glos()||!ostatnia
        p.dataset.odpowiedzMs=Math.round(performance.now()-start)
        if(n!==nr||!widac())return
        if(kompakt&&!glosowe||!ostatnia||!auto.checked)return stop('Odpowiedź gotowa · mikrofon wyłączony')
        const skrot=krotko&&!w.pilne&&!w.zdrowie&&!w.propozycja&&ostatnia.split(/(?<=[.!?])\s+/)[0]
        if(w.pilne||w.zdrowie||w.propozycja)sesja=false
        czytaj(skrot||ostatnia,glosowe)
      }
    }
  }
}
export function zamontuj({miejsce,pole,rozmowa,signal,mikrofon,opcje,ustawStan,bezposrednio=false,konfiguracja={}}){
 const pisz=miejsce.closest('.cz-pisz'),wyslij=pisz?.querySelector(':scope > button')
 if(!wyslij||(!mikrofon&&!pisz.querySelector('.cz-skroty'))||signal.aborted)return
 const el=(p,t,v='',c='')=>{const a=document.createElement(t);a.textContent=v;a.className=c;p.append(a);return a}
 const lektor=panelMowy({el,pisz,pole,wyslij,rozmowa,konfiguracja,kompakt:mikrofon?{mikrofon,opcje,ustawStan,signal,miejsce}:null})
 miejsce.hidden=!mikrofon
 if(bezposrednio){
   signal.addEventListener('abort',()=>{pomiar=null;(opcje??pisz).querySelector('.wi-audio')?.remove()},{once:true})
   return lektor
 }
 let czytaj
 const obs=new MutationObserver(lista=>{
  if(!rozmowa.isConnected||signal.aborted)return
  for(const z of lista)for(const d of z.addedNodes){
   if(d.dataset?.kto==='czlowiek')czytaj=lektor.pytanie()
   if(d.dataset?.kto==='czeslaw'&&czytaj){
    const koniec=czytaj;czytaj=null
    const tresc=Array.from(d.querySelectorAll(':scope > p,:scope > div:not([class]) > p'),p=>p.textContent).join('. ')
    koniec({tresc,pilne:true})
   }
  }
 })
 obs.observe(rozmowa,{childList:true})
 signal.addEventListener('abort',()=>{obs.disconnect();czytaj=null;(opcje??pisz).querySelector('.wi-audio')?.remove()},{once:true})
}

// Gospodarz przekazuje gotowy adapter przed uruchomieniem czatu.
// Konfiguracja nie pochodzi z parametrów URL ani z pamięci przeglądarki.
export function adapterPL({zatwierdzonyOrigin,vosk}={}){
  return Object.freeze({zamontuj:args=>zamontuj({...args,konfiguracja:{zatwierdzonyOrigin,vosk}})})
}
