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

export function prezentacja({root,el,lista,api,powrot,sygnal,stanowiska}){
  root.replaceChildren()
  const pasek=el(root,'div','','wiersz')
  el(pasek,'h1','Czesław oprowadza')
  const wybor=lista(pasek,'Trasa pokazu',[['pelna','Poznaj BiegaMy'],['skrot','Krótka wizyta']])
  const dzwiek=lista(pasek,'Prowadzenie',[['glos','Głos i tekst'],['tekst','Tylko tekst']])
  const ekran=el(root,'section','','pokazStudia')
  const naglowek=el(ekran,'h2','Wybierz trasę i uruchom pokaz')
  const scena=el(ekran,'iframe')
  scena.title='Czesław w studiu'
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
  let koniec,ostatni=null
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
    const trwa=stan!=='koniec'
    start.hidden=wybor.disabled=dzwiek.disabled=trwa
    pauza.hidden=dalej.hidden=stop.hidden=!trwa
    naglowek.textContent=trwa?(i+1)+' / '+n+' · '+w.tytul:'Pokaz zakończony'
    tekst.textContent=w?.tekst??'Możesz wybrać inną trasę lub wrócić do studia.'
    pauza.textContent=stan==='pauza'?'Powtórz i wznów':'Pauza'
    if(!trwa&&!sygnal.aborted){
      start.focus()
      if(document.fullscreenElement===ekran)document.exitFullscreen().catch(()=>{})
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
  if(document.fullscreenEnabled&&ekran.requestFullscreen){
    const pelny=przycisk(pasek,'Pełny ekran',async()=>{
      try{await ekran.requestFullscreen()}
      catch{pelny.textContent='Pełny ekran niedostępny';pelny.disabled=true}
    })
    document.addEventListener('fullscreenchange',()=>{
      if(document.fullscreenElement!==ekran)gra.stop()
    },{signal:sygnal})
  }
  przycisk(pasek,'Wróć do studia',()=>{gra.stop();powrot()})
  window.addEventListener('keydown',e=>{if(e.key==='Escape')gra.stop()},{signal:sygnal})
  document.addEventListener('visibilitychange',()=>{if(document.hidden)gra.stop()},{signal:sygnal})
  sygnal.addEventListener('abort',gra.stop,{once:true})
}
