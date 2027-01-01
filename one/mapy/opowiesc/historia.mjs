import {proba} from './scenariusze.mjs'
import {indeks} from './os.mjs'
import {dopasuj} from './dopasuj.mjs'
import {historia,wybierz} from '../historia.mjs'
import {indeks as ksztalt} from '../zbior.mjs'
import assert from 'node:assert/strict'
const wzor=proba(1),a=indeks(wzor.raw,wzor.ref)
for(const n of [100,1000,1825]){
 const t=performance.now()
 const rejestr=Array.from({length:n},(_,i)=>{
  const raw={...wzor.raw,probki:wzor.raw.probki.map(q=>({...q,lat:q.lat+Math.sin(i)*.00005}))}
  const linie=ksztalt(indeks(raw,wzor.ref).p)
  return {id:i+1,dzien:new Date(Date.UTC(2021,0,i+1)).toISOString().slice(0,10),typ:'bieg',zatwierdzona:true,metry:10000,linie}
 })
 const start=performance.now()
 const lata=historia(rejestr).lata.length
 const filtr=wybierz(rejestr,{od:'2021-01-01',do:'2021-01-31'})
 assert.equal(filtr.length,31)
 console.log({n,lata,budowaMs:start-t,filtrMs:performance.now()-start,stertaMiB:process.memoryUsage().heapUsed/2**20})
 rejestr.length=0
}
for(const tryb of ['zmiana startu','krócej','ominięcie','dodatkowa pętla','odwrotnie','odwrócony stadion','podobna','niepełna']){
 const x=proba(1),l=x.raw.probki,r=l.map(q=>[q.lat,q.lon])
 if(tryb==='zmiana startu')r.push(...r.splice(0,180))
 if(tryb==='krócej')l.splice(-300)
 if(tryb==='ominięcie')r.splice(800,300)
 if(tryb==='dodatkowa pętla')r.splice(1000,0,...r.slice(500,1000))
 if(tryb==='odwrotnie')r.reverse()
 if(tryb==='odwrócony stadion')r.splice(0,r.length,...proba(7).raw.probki.map(q=>[q.lat,q.lon]).reverse())
 if(tryb==='niepełna')r[400]=[]
 l.length=Math.min(l.length,r.length)
 l.forEach((q,i)=>{[q.lat,q.lon]=r[i]})
 const wynik=dopasuj(a,indeks(x.raw,x.ref))
 if(['ominięcie','dodatkowa pętla','odwrócony stadion','niepełna'].includes(tryb))assert.notEqual(wynik.stan,'silne podobieństwo')
 console.log(tryb,JSON.stringify(wynik))
}
