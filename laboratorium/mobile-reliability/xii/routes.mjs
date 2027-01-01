import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {cpSync} from 'node:fs'
import {srodowisko} from './one/convergence/srodowisko.mjs'
import {swiat,bieg} from './fixture.mjs'
import {DOPUSZCZENIE} from './one/convergence/fit-probny.mjs'
import {SYSTEM} from './one/genesis/genesis.mjs'
import {file} from './phones.mjs'
const utc=Date.UTC(2026,1,1,6)
async function setup(t){
 t.mock.timers.enable({apis:['Date'],now:utc+5*86400000})
 const x=await swiat(t),{s,icu}=x
 x.g.dopusc(SYSTEM,{org:'studio',...DOPUSZCZENIE})
 const a=await x.wejdz('ola'),l=await x.phone(a)
 await x.polacz(a,'i7')
 const phone=bieg({utc,metry:4500,czas:1500,ruch:1490,aktywny:1500,szacowaneM:0})
 const state=u=>x.dziennik(u)
 let added=false
 const send=async(k,u)=>{
  if(k==='watch'){
   if(!added)icu.dodaj('i7',utc,4500,1500,{moving_time:1490})
   added=true
   const r=await x.pobierz(u)
   return r.czekaja.length?'pending':'read'
  }
  if(k==='phone'){const r=await x.wyslij(l,phone);return r.stan||r.s}
  const wersja=(await state(u)).wersja
  if(k==='manual')return (await s.post('zapiszReczny',{utc,metry:4500,czas:1500,wersja,potwierdzam:true},u)).s
  const body=file(k==='late'?utc-180*86400000:utc,k==='late'?'fit':k,1500)
  return (await s.post('zapiszGpx',{...body,wersja},u)).s
 }
 return {x,s,a,state,send}
}
const compact=j=>({v:j.wersja,history:j.historia?.map(h=>h.wersje.length),rows:j.wpisy.map(({id,dostawca,metry,utc,czas,strefa})=>[id,dostawca,metry,utc,czas,strefa])})
for(const k of ['manual','phone','fit','gpx','tcx','watch','late'])test(k,async t=>{
 const {x,s,a,state,send}=await setup(t),b=await x.wejdz('ola')
 await send(k,a)
 const start=await state(b),w=start.wpisy[0],retry=[]
 for(let i=0;i<4;i++)retry.push(await send(k,b))
 console.log('FIRST',JSON.stringify({k,start:compact(start),retry}))
 assert.equal(start.wpisy.length,1);assert.deepEqual(compact(await state(a)),compact(start))
 assert.equal((await state(await x.wejdz('ewa'))).wpisy.length,0)
 const change=async(u,operacja,wersja,fields={})=>(await s.post('koryguj',{id:w.id,dostawca:w.dostawca,operacja,wersja,...fields},u)).s
 const codes=await Promise.all([a,b].map((u,i)=>change(u,'dystans',start.wersja,{metry:4507+i})))
 assert.deepEqual(codes.sort(),[200,409])
 const after=await state(b)
 assert.equal(await change(b,'wycofaj',after.wersja),200)
 const off=await state(a);await send(k,a);assert.equal((await state(a)).wpisy.length,0)
 assert.equal(await change(a,'przywroc',off.wersja),200)
 const pre=compact(await state(a))
 await x.restart()
 const fresh=await x.wejdz('ola')
 const expired=(await s.post('koryguj',{id:w.id,dostawca:w.dostawca,operacja:'dystans',metry:1515,wersja:pre.v},b)).s
 const stale=await send(k,fresh)
 const final=compact(await state(fresh))
 console.log('END',JSON.stringify({k,codes,expired,stale,pre,final}))
 assert.deepEqual(final,pre);assert.equal(final.rows[0][2],after.wpisy[0].metry)
 await s.stop()
 const copy=process.env.d+'/restore-'+randomUUID()
 cpSync(s.katalog,copy,{recursive:true})
 const r=srodowisko(t,{docelowy:true,katalogProby:copy,swiadekProby:copy+'/swiadek-one',telefonBiegu:{zegar:Date.now},zegarek:x.zegarek})
 await r.start()
 const u=(await r.toz(await r.zetonDla('sub-ola'),{typ:'wejdz',org:'studio',rola:'zawodnik'})).sesja
 assert.deepEqual(compact(await r.ok('porownaj',{},u)),pre)
})
for(const order of ['pfw','pwf','fwp','fpw','wpf','wfp'])test(order,async t=>{
 const {a,x,state,send}=await setup(t),steps=[]
 for(const key of order){
  const k={p:'phone',w:'watch',f:'fit'}[key]
  steps.push([k,await send(k,a),(await state(a)).wpisy.length])
 }
 await x.restart()
 const end=compact(await state(await x.wejdz('ola')))
 console.log('ORDER',JSON.stringify({order,steps,end}))
 assert.equal(end.rows.length,1)
})
