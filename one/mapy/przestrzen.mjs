// Jednostki i geometria jak w przebieg.mjs. Wyłącznie lokalna projekcja, bez zmian dziennika.
import {odleglosc,miary} from '../przebieg.mjs'
import {kadencjaNiewiarygodna,JAKOSC} from '../lapy.mjs'
import {luki} from './analiza.mjs'
import {rozdzielLuki} from './zrodla.mjs'
import {ukryj} from './prywatnosc.mjs'
const ok=Number.isFinite
const gps=q=>ok(q?.lat)&&ok(q.lon)&&Math.abs(q.lat)<85.05&&Math.abs(q.lon)<=180
const inside=(r,t)=>r.od<=t&&t<r.do
export function przygotuj(p,{recznie=null,zawody=null,etapy=[]}={}){
  if(!p?.probki?.length||!(p.czas>0)||!ok(p.czas))throw Error('Brak chronologii')
  const wadliwa=kadencjaNiewiarygodna(p.probki.map(x=>x.kad))
  let prev=null,meters=0,pairs=0,jumps=0,weak=0,stuck=0,gain=0,h=null,still=null
  const podbiegi=new Float64Array(p.probki.length)
  const probki=p.probki.map((raw,i)=>{
    const x={...raw}
    if(!ok(x.t)||x.t<0||x.t>p.czas||i&&x.t<=p.probki[i-1].t)throw Error('Niejednoznaczny czas')
    if(x.wys < -500 || x.wys > 9000)delete x.wys
    for(const k of ['wys','tetno','kad','v','nach','d'])if(!ok(x[k]))delete x[k]
    if(wadliwa)delete x.kad
    if(p.natywny&&p.natywny.jakosc?.ocena!=='pełna')delete x.v
    if(!p.dystans){delete x.d;delete x.v}
    if(!gps(x)||x.dokl>50||(p.przerwyPomiaru||[]).some(z=>inside(z,x.t))){
      if(x.dokl>50)weak++
      delete x.lat;delete x.lon
    }
    const a=prev,dt=a?x.t-a.t:0
    // Odrzuć samotny odskok. Przy trwałej zmianie położenia zachowaj oba fragmenty.
    const next=p.probki[i+1],limit=p.dyscyplina==='rower'?40:15
    if(gps(a)&&gps(x)&&gps(next)&&dt<=10&&next.t-x.t<=10&&
        odleglosc(a,x)>dt*limit&&odleglosc(next,x)>(next.t-x.t)*limit&&odleglosc(a,next)<=(next.t-a.t)*limit){
      jumps++;x.skok=true;delete x.lat;delete x.lon
    }
    if(gps(x)&&gps(a)){
      const m=odleglosc(a,x)
      if(dt<=10&&m>dt*(p.dyscyplina==='rower'?40:15)){x.skok=true;jumps++}
      if(!x.skok&&dt<=10){meters+=m;pairs++}
      if(m<0.2){
        still??=a
        if(x.t-still.t>=15&&x.d-still.d>40){stuck++;still=x}
      }else still=null
    }else still=null
    if(x.skok||dt>10){delete x.v;h=null}
    if(ok(x.wys)){
      if(h===null)h=x.wys
      if(Math.abs(x.wys-h)>=2){gain+=Math.max(0,x.wys-h);h=x.wys}
    }else h=null
    podbiegi[i]=gain
    prev=x
    return x
  })
  const q=rozdzielLuki({...p,probki,slad:probki.filter(gps).length>=2})
  const gaps=luki(q)
  const urzadzenie=p.natywny||(p.zrodloDystansu??p.dystans)==='urządzenie'?p.metry:null
  const gpsM=pairs?Math.round(meters):null
  const delta=ok(urzadzenie)&&gpsM!==null?Math.abs(urzadzenie-gpsM):0
  const rozjazd=delta>=JAKOSC.sladM&&delta>=JAKOSC.sladCzesc*Math.max(urzadzenie,gpsM)
  const ocena=p.natywny?.jakosc?.ocena
  const slabsza=!!p.natywny&&ocena!=='pełna'
  const uwagi=[...new Set([...(p.uwagi||[]),!q.slad&&'Brak trasy GPS.',gaps.length&&('Przerwy w trasie: '+gaps.length+'. W tych miejscach droga jest nieznana.'),
    weak&&'Pominięto punkty o dokładności gorszej niż 50 m.',stuck&&'Pozycja stoi mimo postępu licznika.',
    jumps&&'Współrzędne przeskoczyły. Nie łączymy tych punktów.',
    wadliwa&&'Kadencja poza wiarygodnym zakresem. Pominięto ją.',
    rozjazd&&'Ślad i licznik wyraźnie się różnią. Nie zmieniono wyniku.',
    p.natywny&&('Jakość telefonu: '+(ocena??'nieznana')+'.'),
    p.natywny&&'Położenie metrów z silnika telefonu w czasie jest szacunkiem.'
  ].filter(Boolean))]
  const role=['rozgrzewka','praca','przerwa','schłodzenie']
  if(!etapy.length&&p.format==='Intervals.icu'){
    const jawne=p.okrazenia.filter(z=>role.includes(z.rodzaj))
    if(jawne.every((z,i)=>!i||z.od>=jawne[i-1].do))
      etapy=jawne.map(z=>({od:z.od,do:z.do,rola:z.rodzaj,zrodlo:p.format}))
  }
  let end=0
  for(const z of etapy){
    if(!ok(z.od)||!ok(z.do)||z.od<end||z.do<=z.od||z.do>p.czas||!z.zrodlo||!role.includes(z.rola))throw Error('Niepotwierdzony etap')
    end=z.do
  }
  function w(t){
    if(!ok(t)||t<0||t>q.czas)throw Error('Poza osią czasu')
    let i=0,b=probki.length
    while(i+1<b){const m=(i+b)>>1;if(probki[m].t<=t)i=m;else b=m}
    const x=probki[i],pauza=q.przerwy.find(z=>inside(z,t))?.skad??null
    const brak=t<x.t||t-x.t>10||(t>x.t&&probki[i+1]?.t-x.t>10)||pauza==='brak pomiaru'
    const luka=brak||!q.slad||x.skok===true||!gps(x)||gaps.some(g=>t>g.od&&t<g.do)
    const lap=q.okrazenia.findIndex(z=>inside(z,t)),etap=etapy.find(z=>inside(z,t))
    const v=pauza||brak||slabsza||luka&&q.natywny||luka&&q.dystans==='ślad GPS'?null:x.v??null
    const d=brak||luka&&(q.natywny||q.dystans==='ślad GPS')?null:x.d??null
    return {t,probka:brak?null:x.t,luka,pauza,metry:d,nastepny:d===null?null:Math.floor(d/1000)+1,
      tempo:v>.8?1000/v:null,kmh:ok(v)?v*3.6:null,wys:brak?null:x.wys??null,podbieg:!brak&&ok(x.wys)?podbiegi[i]:null,
      tetno:brak?null:x.tetno??null,kad:brak?null:x.kad??null,okraz:lap<0?null:lap+1,rola:etap?.rola??null,
      tempoOdcinka:etap?.tempo??null}
  }
  const timed=etapy.map(z=>({...z,tempo:gaps.some(g=>g.od<z.do&&g.do>z.od)?null:miary(q,z.od,z.do).tempo}))
  etapy=timed
  return {wersja:'one-trasa-v1',p:q,gaps,uwagi,w,etapy,porownywalna:q.slad&&!slabsza&&!gaps.length&&!rozjazd&&!stuck&&!jumps&&!weak,
    dystanse:{urzadzenie,gps:gpsM,recznie:ok(recznie)&&recznie>=0?recznie:null,zawody:ok(zawody)&&zawody>=0?zawody:null}}
}

