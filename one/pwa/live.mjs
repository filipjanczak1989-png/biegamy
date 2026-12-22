import {bieg,symulator} from './bieg.mjs'
import {sesja,oddech,nazwa} from './silnik/czeslaw-next/body/sesja.mjs'
import {ruchy} from './silnik/czeslaw-next/body/biblioteka.mjs'
import {kolejka,polskie} from './glos.mjs'
import {pulsometr,pozycja} from './czujniki.mjs'
import './alive.js'
import './silnik/czeslaw-next/vision/js/czeslaw-kamera.mjs'
import './silnik/czeslaw-next/vision/poza.js'
import {pokaz} from './ruch.mjs'

const $=id=>document.getElementById(id)
let anuluj
function zamknijPokaz(){
  anuluj?.()
  $('wizja').open=false
}
$('wizja').ontoggle=()=>{
  anuluj?.()
  if($('wizja').open&&!document.hidden&&!aktywny)anuluj=pokaz($('model'),$('rozpoznanie'))
}
const scena=$('oryginal').content.firstElementChild.cloneNode(true)
$('aktor').append(scena)
const gest=(id,n)=>BM_NEXT_ALIVE.ustaw(scena,id,n)
gest('witaj')
const teraz=()=>performance.now()
const czas=s=>new Date(Math.round(s)*1000).toISOString().slice(11,19)
const tempo=v=>!v||!Number.isFinite(v)?'—':Math.floor(Math.round(v)/60)+':'+String(Math.round(v)%60).padStart(2,'0')
const km=m=>m<1000?Math.round(m)+' m':(m/1000).toFixed(2).replace('.',',')+' km'
let mowi=false
const glos=kolejka(({tekst},emit)=>{
  const v=polskie(window.speechSynthesis)[0]
  if(!v){emit('blad');return}
  const u=new SpeechSynthesisUtterance(tekst)
  u.voice=v
  u.lang='pl-PL'
  let timer
  u.onstart=()=>emit('start')
  u.onboundary=()=>{emit('usta',3);clearTimeout(timer);timer=setTimeout(()=>emit('usta',0),110)}
  u.onend=()=>emit('koniec')
  u.onerror=()=>emit('blad')
  speechSynthesis.speak(u)
  return {stop(){clearTimeout(timer);speechSynthesis.cancel()}}
},(stan,w,d)=>{
  if(stan==='usta')scena.querySelector('.cz-postac').dataset.usta=d
  if(stan==='start')gest('mowi')
  if(['stop','koniec','blad'].includes(stan)){gest('gotowy');scena.querySelector('.cz-postac').dataset.usta='0'}
  if(stan==='blad'){$('glos').textContent='Brak głosu PL · ponów';mowi=false}
})
function powiedz(tekst){
  $('napis').textContent=tekst
  if(mowi)glos.dodaj({tekst},true)
}
$('glos').onclick=()=>{
  mowi=!mowi
  $('glos').textContent=mowi?'Wycisz':'Włącz głos'
  if(mowi)powiedz($('napis').textContent)
  else glos.stop()
}

