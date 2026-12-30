// Reprodukcja: dystans liczony ze śladu GPX rośnie razem z szumem odbiornika. Uruchomienie: node one/mapy/odbior/szum-gpx.mjs
// Czyta zmyślone pliki GPX prawdziwym czytnikiem One (przebieg.mjs) i porównuje jego dystans z prawdą oraz z trzema wariantami poprawki.
// To pomiar i propozycja dla właściciela przebieg.mjs, nie drugi silnik: moduł map nadal bierze dystans z przebieg.mjs.
import {odleglosc} from '../../przebieg.mjs'
import {zPliku} from '../zrodla.mjs'
import {doGpx,los} from '../../swiat-przebieg.mjs'
import {trasaProbna,KSZTALTY} from '../trasy-probne.mjs'

const M=111320
// Szum biały: każda próbka myli się niezależnie (najgorszy przypadek). Szum skorelowany: błąd płynie powoli, jak w prawdziwym odbiorniku (AR(1), pamięć 20 s).
export function zaszum(swiat,sigma,rodzaj,ziarno=3){
  const r=los(ziarno),gauss=()=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r()),ro=rodzaj==='biały'?0:Math.exp(-1/20),k=Math.sqrt(1-ro*ro)
  let ex=gauss()*sigma,ey=gauss()*sigma
  return {...swiat,probki:swiat.probki.map(x=>{
    if(x.lat===undefined)return x
    ex=ro*ex+k*gauss()*sigma;ey=ro*ey+k*gauss()*sigma
    return {...x,lat:x.lat+ey/M,lon:x.lon+ex/(M*Math.cos(x.lat*Math.PI/180))}
  })}
}
const co=(swiat,n)=>n===1?swiat:{...swiat,probki:swiat.probki.filter((x,i,l)=>i%n===0||i===l.length-1)}

// Warianty. Każdy dostaje próbki z położeniem i oddaje metry.
export const WARIANTY={
  // Stan obecny w przebieg.mjs: suma odcinków między kolejnymi odczytami.
  surowy:l=>l.reduce((d,x,i)=>i?d+odleglosc(l[i-1],x):0,0),
  // A. Wygładzenie: położenie każdej próbki to średnia z okna ±okno sekund, dopiero potem suma.
  wygladzony:(l,okno=3)=>{
    const g=l.map((x,i)=>{let a=i,b=i,lat=0,lon=0;while(a>0&&x.t-l[a-1].t<=okno)a--;while(b<l.length-1&&l[b+1].t-x.t<=okno)b++;const n=Math.min(i-a,b-i);for(let j=i-n;j<=i+n;j++){lat+=l[j].lat;lon+=l[j].lon}return {lat:lat/(2*n+1),lon:lon/(2*n+1)}})
    return g.reduce((d,x,i)=>i?d+odleglosc(g[i-1],x):0,0)
  },
  // B. Próg: licznik rusza dopiero, gdy odczyt odejdzie od ostatniego zaliczonego miejsca o próg metrów.
  prog:(l,prog=5)=>{let d=0,k=l[0];for(const x of l){const m=odleglosc(k,x);if(m>=prog){d+=m;k=x}}return d+odleglosc(k,l.at(-1))},
  // C. Wygładzenie i odjęcie szumu, który zmierzyliśmy w samym śladzie. Przy ruchu po gładkiej drodze druga różnica położeń
  //    to prawie sam szum, więc mówi, ile metrów kwadratowych każdy krok ma „za dużo”.
  odszumiony:(l,okno=3)=>{
    const g=l.map((x,i)=>{let a=i,b=i,lat=0,lon=0;while(a>0&&x.t-l[a-1].t<=okno)a--;while(b<l.length-1&&l[b+1].t-x.t<=okno)b++;const n=Math.min(i-a,b-i);for(let j=i-n;j<=i+n;j++){lat+=l[j].lat;lon+=l[j].lon}return {lat:lat/(2*n+1),lon:lon/(2*n+1),t:x.t}})
    const cos=Math.cos(g[0].lat*Math.PI/180),xy=g.map(q=>[q.lon*M*cos,q.lat*M]),drugie=[]
    for(let i=1;i<xy.length-1;i++)if(g[i+1].t-g[i-1].t<=2.5*(g[i].t-g[i-1].t))drugie.push((xy[i+1][0]-2*xy[i][0]+xy[i-1][0])**2+(xy[i+1][1]-2*xy[i][1]+xy[i-1][1])**2)
    drugie.sort((a,b)=>a-b)
    // Mediana kwadratu drugiej różnicy: dla szumu to 6·wariancja·2 osie·ln2; nadmiar kwadratu kroku to 2·wariancja·2 osie.
    const nadmiar=drugie.length?drugie[drugie.length>>1]/Math.LN2/3:0
    let d=0
    for(let i=1;i<g.length;i++){const m=odleglosc(g[i-1],g[i]);d+=Math.sqrt(Math.max(0,m*m-nadmiar))}
    return d
  }
}

