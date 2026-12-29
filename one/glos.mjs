import {wymowa} from './wymowa.mjs'
// Wyłącznie teksty publiczne. Nie przyjmujemy danych klienta ani tekstu z profilu.
export const kwestie=Object.freeze({
  trener:'Cześć, tu Wiesław! Trener starej szkoły. Gwizdek mam, ale sąsiedzi prosili, żeby został w kieszeni.',
  my:'W BiegaMy łączymy trening, spotkania i pomaganie. Możesz zacząć od jednej spokojnej wizyty.',
  studio:'Wybierasz termin w Moich wizytach. Gdy zabraknie miejsc, możesz zapisać się na listę oczekujących.',
  sala:'W tej konfiguracji mamy dwie bieżnie, dwa rowery i orbitrek. Recepcja przypisuje miejsce. Maszynę obsługujesz ręcznie.',
  lustro:'W Smart Mirror pokazuję ruch i prowadzę serię. Powtórzenia potwierdzasz samodzielnie. Kamera nie ocenia Twojej techniki.',
  gra:'W BiegaMy World czeka trasa nad jeziorem. Punkty zostają w grze, a kilometry z gry nie zasilają zbiórek.',
  plan:'W Coach Pro trener rozpisuje tempo, odcinki i przerwy. W historii biegu możesz opisać każde powtórzenie.',
  klub:'Biegać można w pojedynkę. Pogadać po biegu lepiej razem. W tej wersji rozmowy ćwiczymy na kontach testowych.',
  dobro:'Miasto Dobra łączy bieganie z pomocą. Każda akcja ma własne zasady. Podczas pokazu niczego nie doliczamy.',
  koniec:'Od czego zaczniemy? Zapytaj w recepcji o krótką serię z Wiesławem. Ja już mam czapkę na głowie!'
})
export const publiczne=Object.freeze([
  'Tu Wiesław. Sprawdzamy głos. Gwizdek ma dziś wolne.',
  'Zacznijmy spokojnie. Zrób miejsce na ruch i rozgrzej się.',
  'Pierwsza seria za nami. Odpocznij przed kolejną.',
  'Obie serie za nami! Dobra robota.',
  'Ruszamy. Własne tempo, bez pośpiechu.',
  'Druga seria. Liczymy tylko potwierdzone ruchy.',
  ...Object.values(kwestie)
])
const klasy=['bezpieczenstwo','awaria','trener','sesja','komentarz','promocja']
// Wspólna kolejka. Każde zatrzymanie unieważnia spóźnione zdarzenia.
export function kolejka(zacznij,zmiana,teraz=()=>performance.now()){
  const lista=[]
  let numer=0,aktywny,od,czas=0,pauza=false,gra=false
  const ms=()=>czas+(gra&&!pauza?teraz()-od:0)
  function stop(){
    numer++
    lista.length=0
    const poprzedni=aktywny
    aktywny=null
    czas=0
    gra=pauza=false
    poprzedni?.stop()
    zmiana('stop')
  }
  function dalej(){
    if(aktywny||!lista.length)return
    const {w,priorytet}=lista.shift()
    const id=++numer
    czas=0
    // Zajmij kanał przed wywołaniem adaptera. Może od razu zgłosić koniec.
    let uchwyt,przerwano=false
    aktywny={
      priorytet,
      stop(){przerwano=true;uchwyt?.stop()},
      pauza(tak){uchwyt?.pauza(tak)}
    }
    zmiana('czeka',w)
    if(przerwano)return
    function odbierz(stan,dane){
      if(id!==numer)return
      if(stan==='start'){
        if(gra)return
        od=teraz()
        gra=true
      }
      if(stan==='usta'&&(!gra||pauza))return
      if(stan==='koniec'||stan==='blad'){
        czas=ms()
        numer++
        aktywny=null
        gra=pauza=false
        zmiana(stan,w,dane)
        dalej()
        return
      }
      zmiana(stan,w,dane)
    }
    try{
      uchwyt=zacznij(w,odbierz)
    }catch{
      odbierz('blad')
    }
    if(przerwano)uchwyt?.stop()
  }
  return {ms,stop,dodaj(w,zastap=false){
    const priorytet=klasy.indexOf(w?.klasa??'sesja')
    if(priorytet<0)return false
    // Polecenie realizatora zastępuje równorzędną wypowiedź. Starsze wskazówki tracą aktualność.
    if(aktywny&&(priorytet<aktywny.priorytet||(zastap&&priorytet===aktywny.priorytet)))stop()
    if(lista.length>=20){
      if(lista.at(-1).priorytet<=priorytet)return false
      lista.pop()
    }
    const i=lista.findIndex(x=>x.priorytet>priorytet)
    lista.splice(i<0?lista.length:i,0,{w,priorytet})
    dalej()
    return true
  },pauza(){
    if(!gra||!aktywny)return
    if(!pauza)czas=ms()
    else od=teraz()
    pauza=!pauza
    aktywny.pauza(pauza)
    zmiana(pauza?'pauza':'wznow')
  }}
}
export function polskie(synteza){
  return synteza?.getVoices().filter(v=>v.localService===true&&/^pl(-PL)?$/i.test(v.lang))??[]
}
export function otwarcie(probki){
  let suma=0
  for(const x of probki)suma+=x*x
  return Math.min(4,Math.round(20*Math.sqrt(suma/probki.length)))||0
}

