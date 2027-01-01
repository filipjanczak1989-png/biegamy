import {odleglosc} from '../przebieg.mjs'

// ── Luki położenia ──
// Miejsca, w których nie wiemy, którędy biegł człowiek: zapis bez położenia, dziura w zapisie albo przeskok odbiornika.
// Postój w jednym miejscu luką nie jest. Mapa rysuje lukę linią przerywaną i nie udaje, że zna drogę.
export function luki(p){
  const l=p.probki,w=[]
  if(!p.slad)return w
  const stal=(a,b)=>p.przerwy.some(x=>x.od<=a+1&&x.do>=b-1)
  let a=null,bez=0
  for(let i=0;i<l.length;i++){
    const x=l[i]
    if(x.lat===undefined){bez++;continue}
    const dt=a?x.t-a.t:x.t,prosta=a?odleglosc(a,x):0
    if(!a){if(x.t>10||bez)w.push({od:0,do:x.t,rodzaj:p.ukryte?.some(q=>q.od<=1)?'ukryte':'brak położenia',metry:p.metry===null?null:x.d-l[0].d,prosta:null,odA:null,doB:{lat:x.lat,lon:x.lon}})}
    else if(x.skok||bez||dt>10&&!(stal(a.t,x.t)&&prosta<30)){
      const zapis=p.lukiZapisu?.some(q=>q.od<=a.t+1&&q.do>=x.t-1)
      w.push({od:a.t,do:x.t,rodzaj:p.ukryte?.some(q=>q.od<=a.t+1&&q.do>=x.t-1)?'ukryte':dt<=10&&!bez?'przeskok':bez&&!zapis?'brak położenia':'brak zapisu',metry:p.metry===null?null:x.d-a.d,prosta,odA:{lat:a.lat,lon:a.lon},doB:{lat:x.lat,lon:x.lon}})
    }
    a=x;bez=0
  }
  if(a&&(bez||p.czas-a.t>10))w.push({od:a.t,do:p.czas,rodzaj:p.ukryte?.some(q=>q.do>=l.at(-1).t-1)?'ukryte':'brak położenia',metry:p.metry===null?null:l.at(-1).d-a.d,prosta:null,odA:{lat:a.lat,lon:a.lon},doB:null})
  return w
}
// Położenie w chwili t. W luce i poza śladem: null. Na postoju: miejsce postoju.
export function polozenieW(p,t,znaneLuki=luki(p)){
  const l=p.probki
  if(!p.slad||t<l[0].t||t>l.at(-1).t||znaneLuki.some(x=>t>x.od&&t<x.do))return null
  let a=0,b=l.length-1
  while(a<b){const s=a+b+1>>1;if(l[s].t<=t)a=s;else b=s-1}
  let i=a,j=Math.min(l.length-1,a+1)
  while(i>0&&l[i].lat===undefined)i--
  while(j<l.length-1&&l[j].lat===undefined)j++
  const A=l[i],B=l[j]
  if(A.lat===undefined||t>A.t&&B.lat===undefined)return null
  if(B.lat===undefined||B.t<=A.t||t<=A.t)return {lat:A.lat,lon:A.lon}
  const k=Math.min(1,(t-A.t)/(B.t-A.t))
  return {lat:A.lat+(B.lat-A.lat)*k,lon:A.lon+(B.lon-A.lon)*k}
}
