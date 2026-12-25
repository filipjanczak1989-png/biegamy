import {szlaki} from './trasy.mjs'
export const dystanse=[1,3,6,10,15,25,50]
export const kierunki=i=>[(i+1)%6,(i+5)%6]
export function wysokosc(i,m){
  const a=m*Math.PI/400
  return 1.84+szlaki[i].wysokosc*(1.56-1.17*Math.sin(3*a)-.39*Math.sin(8*a))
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
    ['trening','zawody','wyzwanie','interwaly','plan'].includes(z.format)&&typeof z.bez==='boolean'&&
    Number.isFinite(z.t)&&z.t>=0&&z.t<=1e6
}
export function mapa(i,n){
  const trasa=Array.from({length:n},(_,k)=>(i+k)%6)
  const punkty=szlaki.map((_,j)=>[160+102*Math.sin(j*Math.PI/3),70-56*Math.cos(j*Math.PI/3)])
  return '<svg viewBox="0 0 320 207" role="img" aria-label="Sieć tras i wysokość pierwszego odcinka">'+
    '<polygon points="'+punkty.join(' ')+'" fill="none" stroke="#667884" stroke-width="3"/>'+
    '<polyline points="'+trasa.map(k=>punkty[k]).join(' ')+'" fill="none" stroke="#ff7738" stroke-width="4"/>'+
    punkty.map(([x,y],j)=>'<g data-szlak="'+j+'"><rect x="'+(x-37)+'" y="'+(y-12)+'" width="74" height="24" rx="8" fill="'+(j===i?'#fb762e':'#293644')+'"/><text x="'+x+'" y="'+(y+4)+'" fill="'+(j===i?'black':'white')+'" text-anchor="middle" font-size="12">'+szlaki[j].nazwa.split(' ·')[0]+'</text></g>').join('')+
    '<polyline transform="translate(0 146)" points="'+profil(i).join(' ')+'" fill="none" stroke="#6bdeca" stroke-width="2"/></svg>'
}

export function prowadz(lista){
  const kroki=[]
  for(const w of lista){
    for(let i=0;i<(w.powtorzenia??1);i++){
      if(i&&(w.przerwa||w.truchtSek||w.postojSek))kroki.push({nazwa:w.postojSek?'Postój':'Trucht',m:w.przerwa,t:w.truchtSek||w.postojSek})
      kroki.push({nazwa:w.rodzaj,m:w.metry,t:w.sekundy})
    }
  }
  let nr=0,m=0,t=0
  return (metry,czas)=>{
    let x=kroki[nr]
    if(x&&(x.m?metry-m>=x.m:czas-t>=x.t)){
      m=metry;t=czas;x=kroki[++nr]
    }
    return x?{nazwa:x.nazwa,nr,pozostalo:x.m?Math.ceil(x.m-metry+m)+' m':Math.ceil(x.t-czas+t)+' s',dalej:kroki[nr+1]?.nazwa}:{nazwa:'Odcinki ukończone',nr,pozostalo:''}
  }
}
