// Tylko liczniki i obserwacje. Nigdy nie importuj tu surowego dziennika trasy.
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const liczby={minuty:60,stoperMs:86400000,pomiarMs:86400000,wzorzecM:100000,pomiarM:100000,
  bateriaStart:100,bateriaKoniec:100,lukaMs:86400000,oczekiwane:10000,slyszane:10000,
  utrataMs:86400000,wpisyPoSync:1000,wpisyPoPonowieniu:1000}
const flagi=['fizyczny','offline','ekranZgaszony','powiadomienie','ciaglosc','powrot','sladLuki','lokalnyZapis','odzyskano']
const pola=[...Object.keys(liczby),...flagi]
export const karta=()=>Object.fromEntries(pola.map(k=>[k,null]))
export function zestawienie(d){
  if(!d||Object.keys(d).length!==pola.length||!pola.every(k=>Object.hasOwn(d,k)))throw Error('Pola')
  for(const k of pola){
    if(d[k]===null)continue
    if(flagi.includes(k)?typeof d[k]!=='boolean':!Number.isSafeInteger(d[k])||d[k]<0||d[k]>liczby[k])throw Error('Typ')
  }
  if(![15,30,60].includes(d.minuty)||d.fizyczny===null||d.wzorzecM===0||
    (d.oczekiwane!==null&&d.slyszane>d.oczekiwane))throw Error('Zakres')
  const para=(a,b,f)=>a===null||b===null?null:f(a,b)
  return {rodzaj:d.fizyczny?'deklaracja obserwatora':'syntetyczne',dane:d,
    roznicaCzasuMs:para(d.pomiarMs,d.stoperMs,(a,b)=>Math.abs(a-b)),
    odchylenieProcent:para(d.pomiarM,d.wzorzecM,(a,b)=>100*Math.abs(a-b)/b),
    spadekBateriiPp:para(d.bateriaStart,d.bateriaKoniec,(a,b)=>a-b),
    pojedynczyWpis:para(d.wpisyPoSync,d.wpisyPoPonowieniu,(a,b)=>a===1&&b===1),
    brakPomiaru:pola.filter(k=>d[k]===null)}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{
    const plik=process.argv[2]
    console.log(JSON.stringify(plik?zestawienie(JSON.parse(readFileSync(plik,'utf8').replace(/^\uFEFF/,''))):karta(),null,2))
  }catch{console.error('Nieprawidłowa karta. Bez eksportu.');process.exitCode=1}
}
