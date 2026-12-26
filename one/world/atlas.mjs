import {szlaki} from './trasy.mjs'
export const dystanse=[1,3,6,10,15,25,50]
export const kierunki=i=>[(i+1)%6,(i+5)%6]
export function wysokosc(i,m){
  const a=m*Math.PI/400
  return 1.84+szlaki[i].wysokosc*(1.68-1.17*Math.sin(3*a)-.39*Math.sin(8*a)+.12*Math.sin(11*a))
}
export function profil(i){
  return Array.from({length:81},(_,k)=>[k*4,57-5*wysokosc(i,k*10)])
}
export function trasa(d){
  return Array.isArray(d)&&d.length>=1&&d.length<=50&&d.every((v,i)=>Number.isInteger(v)&&v>=0&&v<6&&(!i||kierunki(d[i-1]).includes(v)))
}
export function poprawny(z){
  return z&&(dystanse.includes(z.n)||trasa(z.cel)&&z.cel.length===z.n)&&Array.isArray(z.droga)&&z.droga.length>0&&z.droga.length<=z.n&&
    z.droga.every((v,i)=>Number.isInteger(v)&&v>=0&&v<6&&(!i||kierunki(z.droga[i-1]).includes(v)))&&
    ['trening','przygoda','rower','dzieci'].includes(z.tryb)&&['symulator','klawisze','ruch'].includes(z.naped)&&
    ['trening','zawody','wyzwanie','interwaly','plan','progresja','fartlek','marsz','ciagly','moc'].includes(z.format)&&typeof z.bez==='boolean'&&
    Number.isFinite(z.t)&&z.t>=0&&z.t<=1e6
}
// droga: własna trasa człowieka. Bez niej mapa pokazuje sugerowaną, dookoła.
export function mapa(i,n,droga){
  const trasa=droga??Array.from({length:n},(_,k)=>(i+k)%6)
  const punkty=szlaki.map((_,j)=>[160+102*Math.sin(j*Math.PI/3),70-56*Math.cos(j*Math.PI/3)])
  return '<svg viewBox="0 0 320 207" role="img" aria-label="Sieć tras i wysokość pierwszego odcinka">'+
    '<polygon points="'+punkty.join(' ')+'" fill="none" stroke="#667884" stroke-width="3"/>'+
    '<polyline points="'+trasa.map(k=>punkty[k]).join(' ')+'" fill="none" stroke="#ff7738" stroke-width="4"/>'+
    punkty.map(([x,y],j)=>'<g data-szlak="'+j+'"><rect x="'+(x-37)+'" y="'+(y-12)+'" width="74" height="24" rx="8" fill="'+(j===i?'#fb762e':'#293644')+'"/><text x="'+x+'" y="'+(y+4)+'" fill="'+(j===i?'black':'white')+'" text-anchor="middle" font-size="12">'+(j+1)+' '+szlaki[j].nazwa.split(' ·')[0]+'</text></g>').join('')+
    '<polyline transform="translate(0 146)" points="'+profil(i).join(' ')+'" fill="none" stroke="#6bdeca" stroke-width="2"/></svg>'
}

export function program(typ,one){
  const b=(rodzaj,metry,tempo)=>({rodzaj,metry,tempo})
  if(typ==='plan')return one
  const glowny={
    interwaly:[{rodzaj:'Mocniej',metry:150,powtorzenia:4,przerwa:50},b('Schłodzenie',50)],
    ciagly:[b('Bieg',600,360)],
    marsz:[b('Marsz',600,720)],
    progresja:[390,360,330].map(t=>b('Progresja',200,t)),
    fartlek:[80,120,160,40,120,80].map((m,i)=>b(i%2?'Luźno':'Żwawo',m,i%2?450:330)),
    moc:[{rodzaj:'Rower',metry:600,wat:150}]
  }[typ]
  if(!glowny||typ==='interwaly')return glowny
  return [b('Rozgrzewka',100),...glowny,b('Schłodzenie',100)]
}

export function prowadz(lista,z){
  const kroki=[]
  for(const w of lista){
    for(let i=0;i<(w.powtorzenia??1);i++){
      if(i&&(w.przerwa||w.truchtSek||w.postojSek))kroki.push({nazwa:w.postojSek?'Postój':'Trucht',m:w.przerwa,t:w.truchtSek||w.postojSek})
      kroki.push({nazwa:w.rodzaj,m:w.metry,t:w.sekundy,tempo:w.tempo,do:w.tempoDo,wat:w.wat,strefa:w.strefa})
    }
  }
  // Kontrola zmiany planu, bez utrwalania treści ani sygnału czujnika.
  let wersja=0
  for(const c of JSON.stringify(kroki))wersja=(Math.imul(wersja,31)+c.charCodeAt(0))>>>0
  if(z&&(z.wersja!==wersja||z.nr>kroki.length))throw RangeError('Plan zmieniony')
  let {nr=0,m=0,t=0}=z??{},ostatnieM=z?.metry??0,ostatnieT=z?.czas??0
  function krok(metry,czas,v,wat,strefa){
    let x=kroki[nr]
    while(x&&(x.m?metry-m>=x.m:czas-t>=x.t)){
      if(x.m){
        m+=x.m
        t=ostatnieT+(czas-ostatnieT)*(m-ostatnieM)/(metry-ostatnieM||1)
      }else{
        t+=x.t
        m=ostatnieM+(metry-ostatnieM)*(t-ostatnieT)/(czas-ostatnieT||1)
      }
      x=kroki[++nr]
    }
    ostatnieM=metry
    ostatnieT=czas
    if(!x)return {nazwa:'Odcinki ukończone',nr,pozostalo:''}
    const tempo=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
    const cel=[
      x.tempo&&tempo(x.tempo)+(x.do?'–'+tempo(x.do):'')+'/km · '+(v>0?tempo(Math.round(1000/v)):'—'),
      x.wat&&x.wat+' W · '+(wat??'—')+' W',
      x.strefa&&'Z'+x.strefa+' · '+(strefa?'Z'+strefa:'brak pomiaru')
    ].filter(Boolean).join(' / ')
    const po=kroki[nr+1]
    return {nazwa:x.nazwa,nr,cel,pozostalo:x.m?Math.ceil(x.m-metry+m)+' m':Math.ceil(x.t-czas+t)+' s',dalej:po&&po.nazwa+' '+(po.m?po.m+' m':po.t+' s')}
  }
  krok.kroki=kroki
  krok.stan=()=>({nr,m,t,metry:ostatnieM,czas:ostatnieT,wersja})
  krok.raport=()=>nr+' / '+kroki.length+' odcinków ukończonych'
  return krok
}
