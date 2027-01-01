import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from './one/convergence/swiat-fit.mjs'
import {SYSTEM} from './one/genesis/genesis.mjs'
import {swiatPrzebiegu,doFit,doGpx,doTcx} from './one/swiat-przebieg.mjs'
import {czytajFit,czytajTcx,czytajGpx,bezPomiarow} from './one/lapy.mjs'
export function file(utc,type='fit',sec=300){
 const t=swiatPrzebiegu([{s:sec,v:3}],{utc,szum:0})
 const bytes=val=>typeof val==='string'?new TextEncoder().encode(val):val
 const lapy=type==='fit'?bezPomiarow(czytajFit(doFit(t))):type==='tcx'?czytajTcx(bytes(doTcx(t))):czytajGpx(bytes(doGpx(t)))
 return {lapy,...(type==='gpx'?{}:{zrodlo:type}),potwierdzam:true}
}
export const options={srodowisko:{beta:'Zamknięta Beta',wieslaw:false}}
if(process.env.PHONES)for(let start=0;start<+process.env.PHONES;start+=25)test('phones '+start,async t=>{
 const x=await swiat(t,options),{s,g}=x
 const people=[]
 for(let i=start;i<Math.min(start+25,+process.env.PHONES);i++){
  const id='tel'+i
  g.utworzKonto(SYSTEM,{id,nazwa:'Osoba '+i});g.nadajRole('ewa',{org:'bm',konto:id,rola:'zawodnik'})
  const a=await x.wejdz(id),n=i%5,utc=Date.UTC(2026,1,1,6,i%60)
  const expected=[]
  for(let j=0;j<n;j++){
   const row={utc:utc-86400000*(n-j),metry:2000+i+j,czas:700+j}
   await s.ok('zapiszReczny',{...row,wersja:j,potwierdzam:true},a)
   expected.push(row)
  }
  const sec=300+i,body={...file(utc,'fit',sec),wersja:n}
  if(i%3!==0)await s.ok('zapiszGpx',body,a)
  people.push({id,i,n,body,expected,utc,sec})
 }
 await x.restart()
 for(const {id,i,n,body,expected,utc,sec} of people){
  const b=await x.wejdz(id),read=()=>x.dziennik(b),old=await read()
  assert.equal(old.wersja,n+Number(i%3!==0))
  const send=async()=>s.ok('zapiszGpx',{...body,wersja:(await read()).wersja},b)
  await send()
  const w=(await read()).wpisy.find(v=>v.utc===utc)
  assert.equal(w.metry,3*sec)
  await s.ok('koryguj',{operacja:'dystans',id:w.id,dostawca:w.dostawca,metry:3*sec+11,wersja:n+1},b)
  for(let j=0;j<3;j++)await send()
  expected.push({utc,metry:3*sec+11,czas:sec})
  const result=await read(),pick=arr=>arr.map(({utc,metry,czas})=>[utc,metry,czas]).sort()
  console.log('PHONE',JSON.stringify({id,mode:['pending','lostAck','confirmed'][i%3],expected:pick(expected),got:pick(result.wpisy),version:[n+2,result.wersja]}))
  assert.deepEqual(pick(result.wpisy),pick(expected));assert.equal(result.wersja,n+2)
 }
})
