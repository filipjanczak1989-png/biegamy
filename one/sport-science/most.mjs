// Most do My Running Story: z dziennika robi podsumowanie okresu (biegamy-okres-v1) i dane kart, żeby istniejące prezentacje i karty
// pokazywały liczby tego modułu. Bez nowej matematyki: dzień to suma biegów z tego dnia.
import {okres} from '../sports-story/dane.mjs'
import {metryTreningu,sekundyTreningu} from '../rodzaje.mjs'
import {biegowe,srodowisko,dodaj,dni,WERSJA} from './dziennik.mjs'
import {wyniki} from './wydolnosc.mjs'
export function okresStory(wpisy,od,koniec,{nazwa=null,poprzedni=true}={}){
  const pierwszy=wpisy.map(w=>w.dzien).sort()[0],start=pierwszy&&pierwszy>od?pierwszy:od
  const lista=(a,b)=>{const l=[];for(let d=a;d<=b;d=dodaj(d,1)){const x=wpisy.filter(w=>w.dzien===d&&biegowe(w));l.push({data:d,metry:x.reduce((n,w)=>n+(metryTreningu(w)??0),0),sekundy:x.reduce((n,w)=>n+(sekundyTreningu(w)??0),0),treningow:x.length,...(x.some(w=>typeof w.pomiary?.podejscia==='number')?{podejscia:x.reduce((n,w)=>n+(w.pomiary?.podejscia??0),0)}:{})})}return l}
  if(!pierwszy||pierwszy>koniec)return okres([],{nazwa,silnik:WERSJA})
  const n=dni(start,koniec)+1,wcz=poprzedni&&pierwszy&&dodaj(start,-n)>=pierwszy?okres(lista(dodaj(start,-n),dodaj(start,-1))):null
  return okres(lista(start,koniec),{nazwa,poprzedni:wcz,silnik:WERSJA})
}
// Starty na tym samym dystansie w kolejności: sprawdziany do prezentacji „Rozwój formy”. Rekordy sezonu: najlepszy wynik na każdym dystansie.
export function sprawdziany(wpisy,od,koniec){
  const l=wyniki(wpisy).filter(w=>w.skad==='zawody'&&w.dzien>=od&&w.dzien<=koniec),grupy=Object.groupBy(l,w=>w.dystans),naj=Object.values(grupy).sort((a,b)=>b.length-a.length)[0]??[]
  return {sprawdziany:naj.length>=2?naj.map(w=>({dystans:w.dystans,czas:w.czas,data:w.dzien})):[],rekordy:Object.entries(grupy).map(([dystans,x])=>{const w=[...x].sort((a,b)=>a.czas-b.czas)[0];return {dystans,czas:w.czas,data:w.dzien}})}
}
export const kartaInterwalow=a=>({dyscyplina:'Bieg',dzien:a.dzien,liczby:{},interwaly:{powtorzenia:a.powtorzenia.filter(x=>x.tempo).map(x=>({nr:x.nr,metry:x.metry,czas:x.czas,tempo:x.tempo}))}})
