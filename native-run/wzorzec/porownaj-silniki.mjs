// Zgodność drugiej implementacji (Kotlin) ze wzorcem: te same dzienniki, porównanie pole po polu.
// Dzienniki: wektory kontraktu, wektory NR-01 i scenariusze egzaminu sportowego bez zdarzeń spoza native-run-v1.
// Użycie: node native-run/wzorzec/porownaj-silniki.mjs <polecenie silnika> [argumenty]     np. … java -jar silnik.jar odtworz
// Tolerancje: czasy i liczniki dokładnie, dystans 0,2 % + 1 m, chwile kilometrów i odcinków 1 s. Różnice większe niż to są do wyjaśnienia, nie do uśrednienia.
import {spawnSync} from 'node:child_process'
import {WEKTORY} from '../kontrakt/wektory.mjs'
import {wiersz} from '../kontrakt/zdarzenia.mjs'
import {WEKTORY_NR01} from './wektory-nr01.mjs'
import {SCENARIUSZE,przygotuj} from './scenariusze.mjs'
import {licz,KODY} from './silnik.mjs'
export const dzienniki=()=>[...WEKTORY,...WEKTORY_NR01].map(w=>({nazwa:w.nazwa,zd:w.zdarzenia})).concat(
  SCENARIUSZE.map(s=>({nazwa:s.id+' '+s.opis,zd:przygotuj(s).zd})).filter(d=>d.zd.every((e,i)=>e.typ!=='czujnik'&&e.nr===i+1&&e.typ!=='wycofaj')))
export function roznice(a,b){
  const r=[],s=a.stan,t=b.stan,por=(pole,x,y,tol=0)=>{if(!(x===y||typeof x==='number'&&typeof y==='number'&&Math.abs(x-y)<=tol))r.push(pole+': wzorzec '+JSON.stringify(x)+', silnik '+JSON.stringify(y))}
  for(const pole of ['stan','czasCalkowityMs','czasAktywnyMs','sygnal'])por(pole,s[pole],t[pole])
  por('metryZmierzone',s.metryZmierzone,t.metryZmierzone,1+.002*(s.metryZmierzone??0));por('metrySzacowane',s.metrySzacowane,t.metrySzacowane,1+.002*(s.metrySzacowane??0))
  por('czasRuchuMs',s.czasRuchuMs,t.czasRuchuMs,3000);por('tempoSrednie',s.tempoSrednie,t.tempoSrednie,1);por('tempoChwilowe',s.tempoChwilowe,t.tempoChwilowe,5)
  for(const lista of ['kilometry','okrazenia','odcinki','przerwy']){
    por(lista+'.length',s[lista].length,t[lista]?.length)
    s[lista].forEach((x,i)=>{const y=t[lista]?.[i]??{};por(lista+'.'+i+'.czasAktywnyMs',x.czasAktywnyMs,y.czasAktywnyMs,1000);if(x.metry!==undefined)por(lista+'.'+i+'.metry',x.metry,y.metry,1+.002*x.metry);if(x.ms!==undefined)por(lista+'.'+i+'.ms',x.ms,y.ms)})
  }
  for(const kod of KODY)por('komunikat:'+kod,a.komunikaty.filter(k=>k===kod).length,(b.komunikaty??[]).filter(k=>k===kod).length)
  return r
}
if(process.argv[2]){
  const [polecenie,...arg]=process.argv.slice(2)
  let zle=0
  const lista=dzienniki()
  for(const d of lista){
    const p=spawnSync(polecenie,arg,{input:d.zd.map(wiersz).join(''),encoding:'utf8',maxBuffer:1<<28})
    let r
    try{r=p.status===0?roznice(licz(d.zd),JSON.parse(p.stdout)):['silnik zakończył się kodem '+p.status]}catch{r=['odpowiedź nie jest JSON']}
    zle+=r.length>0
    console.log((r.length?'RÓŻNI SIĘ ':'ZGODNY    ')+d.nazwa+r.slice(0,8).map(x=>'\n      '+x).join(''))
  }
  console.log(lista.length-zle+'/'+lista.length+' dzienników zgodnych ze wzorcem')
  process.exit(zle?1:0)
}
