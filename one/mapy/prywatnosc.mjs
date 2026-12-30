// Prywatność tras. Zasada: trasa jest prywatna, dopóki jej właściciel nie zdecyduje inaczej, a miejsca, które sam wskazał, nie wychodzą nigdy.
// Wszystko liczy się u właściciela. Strefy nie opuszczają jego urządzenia: wynik tych funkcji ich nie zawiera.
import {odleglosc} from '../przebieg.mjs'
import {luki} from './analiza.mjs'
import {merkator,uprosc,metrow} from './geometria.mjs'

export const WERSJA='trasa-udostepniona-v1'
function wymagaj(ok,opis){
  if(!ok)throw Object.assign(Error(opis),{kod:400})
}
const mieszaj=(...l)=>{let x=2166136261;for(const n of l){x^=Math.round(n)>>>0;x=Math.imul(x,16777619)>>>0;x^=x>>>13}return x>>>0}
const M=111194.93
// Strefa prywatna wokół domu (albo pracy, szkoły). Środek koła, które zapisujemy, jest przesunięty losowo względem wskazanego miejsca,
// najwyżej o 40% promienia. Dom zostaje w środku, ale nie w środku koła: kto odtworzy koło z wielu tras, nadal nie zna adresu.
// „sol” ustala dodatkowe cięcie każdego przejścia i jest stała dla strefy, żeby ta sama trasa zawsze była ucięta tak samo.
export function nowaStrefa({lat,lon,promien=300,nazwa='Dom'},losuj=Math.random){
  wymagaj(Math.abs(lat)<=85&&Math.abs(lon)<=180&&promien>=100&&promien<=2000,'Strefa prywatna ma promień od 100 m do 2 km.')
  const kat=losuj()*2*Math.PI,ile=losuj()*.4*promien
  return {nazwa,lat:lat+ile*Math.cos(kat)/M,lon:lon+ile*Math.sin(kat)/(M*Math.cos(lat*Math.PI/180)),promien,sol:Math.floor(losuj()*2**31)}
}
// Odbiera położenie każdej próbce w strefie, przy każdym przejściu, także w środku trasy. Każde przejście jest przedłużone w obie strony
// o 30–150 m drogi, inaczej za każdym razem, więc końce widocznego śladu nie leżą na okręgu. Dystans, czas, tętno i tempo zostają: nie mówią, gdzie to było.
export function ukryj(p,strefy=[]){
  if(!p.slad||!strefy.length)return {...p,ukryte:[]}
  const l=p.probki,w=new Uint8Array(l.length),ukryte=[]
  for(const s of strefy){
    const dLat=s.promien/M*1.01,dLon=dLat/Math.cos(s.lat*Math.PI/180)
    let od=null,nr=0
    const zamknij=k=>{
      const dA=l[od].d??0,dB=l[k].d??0,zapasA=30+mieszaj(s.sol,nr,1)%121,zapasB=30+mieszaj(s.sol,nr,2)%121
      let a=od,b=k
      while(a>0&&dA-(l[a-1].d??dA)<=zapasA&&l[od].t-l[a-1].t<600)a--
      while(b<l.length-1&&(l[b+1].d??dB)-dB<=zapasB&&l[b+1].t-l[k].t<600)b++
      for(let i=a;i<=b;i++)w[i]=1
      od=null;nr++
    }
    for(let i=0;i<l.length;i++){
      const x=l[i],wSrodku=x.lat!==undefined&&Math.abs(x.lat-s.lat)<=dLat&&Math.abs(x.lon-s.lon)<=dLon&&odleglosc(x,s)<=s.promien
      if(wSrodku)od??=i
      // Próbka bez położenia w środku przejścia niczego nie kończy: człowiek nadal może być w strefie.
      else if(od!==null&&x.lat!==undefined)zamknij(i-1)
    }
    if(od!==null)zamknij(l.length-1)
  }
  const probki=l.map((x,i)=>{if(!w[i]||x.lat===undefined)return x;const {lat,lon,dokl,...reszta}=x;return reszta})
  for(let i=0,od=null;i<=l.length;i++){
    if(i<l.length&&w[i])od??=i
    else if(od!==null){ukryte.push({od:l[Math.max(0,od-1)].t,do:l[Math.min(l.length-1,i)].t});od=null}
  }
  return {...p,probki,ukryte,slad:probki.filter(x=>x.lat!==undefined).length>=2}
}
// Gdy właściciel nie wskazał żadnej strefy, przy udostępnianiu znika początek i koniec trasy: wszystko w promieniu od startu i od mety, przy każdym przejściu.
export function przytnijKonce(p,promien=400){
  const l=p.probki.filter(x=>x.lat!==undefined)
  if(l.length<2)return {...p,ukryte:[]}
  const a=l[0],b=l.at(-1),ziarno=mieszaj(a.lat*1e5,a.lon*1e5,b.lat*1e5,b.lon*1e5)
  return ukryj(p,[{lat:a.lat,lon:a.lon,promien,sol:ziarno},...(odleglosc(a,b)>promien/2?[{lat:b.lat,lon:b.lon,promien,sol:ziarno^0x5bd1e995}]:[])])
}
const widoczne=p=>{
  const zL=luki(p),przerwane=new Set(zL.map(q=>q.od)),odcinki=[[]]
  for(const x of p.probki){
    if(x.lat===undefined)continue
    odcinki.at(-1).push(x)
    if(przerwane.has(x.t))odcinki.push([])
  }
  return odcinki.filter(o=>o.length>=2)
}
// Ślad dla innych ludzi. Bez zgody nie powstaje nic. Ze zgodą: bez stref prywatnych, bez czasu, bez wysokości, najwyżej „punktow” punktów, współrzędne do 5 miejsc.
export function doUdostepnienia(p,{strefy=[],zgoda=false,punktow=200}={}){
  if(zgoda!==true)return {wersja:WERSJA,stan:'prywatna',odcinki:[]}
  if(!p.slad)return {wersja:WERSJA,stan:'bez śladu',odcinki:[]}
  const u=strefy.length?ukryj(p,strefy):przytnijKonce(p),czesci=widoczne(u)
  const metry=czesci.reduce((n,o)=>n+o.slice(1).reduce((m,x,i)=>m+odleglosc(o[i],x),0),0)
  if(metry<500)return {wersja:WERSJA,stan:'za krótka',odcinki:[]}
  const lat0=czesci[0][0].lat
  let tol=2/metrow(lat0),wynik
  for(let i=0;i<24;i++,tol*=1.6){
    wynik=czesci.map(o=>{const pt=o.map(x=>merkator(x.lat,x.lon));return uprosc(pt.map(q=>q[0]),pt.map(q=>q[1]),0,o.length-1,tol).map(j=>[Math.round(o[j].lat*1e5)/1e5,Math.round(o[j].lon*1e5)/1e5])})
    if(wynik.reduce((n,o)=>n+o.length,0)<=punktow)break
  }
  return {wersja:WERSJA,stan:'udostępniona',odcinki:wynik,ukryto:strefy.length?'strefy prywatne':'początek i koniec'}
}
// Miniatura: sam kształt w kwadracie 0..rozmiar, bez współrzędnych i bez skali. Powstaje z tego samego uciętego śladu co udostępnienie.
export function miniatura(p,{strefy=[],rozmiar=1000,punktow=60,wlasciciel=false}={}){
  if(!p.slad)return null
  const u=wlasciciel?{...p,ukryte:[]}:strefy.length?ukryj(p,strefy):przytnijKonce(p),czesci=widoczne(u)
  if(!czesci.length)return null
  const pt=czesci.map(o=>o.map(x=>merkator(x.lat,x.lon))),xs=pt.flat().map(q=>q[0]),ys=pt.flat().map(q=>q[1])
  const x0=Math.min(...xs),y0=Math.min(...ys),sz=Math.max(Math.max(...xs)-x0,Math.max(...ys)-y0,1e-12)
  const mx=(sz-(Math.max(...xs)-x0))/2,my=(sz-(Math.max(...ys)-y0))/2,ile=Math.max(2,Math.floor(punktow/pt.length))
  let tol=sz/400,wynik
  for(let i=0;i<24;i++,tol*=1.5){
    wynik=pt.map(o=>uprosc(o.map(q=>q[0]),o.map(q=>q[1]),0,o.length-1,tol).map(j=>[Math.round((o[j][0]-x0+mx)/sz*rozmiar),Math.round((o[j][1]-y0+my)/sz*rozmiar)]))
    if(wynik.every(o=>o.length<=ile))break
  }
  return {rozmiar,odcinki:wynik}
}
// Plik GPX dla właściciela. Domyślnie bez stref prywatnych, bo plik łatwo trafia dalej. Pełny ślad tylko na wyraźne życzenie.
const iso=ms=>new Date(ms).toISOString()
export function eksportGpx(p,{strefy=[],pelny=false}={}){
  wymagaj(p.slad,'Ten trening nie ma śladu GPS.')
  const u=pelny?{...p,ukryte:[]}:strefy.length?ukryj(p,strefy):przytnijKonce(p),czesci=widoczne(u)
  wymagaj(czesci.length,'Po ukryciu stref prywatnych nie zostało nic do zapisania.')
  return '<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="BiegaMy One" xmlns="http://www.topografix.com/GPX/1/1"><trk><type>'+(p.dyscyplina==='bieg'?'running':'walking')+'</type>'+
    czesci.map(o=>'<trkseg>'+o.map(x=>'<trkpt lat="'+x.lat.toFixed(6)+'" lon="'+x.lon.toFixed(6)+'">'+(x.wys===undefined?'':'<ele>'+x.wys.toFixed(1)+'</ele>')+(p.utc===null?'':'<time>'+iso(p.utc+x.t*1000)+'</time>')+'</trkpt>').join('')+'</trkseg>').join('')+'</trk></gpx>\n'
}
// Kontrola dla prób i dla integratora: czy w wyniku nie został żaden punkt w którejkolwiek strefie.
export function wStrefie(punkty,strefy){
  return punkty.filter(([lat,lon])=>strefy.some(s=>odleglosc({lat,lon},s)<=s.promien)).length
}
