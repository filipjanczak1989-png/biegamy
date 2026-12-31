// Skąd biorą się odznaki przyznane ponad prawdę i pominięte po scaleniu pomiarów urządzeń. Każdy przypadek dostaje przyczynę przez podmianę jednej rzeczy na prawdę.
// Uruchomienie: TZ=Europe/Warsaw node odbior/badaj-prog.mjs [ile=500] [ziarno=2026] [plik wyniku]
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {jedenWysilek,osiagniecia,poniedzialek,dzienWarszawy,REGULY} from '../odznaki-okresy.mjs'
import {przeglad,stanPomiaru,podzielNaWysilki,zostaja} from '../zasady-wysilku.mjs'
import {osobaPieciuLat,KONIEC} from './piec-lat-dane.mjs'
const nrW=id=>+id.split('-')[1]
const pelny=o=>przeglad(o.pomiary,{chwila:KONIEC,decyzje:o.decyzje}).flatMap(w=>w.czesci.filter(c=>!c.drugi&&c.pomiar.dyscyplina==='bieg').map(c=>c.pomiar))
// Tak widzi to One: bez długości śladu i bez przerw w zapisie.
const wOne=o=>podzielNaWysilki(o.pomiary.map(p=>stanPomiaru(p,KONIEC)).filter(p=>p?.aktywny&&p.dyscyplina==='bieg').map(({luki,slad,...p})=>p)).flatMap(w=>zostaja(w))
const poPoprawce=o=>{const l=o.pomiary.map(p=>stanPomiaru(p,KONIEC)).filter(p=>p?.aktywny);return jedenWysilek(l.filter(p=>p.dyscyplina==='bieg').map(p=>({...bieg(p),zrodlo:p.zrodlo})),l.filter(p=>p.dyscyplina==='rower')).map(a=>({...a,czas:a.sekundy}))}
// Decyzja Dyrektora z 31.12.2026: One pyta o ten sam bieg z zegarem przestawionym o równe godziny. Warunek jest ten sam co w łatce 03 (przestawionyZegar). Tu osoba zawsze odpowiada zgodnie z prawdą.
export const przesuniety=(a,b)=>{const d=Math.abs(a.utc-b.utc),g=Math.round(d/36e5),s=[a.sekundy,b.sekundy],m=[a.metry,b.metry],tel=x=>x.id.split('-')[2]==='telefon';return !(tel(a)&&tel(b))&&g>=1&&g<=3&&Math.abs(d-g*36e5)<=12e4&&Math.abs(s[0]-s[1])<=Math.max(10,.01*Math.max(...s))&&Math.abs(m[0]-m[1])<=Math.max(300,.05*Math.max(...m))}
export function pytaniaOZegar(nr,ziarno){
  const l=poPoprawce(osobaPieciuLat(nr,{ziarno})).sort((a,b)=>a.utc-b.utc),w={slusznych:0,oDwaBiegi:0}
  for(const [i,a] of l.entries())for(let j=i-1;j>=0&&a.utc-l[j].utc<=3*36e5+12e4;j--)if(przesuniety(a,l[j]))w[nrW(a.id)===nrW(l[j].id)?'slusznych':'oDwaBiegi']++
  return w
}
export const poPytaniu=o=>{const w=[];for(const a of poPoprawce(o).sort((a,b)=>a.utc-b.utc))if(!w.some(b=>przesuniety(a,b)&&nrW(a.id)===nrW(b.id)))w.push(a);return w}
export const bieg=p=>({id:p.id,utc:p.utc,metry:p.metry,sekundy:p.czas,typ:p.typ})
const ids=l=>new Set(osiagniecia(l,{teraz:KONIEC}).map(x=>x.id))
export function zbadaj(nr,ziarno){
  const o=osobaPieciuLat(nr,{ziarno}),bylo=o.prawda.filter(x=>!x.rower),P=new Map(bylo.map(x=>[x.nr,x])),pr=ids(bylo.map(x=>({id:'p'+x.nr,utc:x.utc,metry:x.metry,sekundy:x.czas,typ:o.typ.get(x.nr)})))
  const w=[]
  for(const [tryb,f] of [['pełne dane',pelny],['dane One',wOne],['po poprawce',poPoprawce],['po poprawce i pytaniu',poPytaniu]]){
    const l=f(o),ma=ids(l.map(bieg)),grupy=new Map();for(const p of l){const n=nrW(p.id);grupy.set(n,[...(grupy.get(n)??[]),p])}
    const z=(co)=>ids(co)
    // Podmiany: dystans, czas, liczba biegów (urwany zapis w kawałkach albo brak zapisu).
    const metry=l.map(p=>{const t=P.get(nrW(p.id)),g=grupy.get(nrW(p.id));return t&&g.length===1?{...bieg(p),metry:t.metry}:bieg(p)})
    const start=l.map(p=>{const t=P.get(nrW(p.id)),g=grupy.get(nrW(p.id));return t&&g[0]===p?{...bieg(p),utc:t.utc}:bieg(p)})
    const tempo=l.map(p=>{const t=P.get(nrW(p.id)),g=grupy.get(nrW(p.id));return t&&g.length===1?{...bieg(p),metry:t.metry,sekundy:t.czas}:bieg(p)})
    const calosc=[...grupy].flatMap(([n,g])=>{const t=P.get(n);return t&&g.length>1?[{...bieg(g[0]),id:'c'+n,utc:t.utc,metry:t.metry,sekundy:t.czas}]:g.map(bieg)})
    const zBrakiem=[...l.map(bieg),...bylo.filter(x=>!grupy.has(x.nr)).map(x=>({id:'b'+x.nr,utc:x.utc,metry:x.metry,sekundy:x.czas,typ:o.typ.get(x.nr)}))]
    const bezJazd=l.filter(p=>!o.prawda.find(x=>x.nr===nrW(p.id))?.rower).map(bieg)
    const S={'jazda zapisana jako bieg':z(bezJazd),dystans:z(metry),'start przy granicy doby':z(start),'dystans i czas (tempo)':z(tempo),'jeden bieg w dwóch osobnych zapisach':z(calosc),'bieg bez zapisu':z(zBrakiem)}
    for(const [rodzaj,lista,chce] of [['niezasłużona',[...ma].filter(id=>!pr.has(id)),false],['pominięta',[...pr].filter(id=>!ma.has(id)),true]])for(const id of lista){
      const powod=Object.entries(S).find(([,s])=>s.has(id)===chce)?.[0]??'kilka naraz',x={nr,tryb,rodzaj,id,powod,nawyk:o.nawyk}
      // Odległość od progu: najlepsza suma kilometrów w okresie.
      const okres=REGULY.tydzien[id]?'tydzien':'miesiac',prog=okres==='tydzien'?{'20km_tydzien':20,'40km_tydzien':40,'60km_tydzien':60,'80km_tydzien':80,maraton_tygodnia:42,polmaraton_tydz:21}[id]:{maraton_m:42,'50km_miesiaca':50,'100km_miesiaca':100,ultra_m:150,granice:250,'200km_miesiaca':200,'300km_miesiaca':300}[id]
      if(prog){const sumy=a=>{const m=new Map();for(const y of a){const d=dzienWarszawy(y.utc),k=okres==='tydzien'?poniedzialek(d):d.slice(0,7);m.set(k,(m.get(k)??0)+y.metry)}return Math.max(...m.values())};x.progM=prog*1000;x.zmierzone=sumy(l);x.prawdziwe=sumy(bylo)}
      w.push(x)
    }
  }
  return w
}
if(!isMainThread){for(const nr of workerData.nry)parentPort.postMessage(zbadaj(nr,workerData.ziarno));process.exit(0)}
else if(process.argv[1]===fileURLToPath(import.meta.url)){
  const ile=+(process.argv[2]??500),ziarno=+(process.argv[3]??2026),l=[];let osob=0
  await Promise.all([0,1,2,3].map(k=>new Promise((ok,zle)=>{const x=new Worker(new URL(import.meta.url),{workerData:{ziarno,nry:Array.from({length:ile},(_,i)=>i+1).filter(i=>i%4===k)}});x.on('message',m=>{osob++;l.push(...m)});x.on('error',zle);x.on('exit',ok)})))
  if(osob!==ile)throw Error('Brakuje osób')
  l.sort((a,b)=>a.nr-b.nr||(a.id<b.id?-1:1))
  const licz=(t,f)=>{const m={};for(const x of t)m[f(x)]=(m[f(x)]??0)+1;return m},w={osob:ile,ziarno}
  for(const tryb of ['pełne dane','dane One','po poprawce','po poprawce i pytaniu'])for(const r of ['niezasłużona','pominięta']){const t=l.filter(x=>x.tryb===tryb&&x.rodzaj===r),d=t.filter(x=>x.progM).map(x=>Math.abs((r==='pominięta'?x.zmierzone:x.prawdziwe)-x.progM)/x.progM*100).sort((a,b)=>a-b);(w[tryb]??={})[r]={razem:t.length,powody:licz(t,x=>x.powod),odznaki:licz(t,x=>x.id),brakDoProguProc:d.length?{ile:d.length,mediana:+d[d.length>>1].toFixed(2),najwiecej:+d.at(-1).toFixed(2)}:null}}
  w.przypadki=l.filter(x=>x.tryb==='pełne dane').map(({tryb,nawyk,...x})=>x)
  if(process.argv[4])writeFileSync(process.argv[4],JSON.stringify(w,null,1)+'\n')
  const {przypadki,...s}=w;console.log(JSON.stringify(s,null,1));console.log(JSON.stringify(przypadki.slice(0,6)))
}
