import {lektor,kwestie} from './glos.mjs'
const tytuly={trener:'Poznajmy się',my:'BiegaMy',studio:'Pierwsza wizyta',sala:'Pięć stanowisk',lustro:'Smart Mirror',gra:'BiegaMy World',plan:'Coach Pro',klub:'Społeczność',dobro:'Miasto Dobra',koniec:'Twój pierwszy krok'}
export function scenariusz(skrot,stanowiska){
  const sala=['bieznia-01','bieznia-02','rower-01','rower-02','orbitrek-01'].every(id=>stanowiska.includes(id))
  const klucze=skrot?['trener','studio','sala','lustro','gra','koniec']:Object.keys(kwestie)
  return klucze.filter(k=>k!=='sala'||sala).map(k=>({
    tytul:tytuly[k],tekst:kwestie[k],gest:k==='trener'?'witaj':k==='koniec'?'brawo':'mowi',
    klasa:'promocja',publiczny:true
  }))
}
// Brak automatycznego wznowienia po wyjściu z ekranu.
export function pokazScen(publikuj,przerwij,zmiana,timer=setTimeout,anuluj=clearTimeout){
  let lista=[],i=0,numer=0,zegar,stan='gotowy'
  function zmien(s){
    stan=s
    zmiana(s,lista[i],i,lista.length)
  }
  function wycisz(){
    numer++
    anuluj(zegar)
    przerwij()
  }
  function stop(){
    wycisz()
    lista=[]
    i=0
    zmien('koniec')
  }
  function odtworz(){
    wycisz()
    const nr=numer,w=lista[i]
    zmien('trwa')
    function dalej(ms){
      if(numer!==nr||stan!=='trwa')return
      anuluj(zegar)
      zegar=timer(()=>{if(nr===numer)nastepne()},ms)
    }
    const napisy=()=>dalej(Math.max(6000,w.tekst.length*85))
    // Brak zdarzenia końca głosu nie może zablokować dalszych plansz.
    dalej(40000)
    try{publikuj(w,ok=>ok?dalej(900):napisy())}catch{napisy()}
  }
  function nastepne(){
    if(!lista.length)return
    if(++i>=lista.length)return stop()
    if(stan==='pauza')zmien('pauza')
    else odtworz()
  }
  function pauza(){
    if(stan==='trwa'){wycisz();zmien('pauza')}
    else if(stan==='pauza')odtworz()
  }
  return {start(w){if(!w.length)return stop();lista=w;i=0;odtworz()},stop,pauza,nastepne}
}

// Przeglądarka może dać pełny ekran, odmówić go, nie znać (telefony Apple) albo nigdy nie odpowiedzieć. Dlatego pokaz od razu
// wypełnia okno, a prawdziwy pełny ekran przejmuje obraz, gdy nadejdzie. Zgoda spóźniona po zamknięciu jest odsyłana.
export function calyEkran({element,zmiana,poWyjsciu,sygnal,dokument=document,timer=setTimeout,anuluj=clearTimeout}){
  let stan='strona',zegar
  const pelny=()=>dokument.fullscreenElement===element
  const oddaj=()=>dokument.exitFullscreen().catch(()=>{})
  function ustaw(s,powod=''){
    anuluj(zegar)
    stan=s
    if(s==='okno')element.dataset.widok='okno'
    else delete element.dataset.widok
    zmiana(s,powod)
  }
  const zostajeOkno=powod=>{if(stan==='okno')ustaw('okno',powod)}
  function sprawdz(){
    if(pelny()){
      if(stan==='strona')oddaj()
      else if(stan==='okno')ustaw('pelny')
    }else if(stan==='pelny'){
      ustaw('strona')
      poWyjsciu()
    }
  }
  async function otworz(){
    if(stan!=='strona')return
    ustaw('okno')
    if(!dokument.fullscreenEnabled||!element.requestFullscreen)return zostajeOkno('brak')
    zegar=timer(()=>zostajeOkno('cisza'),2000)
    try{
      await element.requestFullscreen()
      sprawdz()
    }catch{zostajeOkno('odmowa')}
  }
  function zamknij(){
    if(stan==='strona')return
    ustaw('strona')
    if(pelny())oddaj()
  }
  dokument.addEventListener('fullscreenchange',sprawdz,{signal:sygnal})
  sygnal.addEventListener('abort',()=>anuluj(zegar),{once:true})
  return {otworz,zamknij}
}

