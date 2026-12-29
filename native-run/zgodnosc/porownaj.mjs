// Zgodność silnika w Kotlinie ze wzorcem NR-01: każde pole stanu, każde pole szczegółów i każdy komunikat z chwilą i liczbami.
// Tolerancja jest tylko na zaokrąglenie: 2 cm, 1 ms, 0,1 s/km. Różnica większa oznacza inny algorytm i kończy próbę błędem.
// node native-run/zgodnosc/porownaj.mjs <polecenie silnika> [argumenty]
import {fileURLToPath} from 'node:url'
import {WEKTORY} from '../kontrakt/wektory.mjs'
import {WEKTORY_NR01} from '../wzorzec/wektory-nr01.mjs'
import {SCENARIUSZE,przygotuj} from '../wzorzec/scenariusze.mjs'
import {licz} from '../wzorzec/silnik.mjs'
import {zdarzenia as glos} from '../wzorzec/wieslaw.mjs'
import {TRASY,dziennik,los,odbiornik,przebieg} from '../wzorzec/symulator.mjs'
import {kotlin,wV1} from './kotlin.mjs'

const dzienniki=()=>[...[...WEKTORY,...WEKTORY_NR01].map(w=>({nazwa:w.nazwa,zd:w.zdarzenia})),...SCENARIUSZE.map(s=>({nazwa:s.id+' '+s.opis,zd:przygotuj(s).zd}))]
const RODZAJE=['rozgrzewka','praca','przerwa','bieg','schlodzenie'],UTC0=1800000000000
const planLosowy=r=>r()<.5?{id:'p',wersja:1,odcinki:Array.from({length:1+Math.floor(r()*6)},()=>({rodzaj:RODZAJE[Math.floor(r()*5)],...(r()<.5?{metry:10+Math.round(r()*300)}:{sekundy:5+Math.round(r()*60)}),...(r()<.6?{tempo:[200+Math.round(r()*100),320+Math.round(r()*200)]}:{})}))}:null
// Zdarzenia w dowolnej kolejności, jakiej nie da żaden biegacz: przerwy w pauzie, skoki, długie luki, zerowe współrzędne.
export function chaos(ziarno){
  const r=los(ziarno),zd=[]
  let t=0,nr=0,lat=52,lon=17
  const daj=(typ,p={})=>zd.push({v:1,nr:++nr,t,typ,...p})
  daj('start',{utc:UTC0,plan:planLosowy(r)})
  for(let i=0,n=50+Math.floor(r()*600);i<n;i++){
    const u=r(),v=r(),od=zd.at(-1).t
    t+=u<.02?Math.floor(r()*700000):u<.1?Math.floor(r()*30000):Math.floor(r()*2000)
    if(v<.6){lat+=r()<.05?(r()-.5)*.02:(r()-.3)*.0001;lon+=(r()-.5)*.0001;daj('polozenie',{lat:r()<.01?0:lat,lon:r()<.01?0:lon,dokl:r()<.1?40+r()*100:1+r()*25,...(r()<.3?{wys:100+r()*50,...(r()<.8?{wysDokl:1+r()*30}:{})}:{}),...(r()<.3?{predkosc:r()*6}:{})})}
    else if(v<.85)daj('takt')
    else if(v<.89)daj('pauza')
    else if(v<.93)daj('wznow')
    else if(v<.96)daj('okrazenie')
    else if(v<.99){const powod=r()<.5?'proces':'restart';daj('przerwa',{od,do:t,powod,zegar:powod==='restart'?'utc':'monotoniczny'})}
    else if(v<.995){daj('zakoncz',{utc:UTC0+t});if(r()<.3)daj('wycofaj',{utc:UTC0+t+1});break}
  }
  return zd
}
// Biegacz z postojami, pauzami, lukami i dryfem na prawdziwych kształtach tras.
export function biegacz(ziarno){
  const r=los(100000+ziarno),trasy=['prosta','stadion','petla','kwartal','agrafka','kolo','zygzak'].filter(n=>TRASY[n]),x=(a,b)=>a+(b-a)*r()
  const odc=Array.from({length:1+Math.floor(r()*6)},()=>r()<.35?{postoj:Math.round(x(3,300))}:{metry:Math.round(x(15,1500)),tempo:Math.round(x(180,1300))})
  if(odc.every(o=>o.postoj))odc.push({metry:300,tempo:400})
  const bieg=przebieg(odc),sek=bieg.ms/1000,szum=r()<.3?0:x(0,7),dryf=r()<.4?0:x(0,7),zdarzenia=[],cisza=[]
  for(let t=x(5,60);t<sek-5;t+=x(20,600)){if(r()<.5)zdarzenia.push({t:Math.round(t),typ:'okrazenie'});else{const d=x(1,60);zdarzenia.push({t:Math.round(t),typ:'pauza'},{t:Math.round(t+d),typ:'wznow'});t+=d}}
  if(r()<.4){const od=x(0,sek);cisza.push({od,do:od+x(5,120)},{od:od+200,do:od+220})}
  const zd=dziennik(odbiornik(TRASY[trasy[Math.floor(r()*trasy.length)]](),bieg,{ziarno,szum,dryf,dryfCzas:x(2000,60000),dokladnosc:x(2,29),predkosc:r()<.5,odstep:r()<.7?1000:Math.round(x(500,5000)),zdarzenia,cisza,...(r()<.3?{wysokosc:d=>100+20*Math.sin(d/200),szumWys:1,dokladnoscWys:3}:{})}),{plan:planLosowy(r)})
  return zd
}
const TOL={metry:.02,m:.02,ms:1.001,tempo:.1001,inne:1e-9}
const rodzaj=k=>/^(?:metry|zostaloM)/i.test(k)||['szum','dryf','dryfPostoju'].includes(k)?TOL.metry:/Ms$|^(?:ms|od|do|t|a)$/.test(k)?TOL.ms:/tempo|chwilowe|wygladzone|ostatniKilometr|wRuchu|zPomiaru|^okrazenie$/i.test(k)?TOL.tempo:k==='pokrycie'?.00011:k==='wzrost'||k==='spadek'?0:TOL.inne
export function roznice(a,b,droga='',tol=0,l=[]){
  if(typeof a==='number'&&typeof b==='number'){if(!(Math.abs(a-b)<=tol))l.push(droga+': wzorzec '+a+', Kotlin '+b)}
  else if(Array.isArray(a)&&Array.isArray(b)){if(a.length!==b.length)l.push(droga+'.length: wzorzec '+a.length+', Kotlin '+b.length);else a.forEach((x,i)=>roznice(x,b[i],droga+'.'+i,tol,l))}
  else if(a&&b&&typeof a==='object'&&typeof b==='object'){for(const k of Object.keys(a))roznice(a[k],b[k],droga+'.'+k,rodzaj(k),l)}
  else if(a!==b)l.push(droga+': wzorzec '+JSON.stringify(a)+', Kotlin '+JSON.stringify(b))
  return l
}
const O_TEMPIE={'powyzej-celu':'za-szybko','ponizej-celu':'za-wolno','w-celu':'w-tempie'}
export function porownaj(zd,k){
  const w=licz(zd)
  if(w.szczegoly){delete w.szczegoly.czujniki;delete w.szczegoly.wersja} // Kontrakt v1 nie ma zdarzenia czujnika.
  const l=roznice({stan:w.stan,komunikaty:w.komunikaty,szczegoly:w.szczegoly},k)
  if(w.szczegoly){
    const wzor=glos(w.szczegoly.komunikaty,{celZatwierdzony:true}).zdarzenia.filter(z=>O_TEMPIE[z.zdarzenie]).map(z=>[z.t,O_TEMPIE[z.zdarzenie]])
    l.push(...roznice(wzor,k.wypowiedziane.filter(x=>Object.values(O_TEMPIE).includes(x[1])),'.wypowiedziane'))
  }
  return l
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const polecenie=process.argv.slice(2),stale=dzienniki(),ile=n=>Array.from({length:n},(_,i)=>i+1),r=los(7)
  if(!polecenie.length){console.error('Podaj polecenie silnika.');process.exit(2)}
  const urwane=stale.flatMap(d=>ile(3).map(()=>{const n=1+Math.floor(r()*d.zd.length);return {nazwa:d.nazwa+' urwany po '+n,zd:d.zd.slice(0,n)}}))
  const zbiory=[['wektory i scenariusze NR-01',stale],['te same, urwane w losowym miejscu',urwane],['losowe strumienie zdarzeń',ile(3000).map(z=>({nazwa:'chaos '+z,zd:chaos(z)}))],['losowi biegacze z postojami, pauzami, lukami i dryfem',ile(1200).map(z=>({nazwa:'biegacz '+z,zd:biegacz(z)}))]]
  let zle=0
  for(const [nazwa,l0] of zbiory){
    const l=l0.filter(d=>wV1(d.zd)),w=kotlin(polecenie,l.map(d=>d.zd)),inne=l.map((d,i)=>[d.nazwa,porownaj(d.zd,w[i])]).filter(x=>x[1].length)
    zle+=inne.length
    for(const [n,x] of inne.slice(0,6))console.log('RÓŻNI SIĘ '+n+x.slice(0,6).map(y=>'\n      '+y).join(''))
    console.log(l.length-inne.length+'/'+l.length+' '+nazwa+' ('+l.reduce((n,d)=>n+d.zd.length,0).toLocaleString('pl-PL')+' zdarzeń)'+(l.length<l0.length?', poza v1: '+(l0.length-l.length):''))
  }
  process.exit(zle?1:0)
}
