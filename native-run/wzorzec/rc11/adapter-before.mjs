// RC XI, BEFORE: adapter do zamrożonego szkicu 9c5cd422 (one/nr01/silnik.mjs). Wierne odwzorowanie tego, co szkic liczy, bez dopisywania logiki.
// Użycie: node adapter-before.mjs <katalog repo na 9c5cd422> <wejście biegi.json> <wyjście.json>
// Szkic nie ma prowadzenia treningu ani wskazówek tempa: pola ends i cues mają wartość "INCOMPLETE".
import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const [repo,wejscie,wyjscie]=process.argv.slice(2)
const {nowy,krok,odczyt}=await import(pathToFileURL(repo+'/one/nr01/silnik.mjs'))
const wynik={}
for(const x of JSON.parse(readFileSync(wejscie))){
  let s=nowy(),nr=0,rozruch=1
  const daj=z=>{s=krok(s,{nr:nr++,rozruch,...z}).stan}
  const [,mono0,utc0]=x.points[0]
  daj({typ:'start',mono:mono0,utc:utc0})
  let seq=0,ost=null
  for(const [i,mono,utc,lat,lon,dokladnosc] of x.points){
    if(i<=seq)continue
    seq=i
    if(x.controls.some(c=>c[0]==='seq'&&c[1]===i))rozruch++
    daj({typ:'probka',mono,utc,lat,lon,dokladnosc})
    for(const [at,k] of x.controls)if(at===mono&&(k==='pause'||k==='resume'))daj({typ:k==='pause'?'pauza':'wznow',mono,utc})
    ost=[mono,utc]
  }
  daj({typ:'stop',mono:ost[0],utc:ost[1]})
  const o=odczyt(s)
  wynik[x.id]={meters:o.metry,estimated:o.jakosc.luki.filter(l=>l.rodzaj==='brak').reduce((n,l)=>n+l.prosta,0),activeMs:o.czas.calkowity,gaps:o.jakosc.lukiIle,ends:'INCOMPLETE',cues:'INCOMPLETE'}
}
writeFileSync(wyjscie,JSON.stringify(wynik,null,1)+'\n')
console.log(Object.keys(wynik).length+' przebiegów')