const klucz='bm-live-run-v1'
const czytaj=()=>JSON.parse(localStorage.getItem(klucz)??'{"historia":[]}')
let tryb,silnik,rekord,aktywny=false,pauza=false,tyk,gps,blokada,zwolnij,wersja=0
let ostatni,ustalony,napis,ostatniZapis,kameraNr=0,strumien
const hr=pulsometr(bpm=>krok({bpm}),tekst=>{$('sprzet').textContent=tekst})
function historia(){
  const ol=$('wyniki')
  ol.replaceChildren()
  try{
    const {historia,otwarty}=czytaj()
    if(otwarty)$('run').querySelector('strong').textContent='Wróć do biegu'
    else $('run').querySelector('strong').textContent='Bieg'
    for(const w of historia){
      const li=document.createElement('li')
      li.textContent=new Date(w.start).toLocaleString('pl-PL')+' · '+w.zrodlo+' · '+km(w.stan.m)+' · '+czas(w.stan.ms/1000)+' · '+tempo(w.stan.srednie)+' min/km'+(w.luka?' · niepełny GPS':'')+(w.stan.etap<w.plan.length?' · przerwany':'')
      ol.append(li)
    }
    if(!historia.length)ol.textContent='Brak zakończonych biegów.'
  }catch{ol.textContent='Nie można odczytać bieżącej historii.'}
}
historia()
function zapisz(w){
  const stan=silnik.zapis()
  const dane=czytaj()
  if(dane.otwarty&&dane.otwarty.id!==rekord.id)throw Error('Konflikt')
  dane.otwarty={...rekord,stan}
  if(w.zakonczony){
    if(rekord.zrodlo!=='GPS'||rekord.maFix)dane.historia=[{...rekord,stan:{...stan,srednie:w.srednie}},...dane.historia.filter(x=>x.id!==rekord.id)]
    delete dane.otwarty
  }
  localStorage.setItem(klucz,JSON.stringify(dane))
  ostatniZapis=teraz()
}
function wylaczKamere(){
  kameraNr++
  strumien?.getTracks().forEach(t=>t.stop())
  strumien=null
  $('obraz').srcObject=null
  $('obraz').hidden=true
  $('kamera').textContent='Włącz podgląd kamery'
}
$('kamera').onclick=async()=>{
  if(strumien){wylaczKamere();return}
  const nr=++kameraNr
  try{
    const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:480}},audio:false})
    if(nr!==kameraNr){stream.getTracks().forEach(t=>t.stop());return}
    strumien=stream
    stream.getVideoTracks()[0].onended=()=>{if(nr===kameraNr){wylaczKamere();$('sprzet').textContent='Utracono podgląd. Ćwicz ręcznie.'}}
    $('obraz').srcObject=stream
    $('obraz').hidden=false
    $('kamera').textContent='Wyłącz kamerę'
    await $('obraz').play()
  }catch{if(nr===kameraNr){wylaczKamere();$('sprzet').textContent='Brak dostępu do kamery. Możesz ćwiczyć bez niej.'}}
}
$('puls').onclick=()=>hr.polacz(navigator.bluetooth)
function zwolnijSprzet(){
  zamknijPokaz()
  wersja++
  clearInterval(tyk)
  if(gps!==undefined)navigator.geolocation.clearWatch(gps)
  gps=undefined
  hr.odlacz()
  wylaczKamere()
  blokada?.release().catch(()=>{})
  blokada=null
  $('ekran').textContent=''
  $('sprzet').textContent=''
  glos.stop()
}
function przyciski(){
  $('wybor').hidden=!!tryb
  $('sesja').hidden=!tryb
  $('archiwum').hidden=aktywny
  $('wroc').hidden=aktywny
  $('pauza').hidden=$('stop').hidden=!aktywny
  $('pauza').textContent=pauza?'Wznów':'Pauza'
  $('start').hidden=$('ustaw').hidden=aktywny
  $('kamera').hidden=!aktywny||pauza||tryb!=='body'
  $('puls').hidden=!aktywny||pauza||tryb!=='run'||rekord?.zrodlo!=='GPS'
  $('puls').disabled=!navigator.bluetooth?.requestDevice
  if($('puls').disabled)$('puls').textContent='Bluetooth niedostępny'
  $('dodaj').hidden=true
}
function wybierz(t){
  if(aktywny)return
  $('aktor').classList.remove('stop')
  tryb=t
  zwolnijSprzet()
  przyciski()
  for(const id of ['blad','dane','stan','lapy'])$(id).replaceChildren()
  if(!t){historia();gest('witaj');$('napis').textContent='Co teraz wybierasz?';return}
  const run=t==='run'
  if(run)$('pomiar').value=matchMedia('(pointer:coarse)').matches?'gps':'demo'
  $('tytul').textContent=run?'Bieg z Czesławem':'Ćwiczenia z Czesławem'
  $('wizja').hidden=run
  $('zrodlo').hidden=!run
  const opcje=run?['Bieg swobodny','3 × 1 min biegu · 1 min przerwy','4 × 400 m · 90 s przerwy']:['Siła · 8 przysiadów','Mobilność · wykrok i most','Oddech · 6 spokojnych cykli']
  $('plan').replaceChildren(...opcje.map((x,i)=>new Option(x,i)))
  $('napis').textContent=run?'Wybierz GPS na zewnątrz lub symulator w domu.':'Liczymy ręcznie. Kamera służy wyłącznie do podglądu.'
  $('start').textContent='Rozpocznij'
  if(run)try{
    if(czytaj().otwarty){
      $('ustaw').hidden=true
      $('start').textContent='Odtwórz zapisaną pauzę'
    }
  }catch{$('blad').textContent='Nie można odczytać pamięci urządzenia.'}
}
$('run').onclick=()=>wybierz('run')
$('body').onclick=()=>wybierz('body')
$('wroc').onclick=()=>wybierz(null)

