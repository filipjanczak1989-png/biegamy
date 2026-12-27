import {sesja} from './potwierdzenie.mjs'
import {gra,kadr} from '/world/gra.mjs'
import {krajobraz} from '/world/swiat.mjs'

export function kilometr(box,{sport,okres,typ,predkosc}){
 const teraz=()=>performance.timeOrigin+performance.now()
 box.innerHTML=`<h3>4. Rozpocznij trening · World</h3>
 <p id="komunikat" role="status">Przy pierwszym uruchomieniu poczekaj na przygotowanie trasy.</p>
 <label id="wariant"><input id="ciagly" type="checkbox"> Symulacja ciągła · bez mety 1 km</label>
 <canvas hidden width="800" height="450" aria-label="World"></canvas>
 <b id="licznik"></b><button id="start">Przygotuj World</button><button id="pauza" disabled>Pauza</button><button id="koniec">Zakończ próbę</button>`
 const $=n=>box.querySelector('#'+n),c=box.querySelector('canvas')
 let oczekuje=false,od=0,szybkosc=0,w,g,licz,raf,etap=0,zniszczona=false,podsumowanie=''
 let cykl=0
 function anuluj(){
  cykl++;cancelAnimationFrame(raf);raf=undefined
 }
 function zamow(){
  if(raf!==undefined)return
  const nr=cykl
  raf=requestAnimationFrame(function pulsWorld(){
   if(nr!==cykl)return
   raf=undefined;klatka()
  })
 }
 function pokaz(){
  const s=licz?.s
  $('licznik').textContent=s?(typ()==='demo'?'SYMULACJA':'POMIARY SPRZĘTU')+' · World '+s.m.toFixed(1)+' m · '+s.sek.toFixed(1)+' s · z próbek prędkości':podsumowanie
  $('komunikat').textContent=oczekuje?'Czekam na nową próbkę…':s?.powod||(!s?'Sprawdź źródło i postój.':'Trening trwa. Urządzenie zatrzymujesz ręcznie.')
  $('start').textContent=!w?'Przygotuj World':s.stan==='pauza'?'Wznów':'Rozpocznij trening'
  $('start').disabled=oczekuje||s?.stan==='ruch'||s?.stan==='meta'
  $('pauza').disabled=!oczekuje&&s?.stan!=='ruch'
 }
 function pauza(powod){
  if(oczekuje&&licz)licz.s.powod=powod
  odObrazu=0
  oczekuje=false
  licz?.pauza(powod,teraz());anuluj();pokaz()
 }
 function koniec(){
  oczekuje=false;szybkosc=0
  if(licz)podsumowanie='Zakończono · '+$('licznik').textContent.replace(/^Zakończono · /,'')
  anuluj();$('ciagly').disabled=false;w?.zwolnij();w=g=licz=null;c.hidden=true;etap=0;pokaz()
 }
 let odObrazu=0
 function rysuj(dt){
  if(licz.s.stan==='ruch'){
   odObrazu+=dt
   // Pierwszeństwo dla kolejki pomiarowej na rendererze programowym.
   if(c.dataset.obraz==='procesor'&&odObrazu<.045)return
   if(!w.gotowa())return
   dt=Math.min(.5,odObrazu)
  }
  odObrazu=0
  let zostalo=licz.s.m-etap*800-g.s.m
  if(licz.s.stan==='ruch'&&predkosc()?.v>0)zostalo=Math.min(zostalo,dt*szybkosc)
  // Symulacja tylko do potwierdzonego dystansu. Rozdziel bramę 800 m bez utraty reszty.
  while(zostalo>1e-7){
   const odcinek=Math.min(800-g.s.m,zostalo,8)
   const czas=Math.max(odcinek/18,Math.min(.5,dt))
   g.krok(czas,odcinek/czas)
   zostalo-=odcinek
   if(g.s.stan==='koniec'||g.s.m>=800-1e-7){
    etap++;g=nowaGra()
   }
  }
  g.s.v=licz.s.stan==='ruch'?(predkosc()?.v??0):0
  w.rysuj(kadr(g,'klub',etap),dt)
 }
 function nowaGra(){
  const a=gra(sport()==='rower'?'rower':'trening')
  a.akcja('start');return a
 }
 // Nie na każdym systemie performance.now() biegnie podczas uśpienia.
 let zegar=0
 function przerwane(){
  const dt=Date.now()-zegar
  if(dt>=0&&dt<=500)return false
  pauza('Przerwa zegara. Sprawdź sygnał i wznów ręcznie.')
  return true
 }
 function klatka(){
  if(!licz||przerwane())return
  zegar=Date.now()
  if(oczekuje){
   if(teraz()-od>500||!predkosc()){pauza('Sprawdź sygnał i ponów start.');return}
   od=teraz();zamow();return
  }
  const dt=licz.klatka(teraz())
  if(licz.s.stan==='pauza'){pokaz();return}
  try{rysuj(dt)}catch{pauza('Błąd obrazu. Zakończ próbę.');return}
  if(licz.s.stan==='ruch')zamow()
  else pokaz()
 }
 $('start').onclick=()=>{
  if(!w){
   try{
    c.hidden=false;$('ciagly').disabled=true
    licz=sesja(okres(),sport(),typ()==='demo'&&$('ciagly').checked);g=nowaGra()
    w=krajobraz(c);w.jakosc('UHD605');w.pora('dzien');rysuj(0);pokaz()
   }catch{koniec();$('komunikat').textContent='Brak obrazu WebGL 2.'}
   return
  }
  if(document.hidden||zniszczona)return
  if(!predkosc()){
   $('komunikat').textContent='Poczekaj na świeży pomiar prędkości i spróbuj ponownie.'
   return
  }
  oczekuje=true;zegar=Date.now();od=teraz();pokaz();zamow()
 }
 $('pauza').onclick=()=>pauza('Pauza gry. Urządzenie zatrzymujesz ręcznie.')
 $('koniec').onclick=koniec
 $('wariant').hidden=typ()!=='demo'
 addEventListener('blur',()=>pauza('Powrót do okna wymaga wznowienia.'))
 addEventListener('resize',()=>w?.rozmiar())
 c.addEventListener('webglcontextlost',e=>{e.preventDefault();zniszczona=true;koniec();$('komunikat').textContent='Utracono obraz.'})
 c.addEventListener('webglcontextrestored',()=>{zniszczona=false})
 return {pauza,koniec(wyczysc=true){koniec();if(wyczysc){podsumowanie='';pokaz()}},pomiar(p){
  if(!licz||(oczekuje||licz.s.stan==='ruch')&&przerwane())return
  if(oczekuje){
   if(teraz()-od>500||!p){pauza('Brak ciągłości. Sprawdź sygnał.');return}
   if(licz.start(p,teraz())){oczekuje=false;pokaz()}
   return
  }
  if(licz.s.stan!=='ruch')return
  licz.pomiar(p,teraz())
  if(licz.s.stan==='pauza'){anuluj();pokaz();return}
  szybkosc=Math.min(18,Math.max(0,licz.s.m-etap*800-g.s.m)*1000/okres())
  pokaz()
 }}
}
