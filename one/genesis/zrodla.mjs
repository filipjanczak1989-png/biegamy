import {wymagaj} from './zdarzenia.mjs'

// Jedno autorytatywne źródło na domenę, według decyzji dyrekcji z 21.12.2026.
// Pozostałe moduły czytają przez wskazany port i nie trzymają własnej kopii decyzji.
// "wygasic" wskazuje zdublowany mechanizm, który ma zniknąć u dotychczasowego wykonawcy.
export const MODULY=['genesis','one','heritage','world']
const d=(domena,wlasciciel,czytaja,port,stan,wygasic=null)=>Object.freeze({domena,wlasciciel,czytaja:Object.freeze(czytaja),port,stan,wygasic})
const wszyscy=m=>MODULY.filter(x=>x!==m)
export const MAPA=Object.freeze([
  d('konta','genesis',wszyscy('genesis'),'genesis.kontekst','ustalone','lista kont w one/dane.mjs poza trybem demonstracyjnym'),
  d('role','genesis',wszyscy('genesis'),'genesis.kontekst','ustalone','konta[].role w one/dane.mjs poza trybem demonstracyjnym'),
  d('organizacje','genesis',wszyscy('genesis'),'genesis.organizacja','ustalone'),
  d('czlonkostwo','genesis',wszyscy('genesis'),'genesis.historiaCzlonkostwa','ustalone','odwolaj i przywrocDemo jako źródło prawdy w platforma.mjs'),
  d('relacje-trenerskie','genesis',wszyscy('genesis'),'genesis.moze','ustalone','pole osoby.trener w danych One'),
  d('zgody','genesis',wszyscy('genesis'),'genesis.moze','ustalone','pojedyncza flaga osoby.zgoda w danych One'),
  d('autoryzacja','genesis',wszyscy('genesis'),'genesis.moze','ustalone'),
  d('audyt-uprawnien','genesis',['one'],'genesis.zdarzenia','ustalone'),
  d('dziennik-aktywnosci','one',['heritage'],'heritage/one.mjs dziennikOne','ustalone'),
  d('importy','one',['heritage'],'platforma.wykonaj porownaj','ustalone'),
  d('plany-treningowe','one',[],'platforma.wykonaj','ustalone'),
  d('coach-pro','one',[],'terminy','ustalone'),
  d('skrzynka','one',['heritage','genesis','world'],'klub.skrzynka','ustalone','tabela heritage_odczyt jako osobny stan przeczytania'),
  d('cele','one',['heritage'],'cele.mjs','ustalone','polecenie cele i pole cele w heritage_grupy'),
  d('studio-os','one',[],'platforma.wykonaj studio','ustalone'),
  d('rezerwacje','one',[],'platforma.wykonaj rezerwuj','ustalone'),
  d('karnety','one',[],'platforma.wykonaj rozlicz','ustalone'),
  d('spolecznosc','heritage',['one'],'heritage/polecenia.mjs','ustalone','tablica, wpisyGrupy, reakcja i wsparcie w one/klub.mjs'),
  d('profile-spolecznosciowe','heritage',['one'],'heritage/spolecznosc.mjs','ustalone'),
  d('znajomi','heritage',['one'],'heritage/spolecznosc.mjs','ustalone'),
  d('obserwujacy','heritage',['one'],'heritage/spolecznosc.mjs','ustalone'),
  d('odznaki','heritage',['one','world'],'heritage/historia.mjs','ustalone','medale i los-medalu w One jako osobna historia przyznań'),
  d('wyzwania','heritage',['one'],'heritage/postep.mjs','ustalone','wyzwania w one/serwer.mjs'),
  d('pojedynki','heritage',['one'],'heritage/pojedynek.mjs','ustalone'),
  d('dobroczynnosc','heritage',['one'],'heritage/akcje.mjs','ustalone','probaAkcji i zamknijProbe w one/klub.mjs'),
  d('miasto-dobra','heritage',['one'],'heritage/wydarzenia.mjs','ustalone'),
  d('wyniki-wirtualne','world',['one','heritage'],'klub.wyniki','ustalone'),
  d('historia-gry','world',['one'],'platforma.wykonaj historiaGry','ustalone'),
  d('osiagniecia-gry','world',['heritage'],'world','ustalone'),
  d('sesje','one',['heritage','genesis'],'platforma.kontekst','proponowane'),
  d('zywienie','one',[],'klub.wykonaj','proponowane'),
  d('pomiary-fit','one',[],'terminy','proponowane')
])
const poDomenie=new Map(MAPA.map(w=>[w.domena,w]))
wymagaj(poDomenie.size===MAPA.length&&MAPA.every(w=>MODULY.includes(w.wlasciciel)&&
  w.czytaja.every(m=>MODULY.includes(m)&&m!==w.wlasciciel)&&['ustalone','proponowane'].includes(w.stan)),500)

export function zrodlo(domena){
  const w=poDomenie.get(domena)
  wymagaj(w,404,'Nieznana domena')
  return w
}
export const mozePisac=(modul,domena)=>zrodlo(domena).wlasciciel===modul
export const mozeCzytac=(modul,domena)=>{
  const w=zrodlo(domena)
  return w.wlasciciel===modul||w.czytaja.includes(modul)
}
export const doDecyzji=()=>MAPA.filter(w=>w.stan==='proponowane').map(w=>w.domena)
export const doWygaszenia=()=>MAPA.filter(w=>w.wygasic).map(w=>({domena:w.domena,wlasciciel:w.wlasciciel,wygasic:w.wygasic}))
