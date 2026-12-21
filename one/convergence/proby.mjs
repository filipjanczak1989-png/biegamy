// Próby Chromium One pod kontrolą ruchu wychodzącego. Każda próba biegnie przez lokalnego
// pośrednika, który blokuje i zapisuje wszystko poza 127.0.0.1. Nieoczekiwany host to błąd.
import {izolowane} from './siec.mjs'
import {writeFileSync} from 'node:fs'

const warianty=[[],['--biegi','--fit'],['--telefon'],['--wizyta','--kolejka'],['--cykl'],['--podcast'],['--pokaz'],['--world']]
const wybrane=process.argv.slice(2).filter(a=>a!=='--zapisz')
const lista=wybrane.length?warianty.filter(w=>wybrane.includes(w.join(' ')||'domyslna')):warianty
const raport=[]
let blad=false
for(const w of lista){
  const nazwa=w.join(' ')||'domyslna'
  const start=Date.now()
  const wynik=await izolowane(['node','--no-warnings','one/proba.mjs',...w],{env:{BM_PROBA_LOKALNA:'1',BM_ZRZUT:'bez-zapisu'}})
  const nie=wynik.nieoczekiwane.map(x=>x.host)
  raport.push({proba:nazwa,kod:wynik.kod,sekundy:Math.round((Date.now()-start)/1000),hosty:wynik.lista})
  if(wynik.kod!==0||nie.length)blad=true
  console.log('PROBA',nazwa.padEnd(18),'kod',wynik.kod,'· nieoczekiwane',nie.length?nie.join(', '):'brak',
    '· inne',wynik.lista.filter(x=>x.rodzaj!=='nieoczekiwany').map(x=>x.host+' ('+x.rodzaj+' '+x.ile+')').join(', ')||'brak')
}
if(process.argv.includes('--zapisz'))writeFileSync(new URL('./SIEC.json',import.meta.url),JSON.stringify(raport,null,1)+'\n')
console.log(blad?'Próby z błędem albo nieoczekiwanym ruchem':'Wszystkie próby czyste: '+raport.length)
process.exitCode=blad?1:0
