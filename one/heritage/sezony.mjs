import {kluczDaty} from './dzien.mjs'
export function sezon(aktywnosci,t,pon){
  const dzis=kluczDaty(new Date(t))
  const dni=new Set(),miesiace=new Map()
  for(const a of aktywnosci){
    if(!a.aktywna||!['gps','sprzet','recznie'].includes(a.zrodlo)||a.utc>t)continue
    const d=kluczDaty(new Date(a.utc)),m=d.slice(0,7)
    dni.add(d)
    miesiace.set(m,1+(miesiace.get(m)||0))
  }
  const rok=dzis.slice(0,4)
  const xp=[...dni].filter(d=>d.startsWith(rok)).length*10
  return {rok,xp,poziom:1+Math.floor(xp/50),dzien:dni.has(dzis),tydzien:[...dni].filter(d=>d>=pon).length,
    historia:[...miesiace].sort().reverse().slice(0,12)}
}
