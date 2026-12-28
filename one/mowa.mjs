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
export function panelMowy({el,pisz,pole,wyslij,rozmowa,idz,doWorld,kompakt}){
  const syn=window.speechSynthesis,S=document.featurePolicy?.allowsFeature("microphone")===true?(window.SpeechRecognition||window.webkitSpeechRecognition):null
  const lokalnyPC=location.hostname==='127.0.0.1'||location.hostname==='localhost'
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
  let nr=0,mik,stt,utrata,limit,aktywny,ostatnia='',tryb=0,pakiet='',krotko=false
  let kontekst,klatka,zajety=false
  const miernik=el(kompakt?.miejsce??p,'meter')
  miernik.setAttribute('aria-label','Poziom mikrofonu')
  miernik.hidden=true
  function poziom(stream){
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
        klatka=requestAnimationFrame(czytaj)
      }
      czytaj()
    }catch{miernik.hidden=true}
  }
  const widac=()=>p.isConnected&&!document.hidden
  function stan(t){
    if(kompakt){
      const b=kompakt.mikrofon
      zajety=!!(aktywny||mik||oczekuje||sesja||t.startsWith('Sprawdzam dostęp'))
      b.disabled=!zajety&&(!lokalnyPC||!navigator.mediaDevices?.getUserMedia||pakiet!=='available')
      b.dataset.stop=String(zajety)
      b.title=zajety?(sesja?'Zakończ rozmowę swobodną':aktywny?'Przerwij odczyt':oczekuje?'Anuluj odczyt':'Anuluj dyktowanie'):b.disabled?'Dyktowanie offline niedostępne':auto.checked&&glos()?'Dyktuj i usłysz odpowiedź':'Dyktuj pytanie i wyślij'
      b.setAttribute('aria-label',b.title)
      const info=t.split(' · ')[0]
      kompakt.ustawStan(zajety?(aktywny?(t.startsWith('Przygotowuję')?'Przygotowuję głos · przerwij ■':'Czytam · przerwij ■'):oczekuje?'Przetwarzam · przerwij ■':mik?'Słucham · anuluj ■':info):
        info==='Zastanawiam się'?'Przetwarzam…':/^(Gotowy|Wstrzymano|Odpowiedź gotowa)/.test(t)?(b.disabled?'Brak dyktowania PL':''):info)
      if(t.startsWith('Sprawdzam dostęp'))kompakt.ustawStan('Pytam o dostęp…')
    }
    if(swobodna){
      swobodna.textContent=sesja?'Zakończ rozmowę swobodną':'Rozpocznij rozmowę swobodną'
      swobodna.disabled=!sesja&&(!glos()||!auto.checked||zajety||mow.disabled)
    }
    raport()
    opis.textContent=t
    p.dataset.faza=t.split(' ')[0]
    p.dispatchEvent(new CustomEvent('wieslaw-stan',{bubbles:true,detail:{stan:t,ms:performance.now()}}))
  }
  function zwolnij(){
    clearTimeout(limit)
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
  function stop(t='Wstrzymano · mikrofon wyłączony',kontynuuj=false){
    clearTimeout(wznow)
    oczekuje=false
    if(!kontynuuj){sesja=false;wypowiedz=false}
    nr++
    clearTimeout(utrata);zwolnij()
    if(aktywny){aktywny=null;syn.cancel()}
    stan(t)
  }
  const glos=()=>polskie(syn).find(v=>v.voiceURI===wybor.value)
  function gotowy(){
    if(kompakt)return stan(!navigator.mediaDevices?.getUserMedia?'Mikrofon niedostępny':!lokalnyPC?'Dyktowanie tylko lokalnie':pakiet==='available'?'Gotowy':pakiet==='downloadable'?'Pobierz pakiet PL w ustawieniach':'Brak dyktowania offline PL')
    stan(!lokalnyPC?'Mikrofon dostępny tylko na komputerze lokalnym':!glos()?'Brak lokalnego głosu PL · możesz pisać':pakiet==='available'?'Gotowy · mikrofon wyłączony':pakiet==='downloadable'?'Brak pakietu polskiego offline · mikrofon wyłączony':'Rozpoznawanie offline niedostępne · możesz pisać')
  }
  function odswiez(){
    const lista=polskie(syn),id=wybor.value
    wybor.replaceChildren()
    for(const v of lista)el(wybor,'option',v.name).value=v.voiceURI
    wybor.value=(lista.find(v=>v.voiceURI===id)??lista.find(v=>/Adam/i.test(v.name))??lista[0])?.voiceURI??''
    test.disabled=!glos();powtorz.disabled=!glos()||!ostatnia
    instaluj.hidden=!lokalnyPC||pakiet!=='downloadable'||typeof S?.install!=='function'
    if(!kompakt)mow.disabled=!lokalnyPC||pakiet!=='available'||!glos()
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
      if(n!==nr)return
      if(pomiar)pomiar.blad='tts-'+(e?.error??'timeout')
      stop(e?.error==='not-allowed'?'Odtwarzanie zablokowane. Wybierz Powtórz.':'Nie udało się odczytać. Sprawdź głos lub użyj tekstu.')
    }
    u.onstart=()=>{
      if(n!==nr)return
      clearTimeout(utrata);utrata=setTimeout(blad,180000)
      etap('synteza');p.dataset.startMs=Math.round(performance.now()-start)
      stan('Odpowiadam · mikrofon wyłączony')
    }
    u.onboundary=e=>{if(n===nr)p.dispatchEvent(new CustomEvent('wieslaw-slowo',{bubbles:true,detail:{indeks:e.charIndex,sekundy:e.elapsedTime}}))}
    u.onerror=blad
    u.onend=()=>{if(n===nr){clearTimeout(utrata);aktywny=null;etap('koniecTTS');dalej()}}
    utrata=setTimeout(blad,12000)
    try{etap('zleconoTTS');syn.speak(u)}catch{blad({error:'wyjatek'})}
  }
  function rozpoznano(t){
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
    if(!lokalnyPC||(!kompakt&&!glos())||pakiet!=='available'){stop();return gotowy()}
    if(!kompakt)auto.checked=true
    pomiar={czas:performance.now(),odsluch:'niepotwierdzony'}
    let faza='pakiet'
    stan('Sprawdzam dostęp do mikrofonu…')
    limit=setTimeout(()=>stop('Koniec oczekiwania · mikrofon wyłączony'),30000)
    try{
      const r=new S()
      r.processLocally=true
      if(r.processLocally!==true||await lokalnie(S)!=='available')throw Error()
      if(n!==nr||!widac())return
      if(pole.value.trim())return stop('Dokończ pytanie')
      etap('pakiet');faza='wejscie'
      const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false})
      if(n!==nr||!widac()){stream.getTracks().forEach(x=>x.stop());return}
      mik=stream;stt=r;etap('zgoda');faza='start'
      if(kompakt){pole.readOnly=true;poziom(stream)}
      const track=stream.getAudioTracks()[0]
      if(!track||track.readyState==='ended')return stop('Brak czynnego mikrofonu. Wybierz inne wejście.')
      etap('mikrofon')
      track.onended=()=>{if(r===stt)stop('Utracono mikrofon')}
      Object.assign(r,{lang:'pl-PL',continuous:false,interimResults:true,maxAlternatives:1})
      let wynik='',szkic='',pelny=false,poczatek=performance.now()
      r.onstart=()=>{if(stt===r){etap('start');stan('Słucham · mikrofon włączony')}}
      r.onaudiostart=()=>{if(stt===r)etap('audio')}
      r.onspeechstart=()=>{if(stt===r){etap('mowa');stan('Rozpoznaję wypowiedź · mikrofon włączony')}}
      r.onspeechend=()=>{if(stt===r){poczatek=performance.now();kompakt?.ustawStan('Przetwarzam…')}}
      r.onresult=e=>{
        if(stt!==r||!widac())return
        wynik=Array.from(e.results).filter(a=>a.isFinal).map(a=>a[0].transcript).join(' ')
        szkic=Array.from(e.results,a=>a[0].transcript).join(' ').trim()
        pelny=e.results.length>0&&Array.from(e.results).every(a=>a.isFinal)
        if(szkic)etap(pelny?'transkrypcja':'fragment')
        if(kompakt){
          pole.value=szkic
          pole.scrollLeft=pole.scrollWidth
        }
      }
      r.onerror=e=>{
        if(stt!==r)return
        const kod=Object.hasOwn(przyczyny,e.error)?e.error:'inne'
        pomiar.blad='stt-'+kod
        const zachowaj=szkic&&widac()&&kompakt
        stop((przyczyny[kod]??'Błąd rozpoznawania offline')+(zachowaj?' Sprawdź tekst przed wysłaniem.':'')+' · mikrofon wyłączony')
        if(zachowaj)pole.value=szkic
      }
      r.onend=()=>{
        if(stt!==r)return
        etap('koniec');stt=null;zwolnij()
        p.dataset.sttMs=Math.round(performance.now()-poczatek)
        if(!widac())return stop()
        if(!wynik.trim()&&!szkic)return stop('Nie rozpoznano słów. Spróbuj ponownie lub wpisz pytanie.')
        if(szkic&&!pelny){
          pole.value=szkic
          pole.focus()
          return stop('Sprawdź niepełny tekst i wyślij ręcznie.')
        }
        etap('final')
        rozpoznano(wynik.trim())
      }
      r.start(track)
    }catch(e){
      if(n!==nr)return
      if(pomiar)pomiar.blad=faza
      const msg=faza==='wejscie'?({NotAllowedError:'Chrome nie udostępnił mikrofonu. Sprawdź ustawienia witryny i systemu.',NotFoundError:'Brak urządzenia',NotReadableError:'Nie można otworzyć wejścia audio.'}[e.name]??'Nie udało się otworzyć mikrofonu.'):
        faza==='start'?'Mikrofon dostępny, ale Chrome nie uruchomił rozpoznawania offline.':'Sprawdź pakiet polski offline.'
      stop(msg+' · mikrofon wyłączony')
    }

  }
  const test=guzik(panel,kompakt?'Sprawdź odczyt':'🔊 POSŁUCHAJ WIESŁAWA',()=>czytaj('No cześć. Wiesław jestem. Jak mnie słyszysz, to znaczy, że wreszcie dali mi dojść do głosu.'))
  const mow=kompakt?.mikrofon??guzik(pasek,'🎙️ MÓW DO WIESŁAWA',()=>sluchaj())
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
  if(kompakt){
    ust.open=true
    ust.querySelector('summary').textContent='Głos'
    akcje.append(pasek)
    mow.onclick=()=>zajety?stop('Anulowano'):sluchaj()
    el(panel,'small','Mikrofon wysyła jedno pełne pytanie. W rozmowie swobodnej po odczycie znów zaczynam słuchać. Zatrzymasz mnie tym samym przyciskiem.')
    swobodna=guzik(panel,'Rozpocznij rozmowę swobodną',()=>{
      if(sesja)return stop()
      if(!auto.checked||!glos()||!widac())return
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
  mow.title='Jedno pytanie. Po rozpoznaniu zostanie wysłane do One, które odczyta odpowiedź.'
  auto.onchange=()=>{stop();odswiez()}
  const koniec=()=>stop()
  const uwaga=el(akcje,'small',kompakt?'Dyktowanie działa lokalnie i wysyła rozpoznane pytanie do One. Odczyt może usłyszeć ktoś obok.':'Głos odczytuje prywatne odpowiedzi na tym urządzeniu. Mikrofon słucha raz, tylko offline. Stop przerywa mowę.')
  uwaga.style.flexBasis='100%'
  const sprawdz=guzik(panel,'Sprawdź pakiet polski offline',async()=>{
    pakiet=await lokalnie(S);odswiez()
    if(pakiet==='downloadable')stan('Chrome wymaga polskiego pakietu offline. Bez niego działa odczyt i tekst.')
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
  lokalnie(S).then(v=>{pakiet=v;odswiez()})
  return {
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
      stan('Zastanawiam się · mikrofon wyłączony')
      return w=>{
        if(!w){if(n===nr){etap('bladOne');stop('Nie udało się odpowiedzieć')};return}
        if(!p.isConnected||n!==nr)return
        etap('odpowiedz')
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
export function zamontuj({miejsce,pole,rozmowa,signal,mikrofon,opcje,ustawStan,bezposrednio=false}){
 const pisz=miejsce.closest('.cz-pisz'),wyslij=pisz?.querySelector(':scope > button')
 if(!wyslij||(!mikrofon&&!pisz.querySelector('.cz-skroty'))||signal.aborted)return
 const el=(p,t,v='',c='')=>{const a=document.createElement(t);a.textContent=v;a.className=c;p.append(a);return a}
 const lektor=panelMowy({el,pisz,pole,wyslij,rozmowa,kompakt:mikrofon?{mikrofon,opcje,ustawStan,signal,miejsce}:null})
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
