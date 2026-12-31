import test from 'node:test'
import {swiat} from '../RC19-src/one/convergence/swiat-fit.mjs'
import {SYSTEM} from '../RC19-src/one/genesis/genesis.mjs'
import {writeFileSync as save} from 'node:fs'
const ids=['ania','ela',...Array.from({length:48},(_,i)=>'zaw'+(i+2))],T='piotr',org='bm',scope=['plan','treningi','odczucia','bol']
const day=n=>new Date(Date.UTC(2026,9,5+n)).toISOString().slice(0,10),ms=(d,h=18)=>Date.UTC(2026,9,5+d,h),key=n=>n.toString(16).padStart(32,'0')
import {czesciowo} from '../RC19-src/one/rodzaje.mjs'
import {skrotBriefu} from '../RC19-src/one/widok-trenera.mjs'
import assert from 'node:assert/strict'
async function env(t){
 const x=await swiat(t,{teraz:ms(-1),zakresy:scope,srodowisko:{beta:'Zamknięta Beta'}})
 let a,c
 const clock=async d=>{x.czas(ms(d));a=await x.wejdz('ania');c=await x.wejdz(T,'trener')}
 await clock(-1)
 const A=(op,q={})=>x.s.ok(op,q,a),C=(op,q={})=>x.s.ok(op,q,c)
 const run=async(d,m)=>A('zapiszReczny',{utc:ms(d,8),metry:m,czas:Math.round(m*.32),wersja:(await A('porownaj')).wersja,potwierdzam:true})
 const plan=(d=0)=>C('zlecBieg',{cel:'ania',id:null,data:day(d),typ:'Spokojny bieg',metry:8000,wersja:0})
 const change=async(m,old=false)=>{
 const {wersja,wpisy:[w]}=await A('porownaj')
 return x.st('koryguj',{id:w.id,dostawca:'reczny',...(m?{operacja:'dystans',metry:m}:{operacja:'wycofaj'}),wersja:wersja-Number(old)},a)}
 const sum=async()=>{const q={od:day(0),do:day(6)}
 return {owner:(await A('raportTreningow',q)).grupy.bieg.metry,coach:(await C('raportTreningow',{...q,cel:'ania'})).grupy.bieg.metry,team:(await C('zestawienieZespolu',q)).razem.metry}}
 const grant=on=>x.g[on?'udzielZgody':'cofnijZgody']('ania',{org,odbiorca:T,zakresy:['treningi'],...(on?{tekst:'proba-zgody'}:{})})
 return {x,A,C,clock,run,plan,change,sum,grant}
}

for(const m of [5600,5603,5604,10395,10396,10400])test('próg '+m,async t=>{
 const {clock,run,plan,C}=await env(t)
 await plan();await clock(0);await run(0,m);await clock(1)
 const p=await C('panelTrenera',{filtr:['inne wykonanie']})
 const alert=p.osoby.find(o=>o.id==='ania')?.sygnaly.find(o=>o.rodzaj==='wykonanie inne niż plan')
 const exact=m/80
 console.log(JSON.stringify({m,exact,alert:alert??null}))
 assert.equal(!!alert,exact<=70||exact>=130)
})
