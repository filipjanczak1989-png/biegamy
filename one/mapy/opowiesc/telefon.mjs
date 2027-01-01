import {telefon} from '../telefon.mjs'
import {wymagaj} from './os.mjs'
// Odczyt do prywatnego widoku. Nie stanowi potwierdzenia tożsamości ani wpisu w dzienniku.
export function zTelefonu(o){
 if(Array.isArray(o))return telefon(o,o[0]?.sesja)
 const h=o?.trening,s=o?.slad
 wymagaj(o?.v===1&&h&&Number.isSafeInteger(h.utc)&&Number.isSafeInteger(h.czas)&&h.czas>0&&Number.isSafeInteger(h.metry)&&h.metry>=0)
 if(o.typ==='biegamy-podsumowanie'&&!s)return {czas:h.czas,metry:h.metry,probki:[]}
 wymagaj(o.typ==='biegamy-trening'&&s?.v===1&&Array.isArray(s.probki)&&s.probki.length>=2&&s.probki.length<=250000)
 let poprzedni=-1,droga=0,ile=0
 const probki=s.probki.map(r=>{
  wymagaj(Array.isArray(r)&&r.length===5)
  const [t,d,lat,lon,wys]=r
  wymagaj(Number.isFinite(t)&&t>=0&&t>poprzedni&&Number.isFinite(d)&&d>=droga)
  poprzedni=t;droga=d
  const q={t,d}
  if(lat!==null||lon!==null){
   wymagaj(Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180)
   Object.assign(q,{lat,lon});ile++
  }
  if(Number.isFinite(wys))q.wys=wys
  return q
 })
 wymagaj(ile>=2&&Math.abs(poprzedni-h.czas)<=.501&&Math.abs(droga-h.metry)<=.501,'Podsumowanie różni się od próbek.')
 function zakresy(r,lap){
  wymagaj(Array.isArray(r)&&r.length<=10000)
  let koniec=0
  return r.map((z,i)=>{
   wymagaj(Array.isArray(z)&&z.length===(lap?2:3))
   const [od,b,k]=z
   wymagaj(Number.isFinite(od)&&Number.isFinite(b)&&od>=koniec&&b>od&&b<=poprzedni)
   koniec=b
   if(lap)return {od,do:b,nr:i+1}
   wymagaj(['pauza','przerwa'].includes(k))
   return {od,do:b,skad:k==='pauza'?'stoper':'brak pomiaru'}
  })
 }
 const przerwy=zakresy(s.przerwy,false)
 return {probki,przerwy,przerwyPomiaru:przerwy.filter(z=>z.skad==='brak pomiaru'),okrazenia:zakresy(s.okrazenia,true),
  utc:h.utc,metry:h.metry,czas:poprzedni,slad:true,format:'native-run-v1',dyscyplina:'bieg',dystans:'urządzenie',
  natywny:{jakosc:{ocena:['pełna','ograniczona'].includes(h.jakosc)?h.jakosc:'nieznana'}}}
}