function metryki(pary){
  const d=$('dane')
  if(d.children.length!==pary.length)d.replaceChildren(...pary.map(()=>document.createElement('div')))
  pary.forEach(([etykieta,wartosc],i)=>{
    const pole=d.children[i]
    if(!pole.firstChild||pole.firstChild.textContent!==etykieta)pole.replaceChildren(etykieta,document.createElement('b'))
    if(pole.lastChild.textContent!==String(wartosc))pole.lastChild.textContent=wartosc
  })
}
function biegWidok(w){
  metryki([['Dystans',km(w.m)],['Czas',czas(w.ms/1000)],['Teraz · min/km',tempo(w.chwilowe)],['Średnio · min/km',tempo(w.srednie)],['Tętno · /min',w.bpm??'—'],['Pełne km',w.kilometry.length]])
  const e=rekord.plan[w.etap]
  const cel=e?(e.sekundy?Math.ceil(e.sekundy-(w.ms-w.odMs)/1000)+' s':Math.ceil(e.metry-(w.m-w.odM))+' m'):''
  const z=rekord.zrodlo==='GPS'
  $('stan').textContent=(z?(w.brakGPS?'Brak GPS':ustalony?'GPS':'Czekam na GPS'):'Symulacja')+' · '+
    (e?e.nazwa+' · '+cel:rekord.plan.length?'Plan wykonany':'Bieg swobodny')
  if($('lapy').childElementCount!==w.kilometry.length)$('lapy').replaceChildren(...w.kilometry.map(k=>{
    const li=document.createElement('li')
    li.textContent=k.metr/1000+' km · '+tempo(k.odcinek/1000)+' min/km'
    return li
  }))
  const tekst=w.mowa.filter(t=>!t.includes('pulsometru')).join(' ')
  if(tekst&&!w.zakonczony&&!pauza)powiedz(tekst+(tekst.startsWith('Odcinek')&&e?' '+e.nazwa:''))
}
function ruchWidok(w){
  if(w.cykl){
    metryki([['Cykl',w.cykl+' / '+w.cykle],[w.faza,w.pozostalo+' s']])
    if(w.mowa.length)powiedz(w.mowa[0])
    return
  }
  const e=w.etap
  if(!e)return
  const praca=w.faza==='praca'
  $('dodaj').hidden=!praca||e.czas||pauza
  const temat=w.faza==='przerwa'?'Przerwa':nazwa(e.id)
  metryki([['Ćwiczenie',temat],[praca?'Postęp':'Pozostało',praca?Math.floor(w.wartosc)+' / '+e.cel+(e.czas?' s':''):w.pozostalo+' s']])
  $('stan').textContent=w.faza==='przerwa'?'Odpocznij.':ruchy[e.id]?.opis??''
  const t=praca?'Zaczynamy. '+temat:temat+'. '+$('stan').textContent
  if(napis!==t&&!pauza){napis=t;powiedz(t)}
}
function zakoncz(tekst){
  zwolnijSprzet()
  aktywny=pauza=false
  zwolnij?.()
  zwolnij=null
  przyciski()
  $('ustaw').hidden=$('start').hidden=true
  $('napis').textContent=tryb==='run'&&rekord.zrodlo==='GPS'&&!rekord.maFix?'Brak pomiaru GPS. Nie dodano biegu do historii.':tekst
  gest('gotowy')
  $('aktor').classList.add('stop')
  historia()
}
function zapisLubPauza(w){
  try{zapisz(w);$('blad').textContent='';return true}
  catch{
    pauza=true
    zwolnijSprzet()
    silnik.pauza(teraz())
    przyciski()
    $('blad').textContent='Nie udało się zapisać. Zwolnij miejsce i ponów zapis.'
    $('pauza').hidden=w.zakonczony
    $('stop').textContent='Ponów zakończenie'
    return false
  }
}
function krok(probka={}){
  if(!aktywny||pauza)return
  if(tryb==='run'){
    const t=teraz()
    if(rekord.zrodlo==='Symulator'){
      const s=silnik.zapis()
      probka=symulator((s.ms+t-ostatni)/1000)
      ostatni=t
    }
    const w=silnik.krok(t,probka)
    if(w.brakGPS&&rekord.zrodlo==='GPS')rekord.luka=true
    biegWidok(w)
    if((t-ostatniZapis>=1000||w.zakonczony||probka.gps!==undefined)&&!zapisLubPauza(w))return
    if(w.zakonczony)zakoncz('Plan zakończony. Zapisano lokalnie.')
  }else{
    const w=silnik.krok(probka.akcja)
    if(w.stan==='koniec'||w.faza==='koniec'){
      $('dane').replaceChildren()
      $('stan').textContent=w.cykl?'6 cykli':silnik.raport().map(x=>nazwa(x.id)+' · '+x.wynik).join(' · ')
      zakoncz('Koniec ćwiczeń. Dobra robota!')
    }else ruchWidok(w)
  }
}
$('dodaj').onclick=()=>krok({akcja:'dodaj'})

