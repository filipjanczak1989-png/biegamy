import {polskie} from './glos.mjs'
import {wymowa} from './wymowa.mjs'

const pl={langs:['pl-PL'],processLocally:true}
export async function lokalnie(S){
  if(!S?.available||!('processLocally' in S.prototype))return 'unavailable'
  try{return await S.available(pl)}catch{return 'unavailable'}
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
 'not-allowed':'Chrome odmówił rozpoznawania po otwarciu mikrofonu. Sprawdź dostęp tej karty do mowy lokalnej.',
 'service-not-allowed':'Chrome zablokował usługę rozpoznawania offline. Sprawdź pakiet polski.',
 'audio-capture':'Rozpoznawanie nie odebrało dźwięku. Sprawdź wybrane wejście.',
 'language-not-supported':'Brak obsługi polskiego. Sprawdź pakiet offline.',
 'no-speech':'Nie wykryto wypowiedzi. Sprawdź wyciszenie i spróbuj ponownie.',
 'network':'Błąd lokalnej usługi mowy. Spróbuj ponownie lub wpisz pytanie.',
 'aborted':'Chrome przerwał rozpoznawanie. Wróć do rozmowy i ponów próbę.'
}
export function panelMowy({el,pisz,pole,wyslij,rozmowa,idz,doWorld}){
  const syn=window.speechSynthesis,S=window.SpeechRecognition||window.webkitSpeechRecognition
  const lokalnyPC=location.hostname==='127.0.0.1'||location.hostname==='localhost'
  const p=el(pisz,'section','','wi-audio')
  pisz.prepend(p)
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
  const wybor=el(el(panel,'label','Polski głos lokalny'),'select')
  function suwak(label,min,max,value){
    const l=el(panel,'label',label+' '),v=el(l,'span'),i=el(l,'input')
    Object.assign(i,{type:'range',min,max,step:0.05,value})
    i.oninput=()=>{v.textContent=Number(i.value).toLocaleString('pl')}
    i.oninput()
    return i
  }
  const tempo=suwak('Tempo',0.65,1.35,0.95),ton=suwak('Wysokość',0.7,1.3,1),vol=suwak('Głośność',0.05,1,0.85)
  const auto=el(el(panel,'label','Czytaj nowe odpowiedzi '),'input')
  auto.type='checkbox'
  let oczekuje=false,nr=0,mik,stt,utrata,limit,aktywny,ostatnia='',tryb=0,pakiet='',krotko=false
  const widac=()=>p.isConnected&&!document.hidden
  function stan(t){
    opis.textContent=t
    p.dataset.faza=t.split(' ')[0]
    p.dispatchEvent(new CustomEvent('wieslaw-stan',{bubbles:true,detail:{stan:t,ms:performance.now()}}))
  }
  function zwolnij(){
    clearTimeout(limit);oczekuje=false;wylaczPomiar?.();wylaczPomiar=null
    const r=stt;stt=null
    if(r)try{r.abort()}catch{}
    if(mik)etap('zwolniono');mik?.getTracks().forEach(x=>x.stop());mik=null
  }
  function stop(t='Wstrzymano · mikrofon wyłączony'){
    nr++;podglad.textContent=''
    clearTimeout(utrata);zwolnij()
    if(aktywny){aktywny=null;syn.cancel()}
    stan(t)
  }
  const glos=()=>polskie(syn).find(v=>v.voiceURI===wybor.value)
  function gotowy(){
    stan(!lokalnyPC?'Mikrofon dostępny tylko na komputerze lokalnym':!glos()?'Brak lokalnego głosu PL · możesz pisać':pakiet==='available'?'Gotowy · mikrofon wyłączony':pakiet==='downloadable'?'Brak pakietu polskiego offline · mikrofon wyłączony':'Rozpoznawanie offline niedostępne · możesz pisać')
  }
  function odswiez(){
    const lista=polskie(syn),id=wybor.value
    wybor.replaceChildren()
    for(const v of lista)el(wybor,'option',v.name).value=v.voiceURI
    wybor.value=(lista.find(v=>v.voiceURI===id)??lista.find(v=>/Adam/i.test(v.name))??lista[0])?.voiceURI??''
    test.disabled=!glos();powtorz.disabled=!glos()||!ostatnia
    instaluj.hidden=!lokalnyPC||pakiet!=='downloadable'||typeof S?.install!=='function'
    mow.disabled=!lokalnyPC||pakiet!=='available'||!glos()
    if(!mik&&!aktywny)gotowy()
  }
  function dalej(){stan('Gotowy · mikrofon wyłączony')}
  function czytaj(t){
    stop()
    if(!widac()||!glos()){return gotowy()}
    const n=nr,tekst=wymowa(t)
    if(!tekst)return stop('Brak treści do odczytu')
    const u=new SpeechSynthesisUtterance(tekst)
    aktywny=u
    Object.assign(u,{voice:glos(),lang:'pl-PL',rate:+tempo.value,pitch:+ton.value,volume:+vol.value})
    const start=performance.now()
    stan('Przygotowuję odczyt · mikrofon wyłączony')
    const blad=()=>{if(n===nr)stop('Nie udało się odczytać. Sprawdź głos lub użyj tekstu.')}
    u.onstart=()=>{
      if(n!==nr)return
      clearTimeout(utrata);utrata=setTimeout(blad,180000)
      etap('synteza');p.dataset.startMs=Math.round(performance.now()-start)
      stan('Odpowiadam · mikrofon wyłączony')
    }
    u.onboundary=e=>{if(n===nr)p.dispatchEvent(new CustomEvent('wieslaw-slowo',{bubbles:true,detail:{indeks:e.charIndex,sekundy:e.elapsedTime}}))}
    u.onerror=blad
    u.onend=()=>{if(n===nr){clearTimeout(utrata);aktywny=null;dalej()}}
    utrata=setTimeout(blad,12000)
    try{syn.speak(u)}catch{blad()}
  }
  function rozpoznano(t){
    const k=polecenie(t)
    if(k==='stop'){wyciszony=true;auto.checked=false;return stop()}
    if(k==='powtorz'&&ostatnia)return czytaj(ostatnia)
    if(k==='wolniej'||k==='szybciej'){
      tempo.value=+tempo.value+(k==='wolniej'?-0.1:0.1);tempo.oninput();return dalej()
    }
    if(k==='krotko'){krotko=true;return dalej()}
    pole.value=t;pole.focus()
    if(k?.strona||k==='recznie'||t.length>pole.maxLength){
      return stop(k==='recznie'?'Decyzje zatwierdzaj ręcznie na karcie.':'Sprawdź tekst i wybierz Zapytaj · mikrofon wyłączony')
    }
    if(wyslij.disabled)return stop('Sprawdź tekst i wybierz Zapytaj')
    etap('klik');wyslij.click()
  }
  let wylaczPomiar,wyciszony=false
  const podglad=el(p,'div','','wi-transkrypcja')
  function sygnal(stream,n){
    if(!window.AudioContext)return
    let ctx,t
    try{
      ctx=new window.AudioContext()
      wylaczPomiar=()=>{clearInterval(t);ctx.close().catch(()=>{})}
      const miernik=ctx.createAnalyser()
      ctx.createMediaStreamSource(stream).connect(miernik)
      const bufor=new Float32Array(miernik.fftSize)
      ctx.resume().catch(()=>{})
      t=setInterval(()=>{
        if(n!==nr)return
        miernik.getFloatTimeDomainData(bufor)
        if(bufor.some(x=>Math.abs(x)>0.008)){etap('sygnal');clearInterval(t)}
      },60)
    }catch{wylaczPomiar?.();wylaczPomiar=null}
  }
  async function sluchaj(){
    if(mik||stt||oczekuje)return stop()
    stop()
    if(!widac()||pole.value.trim()||pole.closest('[inert]'))return stan('Dokończ pytanie przed włączeniem mikrofonu.')
    const n=nr
    pomiar={czas:performance.now()}
    const blad=(kod,opis)=>{
      if(n!==nr)return
      pomiar.blad=kod
      stop(opis+' · mikrofon wyłączony')
    }
    const policy=document.featurePolicy
    if(policy&&!policy.allowsFeature('microphone'))return blad('polityka','To okno blokuje mikrofon. Uruchom One z Centrum.')
    if(!lokalnyPC||!glos()||pakiet!=='available')return gotowy()
    oczekuje=true
    auto.checked=!wyciszony
    stan('Sprawdzam dostęp do mikrofonu…')
    limit=setTimeout(()=>blad('limit','Upłynął czas próby. Naciśnij ponownie.'),30000)
    let faza='pakiet'
    try{
      const r=new S()
      r.processLocally=true
      if(r.processLocally!==true||await lokalnie(S)!=='available')throw Error()
      if(n!==nr||!widac())return
      etap('pakiet')
      faza='wejscie'
      const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false})
      if(n!==nr||!widac()){stream.getTracks().forEach(x=>x.stop());return}
      mik=stream;stt=r;oczekuje=false
      etap('zgoda')
      const track=stream.getAudioTracks()[0]
      if(!track||track.readyState==='ended')return blad('brak','Brak czynnego mikrofonu. Wybierz inne wejście.')
      etap('mikrofon')
      sygnal(stream,n)
      track.onended=()=>{if(r===stt)blad('utrata','Utracono mikrofon. Podłącz go ponownie.')}
      Object.assign(r,{lang:'pl-PL',continuous:false,interimResults:true,maxAlternatives:1})
      let wynik='',poczatek=performance.now(),czesciowy=false
      r.onstart=()=>{if(stt===r){etap('start');stan('Słucham · mikrofon włączony')}}
      r.onaudiostart=()=>{if(stt===r)etap('audio')}
      r.onspeechstart=()=>{if(stt===r){etap('mowa');stan('Rozpoznaję wypowiedź · mikrofon włączony')}}
      r.onspeechend=()=>{if(stt===r){poczatek=performance.now();etap('koniecMowy')}}
      r.onresult=e=>{
        if(stt!==r||!widac())return
        const lista=Array.from(e.results)
        czesciowy=lista.some(x=>!x.isFinal)
        const tekst=lista.map(x=>x[0].transcript.trim()).join(' ').trim()
        wynik=czesciowy?'':tekst
        podglad.textContent=tekst
        if(tekst)etap(czesciowy?'fragment':'transkrypcja')
      }
      r.onerror=e=>{if(stt===r){
        const kod=Object.hasOwn(przyczyny,e.error)?e.error:'inne'
        blad('stt-'+kod,przyczyny[kod]??'Błąd rozpoznawania offline. Wpisz pytanie.')
      }}
      r.onend=()=>{
        if(stt!==r)return
        etap('koniec')
        stt=null;zwolnij()
        p.dataset.sttMs=Math.round(performance.now()-poczatek)
        if(!widac())return stop()
        if(!wynik||czesciowy)return blad('brak-wyniku','Brak pełnego tekstu. Nic nie wysłano. Powtórz pytanie.')
        podglad.textContent=''
        rozpoznano(wynik)
      }
      faza='start'
      if(!r.processLocally)throw Error()
      stan('Uruchamiam rozpoznawanie offline · mikrofon włączony')
      r.start(track)
    }catch(e){
      if(n!==nr)return
      if(faza==='wejscie')return blad('wejscie-'+(['NotAllowedError','NotFoundError','NotReadableError'].includes(e.name)?e.name:'inne'),({NotAllowedError:'Chrome nie udostępnił mikrofonu. Sprawdź uprawnienie dla tego adresu i ustawienia Windows.',NotFoundError:'Podłącz mikrofon i ponów próbę.',NotReadableError:'Nie można otworzyć wejścia. Sprawdź, czy inna aplikacja go nie zajmuje.'}[e.name]??'Nie udało się otworzyć mikrofonu.'))
      blad(faza,faza==='start'?'Mikrofon działa, ale Chrome nie uruchomił rozpoznawania ze ścieżki audio. Spróbuj tekstowo.':'Sprawdź pakiet polski offline.')
    }
  }
  const test=guzik(panel,'🔊 POSŁUCHAJ WIESŁAWA',()=>czytaj('No cześć, Filip. Wiesław jestem. Jak mnie słyszysz, to znaczy, że wreszcie dali mi dojść do głosu.'))
  const mow=guzik(pasek,'🎙️ MÓW DO WIESŁAWA',()=>sluchaj())
  const instaluj=guzik(panel,'Pobierz polski pakiet offline Chrome',async()=>{
    if(!lokalnyPC||!widac()||pakiet!=='downloadable'||!confirm('Pobrać przez internet polski pakiet Chrome do rozpoznawania mowy na urządzeniu? To nie włącza mikrofonu.'))return
    instaluj.disabled=true
    stop('Pobieranie pakietu PL · mikrofon wyłączony')
    try{
      await S.install(pl)
      pakiet=await lokalnie(S)
      odswiez()
      if(pakiet!=='available')stan('Pakiet nie jest jeszcze gotowy. Sprawdź ponownie w ustawieniach głosu.')
    }catch{stan('Pobieranie nie powiodło się. Możesz pisać i słuchać odpowiedzi.')}
    finally{instaluj.disabled=false}
  })
  instaluj.hidden=true
  const powtorz=guzik(akcje,'Powtórz',()=>czytaj(ostatnia))
  const przerwij=guzik(pasek,'■ Stop',()=>stop())
  const tryby=['💬 Tekst','🔊 Włącz głos','🏃 Trening'].map((t,i)=>guzik(pasek,t,()=>{wyciszony=i===0;wybierz(i)}))
  pasek.append(przerwij)
  function wybierz(i){
    stop();tryb=i;krotko=i===2
    auto.checked=i!==0
    tryby.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
    p.classList.toggle('wi-bieg',krotko)
    akcje.hidden=i===0
    pisz.querySelector('.cz-skroty').hidden=i!==0
    gotowy()
  }
  mow.title='Jedno pytanie. Po rozpoznaniu zostanie wysłane do One, które odczyta odpowiedź.'
  auto.onchange=()=>{wyciszony=!auto.checked;if(!auto.checked)stop()}
  const koniec=()=>stop()
  const uwaga=el(akcje,'small','Głos odczytuje prywatne odpowiedzi na tym urządzeniu. Mikrofon słucha raz, tylko offline. Stop przerywa mowę.')
  uwaga.style.flexBasis='100%'
  const sprawdz=guzik(panel,'Sprawdź pakiet polski offline',async()=>{
    pakiet=await lokalnie(S);odswiez()
    if(pakiet==='downloadable')stan('Chrome wymaga polskiego pakietu offline. Bez niego działa odczyt i tekst.')
  })
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()},opcje)
  window.addEventListener('pagehide',koniec,opcje)
  navigator.mediaDevices?.addEventListener('devicechange',koniec,opcje)
  syn?.addEventListener('voiceschanged',odswiez,opcje)
  pole.addEventListener('input',koniec,opcje)
  const obs=new MutationObserver(()=>{
    if(!p.isConnected){obs.disconnect();kontrola.abort();stop()}
    else if(ostatnia&&!rozmowa.childElementCount){ostatnia='';powtorz.disabled=true;stop()}
  })
  obs.observe(document.body,{subtree:true,childList:true})
  wybierz(0);odswiez()
  lokalnie(S).then(v=>{pakiet=v;odswiez()})
  return {
    trasa(t){
      const k=polecenie(t)
      if(!k?.strona)return
      stop()
      return k.strona==='World'?()=>doWorld():()=>idz(k.strona)
    },
    zamknij(){stop();kontrola.abort();obs.disconnect()},
    pytanie(){
      if(pomiar?.klik!=null&&pomiar.pytanie==null)etap("pytanie");else pomiar=null
      stop()
      const n=nr,start=performance.now()
      stan('Zastanawiam się · mikrofon wyłączony')
      return w=>{
        if(!w){if(n===nr)stop('Nie udało się odpowiedzieć');return}
        if(!p.isConnected||n!==nr)return
        etap('odpowiedz');ostatnia=w.tresc??w.czesci?.map(c=>c.tekst).join(". ")??"";powtorz.disabled=!glos()||!ostatnia
        p.dataset.odpowiedzMs=Math.round(performance.now()-start)
        if(n!==nr||!widac())return
        if(!ostatnia||!auto.checked)return stop('Odpowiedź gotowa · mikrofon wyłączony')
        const skrot=krotko&&!w.pilne&&!w.zdrowie&&!w.propozycja&&ostatnia.split(/(?<=[.!?])\s+/)[0]
        czytaj(skrot||ostatnia)
      }
    }
  }
}
