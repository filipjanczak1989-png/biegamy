// Syntetyczny bieg FIT do prób Convergence: te same okrążenia co w odbiorze Heritage, z dowolnym startem.
// Trucht w planie jest podany w metrach, bo One rozlicza realizację tylko dla planów bez odcinków na czas. Bez prawdziwych plików i bez prawdziwych osób.
import {createHash} from 'node:crypto'
import {czytajFit,kroki,proponuj} from '../lapy.mjs'
import {probaFit} from '../syntetyczny-fit.mjs'

const EPOKA=Date.UTC(1989,11,31)
const blok=(metry,powtorzenia=1)=>({rodzaj:'Bieg',metry,powtorzenia,tempo:null,przerwa:0})
const odcinki=()=>[blok(3000),{...blok(1000,6),rodzaj:'Interwał',tempo:205,tempoDo:210,przerwa:200},blok(2000)]
const wzor=czytajFit(probaFit())
// Cały bieg z truchtem: 12000 m i 3398 s od początku pierwszego do końca ostatniego okrążenia.
export const METRY=12000,CZAS=3398
// start w ms UTC. zmien dostaje kopię okrążeń: [start, czas ms, stoper ms, dystans cm, ...].
export function okrazenia(start,zmien=l=>l){
  const przesun=(start-EPOKA)/1000-wzor[0][0]
  return zmien(structuredClone(wzor).map(l=>{l[0]+=przesun;return l}))
}
export const dluzej=(metry,sekundy=0)=>l=>{
  l[0][3]+=metry*100
  l.at(-1)[1]+=sekundy*1000
  l.at(-1)[2]+=sekundy*1000
  return l
}
export const zlecenie=(cel,data,{wersja=0,id=null}={})=>({cel,data,typ:'Interwały',metry:METRY,odcinki:odcinki(),id,wersja})
export const plik=(lapy,{plan=1,nr=0,id,wycofaj=false}={})=>({plan,nr,lapy,
  mapa:wycofaj?lapy.map(()=>0):proponuj(lapy,kroki(odcinki())),
  hash:createHash('sha256').update(JSON.stringify(lapy)).digest('hex'),...(id?{id}:{}),...(wycofaj?{wycofaj:true}:{})})
export const zatwierdzenie=(w,klucz,zmiany={})=>({typ:'zatwierdzImport',id:w.id,plan:w.plan,wersja:w.wersja,klucz,...zmiany})
export const DOPUSZCZENIE=Object.freeze({bramka:'import-fit',tryb:'syntetyczny',powod:'organizacja syntetyczna z listy bramki One'})