function pauzuj(tekst='Pauza. Wznów, gdy będziesz gotowy.'){
  if(!aktywny||pauza)return
  pauza=true
  zwolnijSprzet()
  przyciski()
  if(tryb==='run'){
    const w=silnik.pauza(teraz())
    biegWidok(w)
    if(zapisLubPauza(w)&&w.zakonczony)return zakoncz('Plan zakończony.')
  }else if(silnik.pauza)silnik.pauza()
  else silnik.krok('pauza')
  $('napis').textContent=tekst
}
function wlacz(){
  if(document.hidden)return pauzuj()
  const id=++wersja
  pauza=false
  napis=''
  ustalony=false
  ostatni=teraz()
  przyciski()
  powiedz('Ruszamy. Własne tempo, bez pośpiechu.')
  if(tryb==='run'&&rekord.zrodlo==='GPS'){
    let znacznik=0
    try{
      gps=navigator.geolocation.watchPosition(p=>{
        if(id!==wersja)return
        const gps=pozycja(p,Date.now(),znacznik)
        if(gps){znacznik=p.timestamp;ustalony=rekord.maFix=true}
        krok({gps})
      },e=>{
        if(id!==wersja)return
        if(e.code===1)pauzuj('Brak zgody na GPS. Sprawdź dostęp do lokalizacji.')
        else krok({gps:null})
      },{enableHighAccuracy:true,maximumAge:0,timeout:12000})
    }catch{return pauzuj('Lokalizacja jest niedostępna.')}
  }
  if(tryb==='run'){
    $('ekran').textContent='Ekran może się wygasić.'
    navigator.wakeLock?.request('screen').then(lock=>{
      if(id!==wersja)return lock.release()
      blokada=lock
      $('ekran').textContent='Podtrzymanie ekranu aktywne.'
      lock.addEventListener('release',()=>{if(id===wersja)$('ekran').textContent='Ekran może się wygasić.'})
    }).catch(()=>{})
  }
  tyk=setInterval(krok,500)
  krok()
}
$('pauza').onclick=()=>{
  if(!pauza)return pauzuj()
  if(document.hidden)return
  if(tryb==='run')silnik.wznow(teraz())
  else if(silnik.wznow)silnik.wznow()
  else silnik.krok('wznow')
  wlacz()
}
$('stop').onclick=()=>{
  zwolnijSprzet()
  if(tryb==='run'){
    const w=silnik.stop(teraz())
    biegWidok(w)
    if(!zapisLubPauza(w))return
    if(rekord.plan.length>w.etap)$('stan').textContent='Trening przerwany · '+w.etap+' z '+rekord.plan.length+' etapów'
    zakoncz('Zakończono. Wynik tylko na tym urządzeniu.')
  }else{
    if(silnik.stop)silnik.stop()
    else silnik.krok('stop')
    $('stan').textContent='Ćwiczenia przerwane.'
    zakoncz('Stop. Zatrzymano sesję.')
  }
}
function plan(n){
  if(!n)return []
  const praca=n===1?{sekundy:60}:{metry:400}
  const etapy=[]
  for(let i=1;i<=(n===1?3:4);i++){
    if(i>1)etapy.push({nazwa:'Przerwa',sekundy:n===1?60:90})
    etapy.push({...praca,nazwa:'Bieg '+i})
  }
  return etapy
}
$('start').onclick=async()=>{
  if(aktywny)return
  zamknijPokaz()
  $('stop').textContent='Stop'
  const n=Number($('plan').value)
  if(tryb==='body'){
    silnik=n===2?oddech('spokojny',teraz):sesja(n?{program:'mobilnosc'}:{zestaw:['przysiad']},teraz)
    silnik.start?.()
    aktywny=true
    wlacz()
    return
  }
  try{
    await navigator.locks.request(klucz,{ifAvailable:true},lock=>{
      if(!lock){$('blad').textContent='Bieg jest otwarty w innym oknie.';return}
      if(tryb!=='run'||document.hidden)return
      const {otwarty}=czytaj()
      rekord=otwarty??{id:crypto.randomUUID(),start:Date.now(),zrodlo:$('pomiar').value==='gps'?'GPS':'Symulator',plan:plan(n)}
      silnik=bieg({plan:rekord.plan,wznow:rekord.stan,teraz:teraz()})
      const w=silnik.wynik()
      zapisz(w)
      aktywny=true
      if(otwarty){
        pauza=true
        przyciski()
        biegWidok(w)
        $('napis').textContent='Odtworzono pauzę. Przerwa nie zwiększyła wyniku.'
      }else wlacz()
      return new Promise(ok=>{zwolnij=ok})
    })
  }catch{$('blad').textContent='Nie można rozpocząć biegu. Sprawdź pamięć i dostęp do blokad przeglądarki.'}
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){zamknijPokaz();pauzuj('Aplikacja była w tle. Wznów ręcznie.');glos.stop()}
})
addEventListener('pagehide',()=>{pauzuj();zwolnijSprzet()})