export function prezentacja({root,el,lista,api,powrot,sygnal,stanowiska}){
  root.replaceChildren()
  const pasek=el(root,'div','','wiersz')
  el(pasek,'h1','Wiesław oprowadza')
  const wybor=lista(pasek,'Trasa pokazu',[['pelna','Poznaj BiegaMy'],['skrot','Krótka wizyta']])
  const dzwiek=lista(pasek,'Prowadzenie',[['glos','Głos i tekst'],['tekst','Tylko tekst']])
  const ekran=el(root,'section','','pokazStudia')
  const naglowek=el(ekran,'h2','Wybierz trasę i uruchom pokaz')
  const scena=el(ekran,'iframe')
  scena.title='Wiesław w studiu'
  scena.src='/podcast.html#pokaz'
  const tekst=el(ekran,'p','Pokaz bez danych klientów. Dźwięk jest opcjonalny.')
  tekst.setAttribute('aria-live','polite')
  const sterowanie=el(ekran,'div','','wiersz')
  const glosy=el(root,'div','','wiersz')
  dzwiek.onchange=()=>{glosy.hidden=dzwiek.value==='tekst'}
  function przycisk(p,t,f,klasa=''){
    const b=el(p,'button',t,klasa)
    b.onclick=f
    return b
  }
  let koniec,ostatni=null,trwa=false,rozwiniety=false
  function animuj(w){
    if(w?.usta===undefined)ostatni=w
    scena.contentWindow?.postMessage({typ:'napis',...w},location.origin)
  }
  scena.onload=()=>{if(!sygnal.aborted)animuj(ostatni)}
  const mowa=lektor({api,el,lista,rodzic:glosy,sygnal,pokaz:animuj,
    sterowanie:false,poEmisji:ok=>koniec?.(ok)})
  const gra=pokazScen((w,gotowe)=>{
    koniec=gotowe
    animuj(w)
    if(dzwiek.value==='tekst'||!mowa.mow(w))gotowe(false)
  },()=>{koniec=null;mowa.stop()},(stan,w,i,n)=>{
    trwa=stan!=='koniec'
    uloz()
    start.hidden=wybor.disabled=dzwiek.disabled=trwa
    pauza.hidden=dalej.hidden=stop.hidden=!trwa
    naglowek.textContent=trwa?(i+1)+' / '+n+' · '+w.tytul:'Pokaz zakończony'
    tekst.textContent=w?.tekst??'Możesz wybrać inną trasę lub wrócić do studia.'
    pauza.textContent=stan==='pauza'?'Powtórz i wznów':'Pauza'
    if(!trwa&&!sygnal.aborted){
      start.focus()
      widok.zamknij()
    }
    if(stan==='trwa'&&innerWidth<=720)ekran.scrollIntoView({block:'start'})
  })
  const start=przycisk(sterowanie,'Rozpocznij pokaz',()=>{
    gra.start(scenariusz(wybor.value==='skrot',stanowiska))
    pauza.focus()
  },'glowny')
  const pauza=przycisk(sterowanie,'Pauza',gra.pauza)
  const dalej=przycisk(sterowanie,'Pomiń segment',gra.nastepne)
  const stop=przycisk(sterowanie,'Stop',gra.stop,'glowny')
  pauza.hidden=dalej.hidden=stop.hidden=true
  const zwin=przycisk(sterowanie,'Zamknij pełny ekran',()=>{widok.zamknij();rozwin.focus()})
  const uwaga=el(sterowanie,'span','','uwagaEkranu')
  uwaga.setAttribute('aria-live','polite')
  function uloz(){
    zwin.hidden=trwa||!rozwiniety
    uwaga.hidden=trwa||!uwaga.textContent
  }
  uloz()
  const widok=calyEkran({element:ekran,sygnal,poWyjsciu:gra.stop,zmiana:(stan,powod)=>{
    rozwiniety=stan!=='strona'
    uwaga.textContent=!powod?'':powod==='brak'?'Pokaz wypełnia okno. Ta przeglądarka nie ma pełnego ekranu.':
      'Pokaz wypełnia okno, bo przeglądarka nie włączyła pełnego ekranu.'+(matchMedia('(pointer:fine)').matches?' Pomoże klawisz F11.':'')
    uloz()
  }})
  const rozwin=przycisk(pasek,'Pełny ekran',()=>{widok.otworz();(trwa?pauza:start).focus()})
  przycisk(pasek,'Wróć do studia',()=>{gra.stop();powrot()})
  window.addEventListener('keydown',e=>{if(e.key==='Escape')gra.stop()},{signal:sygnal})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)gra.stop()},{signal:sygnal})
  sygnal.addEventListener('abort',gra.stop,{once:true})
}