export function lektor({api,el,lista,rodzic,sygnal,pokaz,zatrzymano=()=>{},sterowanie=true,poEmisji=()=>{}}){
  const syn=globalThis.speechSynthesis
  const pamiec=new Map()
  const wybierz=lista(rodzic,'Głos',[['auto','Automatyczny · lokalny']])
  const tempo=lista(rodzic,'Tempo',[['0.85','Spokojne'],['1','Normalne'],['1.15','Żwawe']],'1')
  const opis=el(rodzic,'output','Sprawdzam głosy…')
  let modele=[],audio,wyciszony=false,klatka,obecny,kanal='',rozpoczeto=false
  function odswiez(){
    const poprzedni=wybierz.value
    wybierz.length=1
    for(const m of modele)el(wybierz,'option','Piper · '+m).value=m
    for(const v of polskie(syn))el(wybierz,'option',v.name).value='system:'+v.voiceURI
    wybierz.value=poprzedni
    if(wybierz.selectedIndex<0)wybierz.selectedIndex=0
    if(!rozpoczeto)opis.textContent=wybierz.length>1?'Dostępne głosy lokalne':'Brak lokalnego głosu polskiego. Zostają napisy.'
  }
  syn?.addEventListener('voiceschanged',odswiez,{signal:sygnal})
  odswiez()
  api('glos',{}).then(m=>{if(!sygnal.aborted){modele=m;odswiez()}}).catch(()=>{})
  let sprawdzWznowienie
  function pauzaLubWznow(){
    if(sprawdzWznowienie)return sprawdzWznowienie()
    silnik.pauza()
  }
  function zacznij(w,zdarzenie){
    let koniec=false,zrodlo,raf,glos,limit,usta
    const wybor=wybierz.value
    const model=wybor==='auto'?modele[0]:modele.find(m=>m===wybor)
    const predkosc=Number(tempo.value)
    function sprzataj(){
      koniec=true
      sprawdzWznowienie=null
      clearTimeout(limit)
      cancelAnimationFrame(raf)
      clearTimeout(usta)
      if(zrodlo){
        zrodlo.onended=null
        zrodlo.stop()
        zrodlo.disconnect()
        if(audio.state==='suspended')audio.resume().catch(()=>{})
      }
      if(glos){
        glos.onend=glos.onerror=glos.onstart=glos.onboundary=null
        syn.cancel()
        if(syn.paused)syn.resume()
      }
    }
    function zakoncz(stan){
      if(koniec)return
      sprzataj()
      zdarzenie(stan)
    }
    const doPamieci=w.publiczny===true&&w.wersja===undefined&&publiczne.includes(w.tekst)
    async function dopuszczona(){
      if(koniec)return false
      if(doPamieci)return true
      let stan
      try{stan=await api('odcinek',{})}catch{}
      if(koniec)return false
      const wpis=stan?.dziennik?.at(-1)
      if(Number.isSafeInteger(w.wersja)&&stan?.zgoda===true&&stan.wersja===w.wersja&&
         wpis?.mowa===true&&wpis.tekst===w.tekst)return true
      silnik.stop()
      opis.textContent='Nie potwierdzono zgody. Emisja zatrzymana.'
      return false
    }
    async function system(){
      if(!await dopuszczona())return
      if(koniec)return
      const glosy=polskie(syn)
      const v=wybor==='auto'?glosy[0]:glosy.find(x=>'system:'+x.voiceURI===wybor)
      if(!v)return zakoncz('blad')
      glos=new SpeechSynthesisUtterance(wymowa(w.tekst))
      glos.voice=v
      glos.lang='pl-PL'
      glos.rate=predkosc
      glos.onstart=()=>{clearTimeout(limit);zdarzenie('start',v.name)}
      glos.onboundary=e=>{
        if(e.name!=='word')return
        zdarzenie('usta',2)
        clearTimeout(usta)
        usta=setTimeout(()=>zdarzenie('usta',0),115)
      }
      glos.onerror=()=>zakoncz('blad')
      glos.onend=()=>zakoncz('koniec')
      clearTimeout(limit)
      limit=setTimeout(()=>zakoncz('blad'),5000)
      syn.speak(glos)
    }
    async function graj(){
      if(koniec)return
      if(wyciszony)return zakoncz('blad')
      limit=setTimeout(()=>zakoncz('blad'),10000)
      if(!model)return system()
      try{
        audio??=new AudioContext()
        await audio.resume()
        if(koniec)return
        const klucz=model+'|'+w.tekst
        let bufor=doPamieci&&pamiec.get(klucz)
        if(!bufor){
          const wav=await api('glos',{model,tekst:w.tekst,wersja:w.wersja})
          if(koniec)return
          if(!wav)throw Error()
          bufor=await audio.decodeAudioData(Uint8Array.from(atob(wav),c=>c.charCodeAt(0)).buffer)
          if(koniec)return
          if(doPamieci&&bufor.length*bufor.numberOfChannels*4<=2_000_000){
            if(pamiec.size>=6)pamiec.delete(pamiec.keys().next().value)
            pamiec.set(klucz,bufor)
          }
        }
        if(!await dopuszczona()||koniec)return
        zrodlo=audio.createBufferSource()
        zrodlo.buffer=bufor
        zrodlo.playbackRate.value=predkosc
        const miernik=audio.createAnalyser()
        miernik.fftSize=1024
        const probki=new Float32Array(1024)
        zrodlo.connect(miernik).connect(audio.destination)
        zrodlo.onended=()=>zakoncz('koniec')
        clearTimeout(limit)
        zrodlo.start()
        zdarzenie('start',model)
        let ostatni=-1
        function mierz(){
          miernik.getFloatTimeDomainData(probki)
          const u=otwarcie(probki)
          if(u!==ostatni)zdarzenie('usta',u)
          ostatni=u
          raf=requestAnimationFrame(mierz)
        }
        mierz()
      }catch(e){
        if(koniec)return
        if(['401','403','409'].includes(e.message)){
          sprzataj()
          silnik.stop()
          opis.textContent='Dostęp wygasł. Otwórz widok ponownie.'
          return
        }
        // Nie przechodź na syntezę prywatnej treści po utracie kontaktu z usługą zgód.
        return system()
      }
    }
    queueMicrotask(()=>graj().catch(()=>zakoncz('blad')))
    // Zegar i animacja pozostają zatrzymane aż do odpowiedzi usługi.
    // Nie używamy zakończonego odczytu do wznowienia kolejnej wypowiedzi.
    let sprawdzam=false
    async function potwierdz(){
      if(sprawdzam||koniec)return
      sprawdzam=true
      opis.textContent='Sprawdzam zgodę na wznowienie…'
      limit=setTimeout(()=>{
        if(koniec)return
        silnik.stop()
        opis.textContent='Nie potwierdzono zgody. Emisja zatrzymana.'
      },5000)
      if(!await dopuszczona()||koniec)return
      clearTimeout(limit)
      sprawdzam=false
      silnik.pauza()
    }
    return {stop:sprzataj,pauza:tak=>{
      sprawdzWznowienie=tak&&!doPamieci?potwierdz:null
      if(glos)tak?syn.pause():syn.resume()
      if(zrodlo)(tak?audio.suspend():audio.resume()).catch(()=>zakoncz('blad'))
    }}
  }
  function zegar(){
    opis.textContent=kanal+' · '+(silnik.ms()/1000).toFixed(1).replace('.',',')+' s'
    klatka=setTimeout(zegar,200)
  }
  const silnik=kolejka(zacznij,(stan,w,dane)=>{
    if(stan==='usta')return pokaz({usta:dane})
    clearTimeout(klatka)
    if(pauza)pauza.textContent=stan==='pauza'?'Wznów':'Pauza'
    if(stan==='czeka'){
      rozpoczeto=true
      obecny=w
      opis.textContent='Przygotowuję głos…'
    }else if(stan==='start'||stan==='wznow'){
      if(stan==='start')kanal=dane
      pokaz({...obecny,mowa:true})
      zegar()
    }else if(stan==='pauza'){
      opis.textContent='Pauza'
      pokaz({...obecny,mowa:true,pauza:true})
    }else{
      obecny=null
      pokaz(stan==='blad'?w:null)
      if(stan==='blad'||stan==='koniec')poEmisji(stan==='koniec')
      opis.textContent=stan==='blad'?(wyciszony?'Wyciszono · napisy':'Głos niedostępny · napisy'):stan==='stop'?'Zatrzymano':'Koniec · '+(silnik.ms()/1000).toFixed(1)+' s'
    }
  })
  function guzik(tekst,akcja){
    if(!sterowanie)return null
    const b=el(rodzic,'button',tekst)
    b.onclick=akcja
    return b
  }
  const pauza=guzik('Pauza',pauzaLubWznow)
  const wycisz=guzik('Wycisz',()=>{
    wyciszony=!wyciszony
    silnik.stop()
    wycisz.textContent=wyciszony?'Włącz dźwięk':'Wycisz'
    opis.textContent=wyciszony?'Wyciszono':'Dźwięk włączony'
  })
  guzik('Stop',()=>{
    silnik.stop()
    zatrzymano()
  })
  function mow(w){
    if(sygnal.aborted)return
    return silnik.dodaj(w,true)
  }
  guzik('Odsłuch',()=>mow({tekst:'Tu Wiesław. Sprawdzamy głos. Gwizdek ma dziś wolne.',gest:'witaj',publiczny:true}))
  sygnal.addEventListener('abort',()=>{
    silnik.stop()
    pamiec.clear()
    audio?.close().catch(()=>{})
  },{once:true})
  return {...silnik,mow,pauza:pauzaLubWznow}
}
