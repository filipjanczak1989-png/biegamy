import {czytnik,probka,doWorld} from './fitness.mjs'
// Wyłącznie lokalny pokaz. Ta strona nie ma uprawnień Bluetooth.
export function laboratorium($,przyjmij,opisz){
 const box=$('labRM'),miejsce=box.parentNode,obok=box.nextSibling
 if(parent!==window||location.hostname!=='127.0.0.1')return
 box.hidden=false
 const wybor=$('zrodloRM'),tempo=$('tempoRM'),przerwa=$('przerwijRM'),polacz=$('polaczRM')
 let id,rower,blokada=false,kmh=0,m=0,od,odczyt,pas
 const zegar=()=>performance.timeOrigin+performance.now()
 function nazwa(){return $('tryb').value==='rower'?'Trenażer':'Bieżnia'}
 function opis(t){$('stanRM').textContent=t}
 function zmiana(){
  wybor.options[1].textContent=nazwa()+' · dane testowe FTMS'
  polacz.disabled=!wybor.value
  $('parametryRM').hidden=!id
  polacz.textContent=id?'Rozłącz':'Połącz demo'
  wybor.disabled=!!id
  if(!id)opis('Rozłączono · bez dostępu do sprzętu')
 }
 function czytaj(){
  const t=zegar()
  m+=(t-od)*kmh/3600;od=t
  kmh=tempo.value==='rampa'?Math.min(22,kmh+1):Number(tempo.value)
  if(blokada)return
  const p=odczyt(probka(rower,kmh,m),t)
  const hr=rower?pas(Uint8Array.of(6,kmh?138:78),t):null
  przyjmij(doWorld(p,rower?500:1000))
  opis('Demo · '+nazwa()+' · połączono · '+kmh+' km/h · '+p.metry+' m'+(rower?' · '+p.kadencja+' rpm · '+p.wat+' W · pas '+hr.bpm+' bpm':' · '+p.procent+'%'))
 }
 function rozlacz(){
  if(!id)return
  clearInterval(id);id=null
  przyjmij(doWorld(odczyt(null,zegar())))
  przerwa.textContent='Przerwij sygnał'
  if(!$('menu').hidden&&$('naped').value==='studio')$('naped').value='symulator'
  zmiana();opisz()
 }
 function lacz(){
  if(id)return rozlacz()
  rower=$('tryb').value==='rower'
  odczyt=czytnik(rower?'rower':'bieznia',{zrodlo:'demo'})
  pas=czytnik('hr',{zrodlo:'demo'})
  blokada=false;kmh=m=0;od=zegar();tempo.value=rower?'18':'8'
  id=setInterval(czytaj,rower?500:1000)
  czytaj();zmiana()
  $('naped').value='studio';opisz()
 }
 wybor.onchange=zmiana
 polacz.onclick=lacz
 przerwa.onclick=()=>{
  blokada=!blokada
  przerwa.textContent=blokada?'Przywróć sygnał':'Przerwij sygnał'
  if(blokada)opis('Brak sygnału · sprawdź połączenie')
  else czytaj()
 }
 zmiana()
 addEventListener('pagehide',rozlacz)
 return {
  ustaw(){if(id&&(rower!==($('tryb').value==='rower')||$('naped').value!=='studio'))rozlacz();zmiana()},
  start(){
   if($('naped').value!=='studio'){rozlacz();return}
   document.body.append(box);box.open=true
  },
  koniec(){miejsce.insertBefore(box,obok);rozlacz()}
 }
}
