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
for(const [m,d] of [[5000,0],[5000,2],[12000,0],[12000,2],[8000,0],[5601,0],[10399,0]])test('plan '+m+' '+d,async t=>{
 const {x,A,C,clock,run,plan,change,sum}=await env(t)
 const name='plan-'+m+'-'+d+'.json',rows=[]
 await plan();await clock(0)
 const see=async(label)=>{
 const p=(await C('panelTrenera',{od:day(0)})).osoby.find(o=>o.id==='ania')
 const f=(await C('panelTrenera',{od:day(0),filtr:['inne wykonanie']})).osoby.some(o=>o.id==='ania')
 const j=(await A('tydzienPlanu',{od:day(0)})).jednostki[0]
 const b=await C('porannyBrief')
 const r={label,...await sum(),f,partial:czesciowo(j),score:p.realizacja,proc:j.wykonanie?.procent,signals:p.sygnaly.map(z=>z.rodzaj),brief:skrotBriefu(b),w:b.planWczoraj.map(o=>o.stan)}
 rows.push(r);save(name,JSON.stringify(rows,null,2));return r}
 if(!d)await run(0,m)
 await clock(1);await see('D1')
 await clock(2);if(d)await run(0,m)
 await see('D2')
 assert.equal(await change(8051),200)
 assert.equal(await change(6300,true),409)
 await see('korekta')
 await x.restart();await clock(2);await see('restart')
 assert.equal(await change(null),200);await see('wycofanie')
 for(const [i,v] of [d?0:m,m,8051,8051,0].entries())for(const k of ['owner','coach','team'])assert.equal(rows[i][k],v)
})
for(const when of [1,3])test('zgoda '+when,async t=>{
 const {x,A,C,clock,run,grant,sum,change}=await env(t)
 const rows=[],see=async label=>{rows.push({label,...await sum()});save('zgoda-'+when+'.json',JSON.stringify(rows,null,2))}
 await clock(0);grant(false);await clock(1)
 if(when===1)await run(1,8034)
 await clock(2);grant(true);await clock(3)
 if(when===3)await run(1,8034)
 await see('po zgodzie')
 assert.equal(await change(8134),200);await see('korekta')
 await x.restart();await clock(4);await see('restart')
 grant(false);await clock(5)
 const denied=await x.st('raportTreningow',{od:day(0),do:day(6),cel:'ania'},await x.wejdz(T,'trener'))
 rows.push({denied,team:(await C('zestawienieZespolu',{od:day(0),do:day(6)})).razem.metry});save('zgoda-'+when+'.json',JSON.stringify(rows,null,2))
 assert.equal(rows.at(-1).team,0)
})
test('przerwa',async t=>{
 const {C,A,clock,plan}=await env(t)
 await A('zapiszTeczke',{rodzaj:'przerwa',id:key(301),wersja:0,dane:{rodzaj:'Niedostępność',od:day(0),do:day(4),nazwa:'Urlop'}})
 const z=await plan();await clock(0)
 const ind=(await C('kalendarzOkresu',{cel:'ania',od:day(0),do:day(6)})).przerwy
 const group=(await C('kalendarzZespolu',{od:day(0),dni:7})).osoby.find(a=>a.id==='ania')
 const today=(await C('porannyBrief')).planDzis.filter(a=>a.id==='ania')
 save('przerwa.json',JSON.stringify({z,ind,group,today},null,2))
 assert.ok(ind.length&&today.length)
})
