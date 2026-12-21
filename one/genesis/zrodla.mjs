import {wymagaj} from './zdarzenia.mjs'

// Jedno autorytatywne źródło na domenę. Pozostałe moduły czytają przez wskazany port
// i nie trzymają własnej kopii decyzji. Stan "proponowane" wymaga decyzji właściciela produktu.
export const MODULY=['genesis','one','heritage']
const d=(domena,wlasciciel,czytaja,port,stan,uwaga)=>Object.freeze({domena,wlasciciel,czytaja:Object.freeze(czytaja),port,stan,uwaga})
export const MAPA=Object.freeze([
  d('konta','genesis',['one','heritage'],'genesis.kontekst','ustalone','Jedno konto, wiele ról i organizacji.'),
  d('czlonkostwo','genesis',['one','heritage'],'genesis.kontekst','ustalone','Role i historia zmian w dzienniku zdarzeń.'),
  d('relacje-trenerskie','genesis',['one','heritage'],'genesis.moze','ustalone','Zastępuje pole osoby.trener w danych One.'),
  d('zgody','genesis',['one','heritage'],'genesis.moze','ustalone','Wersjonowane per zakres. Zastępuje pojedynczą flagę zgoda.'),
  d('uprawnienia','genesis',['one','heritage'],'genesis.moze','ustalone','Jedna funkcja decyzji dla obu modułów.'),
  d('sesje','one',['heritage'],'platforma.kontekst','ustalone','Sesja wiąże rewizję konta z Genesis przy logowaniu.'),
  d('plan-treningowy','one',[],'platforma.wykonaj','ustalone','Kalendarz, szkice i decyzje trenera.'),
  d('aktywnosci','one',['heritage'],'heritage/one.mjs dziennikOne','ustalone','Zatwierdzone rewizje importu. Heritage tylko czyta.'),
  d('pomiary-fit','one',[],'terminy','ustalone','Okrążenia i przypisania do etapów.'),
  d('wizyty-studio','one',[],'platforma.wykonaj','ustalone','Grafik, rezerwacje, karnety.'),
  d('zywienie','one',[],'klub.wykonaj','ustalone','Dziennik posiłków i kuchnia.'),
  d('world','one',[],'klub.wyniki','ustalone','Wynik gry nie zasila sportu ani akcji.'),
  d('skrzynka','one',['heritage'],'klub.skrzynka','proponowane','Heritage dostarcza zdarzenia, One przechowuje odczyt. Tabela heritage_odczyt do wygaszenia.'),
  d('cele','one',['heritage'],'cele.mjs','proponowane','Heritage liczy postęp z celu One. Polecenie cele w Heritage do wygaszenia.'),
  d('spolecznosc','heritage',['one'],'heritage/polecenia.mjs bramaSpolecznosci','proponowane','Profile, znajomi, wpisy, komentarze, pojedynki. Tablica w klub.mjs do wygaszenia.'),
  d('odznaki','heritage',['one'],'heritage/historia.mjs','proponowane','Reguły oryginału i historia przyznań. One zachowuje decyzje o własnych importach.'),
  d('wyzwania','heritage',['one'],'heritage/postep.mjs','proponowane','Okresy tygodnia i miesiąca według Warszawy.'),
  d('dobroczynnosc','heritage',['one'],'heritage/akcje.mjs','proponowane','Liczniki i archiwa. Bez wpłat. probaAkcji w One do wygaszenia.')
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
