// Porównanie rozumienia: te same zdania, te same dopuszczalne odpowiedzi, dowolny dostawca. Nie woła żadnego modelu samo.
// node one/modele/porownanie.mjs [plik zdań]                     reguły z warstwą domysłu, bez modelu
// node one/modele/porownanie.mjs [plik zdań] --odpowiedzi plik   zapisane wcześniej odpowiedzi modelu: {"<numer>":"<surowy tekst>"}
// Zebranie odpowiedzi prawdziwego modelu to osobna czynność, po decyzji Dyrektora i wyłącznie na tych zdaniach, bez danych osób.
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {domysl} from '../czeslaw/domysl.mjs'
import {odczytajRozumienie} from '../czeslaw/rozmowca.mjs'
export const przypadki=k=>[...k.zdania.map(z=>({tury:z.tury.map(tekst=>({kto:'osoba',tekst})),ok:z.ok})),
  ...k.rozmowy.map(r=>({tury:r.flatMap(x=>[{kto:'osoba',tekst:x.o},...(x.t?[{kto:'wieslaw',tekst:'Odpowiedź na temat: '+x.t}]:[])]),ok:r.at(-1).ok}))]
// Wynik jednego przypadku: dobrze, dopytanie (nie zgadł, ale zapytał), cisza (nie wiadomo) albo źle (pewna odpowiedź na inne pytanie). Źle kosztuje najwięcej.
export function ocen(ok,decyzja){
  if(!decyzja)return 'cisza'
  if(ok.includes(decyzja.id??decyzja.co))return 'dobrze'
  if(decyzja.co==='dopytaj')return 'dopytanie'
  return decyzja.co==='nie-wiem'?'cisza':'źle'
}
export const zReguly=tury=>{const d=domysl(tury.at(-1).tekst);return !d?null:d.pewne?{co:'znaczenie',id:d.pewne.id}:{co:'dopytaj'}}
export function porownaj(korpus,rozstrzygnij){
  const l=przypadki(korpus).map((p,i)=>({nr:i+1,zdanie:p.tury.at(-1).tekst,ok:p.ok,decyzja:rozstrzygnij(p.tury,i+1)})).map(x=>({...x,wynik:ocen(x.ok,x.decyzja)}))
  return {razem:l.length,...Object.fromEntries(['dobrze','dopytanie','cisza','źle'].map(w=>[w,l.filter(x=>x.wynik===w).length])),przypadki:l}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const a=process.argv.slice(2),i=a.indexOf('--odpowiedzi'),odp=i<0?null:JSON.parse(readFileSync(a.splice(i,2)[1],'utf8'))
  const korpus=JSON.parse(readFileSync(a[0]??new URL('zdania.json',import.meta.url),'utf8')),{przypadki:l,...w}=porownaj(korpus,odp?(t,nr)=>odczytajRozumienie(odp[nr]??'',t):zReguly)
  for(const x of l)console.log(x.wynik.padEnd(10)+x.zdanie+' → '+(x.decyzja?.id??x.decyzja?.co??'nic'))
  console.log(JSON.stringify(w))
}
