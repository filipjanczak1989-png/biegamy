// Dane o tempie dla Wiesława (Every Second Counts, kontrakt w wersji 3: postoje liczą też biegi bez dystansu i niosą stan pomiaru, porównanie niesie pole widoczna). Same liczby i ich podstawa, bez zdań, bez modelu i bez sieci.
// Wejście: aktywne wpisy dziennika jednej osoby i dzisiejszy dzień. Każda liczba ma obok biegi i dystans, z których powstała,
// więc odpowiedź może powiedzieć „z 2 z 3 biegów”, a nie udawać pełnego pomiaru. Opis i wzorcowe odpowiedzi: one/esc/WIESLAW.md.
import {pomiarTempa} from './rodzaje.mjs'
export const WERSJA=3
const DOBA=86400000,dodaj=(d,n)=>new Date(Date.parse(d+'T12:00:00Z')+n*DOBA).toISOString().slice(0,10)
const pon=d=>dodaj(d,-((new Date(d+'T12:00:00Z').getUTCDay()+6)%7))
const okres=(wpisy,od,koniec)=>{const l=wpisy.filter(w=>w.dzien>=od&&w.dzien<=koniec);return {od,do:koniec,treningow:l.length,...pomiarTempa(l)}}
// Porównanie dwóch okresów na tej samej podstawie. Rozstrzyga iloczyn sum, a nie zaokrąglone tempa: 4:59,6 i 5:00,4 to dwa różne wyniki.
// Iloczyn liczony dokładnie, w całkowitych setnych sekundy i milimetrach (ESC-20): zmiennoprzecinkowy mylił się na równych tempach,
// np. 100,02 s na 333,4 m wobec 3000 s na 10 km. BigInt zostaje w środku, dane wychodzą zwykłymi liczbami. widoczna mówi, czy różnicę
// widać po zaokrągleniu tempa do sekundy: kierunek 'wolniej' przy roznica 0 to zmiana poniżej sekundy na kilometr.
const calkowite=(x,mnoznik)=>BigInt(Math.round(x*mnoznik))
function porownaj(teraz,wczesniej,podstawa){
  const a=teraz[podstawa],b=wczesniej[podstawa]
  if(a.tempo===null||b.tempo===null)return {stan:'brak danych',brakuje:[...(a.tempo===null?['teraz']:[]),...(b.tempo===null?['wczesniej']:[])]}
  const x=calkowite(a.sekundy,100)*calkowite(b.metry,1000),y=calkowite(b.sekundy,100)*calkowite(a.metry,1000)
  return {stan:'policzone',teraz:a.tempo,wczesniej:b.tempo,roznica:a.tempo-b.tempo,kierunek:x<y?'szybciej':x>y?'wolniej':'bez zmiany',widoczna:a.tempo!==b.tempo,biegow:[a.biegow,b.biegow]}
}
// Dlaczego średnie tempo z One może różnić się od tego, co pokazał zegarek. Kody, nie zdania: każdy ma liczbę, która go uzasadnia.
function powody(o){
  return [
    // Różnicę tempa tłumaczą tylko postoje z biegów, z których to tempo powstało. Postój na biegu bez dystansu tempa nie zmienia.
    ...(o.wRuchu.sekundyCalkowite>o.wRuchu.sekundy?[{kod:'postoje',sekundy:Math.round((o.wRuchu.sekundyCalkowite-o.wRuchu.sekundy)*100)/100,biegow:o.wRuchu.zPostojem}]:[]),
    ...(o.bezPomiaruRuchu.biegow?[{kod:'biegi bez pomiaru czasu ruchu',biegow:o.bezPomiaruRuchu.biegow,metry:o.bezPomiaruRuchu.metry}]:[]),
    ...(o.pominiete.bezDystansu?[{kod:'biegi bez dystansu poza tempem',biegow:o.pominiete.bezDystansu}]:[]),
    ...(o.pominiete.bezCzasu?[{kod:'biegi bez czasu poza tempem',biegow:o.pominiete.bezCzasu}]:[]),
    ...(o.odrzucone.ile?[{kod:'odrzucone pomiary',biegow:o.odrzucone.ile,pola:o.odrzucone.pola}]:[]),
    ...(o.calkowite.biegow>1?[{kod:'średnia z sum, nie średnia temp',biegow:o.calkowite.biegow}]:[])]
}
export function daneOTempie({wpisy,dzis}){
  const tydzien=pon(dzis),okresy={
    ostatnie7dni:okres(wpisy,dodaj(dzis,-6),dzis),
    biezacyTydzien:okres(wpisy,tydzien,dzis),
    poprzedniTydzien:okres(wpisy,dodaj(tydzien,-7),dodaj(tydzien,-1)),
    ostatnie30dni:okres(wpisy,dodaj(dzis,-29),dzis),
    poprzednie30dni:okres(wpisy,dodaj(dzis,-59),dodaj(dzis,-30))}
  const m=okresy.ostatnie30dni,p=okresy.poprzednie30dni
  return {wersja:WERSJA,dzis,okresy,
    // „Czy jestem szybszy niż miesiąc temu”: tempo całkowite porównuje wszystkie biegi, tempo w ruchu tylko zmierzone. pelnyPomiar mówi, czy to to samo.
    miesiacDoMiesiaca:{calkowite:porownaj(m,p,'calkowite'),wRuchu:{...porownaj(m,p,'wRuchu'),pelnyPomiar:m.kompletnosc.pelna&&p.kompletnosc.pelna}},
    // „Czy wszystkie treningi weszły do analizy”: ile biegów jest w tempie, ile poza nim i dlaczego.
    udzialWAnalizie:Object.fromEntries(Object.entries(okresy).map(([k,o])=>[k,{biegow:o.biegow,wTempie:o.calkowite.biegow,bezDystansu:o.pominiete.bezDystansu,bezCzasu:o.pominiete.bezCzasu,odrzucone:o.odrzucone.ile,wszystkie:o.biegow===o.calkowite.biegow&&!o.odrzucone.ile}])),
    roznicaOdZegarka:Object.fromEntries(Object.entries(okresy).map(([k,o])=>[k,powody(o)]))}
}
