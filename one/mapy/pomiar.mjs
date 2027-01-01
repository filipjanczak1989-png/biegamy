import {trasaProbna} from './trasy-probne.mjs'
import {przygotuj} from './przestrzen.mjs'
import {zPliku} from './zrodla.mjs'
import {doFit} from '../swiat-przebieg.mjs'
import {indeks} from './zbior.mjs'
import {historia} from './historia.mjs'
const now=()=>performance.now()
function mierz(test,dane,fn){
  global.gc?.()
  const heap=process.memoryUsage().heapUsed,t=now(),n=fn(dane),ms=now()-t
  const MB=(process.memoryUsage().heapUsed-heap)/1e6
  const json=JSON.stringify(dane),t2=now()
  const drugie=fn(JSON.parse(json)),ponownie=now()-t2
  if(n!==drugie)throw Error('Zmiana po rozpakowaniu')
  console.log(test,dane.probki?.length??dane.length,n,ms.toFixed(2),MB.toFixed(2),Buffer.byteLength(json),ponownie.toFixed(2))
}
console.log(process.version,process.platform,process.arch)
console.log('test próbki/lub_wpisy indeks/lub_lata ms delta_heap_MB JSON_B ponownie_z_JSON_ms')
for(const d of [1500,5000,10000,21097.5,42195,100000,86400]){
  const s=Math.ceil(d/3)
  mierz(d,zPliku(doFit(trasaProbna([{s,v:d/s}],{szumTempa:0})),'a.fit'),p=>indeks(przygotuj(p)).flat().length)
}
for(const n of [365,1825]){
  const linie=indeks(przygotuj(zPliku(doFit(trasaProbna([{s:1667,v:3}])),'a.fit')))
  mierz(n+' dni',Array.from({length:n},(_,i)=>({id:i+1,dzien:new Date(Date.UTC(2021,0,i+1)).toISOString().slice(0,10),typ:'bieg',zatwierdzona:true,metry:5000,linie:structuredClone(linie)})),a=>historia(a).lata.length)
}
