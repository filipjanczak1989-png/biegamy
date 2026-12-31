// PROPOZYCJA, wyłączona. Cztery odznaki z katalogu starego BiegaMy, które mają opis, a nie mają reguły, i dają się policzyć z samego biegu.
// Żaden kod produktu tego nie woła. Uruchomienie i wybór wariantu to decyzja Dyrektora; dopóki jej nie ma, WLACZONE jest puste i propozycje() nic nie zwraca.
import {isRunType} from '../../supabase/functions/_shared/reguly-treningow.mjs'
import {dzienWarszawy} from './odznaki-okresy.mjs'
export const WLACZONE=Object.freeze([])
const godziny=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Warsaw',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
const minuta=utc=>{const [h,m]=godziny.format(utc).split(':').map(Number);return h*60+m}
// Godzina jest dowodem tylko z zegarka albo telefonu. Wpis ręczny i zapis z samym dniem mają godzinę umowną.
const zGodzina=a=>a.zrodlo!=='recznie'&&!a.bezGodziny
const ktora=(l,n)=>l.length>=n?l[n-1]:null
export const WARIANTY=Object.freeze({
  maratonczyk:{A:{opis:'bieg od 42 km, jak mówi opis w katalogu',zalecany:true,licz:l=>ktora(l.filter(a=>a.metry>=42000),1)},B:{opis:'bieg od 42,195 km',licz:l=>ktora(l.filter(a=>a.metry>=42195),1)}},
  poranek_5:{A:{opis:'5 biegów zaczętych między 4:00 a 6:59',zalecany:true,licz:l=>ktora(l.filter(a=>zGodzina(a)&&minuta(a.utc)>=240&&minuta(a.utc)<420),5)},B:{opis:'5 biegów zaczętych między 0:00 a 6:59',licz:l=>ktora(l.filter(a=>zGodzina(a)&&minuta(a.utc)<420),5)}},
  noc_marathon:{A:{opis:'10 biegów zaczętych między 22:00 a 1:59, jak „nocny_wojownik”',zalecany:true,licz:l=>ktora(l.filter(a=>zGodzina(a)&&(minuta(a.utc)>=1320||minuta(a.utc)<120)),10)},B:{opis:'10 biegów zaczętych między 22:00 a 23:59',licz:l=>ktora(l.filter(a=>zGodzina(a)&&minuta(a.utc)>=1320),10)}},
  ultra_mindset:{A:{opis:'bieg trwający od 6 godzin, z postojami',zalecany:true,licz:l=>ktora(l.filter(a=>a.sekundy>=21600),1)},B:{opis:'bieg od 6 godzin albo od 50 km',licz:l=>ktora(l.filter(a=>a.sekundy>=21600||a.metry>=50000),1)}},
})
export function policz(aktywnosci,{teraz,warianty}){
  const l=aktywnosci.filter(a=>isRunType(a.typ)&&a.utc<=teraz).sort((a,b)=>a.utc-b.utc||(a.id<b.id?-1:1))
  return Object.entries(warianty).flatMap(([id,w])=>{const a=WARIANTY[id][w].licz(l);return a?[{id,wariant:w,dzien:dzienWarszawy(a.utc),utc:a.utc,aktywnosc:a.id}]:[]})
}
export const propozycje=(aktywnosci,{teraz})=>policz(aktywnosci,{teraz,warianty:Object.fromEntries(WLACZONE)})
