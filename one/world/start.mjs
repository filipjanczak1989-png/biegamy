import {szlaki,proba,komunikat as ocena} from './trasy.mjs'
import {portret} from './portret.mjs'
import {regulator,gra,naped,ruch,petlaKlatek,sladKlatek,czasKlatki} from './gra.mjs'
const $=id=>document.getElementById(id)
const canvas=document.querySelector('canvas')
let swiat,g=gra(),biegnie=false,ostatni=0,klatki=0,od=0
let komunikat='',gest='',waznyDo=0,ostatniaProba=0
let brakObrazu=false
const adapter=ruch()
const wyniki=new Map()
let przebieg,poprzedni,klucz,plan=''
const wariant=()=>['szlak','tryb','naped'].map(id=>$(id).value).join('/')+'/'+$('bez').checked
function celSesji(){
  const czas=wyniki.get(wariant())?.[160]
  napis('wczoraj',(czas?'Duch poprzedniej pętli · '+czas.toFixed(2)+' s':'Duch pojawi się po ukończeniu pętli w tej sesji.')+(plan?' · '+plan:''))
}
window.addEventListener('message',e=>{
  if(parent===window||e.source!==parent||e.origin!==location.origin||e.data?.typ!=='planWorld')return
  plan=String(e.data.plan).slice(0,100)
  celSesji()
})
if(parent!==window)parent.postMessage({typ:'gotowyWorld'},location.origin)
let sterownik=regulator('przygoda')
const trzymane=new Set()
function nastaw(v){
  sterownik.ustaw(v)
  $('nastawa').max=sterownik.max
  $('nastawa').value=sterownik.cel
  napis('cel',sterownik.cel.toFixed(1).replace('.',',')+' km/h')
  $('minus').disabled=sterownik.cel<=1
  $('plus').disabled=sterownik.cel>=sterownik.max
}
function zatrzymaj(){
  trzymane.clear()
  biegnie=false
  sterownik.reset()
  napis('kmh','0,0')
}
const petla=petlaKlatek(klatka)
let pomiar,slad
function resetPomiaru(){
  slad=sladKlatek()
  pomiar={klatki:0,pominiete:0,ponad150:0,maxRaf:0,maxKrok:0,seria:0,maxSeria:0,ostatnia:null}
}
resetPomiaru()
function zapiszPomiar(){
  const {ostatnia,...wynik}=pomiar
  if(swiat)canvas.dataset.scena=JSON.stringify(swiat.info())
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
  $('swiatlo').disabled=g.s.stan==='pauza'
  $('oszczedny').hidden=brakObrazu||g.s.stan!=='pauza'||$('grafika').value==='Low'
}
const przycisk=a=>document.querySelector('[data-akcja="'+a+'"]')
// World wypowiada wyłącznie bieżące komunikaty gry, przy użyciu lokalnego polskiego głosu.
const syn=window.speechSynthesis
let glos,wypowiedz
function glosy(){
  glos=syn?.getVoices().find(v=>v.localService&&/^pl(-|$)/i.test(v.lang))
  $('lekt').disabled=!glos
  if(!glos)$('lekt').checked=false
  napis('stanGlosu',glos?'Napisy · głos lokalny dostępny':'Napisy · brak polskiego głosu lokalnego')
}
glosy()
syn?.addEventListener('voiceschanged',glosy)
function cisza(){
  if(!wypowiedz)return
  wypowiedz=null
  syn.cancel()
  $('trener').classList.remove('mowa')
  $('trener').querySelector('.cz-postac').dataset.usta='0'
}
$('lekt').onchange=cisza
function powiedz(tekst){
  if(!$('lekt').checked||!glos)return
  const w=wypowiedz=new SpeechSynthesisUtterance(tekst)
  const trener=$('trener'),twarz=trener.querySelector('.cz-postac')
  w.voice=glos
  w.lang=glos.lang
  const poza=trener.dataset.stan
  const usta=twarz.dataset.usta
  w.onstart=()=>{
    if(w!==wypowiedz)return
    trener.classList.add('mowa')
    if(poza==='skupienie')BM_NEXT_ALIVE.ustaw(trener,'mowi')
    twarz.dataset.usta='2'
  }
  w.onboundary=e=>{
    if(w!==wypowiedz)return
    const c=tekst.slice(e.charIndex).match(/[aeiouyóąę]/i)?.[0]
    twarz.dataset.usta=!c?'0':/[ouó]/i.test(c)?'3':/[aą]/i.test(c)?'4':'2'
  }
  w.onend=w.onerror=()=>{
    if(w!==wypowiedz)return
    wypowiedz=null
    trener.classList.remove('mowa')
    BM_NEXT_ALIVE.ustaw(trener,poza,Math.max(1,g.s.monety))
    twarz.dataset.usta=usta
  }
  syn.speak(w)
}
portret($('trener'))
function mow(t,stan='skupienie'){
  cisza()
  $('tekst').textContent=t
  BM_NEXT_ALIVE.ustaw($('trener'),stan,Math.max(1,g.s.monety))
  if(!document.hidden)powiedz(t)
}
function ustaw(){
  celSesji()
  const rower=$('tryb').value==='rower'
  const sym=$('naped').options[1]
  sym.textContent=rower?'Trenażer • sym.':'Bieżnia • sym.'
  $('naped').options[2].disabled=rower
  if(rower&&$('naped').value==='ruch')$('naped').value='symulator'
  $('skoki').hidden=$('tryb').value!=='przygoda'
  $('kadencja').max=rower?120:190
  $('kadencja').value=rower?80:150
  g=gra($('tryb').value,$('bez').checked)
  sterownik=regulator(g.s.tryb)
  nastaw(sterownik.cel)
  $('info').textContent=$('naped').value==='klawisze'?
    'Trzymaj W lub ↑, puść, by zwolnić. + / − zmienia cel do '+sterownik.max+' km/h. ← → zmieniają tor. Spacja to skok, ↓ to przysiad.':
    'Symulacja bez sprzętu. Suwak reguluje rytm. Strzałki zmieniają tor. Esc kończy grę.'
  if(rower||$('tryb').value==='dzieci'||$('bez').checked)$('info').textContent=$('info').textContent.split('Spacja')[0]+' Gra bez skoków.'
  if(canvas.dataset.obraz==='procesor')$('info').textContent+=' Tu obraz liczy procesor, więc jest uproszczony.'
  wyswietl()
  rysuj(0)
}
function widok(){
  const o=swiat.opcje
  for(const id of ['kamera','stroj','pogoda'])o[id]=$(id).value
  o.stabilna=$('stabilna').checked
  o.trener=$('trener3').value
  document.body.dataset.uklad=$('uklad').value
  document.body.classList.toggle('cisza',o.trener==='Wyłącz')
  $('profil').value=$('grafika').value
  const p=Array.from({length:161},(_,i)=>swiat.szlak(i*5))
  $('petla').setAttribute('d','M'+p.map(v=>[56+v.x*.34,56+v.z*.34]).join('L')+'Z')
  $('profilH').setAttribute('d','M0 36L'+p.map((v,i)=>[i*170/160,34-v.y*3]).join('L')+'L170 36')
}
function rysuj(dt){
  if(brakObrazu)return
  swiat.rysuj(g,dt)
  napis('skala',canvas.dataset.skala==='100'?'':' · obraz '+canvas.dataset.skala+'%')
  if(dt===0)canvas.dataset.scena=JSON.stringify(swiat.info())
}
function wyswietl(){
  const s=g.s
  const metry=Math.floor(s.m)
  const v=swiat.szlak(metry)
  $('pozycja').setAttribute('cx',56+v.x*.34)
  $('pozycja').setAttribute('cy',56+v.z*.34)
  $('pozycjaH').setAttribute('d','M'+metry*170/800+' 0v36')
  const stok=(swiat.szlak(metry+1).y-swiat.szlak(metry-1).y)*50
  napis('etap','Etap '+Math.min(4,1+Math.floor(metry/200))+'/4 · '+stok.toFixed(1)+'%')
  napis('brakuje',(800-metry)+' m do mety')
  napis('metry',metry+' m')
  napis('czas',[Math.floor(s.t/60),Math.floor(s.t%60)].map(n=>String(n).padStart(2,'0')).join(':'))
  napis('punkty',String(s.wynik))
  const postep=document.querySelector('progress')
  if(postep.value!==metry)postep.value=metry
}
function start(){
  klucz=wariant()
  poprzedni=wyniki.get(klucz)
  przebieg=proba(poprzedni)
  napis('roznica','')
  g=gra($('tryb').value,$('bez').checked)
  g.akcja('start')
  resetPomiaru()
  logikaMs=renderMs=0
  opisPauzy('')
  klatki=od=0
  $('fps').textContent=''
  adapter.reset()
  gest=''
  zatrzymaj()
  ostatni=0
  if(!$('ustawienia').hidden)$('obraz').click()
  $('menu').hidden=true
  napis('swiatlo',$('pora').selectedOptions[0].textContent)
  document.body.classList.add('gra')
  for(const id of ['pauza','stop','hud'])$(id).hidden=false
  $('pauza').textContent='Pauza'
  const jazda=g.s.tryb==='rower'
  przycisk('skok').hidden=jazda||g.s.tryb==='dzieci'||$('bez').checked
  przycisk('przysiad').hidden=jazda
  przycisk('bieg').hidden=$('naped').value!=='klawisze'
  przycisk('bieg').textContent=jazda?'Pedałuj':'Bieg'
  $('regulator').hidden=przycisk('bieg').hidden
  $('suwak').hidden=!przycisk('bieg').hidden
  mow($('format').value==='wyzwanie'?'Zbierz dwanaście obręczy i dotrzyj do mety.':$('format').value==='zawody'?'Zaczynamy próbę na czas. Pilnuj własnego rytmu.':plan||'Najpierw spokojnie. Zbieraj obręcze i mijaj bramki.','witaj')
  $('start').blur()
  napis('liczby',$('naped').value==='klawisze'?'Gra · klawiatura':'Symulacja')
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
  zatrzymaj()
  adapter.reset()
  document.body.classList.remove('gra')
  for(const id of ['pauza','stop','hud'])$(id).hidden=true
  $('menu').hidden=false
  $('menu').scrollTop=0
  $('fps').textContent=''
  $('info').textContent='Twój wynik w grze · '+$('metry').textContent+' · '+$('czas').textContent+' · '+g.s.wynik+' pkt · obręcze '+g.s.monety+' · bramki '+g.s.bramy
  $('info').textContent+=' · '+ocena($('format').value,g.s,poprzedni)
  const zapis=przebieg.meta()
  if(zapis)wyniki.set(klucz,zapis)
  celSesji()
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
  zatrzymaj()
  gest=''
  komunikat=''
  adapter.reset()
  ostatni=0
}
function steruj(a){
  if(g.s.stan!=='gra')return
  if(a==='bieg'){if($('naped').value==='klawisze')biegnie=true;return}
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
    const klaw=nap==='klawisze'
    const dane=nap==='symulator'?naped(jazda?'rower':'bieg',+$('kadencja').value):null
    const v=klaw?sterownik.krok(dt,biegnie||trzymane.size>0):nap==='ruch'?sygnal(t):dane?.ms

    const e=g.krok(dt,v)
    if(e==='przerwa'){
      const przyczyna=dt>.5?'klatka':'sygnal'
      pauza(dt>.5?'Obraz zwolnił. Wznów, gdy będziesz gotowy.':'Sprawdź sygnał i wznów grę.',przyczyna,dt>.5?dt*1000:0)
      return
    }
    else{
      g.duch=przebieg.krok(g.s)
      const delta=g.duch===null?'':('Duch · '+(g.s.m>=g.duch?'+':'')+Math.round(g.s.m-g.duch)+' m')
      napis('roznica',[$('format').value==='wyzwanie'?g.s.monety+' / 12 obręczy':'',delta].filter(Boolean).join(' · '))
      if(e==='moneta')mow('Obręcz złapana. Dziesięć punktów!','liczy')
      if(e==='sukces')mow('Ładnie minięte!','macha')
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
      napis('kmh',(klaw?sterownik.predkosc:g.s.v*3.6).toFixed(1).replace('.',','))
      napis('liczby',nap==='ruch'&&komunikat!=='gra'?'Kalibracja symulatora':
        (klaw?'Gra · klawiatura':'Symulacja')+(jazda&&dane?' · '+dane.wat+' W':'')+(dane?' · '+$('kadencja').value+(jazda?' rpm':' spm'):''))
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
  for(const z of szlaki)$('szlak').add(new Option(z.nazwa,z.id))
  swiat=krajobraz(canvas)
  $('szlak').onchange=()=>{
    if(document.body.classList.contains('gra')||brakObrazu)return
    const z=szlaki[$('szlak').selectedIndex]
    swiat=swiat.wybierz(z.id)
    widok()
    swiat.jakosc($('grafika').value)
    swiat.pora($('pora').value,false)
    canvas.setAttribute('aria-label',z.nazwa)
    document.querySelector('#menu h1').textContent=z.nazwa.split(' · ')[1]
    ustaw()
  }
  if(canvas.dataset.obraz==='procesor'||navigator.deviceMemory<=4)$('grafika').value='Low'
  $('profil').innerHTML=$('grafika').innerHTML
  $('stabilna').checked=matchMedia('(prefers-reduced-motion: reduce)').matches
  $('obraz').onclick=()=>{
    $('ustawienia').hidden=!$('ustawienia').hidden
    $('obraz').setAttribute('aria-expanded',String(!$('ustawienia').hidden))
  }
  $('pelny').onclick=async()=>{
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{$('pelny').textContent='Użyj F11'}
  }
  document.onfullscreenchange=()=>{$('pelny').textContent=document.fullscreenElement?'Zamknij':'Pełny ekran'}
  $('ustawienia').onchange=e=>{
    if(e.target===$('profil')){
      $('grafika').value=e.target.value
      swiat.jakosc(e.target.value)
    }
    widok()
    if(g.s.stan!=='gra')rysuj(0)
  }
  widok()
  swiat.jakosc($('grafika').value)
  ustaw()
  $('start').disabled=false
  $('start').onclick=()=>{komunikat='';start()}
  $('tryb').onchange=$('naped').onchange=$('bez').onchange=ustaw
  $('grafika').onchange=()=>{widok();if(swiat.jakosc($('grafika').value))rysuj(0)}
  $('pora').onchange=()=>{swiat.pora($('pora').value);rysuj(0)}
  $('swiatlo').onclick=()=>{
    const pole=$('pora')
    pole.selectedIndex=(pole.selectedIndex+1)%pole.length
    swiat.pora(pole.value,false)
    napis('swiatlo',pole.selectedOptions[0].textContent)
  }
  $('stop').onclick=koniec
  $('pauza').onclick=()=>{pauza();$('pauza').blur()}
  window.addEventListener('resize',()=>{swiat.rozmiar();rysuj(0)})
  $('oszczedny').onclick=()=>{
    if(brakObrazu||g.s.stan!=='pauza')return
    $('grafika').value='Low'
    $('profil').value='Low'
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
  $('nastawa').oninput=e=>nastaw(e.target.valueAsNumber)
  $('nastawa').onpointerup=()=> $('nastawa').blur()
  $('minus').onclick=()=>nastaw(sterownik.cel-.5)
  $('plus').onclick=()=>nastaw(sterownik.cel+.5)
  const klawisze={ArrowLeft:'lewo',ArrowRight:'prawo',ArrowDown:'przysiad',Space:'skok',ArrowUp:'bieg',KeyW:'bieg'}
  addEventListener('keydown',e=>{
    if(e.target.tagName==='SELECT')return
    if(e.code==='KeyC'&&!e.repeat&&!e.ctrlKey&&!e.metaKey){
      const k=$('kamera')
      k.selectedIndex=(k.selectedIndex+1)%k.length
      widok()
    }
    if(e.code==='Escape')koniec()
    if(e.code==='Space'&&document.activeElement?.tagName==='BUTTON')return
    if(e.ctrlKey||e.altKey||e.metaKey)return
    if(g.s.stan==='gra'&&$('naped').value==='klawisze'){
      const plus=['Equal','NumpadAdd'].includes(e.code)||e.key==='+'
      if(plus||['Minus','NumpadSubtract'].includes(e.code)||e.key==='-'){
        e.preventDefault()
        nastaw(sterownik.cel+(plus?.5:-.5))
        return
      }
      if(e.code==='KeyW'||(e.code==='ArrowUp'&&e.target.tagName!=='INPUT')){
        e.preventDefault()
        if(!e.repeat)trzymane.add(e.code)
        return
      }
    }
    if(e.repeat||!$('menu').hidden||(e.target.tagName==='INPUT'&&e.code!=='KeyP'&&e.code!=='Space'))return
    if(e.code==='KeyP')pauza()
    if(klawisze[e.code]){e.preventDefault();steruj(klawisze[e.code])}
  })
  addEventListener('keyup',e=>{trzymane.delete(e.code)})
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