// Odbiorca dostaje wyłącznie mały znormalizowany rysunek. Żadnych metadanych.
export function rysunek(model,{zgoda=false,strefy=[],promien=400}={}){
  if(zgoda!==true||!ok(promien)||promien<400)return null
  const p=model.p,l=p.probki.filter(gps)
  if(l.length<2)return null
  const zones=[...strefy,...[l[0],l.at(-1)].map(({lat,lon})=>({lat,lon,promien,sol:17}))]
  if(zones.some(z=>!gps(z)||!ok(z.promien)||z.promien<100))return null
  const masked=ukryj(p,zones),parts=[]
  let current=[],last=null
  for(const x of masked.probki){
    if(!gps(x)||x.skok||zones.some(z=>odleglosc(z,x)<=z.promien)){if(current.length>=2)parts.push(current);current=[];last=null;continue}
    if(last&&(x.t-last.t>10||zones.some(z=>odleglosc(z,last)<=z.promien+odleglosc(last,x)))){
      if(current.length>=2)parts.push(current)
      current=[];last=null
    }
    if(gps(x)){current.push(x);last=x}
  }
  if(current.length>=2)parts.push(current)
  if(!parts.length)return null
  let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity
  const k=Math.cos(l[0].lat*Math.PI/180)
  for(const segment of parts)for(const x of segment){a=Math.min(a,x.lon*k);b=Math.min(b,x.lat);c=Math.max(c,x.lon*k);d=Math.max(d,x.lat)}
  const scale=256/Math.max(c-a,d-b,1e-8)
  return {linie:parts.map(segment=>segment.map(x=>[Math.round((x.lon*k-a)*scale),Math.round((d-x.lat)*scale)]).filter(([x,y],i,s)=>!i||x!==s[i-1][0]||y!==s[i-1][1])).filter(s=>s.length>1)}
}
