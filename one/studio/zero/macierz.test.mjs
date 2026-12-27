import test from 'node:test'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {radio} from './radio.mjs'
import {zrodla} from './zrodla.mjs'
import {sesja,okresy} from './potwierdzenie.mjs'
import {probka} from '../fitness.mjs'
import {gra} from '../../world/gra.mjs'

// Wirtualny zegar i zdarzenia GATT. Dystans wzorcowy liczony z planu wejść
// pomija wszystkie odcinki przecinające lukę albo ręczną zmianę źródła.
const wyniki=[]
const przypadki=['regularne','jitter','kolejka','brak','rozłączenie','stary','duplikat','stałe','postój','zmiana','powrót']
const offset=performance.timeOrigin
const zaokr=x=>Math.round(x*1e5)/1e5
function atrapa(rower){
 const d=new EventTarget(),c=new EventTarget()
 c.properties={notify:true}
 c.startNotifications=async()=>{}
 d.gatt={disconnect(){},connect:async()=>({getPrimaryService:async id=>{
  if(id!==0x1826)throw Error()
  return {getCharacteristic:async k=>{
   if(k!==(rower?0x2ad2:0x2acd))throw Error()
   return c
  }}
 }})}
 d.nadaj=(t,v)=>{
  const e=new Event('characteristicvaluechanged')
  Object.defineProperty(e,'timeStamp',{value:t})
  c.value=new DataView(probka(rower,v*3.6,0).buffer)
  c.dispatchEvent(e)
 }
 return d
}
async function proba(okres,sport,typ){
 const rower=sport==='rower',hz=+(1000/okres).toFixed(2)
 const s=sesja(okres,sport),a=zrodla(sport,okres),g=gra(rower?'rower':'trening')
 g.akcja('start')
 const sprzet=[atrapa(rower),atrapa(rower)]
 let teraz=offset,raf=offset,id=0,odebrane=0,ok=0,start=true
 let m=0,czas=0,poprzedni=null
 const opoznienia=[]
 const r=radio({requestDevice:async()=>sprzet[id]},(x,stan)=>{
  if(stan==='rozłączono'){a.odlacz(x);s.pauza('rozłączenie',teraz)}
 },(x,p,n)=>{
  const u=a.dodaj(x,p,n,teraz)
  if(!u)return
  if(start)a.wybor.set('ms',u)
  if(a.wybor.get('ms')!==u)return
  const q=a.odczyt('ms',teraz)
  assert.ok(q)
  if(start){assert.ok(s.start(q,teraz));start=false}
  else s.pomiar(q,teraz)
  ok++;opoznienia.push(teraz-p.t)
 })
 await r.wybierz()
 const brak=typ==='brak'?1:typ==='rozłączenie'?Math.ceil(3*hz):0
 const granica=['zmiana','powrót','brak','rozłączenie'].includes(typ)
 const N=100+brak
 function doCzasu(t){
  while(raf+16<=t){raf+=16;s.klatka(raf)}
  teraz=t
 }
 for(let i=0;i<N;i++){
  const t=i*okres+(typ==='jitter'?Math.sin(i)*Math.min(50,.06*okres):0)
  const v=typ==='postój'&&i>=30&&i<70?0:typ==='stałe'?2.5:i<60?2:3
  const lag=typ==='kolejka'&&i%8===3?Math.min(90,.32*okres):2+i%4
  if(i===50&&granica){
   poprzedni=null
   if(typ==='zmiana'){s.pauza('zmiana',teraz);id++}
   if(['rozłączenie','powrót'].includes(typ))sprzet[id].dispatchEvent(new Event('gattserverdisconnected'))
  }
  doCzasu(offset+t+lag)
  if(i>=50&&i<50+brak)continue
  if(i===50+brak&&granica){
   assert.equal(s.s.stan,'pauza')
   if(typ!=='brak')await r.wybierz()
   start=true
  }
  if(poprzedni){
   const dt=(t-poprzedni.t)/1000
   czas+=dt;m+=dt*(v+poprzedni.v)/2
  }
  poprzedni={t,v}
  const przed=s.s.m
  sprzet[id].nadaj(t,v);odebrane++
  if(i===70&&['stary','duplikat'].includes(typ)){
   sprzet[id].nadaj(typ==='stary'?t-okres:t,8);odebrane++
  }
  assert.equal(s.s.stan,'ruch')
  const dm=s.s.m-przed
  for(let j=0,k=Math.ceil(dm/1.5);j<k;j++)g.krok(.5,dm*2/k)
 }
 const pauzy=s.s.pauzy
 r.rozlacz()
 const q=p=>opoznienia[Math.ceil(opoznienia.length*p)-1]
 opoznienia.sort((a,b)=>a-b)
 const wynik={hz,sport,typ,oczekiwane:N,odebrane,ok,odrzucone:odebrane-ok,utracone:brak,
  luki:+(brak>0),pauzy,falszywe:Math.max(0,pauzy-Number(granica)),p50:q(.5),p95:q(.95),p99:q(.99),
  bladM:zaokr(g.s.m-m),bladS:zaokr(s.s.sek-czas)}
 wyniki.push(wynik)
 assert.equal(ok,100)
 assert.equal(pauzy,Number(granica))
 assert.ok(Math.abs(g.s.m-m)<.001&&Math.abs(s.s.sek-czas)<.001,JSON.stringify(wynik))
}
for(const t of okresy)for(const sport of ['bieznia','rower']){
 test('Tor GATT → World • '+sport+' • '+(1000/t).toFixed(2)+' Hz',async()=>{
  for(const typ of przypadki)await proba(t,sport,typ)
 })
}
test.after(()=>{if(process.env.BM_MACIERZ)writeFileSync(process.env.BM_MACIERZ,JSON.stringify(wyniki))})
