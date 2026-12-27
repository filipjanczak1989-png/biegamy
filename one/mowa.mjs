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

export function panelMowy({el,pisz,pole,wyslij,rozmowa,idz,doWorld}){
  const syn=window.speechSynthesis,S=document.featurePolicy?.allowsFeature("microphone")===true?(window.SpeechRecognition||window.webkitSpeechRecognition):null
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
  let nr=0,mik,stt,utrata,limit,aktywny,ostatnia='',tryb=0,pakiet='',krotko=false
  const widac=()=>p.isConnected&&!document.hidden
  function stan(t){
    opis.textContent=t
    p.dataset.faza=t.split(' ')[0]
    p.dispatchEvent(new CustomEvent('wieslaw-stan',{bubbles:true,detail:{stan:t,ms:performance.now()}}))
  }
  function zwolnij(){
    clearTimeout(limit)
    const r=stt;stt=null
    if(r)try{r.abort()}catch{}
    mik?.getTracks().forEach(x=>x.stop());mik=null
  }
  function stop(t='Wstrzymano · mikrofon wyłączony'){
    nr++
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
      p.dataset.startMs=Math.round(performance.now()-start)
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
    if(wyslij.disabled)return stop('Sprawdź tekst i wybierz Zapytaj')
    wyslij.click()
  }
  async function sluchaj(){
    stop()
    if(!widac()||pole.value.trim()||pole.closest('[inert]'))return stan('Dokończ pytanie przed włączeniem mikrofonu.')
    const n=nr
    if(!lokalnyPC||!glos()||pakiet!=='available')return gotowy()
    auto.checked=true
    stan('Sprawdzam dostęp do mikrofonu…')
    limit=setTimeout(()=>stop('Koniec oczekiwania · mikrofon wyłączony'),30000)
    try{
      const r=new S()
      r.processLocally=true
      if(r.processLocally!==true||await lokalnie(S)!=='available')throw Error()
      if(n!==nr||!widac())return
      const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false})
      if(n!==nr||!widac()){stream.getTracks().forEach(x=>x.stop());return}
      mik=stream;stt=r
      const track=stream.getAudioTracks()[0]
      track.onended=()=>{if(r===stt)stop('Utracono mikrofon')}
      Object.assign(r,{lang:'pl-PL',continuous:false,interimResults:true,maxAlternatives:1})
      let wynik='',poczatek=performance.now()
      r.onstart=()=>{if(stt===r)stan('Słucham · mikrofon włączony')}
      r.onspeechstart=()=>{if(stt===r)stan('Rozpoznaję wypowiedź · mikrofon włączony')}
      r.onspeechend=()=>{if(stt===r)poczatek=performance.now()}
      r.onresult=e=>{
        if(stt!==r||!widac())return
        for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)wynik+=e.results[i][0].transcript+' '
      }
      r.onerror=e=>{if(stt===r)stop(({'not-allowed':'Brak uprawnień','audio-capture':'Brak mikrofonu','no-speech':'Nie wykryto mowy'}[e.error]??'Błąd rozpoznawania offline')+' · mikrofon wyłączony')}
      r.onend=()=>{
        if(stt!==r)return
        stt=null;zwolnij()
        p.dataset.sttMs=Math.round(performance.now()-poczatek)
        if(!widac()||!wynik.trim())return stop()
        rozpoznano(wynik.trim())
      }
      r.start(track)
    }catch(e){if(n===nr)stop(({NotAllowedError:'Brak uprawnień',NotFoundError:'Brak urządzenia'}[e.name]??'Brak lokalnego rozpoznawania PL')+' · mikrofon wyłączony')}
  }
  const test=guzik(panel,'🔊 POSŁUCHAJ WIESŁAWA',()=>czytaj('No cześć. Wiesław jestem. Jak mnie słyszysz, to znaczy, że wreszcie dali mi dojść do głosu.'))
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
  const tryby=['💬 Tekst','🔊 Włącz głos','🏃 Trening'].map((t,i)=>guzik(pasek,t,()=>wybierz(i)))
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
  auto.onchange=()=>{if(!auto.checked)stop()}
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
    pytanie(){
      stop()
      const n=nr,start=performance.now()
      stan('Zastanawiam się · mikrofon wyłączony')
      return w=>{
        if(!w){if(n===nr)stop('Nie udało się odpowiedzieć');return}
        if(!p.isConnected||n!==nr)return
        ostatnia=w.tresc??w.czesci?.map(c=>c.tekst).join(". ")??"";powtorz.disabled=!glos()||!ostatnia
        p.dataset.odpowiedzMs=Math.round(performance.now()-start)
        if(n!==nr||!widac())return
        if(!ostatnia||!auto.checked)return stop('Odpowiedź gotowa · mikrofon wyłączony')
        const skrot=krotko&&!w.pilne&&!w.zdrowie&&!w.propozycja&&ostatnia.split(/(?<=[.!?])\s+/)[0]
        czytaj(skrot||ostatnia)
      }
    }
  }
}
export function zamontuj({miejsce,pole,rozmowa,signal}){
 const pisz=miejsce.closest('.cz-pisz'),wyslij=pisz?.querySelector(':scope > button')
 if(!wyslij||!pisz.querySelector('.cz-skroty')||signal.aborted)return
 const el=(p,t,v='',c='')=>{const a=document.createElement(t);a.textContent=v;a.className=c;p.append(a);return a}
 const lektor=panelMowy({el,pisz,pole,wyslij,rozmowa})
 miejsce.hidden=true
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
 signal.addEventListener('abort',()=>{obs.disconnect();czytaj=null;pisz.querySelector('.wi-audio')?.remove()},{once:true})
}
