import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from './fixture.mjs'
import {zestaw} from './one/koordynacja/zestaw-probny.mjs'
import {czytajFit,bezPomiarow} from './one/lapy.mjs'
import {DOPUSZCZENIE} from './one/convergence/fit-probny.mjs'
import {SYSTEM} from './one/genesis/genesis.mjs'
for(const choice of ['keep','take','separate'])test(choice,async t=>{
 const x=await swiat(t),{s}=x
 x.g.dopusc(SYSTEM,{org:'studio',...DOPUSZCZENIE})
 const [one,fit,two]=Object.values(zestaw().pliki)
 const u=await x.wejdz('ola'),send=(u,tekst)=>x.one(u,{typ:'plik',tekst})
 await send(u,one)
 const base={lapy:bezPomiarow(czytajFit(new Uint8Array(fit))),zrodlo:'fit',potwierdzam:true,wersja:1}
 const post=q=>s.post('zapiszGpx',q,u),first=await post(base)
 assert.equal(first.s,409)
 const decisions=[]
 if(choice!=='keep')for(let i=0;i<5;i++)decisions.push((await post({...base,[choice==='take'?'zamiast':'osobny']:true})).s)
 await send(u,two);await x.restart()
 const b=await x.wejdz('ola')
 await send(b,one);await send(b,two)
 const end=(await x.dziennik(b)).wpisy.map(w=>w.metry).sort((a,b)=>a-b)
 console.log('KIT',JSON.stringify({choice,first:first.s,options:Object.keys(first.j||{}),decisions,end}))
 assert.deepEqual(end,choice==='keep'?[5000,11940]:choice==='take'?[5000,12000]:[5000,11940,12000])
})
