// Ile kosztowałby Wiesław z modelem w chmurze. Same założenia i mnożenie, bez wywołań. node one/modele/koszt.mjs
import {tresc} from './dostawcy.mjs'
export const CENNIK=Object.freeze({dzien:'2026-12-29',model:'claude-haiku-5-5',wejscie:.10,wyjscie:.50,pamiecOdczyt:.01,pamiecZapis:.125,kursNBP:4.1538})
// Znaków polskiego tekstu na token. Ostrożnie: nowszy tokenizer Claude dzieli tekst na więcej części niż poprzedni. Dokładną liczbę poda dopiero dostawca.
export const ZNAKOW_NA_TOKEN=2.2
const tokeny=t=>Math.ceil(t.length/ZNAKOW_NA_TOKEN)
export function koszt({osob,wypowiedziDziennie,dni=30,pamiec=false}){
  const p={niezaufane:true,tekst:'x'.repeat(80)},a=tresc({cel:'rozumienie',instrukcja:'x'.repeat(200),rekordy:Array(12).fill({kto:'osoba',tekst:'x'.repeat(60)}),pytanie:p}),b=tresc({cel:'wypowiedz',instrukcja:'x'.repeat(200),rekordy:[{fakt:'x'.repeat(400)}],pytanie:p}),n=osob*wypowiedziDziennie*dni,c=CENNIK
  const stale=tokeny(a.system)+tokeny(JSON.stringify(a.schemat))+tokeny(b.system),zmienne=tokeny(a.uzytkownik)+tokeny(b.uzytkownik),wyjscie=40+110
  const dolary=n*(stale*(pamiec?c.pamiecOdczyt:c.wejscie)+zmienne*c.wejscie+wyjscie*c.wyjscie)/1e6
  return {wypowiedzi:n,tokenyWejscia:stale+zmienne,tokenyWyjscia:wyjscie,dolary:Math.round(dolary*100)/100,zlote:Math.round(dolary*c.kursNBP*100)/100}
}
if(import.meta.main)for(const x of [{osob:2,wypowiedziDziennie:40},{osob:20,wypowiedziDziennie:20},{osob:20,wypowiedziDziennie:60},{osob:200,wypowiedziDziennie:20}])console.log(x.osob+' osób × '+x.wypowiedziDziennie+' wypowiedzi dziennie:',JSON.stringify(koszt(x)))
