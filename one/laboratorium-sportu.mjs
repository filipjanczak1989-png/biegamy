// Dwunastu zmyślonych zawodników i ich dzienniki. Dane są SYNTETYCZNE: powstają z ziarna i reguł, nie z życia żadnej osoby. Tylko do testów i pokazów.
const DOBA=86400000,dodaj=(d,n)=>new Date(Date.parse(d)+n*DOBA).toISOString().slice(0,10)
export const los=z=>()=>{z=z+0x6d2b79f5|0;let t=Math.imul(z^z>>>15,1|z);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
// km: tygodnie na początku i na końcu, dni: biegi w tygodniu, tempo: spokojne na początku i na końcu (s/km), przerwy: [tydzień od końca, ile], inne: [rodzaj, grupa, ile w tygodniu, minuty, km/h|null].
export const PROFILE=Object.freeze({
  'początkujący':{km:[6,18],dni:3,tempo:[450,405],start:5000,lat:1},
  'powrót po przerwie':{km:[45,32],dni:4,tempo:[330,335],przerwy:[[20,8]],start:10000,lat:3},
  '5 km':{km:[45,58],dni:5,tempo:[300,285],start:5000,lat:3},
  '10 km':{km:[50,65],dni:5,tempo:[305,290],start:10000,lat:3},
  'półmaraton':{km:[45,70],dni:5,tempo:[320,300],start:21098,lat:3},
  'maraton':{km:[55,85],dni:6,tempo:[325,305],start:42195,lat:3},
  'ultra':{km:[60,95],dni:5,tempo:[360,350],start:80000,lat:3},
  'stadion':{km:[40,50],dni:6,tempo:[290,280],start:1500,lat:3},
  'triathlon':{km:[30,40],dni:3,tempo:[315,300],start:21098,lat:3,inne:[['Rower','rower',3,90,28],['Pływanie','inne',2,50,2.8]]},
  'kolarz':{km:[8,8],dni:1,tempo:[360,360],start:10000,lat:3,inne:[['Rower','rower',5,120,30]]},
  'siłowy':{km:[10,12],dni:2,tempo:[380,370],start:5000,lat:2,inne:[['Trening siłowy','sila',4,65,null]]},
  'rekreacja':{km:[15,15],dni:2,tempo:[400,400],start:10000,lat:3,stagnacja:true,przerwy:[[60,3],[14,2]]}
})
export function dziennik(nazwa,dzis){
  const p=PROFILE[nazwa],r=los([...nazwa].reduce((n,z)=>n*31+z.charCodeAt(0)|0,7)),tygodni=p.lat*52,l=[],dow=(new Date(dzis+'T00:00:00Z').getUTCDay()+6)%7,pon=dodaj(dzis,-dow)
  for(let t=tygodni;t>=1;t--){
    if(p.przerwy?.some(([od,ile])=>t<=od&&t>od-ile))continue
    const u=(tygodni-t)/tygodni,od=dodaj(pon,-7*t),km=(p.km[0]+(p.km[1]-p.km[0])*u)*(t%4===0?.75:1)*(.92+.16*r()),tempo=p.tempo[0]+(p.tempo[1]-p.tempo[0])*u,dlugi=p.dni>1?.34:1
    for(let i=0;i<p.dni;i++){
      const ostatni=i===p.dni-1,szybki=p.dni>3&&i===1,m=Math.round(km*1000*(ostatni?dlugi:(1-dlugi)/(p.dni-1))),v=tempo*(szybki?.88:1)*(.98+.04*r()),dzien=dodaj(od,Math.min(6,Math.round(i*7/p.dni)))
      if(m>300)l.push({id:'b'+t+'-'+i,dzien,grupa:'bieg',rodzaj:ostatni&&p.dni>1?'Długi bieg':szybki?'Interwały':'Spokojny bieg',metry:m,czas:Math.round(m/1000*v)})
    }
    for(const [rodzaj,grupa,ile,min,kmh] of p.inne??[])for(let i=0;i<ile;i++){const m=Math.round(min*(.85+.3*r()));l.push({id:grupa+t+'-'+i,dzien:dodaj(od,(i*2+1)%7),grupa,rodzaj,metry:kmh?Math.round(kmh*m/60*1000):null,czas:m*60})}
  }
  return l.sort((a,b)=>a.dzien<b.dzien?-1:a.dzien>b.dzien?1:0)
}
