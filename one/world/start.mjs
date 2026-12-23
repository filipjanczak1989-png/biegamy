import {gra,naped,ruch,petlaKlatek,sladKlatek,czasKlatki} from './gra.mjs'
const $=id=>document.getElementById(id)
const canvas=document.querySelector('canvas')
let swiat,g=gra(),biegnie=false,ostatni=0,klatki=0,od=0
let komunikat='',gest='',waznyDo=0,ostatniaProba=0
let brakObrazu=false
const adapter=ruch()
const petla=petlaKlatek(klatka)
let pomiar,slad
function resetPomiaru(){
  slad=sladKlatek()
  pomiar={klatki:0,pominiete:0,ponad150:0,maxRaf:0,maxKrok:0,seria:0,maxSeria:0,ostatnia:null}
}
resetPomiaru()
function zapiszPomiar(){
  const {ostatnia,...wynik}=pomiar
  canvas.dataset.pomiar=JSON.stringify({...wynik,wzorzec:slad.wzorzec(),slad:slad.odczyt()})
}
// Tylko ostatnia ukończona klatka. Czas wywołania renderera nie mierzy czasu pracy GPU.
let logikaMs=0,renderMs=0
function napis(id,tekst){
  const pole=$(id)
  if(pole.textContent!==tekst)pole.textContent=tekst
}
function opisPauzy(typ,ms=0){
  canvas.dataset.logikaMs=logikaMs.toFixed(2)
  canvas.dataset.renderMs=renderMs.toFixed(2)
  zapiszPomiar()
  canvas.dataset.pauza=typ
  canvas.dataset.opoznienie=String(Math.round(ms))
  $('oszczedny').hidden=brakObrazu||g.s.stan!=='pauza'||$('grafika').value==='Low'
}
const przycisk=a=>document.querySelector('[data-akcja="'+a+'"]')
function mow(t,stan='skupienie'){
  $('tekst').textContent=t
  BM_NEXT_ALIVE.ustaw($('trener'),stan,Math.max(1,g.s.monety))
}
function ustaw(){
  const rower=$('tryb').value==='rower'
  const sym=$('naped').options[1]
  sym.textContent=rower?'Trenażer • sym.':'Bieżnia • sym.'
  $('naped').options[2].disabled=rower
  if(rower)$('naped').value='symulator'
  $('skoki').hidden=$('tryb').value!=='przygoda'
  $('kadencja').max=rower?120:190
  $('kadencja').value=rower?80:150
  g=gra($('tryb').value,$('bez').checked)
  $('info').textContent=$('naped').value==='klawisze'?
    'Przytrzymaj ↑ lub W, żeby ruszyć. Zmień tor strzałkami. Spacja to skok, ↓ to przysiad.':
    'Symulacja bez sprzętu. Suwak reguluje rytm. Strzałki zmieniają tor. Esc kończy grę.'
  if(rower||$('tryb').value==='dzieci'||$('bez').checked)$('info').textContent=$('info').textContent.split('Spacja')[0]+' Gra bez skoków.'
  if(canvas.dataset.obraz==='procesor')$('info').textContent+=' Tu obraz liczy procesor, więc jest uproszczony.'
  wyswietl()
  rysuj(0)
}
function rysuj(dt){if(!brakObrazu)swiat.rysuj(g,dt)}
function wyswietl(){
  const s=g.s
  const metry=Math.floor(s.m)
  napis('metry',metry+' m')
  napis('czas',[Math.floor(s.t/60),Math.floor(s.t%60)].map(n=>String(n).padStart(2,'0')).join(':'))
  napis('punkty',String(s.wynik))
  const postep=document.querySelector('progress')
  if(postep.value!==metry)postep.value=metry
}
function start(){
  g=gra($('tryb').value,$('bez').checked)
  g.akcja('start')
  resetPomiaru()
  logikaMs=renderMs=0
  opisPauzy('')
  klatki=od=0
  $('fps').textContent=''
  adapter.reset()
  gest=''
  biegnie=false
  ostatni=0
  $('menu').hidden=true
  document.body.classList.add('gra')
  for(const id of ['pauza','stop','hud'])$(id).hidden=false
  $('pauza').textContent='Pauza'
  const jazda=g.s.tryb==='rower'
  przycisk('skok').hidden=jazda||g.s.tryb==='dzieci'||$('bez').checked
  przycisk('przysiad').hidden=jazda
  przycisk('bieg').hidden=$('naped').value!=='klawisze'
  przycisk('bieg').textContent=jazda?'Pedałuj':'Bieg'
  $('suwak').hidden=!przycisk('bieg').hidden
  mow('Najpierw spokojnie. Zbieraj obręcze i mijaj bramki.','witaj')
  $('start').blur()
  petla.start()
  rysuj(0)
  $('dalej').textContent='Ruszamy!'
  wyswietl()
}
function koniec(){
  if(!document.body.classList.contains('gra'))return
  petla.stop()
  zapiszPomiar()
  g.akcja('stop')
  $('oszczedny').hidden=true
  biegnie=false
  adapter.reset()
  document.body.classList.remove('gra')
  for(const id of ['pauza','stop','hud'])$(id).hidden=true
  $('menu').hidden=false
  $('fps').textContent=''
  $('info').textContent='Twój wynik w grze · '+$('metry').textContent+' · '+$('czas').textContent+' · '+g.s.wynik+' pkt · obręcze '+g.s.monety+' · bramki '+g.s.bramy
  $('start').textContent='Zagraj ponownie'
  mow(g.s.m>=800?'Cała pętla za nami. Brawo!':'Kończymy tutaj. Dzięki za wspólną trasę!','brawo')
  rysuj(0)
}
function pauza(powod,typ='reczna',ms=0){
  if(brakObrazu&&!powod)return
  if(g.s.stan!=='gra'&&g.s.stan!=='pauza')return
  klatki=od=0
  const stop=g.s.stan==='gra'||powod
  g.akcja(stop?'pauza':'start')
  if(stop)petla.stop()
  else{
    slad.wznow()
    pomiar.ostatnia=null
    pomiar.seria=0
    petla.start()
  }
  opisPauzy(stop?typ:'',ms)
  $('fps').textContent=''
  if(stop)$('liczby').textContent=ms?'Opóźnienie · '+Math.round(ms)+' ms':'Pauza'
  $('pauza').textContent=stop?'Wznów':'Pauza'
  $('dalej').textContent=stop?'Przerwa':'Wracamy'
  mow(powod||(stop?'Chwila przerwy. Trasa poczeka.':'Wracamy do gry.'),stop?'zegarek':'skupienie')
  biegnie=false
  gest=''
  komunikat=''
  adapter.reset()
  ostatni=0
}
function steruj(a){
  if(g.s.stan!=='gra')return
  if(a==='bieg'){biegnie=true;return}
  if($('naped').value==='ruch'){
    gest=a
    waznyDo=performance.now()+260
  }else g.akcja(a)
}
function sygnal(t){
  const n=+$('kadencja').value
  if(t-ostatniaProba>250){adapter.reset();komunikat=''}
  ostatniaProba=t
  if(t>waznyDo)gest=''
  const neutralny=komunikat!=='gra'
  const p={t,osoby:1,jakosc:1,x:gest==='lewo'?-.26:gest==='prawo'?.26:0,
    kadencja:neutralny?0:n,gest:neutralny?'stoj':['skok','przysiad'].includes(gest)?gest:'bieg'}
  const w=adapter.odczyt(p,t)
  if(w.stan==='utrata'){komunikat='';return 0}
  if(w.stan==='kalibracja'){komunikat='kalibracja';return 0}
  komunikat='gra'
  if(w.gest)g.akcja(w.gest)
  return w.ms
}
function klatka(t){
  const teraz=performance.now()
  const {baza,dt}=czasKlatki(t,teraz,ostatni)
  if(g.s.stan==='gra'){
    slad.krok(t,teraz,ostatni,pomiar.seria,logikaMs,renderMs,g.s.m)
    pomiar.klatki++
    if(pomiar.ostatnia!==null){
      const odstep=t-pomiar.ostatnia
      pomiar.maxRaf=Math.max(pomiar.maxRaf,odstep)
      if(odstep>150)pomiar.ponad150++
    }
    pomiar.ostatnia=t
    // Zachowaj rzeczywisty odstęp i limit pauzy również przy przeciążeniu GPU.
    if(!dt){
      ostatni=baza
      return
    }
    if(dt<=.5&&!swiat.gotowa()){
      pomiar.pominiete++
      pomiar.maxSeria=Math.max(++pomiar.seria,pomiar.maxSeria)
      return
    }
    pomiar.seria=0
    pomiar.maxKrok=Math.max(pomiar.maxKrok,dt*1000)
    ostatni=t
    const startKlatki=performance.now()
    const nap=$('naped').value
    const jazda=g.s.tryb==='rower'
    const k=nap==='klawisze'?(biegnie?(jazda?82:158):0):+$('kadencja').value
    const dane=naped(jazda?'rower':'bieg',k)
    const v=nap==='ruch'?sygnal(t):dane.ms
    const e=g.krok(dt,v)
    if(e==='przerwa'){
      const przyczyna=dt>.5?'klatka':'sygnal'
      pauza(dt>.5?'Obraz zwolnił. Wznów, gdy będziesz gotowy.':'Sprawdź sygnał i wznów grę.',przyczyna,dt>.5?dt*1000:0)
      return
    }
    else{
      if(e==='moneta')mow('Obręcz złapana. Dziesięć punktów!','liczy')
      if(e==='sukces')mow('Ładnie minięte!','brawo')
      if(e==='omin')mow('Następną przeszkodę możesz ominąć bokiem.','slucha')
      if(e==='brama'){
        zapiszPomiar()
        mow('Punkt kontrolny. Możesz zrobić przerwę.','brawo')
      }
      const z=g.naTrasie(Math.floor(g.s.m/25))
      const odleglosc=z.m-g.s.m
      if(odleglosc<=12 && odleglosc+dt*v>12){
        if(z.typ==='skok')mow('Niska barierka. Omiń ją albo użyj przycisku skoku.')
        if(z.typ==='unik')mow('Przed Tobą blok. Wybierz inny tor.')
        if(z.typ==='przysiad')mow('Wybierz przysiad lub wolny tor obok.')
      }
      const tekst={moneta:'Obręcz',skok:'Skok lub bok',unik:'Zmień tor',przysiad:'Przysiad lub bok',brama:'Brama'}[z.typ]
      napis('dalej',tekst+' · '+Math.ceil(z.m-g.s.m)+' m')
      napis('liczby',nap==='ruch'&&komunikat!=='gra'?'Kalibracja symulatora':
        (nap==='klawisze'?'Gra':'Symulacja')+' · '+(g.s.v*3.6).toFixed(1)+' km/h'+(jazda?' · '+dane.wat+' W':''))
      wyswietl()
      if(g.s.stan==='koniec'){koniec();return}
    }
    const render=performance.now()
    logikaMs=render-startKlatki
    rysuj(dt)
    renderMs=performance.now()-render
    if(!od)od=t
    else klatki++
    if(t-od>1500){
      zapiszPomiar()
      $('fps').textContent=Math.round(klatki*1000/(t-od))+' FPS'
      od=t
      klatki=0
    }
  }
}
async function uruchom(){
  const {krajobraz}=await import('./swiat.mjs')
  swiat=krajobraz(canvas)
  if(navigator.deviceMemory<=4)$('grafika').value='Low'
  swiat.jakosc($('grafika').value)
  ustaw()
  $('start').disabled=false
  $('start').onclick=()=>{komunikat='';start()}
  $('tryb').onchange=$('naped').onchange=$('bez').onchange=ustaw
  $('grafika').onchange=()=>{if(swiat.jakosc($('grafika').value))rysuj(0)}
  $('pora').onchange=()=>{swiat.pora($('pora').value);rysuj(0)}
  $('stop').onclick=koniec
  $('pauza').onclick=()=>{pauza();$('pauza').blur()}
  window.addEventListener('resize',()=>{swiat.rozmiar();rysuj(0)})
  $('oszczedny').onclick=()=>{
    if(brakObrazu||g.s.stan!=='pauza')return
    $('grafika').value='Low'
    swiat.jakosc('Low')
    rysuj(0)
    $('oszczedny').hidden=true
    $('pauza').focus()
    mow('Lżejsza grafika gotowa. Wznów, kiedy chcesz.')
  }
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    brakObrazu=true
    pauza('Utracono obraz. Możesz poczekać albo zakończyć grę.','webgl')
    $('pauza').disabled=$('start').disabled=true
    $('info').textContent='Czekam na przywrócenie obrazu.'
  })
  canvas.addEventListener('webglcontextrestored',()=>{
    try{
      brakObrazu=false
      swiat.jakosc($('grafika').value,true)
      rysuj(0)
      $('pauza').disabled=$('start').disabled=false
      if(g.s.stan==='pauza'){
        opisPauzy('odzyskano')
        mow('Obraz wrócił. Wybierz Wznów albo Stop.')
      }else if(g.s.stan==='gotowy')ustaw()
    }catch{
      brakObrazu=true
      $('info').textContent='Nie można odzyskać obrazu. Otwórz trasę ponownie.'
      mow('Nie udało się odzyskać obrazu. Zakończ grę.')
    }
  })
  const klawisze={ArrowLeft:'lewo',ArrowRight:'prawo',ArrowDown:'przysiad',Space:'skok',ArrowUp:'bieg',KeyW:'bieg'}
  addEventListener('keydown',e=>{
    if(e.code==='Escape')koniec()
    if(e.code==='Space'&&document.activeElement?.tagName==='BUTTON')return
    if(e.repeat||!$('menu').hidden||(e.target.tagName==='INPUT'&&e.code!=='KeyP'))return
    if(e.code==='KeyP')pauza()
    if(klawisze[e.code]){e.preventDefault();steruj(klawisze[e.code])}
  })
  addEventListener('keyup',e=>{if(klawisze[e.code]==='bieg')biegnie=false})
  for(const b of document.querySelectorAll('[data-akcja]')){
    b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);steruj(b.dataset.akcja)}
    b.onlostpointercapture=()=>{if(b.dataset.akcja==='bieg')biegnie=false}
    b.onclick=e=>{if(e.detail===0&&b.dataset.akcja!=='bieg')steruj(b.dataset.akcja)}
  }
  function ukryj(){if(g.s.stan==='gra')pauza('Pauza po opuszczeniu gry.','widok')}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)ukryj()})
  addEventListener('blur',ukryj)
}
uruchom().catch(e=>{
  $('info').textContent='Nie można otworzyć trasy. Sprawdź WebGL 2 i instalację Three.js.'
  console.error(e.message)
})