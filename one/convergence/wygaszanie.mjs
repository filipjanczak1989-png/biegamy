import {doWygaszenia} from '../genesis/zrodla.mjs'

// Kontrolowane wygaszanie zdublowanych mechanizmów. Nic nie znika, dopóki docelowy
// właściciel nie potwierdzi działania odpowiednika. Etapy: aktywny → tylko-odczyt → wygaszony.
// Polecenia ochronne (wycofanie własnej treści) działają na każdym etapie przed wygaszeniem.
export const ETAPY=['aktywny','tylko-odczyt','wygaszony']
export const MECHANIZMY=Object.freeze({
  'konta-one':{domena:'konta',etap:'wygaszony-w-convergence',nastepca:'Genesis kontekst. Lista kont w dane.mjs służy tylko trybowi demonstracyjnemu'},
  'role-one':{domena:'role',etap:'wygaszony-w-convergence',nastepca:'Genesis nadajRole i odbierzRole'},
  'przywracanie-rol':{domena:'czlonkostwo',zapis:['przywrocDemo'],etap:'wygaszony-w-convergence',nastepca:'Genesis nadajRole'},
  'trener-w-profilu':{domena:'relacje-trenerskie',etap:'wygaszony-w-convergence',nastepca:'Genesis polaczZTrenerem i zmienTrenera'},
  'flaga-zgody':{domena:'zgody',etap:'wygaszony-w-convergence',nastepca:'Genesis zgody per zakres. Flaga One jest pochodną'},
  'odczyt-heritage':{domena:'skrzynka',etap:'wygaszony-w-convergence',nastepca:'one_odczyt_zdarzenia w porcie One (Heritage V)'},
  'cele-heritage':{domena:'cele',etap:'wygaszony-w-convergence',nastepca:'one_cele_czas w porcie One (Heritage V)'},
  'tablica-one':{domena:'spolecznosc',odczyt:['tablica','wpisyGrupy'],zapis:['publikacja','reakcja','wsparcie'],ochronne:['wycofaj'],
    nastepca:'heritage: stan, post, udostepnij, komentarz, cofnij',warunek:'mapowanie autorów i widoczności publikacji grupowych uzgodnione z Heritage'},
  'medale-one':{domena:'odznaki',odczyt:['medale'],nastepca:'heritage: sport (historia i katalog 144 identyfikatorów)',
    warunek:'decyzje One o własnych importach przekazywane do Heritage przez uzgodnij'},
  'wyzwania-one':{domena:'wyzwania',odczyt:['wyzwania'],nastepca:'heritage: sport (post) i akcje',warunek:'ekran One czyta wyzwania z Heritage'},
  'akcje-one':{domena:'dobroczynnosc',zapis:['probaAkcji','zamknijProbe'],nastepca:'heritage: akcje, mojWklad',warunek:'licznik organizatora dostępny przez port Heritage'}
})
const domeny=new Set(doWygaszenia().map(w=>w.domena))
for(const m of Object.values(MECHANIZMY))if(!domeny.has(m.domena))throw Error('Mechanizm spoza mapy wygaszania: '+m.domena)
if(domeny.size!==new Set(Object.values(MECHANIZMY).map(m=>m.domena)).size)throw Error('Mapa wygaszania nie pokrywa wszystkich domen')

// tryby: {nazwaMechanizmu: etap}. Domyślnie wszystko aktywne.
export function wygaszanie(tryby={}){
  const stan=new Map()
  for(const [nazwa,etap] of Object.entries(tryby)){
    const m=MECHANIZMY[Object.hasOwn(MECHANIZMY,nazwa)?nazwa:'']
    if(!m||m.etap||!ETAPY.includes(etap))throw Error('Nieznany mechanizm lub etap: '+nazwa)
    stan.set(nazwa,etap)
  }
  const odmowa=(nazwa,m)=>{throw Object.assign(Error('Mechanizm '+nazwa+' wygaszony. Właściciel: '+m.nastepca),{kod:410})}
  function bramka(typ){
    for(const [nazwa,m] of Object.entries(MECHANIZMY)){
      const etap=stan.get(nazwa)??'aktywny'
      if(m.etap||etap==='aktywny')continue
      if(m.zapis?.includes(typ))odmowa(nazwa,m)
      if(etap==='wygaszony'&&(m.odczyt?.includes(typ)||m.ochronne?.includes(typ)))odmowa(nazwa,m)
    }
  }
  const raport=()=>Object.entries(MECHANIZMY).map(([nazwa,m])=>({nazwa,domena:m.domena,etap:m.etap??stan.get(nazwa)??'aktywny',
    nastepca:m.nastepca,warunek:m.warunek??null}))
  return {bramka,raport}
}
