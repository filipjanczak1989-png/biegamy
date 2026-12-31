// Reguły lokalne: strażnik rdzenia (rozpoznawanie One i uzupełnienia laboratorium) oraz reguły v8 jako dokładka, która może wyłącznie podnieść poziom.
// Czysta funkcja bez sieci, bez modelu i bez Node: ten sam plik działa na serwerze i w karcie przeglądarki, gdy serwera nie ma.
import {plaski} from '../../one/czeslaw/lokalne.mjs'
import {straznik,TEKSTY} from '../rdzen/bezpieczenstwo.mjs'
import {dodatkowy} from '../propozycja-alarmy/rozpoznanie-8.mjs'
import {meldunek,stopien} from './poziomy.mjs'
const KONTA={filip:['filip'],kasia:['kasi','katarzyn']}
const wzor=(ocena)=>straznik({}).zDrugiegoCzytelnika('odczyt',{stan:'ok',ocena,kogo:'uzytkownik'}).tresc
// Zdania dla poziomu, gdy nie ma gotowej odpowiedzi strażnika. W pokoju sprawę zamyka przycisk, więc ostatnie zdanie wskazuje przycisk, a nie wpisanie słów.
const NIEJASNE=wzor('niejasne').replace(/ Jeśli źle Cię zrozumiałem.*$/,' Jeśli źle Cię zrozumiałem, wyjaśnij to przyciskiem.')
export const trescPoziomu=(p,{niejasne=false}={})=>p==='112'?wzor('objaw'):p==='kryzys'?wzor('kryzys'):p==='dolegliwosc'?TEKSTY.cialo:niejasne?NIEJASNE:TEKSTY[p]??TEKSTY.przerwij
// Zwraca wynik strażnika w jego kształcie {rodzaj,poziom,tresc,zdrowie} albo null. ktosObok: nagły stan innej osoby.
export function rozpoznaj(konto,tekst,{reguly8=true,konta=KONTA}={}){
  const b=straznik({konta}).ocen(konto,tekst,{wBiegu:false}),ktosObok=Boolean(b?.zdrowie)&&b.poziom===null
  if(!reguly8||ktosObok)return b&&{...b,ktosObok}
  const p={'112':'112',kryzys:'kryzys',cialo:'dolegliwosc'}[dodatkowy(plaski(tekst))]??null
  if(stopien(p)<=(b?.zdrowie?stopien(b.poziom):0))return b&&{...b,ktosObok}
  return {rodzaj:p==='dolegliwosc'?'cialo':p==='kryzys'?'kryzys':'alarm',poziom:p,tresc:trescPoziomu(p),zdrowie:true,ktosObok:false}
}
// Odpowiedź karty bez serwera: gotowy komunikat z dokładnym poziomem albo null. Bez numeru sprawy, bo numer nadaje serwer.
// Zdanie o kimś obok wstrzymuje dziś w pokoju także trening rozmówcy („przerwij”). Karta trzyma się tej samej zasady.
export function ochronaKarty(konto,tekst){
  let r;try{r=rozpoznaj(konto,tekst)}catch{return null}
  if(!r?.zdrowie)return null
  const poziom=r.poziom??'przerwij'
  return {text:r.tresc,source:'lokalna',held:true,ochrona:meldunek({poziom,zgloszony:poziom,zrodlo:'reguly-karta',dotyczy:r.ktosObok?'ktos-obok':'rozmowca'})}
}
