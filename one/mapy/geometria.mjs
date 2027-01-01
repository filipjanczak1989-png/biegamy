// Geometria śladu dla mapy: rzut, odcinki ciągłe, luki, upraszczanie, znaczniki kilometrów i klasy barw. Bez ekranu i bez sieci.
import {czasW} from '../przebieg.mjs'
import {luki,polozenieW} from './analiza.mjs'

// Rzut Merkatora na kwadrat 0..1, ten sam co w kaflach map internetowych, żeby podkład (gdy ktoś go kiedyś włączy) leżał dokładnie pod śladem.
export const merkator=(lat,lon)=>[(lon+180)/360,(1-Math.log(Math.tan(Math.PI/4+lat*Math.PI/360))/Math.PI)/2]
export const zMerkatora=(x,y)=>({lat:Math.atan(Math.sinh(Math.PI*(1-2*y)))*180/Math.PI,lon:x*360-180})
// Ile metrów w terenie ma jednostka rzutu na danej szerokości.
export const metrow=lat=>40075016.686*Math.cos(lat*Math.PI/180)

export function tor(p,znaneLuki=luki(p)){
  const l=p.probki.filter(q=>q.lat!==undefined),n=l.length,x=new Float64Array(n),y=new Float64Array(n),t=new Float64Array(n),d=new Float64Array(n),odcinki=[]
  const przerwane=new Set(znaneLuki.filter(q=>q.odA).map(q=>q.od))
  let od=0,x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity
  for(let i=0;i<n;i++){
    const [a,b]=merkator(l[i].lat,l[i].lon)
    x[i]=a;y[i]=b;t[i]=l[i].t;d[i]=l[i].d??NaN
    x0=Math.min(x0,a);y0=Math.min(y0,b);x1=Math.max(x1,a);y1=Math.max(y1,b)
    if(i&&przerwane.has(l[i-1].t)){odcinki.push([od,i-1]);od=i}
  }
  if(n)odcinki.push([od,n-1])
  const rzut=q=>q?merkator(q.lat,q.lon):null
  return {n,x,y,t,d,odcinki,ramka:n?{x0,y0,x1,y1}:null,szerokosc:n?l[0].lat:null,
    luki:znaneLuki.map(q=>({od:q.od,do:q.do,rodzaj:q.rodzaj,metry:q.metry,prosta:q.prosta,a:rzut(q.odA),b:rzut(q.doB)}))}
}
// Douglas–Peucker bez rekurencji. Oddaje numery punktów, które zostają. Tolerancja w jednostkach rzutu.
export function uprosc(x,y,od,koniec,tolerancja){
  if(koniec-od<2)return koniec>od?[od,koniec]:[od]
  const zostaje=new Uint8Array(koniec-od+1),stos=[[od,koniec]],t2=tolerancja*tolerancja
  zostaje[0]=zostaje[koniec-od]=1
  while(stos.length){
    const [a,b]=stos.pop(),dx=x[b]-x[a],dy=y[b]-y[a],dl=dx*dx+dy*dy
    let naj=0,gdzie=-1
    for(let i=a+1;i<b;i++){
      const k=dl?Math.max(0,Math.min(1,((x[i]-x[a])*dx+(y[i]-y[a])*dy)/dl)):0,ex=x[i]-x[a]-k*dx,ey=y[i]-y[a]-k*dy,o=ex*ex+ey*ey
      if(o>naj){naj=o;gdzie=i}
    }
    if(gdzie>0&&naj>t2){zostaje[gdzie-od]=1;stos.push([a,gdzie],[gdzie,b])}
  }
  const w=[]
  for(let i=od;i<=koniec;i++)if(zostaje[i-od])w.push(i)
  return w
}
// Znaczniki co „krok” metrów dystansu treningu. Znacznik, który wypada w luce położenia, nie ma miejsca na mapie i tak jest oddany.
export function znaczniki(p,krok=1000,znaneLuki=luki(p)){
  if(!(p.metry>0)||!p.slad)return []
  const w=[]
  for(let m=krok;m<=p.metry+.5;m+=krok){const t=czasW(p,Math.min(m,p.metry)),q=polozenieW(p,t,znaneLuki);w.push({metry:m,t,miejsce:q})}
  return w
}
// Podział wartości na klasy do barwienia trasy. Zakres to 5.–95. centyl, żeby jeden zryw albo postój nie spłaszczył całej skali.
// Klasa −1 znaczy: w tym miejscu pomiaru nie ma. Mapa rysuje wtedy kolor obojętny, a nie kolor „zera”.
export const BARWIENIE={
  predkosc:{pole:'v',jednostka:'km/h',opis:'Prędkość',z:v=>3.6*v,wiecejToSilniej:true},
  kadencja:{pole:'kad',jednostka:'kroków/min',opis:'Kadencja',z:v=>v,wiecejToSilniej:true},
  tempo:{pole:'v',jednostka:'s/km',opis:'Tempo',z:v=>v>.8?1000/v:null,wiecejToSilniej:false},
  tetno:{pole:'tetno',jednostka:'ud./min',opis:'Tętno',z:v=>v,wiecejToSilniej:true},
  wysokosc:{pole:'wys',jednostka:'m n.p.m.',opis:'Wysokość',z:v=>v,wiecejToSilniej:true},
  nachylenie:{pole:'nach',jednostka:'%',opis:'Nachylenie',z:v=>v,wiecejToSilniej:true}
}
export function klasy(p,co,ile=5){
  const b=BARWIENIE[co],l=p.probki.filter(q=>q.lat!==undefined),w=l.map(q=>q[b.pole]===undefined?null:b.z(q[b.pole])),jest=w.filter(v=>v!==null).sort((x,y)=>x-y)
  if(jest.length<2)return {co,jednostka:b.jednostka,opis:b.opis,stan:'brak',klasa:new Int8Array(l.length).fill(-1),granice:[],pokrycie:0}
  let a=jest[Math.floor(jest.length*.05)],z=jest[Math.min(jest.length-1,Math.floor(jest.length*.95))]
  // Nachylenie ma kierunek, więc skala jest symetryczna wokół zera: środkowa klasa to teren płaski.
  if(co==='nachylenie'){z=Math.max(Math.abs(a),Math.abs(z),1);a=-z}
  // Równy bieg nie ma czego barwić: zakres węższy niż najmniejszy sensowny rozszerzamy wokół środka, żeby szum pomiaru nie udawał zmian tempa.
  const najmniej={predkosc:1,kadencja:10,tempo:40,tetno:15,wysokosc:10,nachylenie:2}[co]
  if(z-a<najmniej){const sr=(a+z)/2;a=sr-najmniej/2;z=sr+najmniej/2}
  const krok=(z-a)/ile||1
  const klasa=Int8Array.from(w,v=>{if(v===null)return -1;const k=Math.max(0,Math.min(ile-1,Math.floor((v-a)/krok)));return b.wiecejToSilniej?k:ile-1-k})
  // Pojedyncze próbki na granicy klas migotałyby na mapie. Klasa punktu to najczęstsza klasa w oknie 9 próbek.
  for(let i=0,kopia=klasa.slice(),licz=new Int16Array(ile);i<klasa.length;i++){
    if(kopia[i]<0)continue
    licz.fill(0)
    for(let j=Math.max(0,i-4);j<=Math.min(klasa.length-1,i+4);j++)if(kopia[j]>=0)licz[kopia[j]]++
    let naj=kopia[i]
    for(let k=0;k<ile;k++)if(licz[k]>licz[naj])naj=k
    klasa[i]=naj
  }
  const granice=Array.from({length:ile+1},(_,i)=>a+krok*i)
  return {co,jednostka:b.jednostka,opis:b.opis,stan:'policzone',klasa,granice:b.wiecejToSilniej?granice:granice.reverse(),pokrycie:jest.length/l.length,ile}
}
export function najblizszy(T,px,py){
  let naj=Infinity,gdzie=-1
  for(let i=0;i<T.n;i++){const dx=T.x[i]-px,dy=T.y[i]-py,o=dx*dx+dy*dy;if(o<naj){naj=o;gdzie=i}}
  return {i:gdzie,odleglosc:Math.sqrt(naj)}
}
