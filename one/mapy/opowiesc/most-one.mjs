import {otworz} from './widok.mjs'
// Wyłącznie lokalny plik już otwarty w One, bez publicznych linków i bez konta pomocnika.
export function polacz(host,p,{obraz,x,t,fragment,zaznacz,signal,dostep}){
 const ref={konto:'plik-lokalny',sesja:crypto.randomUUID(),trening:crypto.randomUUID(),wersja:'1',zrodlo:'plik'}
 const czasy=x.map((_,j)=>t(j))
 let czytam=false,ostatni=null
 const ui=otworz(host,p,ref,{signal,aktywny:()=>({...ref,dostep:dostep()&&!signal.aborted,wieslaw:false}),zmiana:stan=>{
  if(czytam)return
  if(ostatni!==null&&ostatni!==stan.a+'-'+stan.b&&stan.koniec-stan.od>=5){
   czytam=true
   try{zaznacz(stan.od,stan.koniec)}finally{czytam=false}
  }
  ostatni=stan.a+'-'+stan.b
  let i=0
  for(let j=1;j<czasy.length;j++)if(Math.abs(czasy[j]-stan.t)<Math.abs(czasy[i]-stan.t))i=j
  obraz.dispatchEvent(new CustomEvent('ds-odczyt',{detail:{i,k:host,x}}))
 }})
 function bezPetli(fn){
  if(czytam||signal.aborted)return
  czytam=true
  try{fn()}catch{ui.zamknij()}finally{czytam=false}
 }
 obraz.addEventListener('ds-odczyt',e=>{
  if(e.detail.k!==host&&e.detail.x===x&&Number.isInteger(e.detail.i))bezPetli(()=>ui.kursor(t(e.detail.i)))
 },{signal})
 obraz.addEventListener('fragment',()=>bezPetli(()=>ui.czas(...fragment())),{signal})
 const [od,b]=fragment()
 if(od>0||b<p.czas)bezPetli(()=>ui.czas(od,b))
 return ui
}
