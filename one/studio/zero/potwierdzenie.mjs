// Odcinki liczymy dopiero między dwoma nowymi pomiarami. Bez prognozy po zaniku.
// Nie jest to drogomierz urządzenia. Wszystkie czasy na osi performance.timeOrigin.
export const okresy=[2000,1000,500,250,200,125,100,1000/15,50]
export const limit=ms=>ms+Math.min(250,.45*ms)
export function sesja(okres,sport,ciagla=false){
 const meta=ciagla?Infinity:1000
 if(!okresy.includes(okres)||!['bieznia','rower'].includes(sport))throw RangeError()
 let ostatni=null,raf=null,po=-Infinity,granica=-Infinity
 const s={stan:'gotowy',m:0,sek:0,powod:'Sprawdź sygnał przed startem.',pauzy:0}
 const poprawny=(p,t)=>p&&Number.isFinite(t)&&Number.isFinite(p.t)&&p.t<=t&&t-p.t<=Math.min(250,limit(okres))&&Number.isFinite(p.v)&&p.v>=0&&p.v<=(sport==='rower'?18:8.34)
 function pauza(powod,t){
  if(s.stan!=='ruch')return
  s.stan='pauza';s.powod=powod;s.pauzy++
  po=Math.max(po,ostatni?.t??-Infinity,t);ostatni=null
 }
 function start(p,t){
  if(s.stan==='ruch'||s.stan==='meta'||!poprawny(p,t)||p.t<=po)return false
  s.stan='ruch';s.powod='';raf=t;granica=p.t;ostatni=p
  return true
 }
 function sprawdz(t,nowa=false){
  if(s.stan!=='ruch')return false
  if(!Number.isFinite(t)||t<raf||t-raf>500)pauza('Przerwa aplikacji ponad 500 ms. Sprawdź stanowisko.',t)
  else if(!nowa&&t-ostatni.t>limit(okres))pauza('Utrata sygnału. Sprawdź źródło.',t)
  return s.stan==='ruch'
 }
 function pomiar(p,t){
  // Przy odbiorze najpierw sprawdź zegar aplikacji, potem wiek NOWEJ
  // próbki i przerwę między znacznikami źródła. RAF bada ostatnią znaną.
  if(!sprawdz(t,true))return
  if(p&&p.t<=granica){sprawdz(t);return}
  if(p&&t-p.t>limit(okres)){pauza('Spóźniony pomiar.',t);return}
  if(!poprawny(p,t)){pauza('Nieprawidłowy pomiar.',t);return}
  const dt=p.t-ostatni.t
  if(dt>limit(okres)){pauza('Przerwa w pomiarze.',t);return}
  const m=dt*(ostatni.v+p.v)/2000
  const krok=Math.min(meta-s.m,m)
  s.m+=krok;s.sek+=dt/1000*(m>0?krok/m:1)
  ostatni=p;granica=p.t
  if(s.m>=meta-1e-8){s.m=1000;s.stan='meta';s.powod='1 km w World. Zatrzymaj urządzenie ręcznie.'}
 }
 function klatka(t){
  const dt=(t-raf)/1000
  if(!sprawdz(t))return 0
  raf=t
  return dt
 }
 return {s,start,pomiar,pauza,klatka}
}
