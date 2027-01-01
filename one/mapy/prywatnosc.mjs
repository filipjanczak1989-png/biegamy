// Prywatność tras. Zasada: trasa jest prywatna, dopóki jej właściciel nie zdecyduje inaczej, a miejsca, które sam wskazał, nie wychodzą nigdy.
// Wszystko liczy się u właściciela. Strefy nie opuszczają jego urządzenia: wynik tych funkcji ich nie zawiera.
import {odleglosc} from '../przebieg.mjs'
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