// Propozycja dla przebieg.mjs: najpierw zmierz szum w samym śladzie, wygładzaj tylko wtedy, gdy zawyża dystans o więcej niż 1%.
// Czysty ślad (zegarek, który sam filtruje) zostaje nietknięty, więc zakręty i nawroty nie są ścinane bez potrzeby.
export function szumSladu(l){
  if(l.length<5)return {sigma:0,nadmiar:0}
  const cos=Math.cos(l[0].lat*Math.PI/180),xy=l.map(q=>[q.lon*M*cos,q.lat*M]),drugie=[],kroki=[]
  for(let i=1;i<xy.length;i++)kroki.push(Math.hypot(xy[i][0]-xy[i-1][0],xy[i][1]-xy[i-1][1]))
  for(let i=1;i<xy.length-1;i++)if(l[i+1].t-l[i-1].t<=2.5*(l[i].t-l[i-1].t))drugie.push((xy[i+1][0]-2*xy[i][0]+xy[i-1][0])**2+(xy[i+1][1]-2*xy[i][1]+xy[i-1][1])**2)
  if(!drugie.length)return {sigma:0,nadmiar:0}
  drugie.sort((a,b)=>a-b);kroki.sort((a,b)=>a-b)
  const wariancja=drugie[drugie.length>>1]/Math.LN2/12,krok=kroki[kroki.length>>1]
  return {sigma:Math.sqrt(wariancja),nadmiar:krok>0?wariancja/(krok*krok):0}
}
WARIANTY.dopasowany=l=>szumSladu(l).nadmiar>.03?WARIANTY.wygladzony(l):WARIANTY.surowy(l)

export function pomiar({ksztalt,v,sigma,rodzaj,krok=1,sekund=1800,ziarno=3}){
  const czysty=trasaProbna([{s:sekund,v}],{ksztalt:KSZTALTY[ksztalt](),dystansUrzadzenia:false,szumGps:0,szumTempa:0,tetno:false,kadencja:false,wysokosc:false})
  const p=zPliku(doGpx(co(zaszum(czysty,sigma,rodzaj,ziarno),krok)),'proba.gpx'),l=p.probki.filter(x=>x.lat!==undefined),prawda=czysty.prawda.metry
  const w={czytnik:p.metry/prawda-1,szum:szumSladu(l).sigma}
  for(const [n,f] of Object.entries(WARIANTY))w[n]=f(l)/prawda-1
  return {prawda,...w}
}

if(process.argv[1]===new URL(import.meta.url).pathname){
  const pr=x=>(x>=0?'+':'')+(x*100).toFixed(1).padStart(5)+'%'
  console.log('Błąd dystansu względem prawdy. „czytnik” to wynik przebieg.mjs dzisiaj.\n')
  console.log('kształt      ruch        szum            co    czytnik  wygładz.     próg  odszum.  dopasow.  zmierzony szum')
  const wiersze=[]
  for(const ksztalt of ['miasto','stadion','serpentyny'])for(const [nazwa,v] of [['marsz 1,4',1.4],['trucht 2,8',2.8],['bieg 4,0',4]])for(const [rodzaj,sigma] of [['biały',0],['biały',.5],['biały',1],['biały',1.5],['biały',3],['skorelowany',3],['skorelowany',6]])for(const krok of [1,5]){
    if(krok===5&&!(rodzaj==='biały'&&sigma===1.5))continue
    const w=pomiar({ksztalt,v,sigma,rodzaj,krok})
    wiersze.push({ksztalt,nazwa,rodzaj,sigma,krok,...w})
    console.log(ksztalt.padEnd(12),nazwa.padEnd(11),(rodzaj+' '+sigma+' m').padEnd(15),(krok+' s').padStart(3),'  ',pr(w.czytnik),' ',pr(w.wygladzony),' ',pr(w.prog),' ',pr(w.odszumiony),' ',pr(w.dopasowany),'  ',w.szum.toFixed(2)+' m')
  }
  const naj=n=>Math.max(...wiersze.map(w=>Math.abs(w[n]))),sr=n=>wiersze.reduce((s,w)=>s+Math.abs(w[n]),0)/wiersze.length
  console.log('\nNajgorszy i średni błąd bezwzględny w '+wiersze.length+' próbach:')
  for(const n of ['czytnik','wygladzony','prog','odszumiony','dopasowany'])console.log(' ',n.padEnd(11),pr(naj(n)),' ',pr(sr(n)))
  // Wzór: przy szumie białym każdy krok długości L jest dłuższy średnio o sigma²/L, czyli względnie o (sigma/L)².
  console.log('\nWzór (sigma/L)² dla szumu białego, bieg po mieście co sekundę:')
  for(const [v,sigma] of [[1.4,1],[2.8,1],[4,1],[2.8,1.5],[4,1.5]])console.log('  v='+v+' m/s, sigma='+sigma+' m: wzór',pr((sigma/v)**2),' pomiar',pr(pomiar({ksztalt:'miasto',v,sigma,rodzaj:'biały'}).czytnik))
}
