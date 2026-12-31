import test from 'node:test'
import assert from 'node:assert/strict'
import {porownaj} from './one/ten-sam-bieg.mjs'
import {swiat} from './one/convergence/swiat-fit.mjs'
import {zatwierdzenie} from './one/convergence/fit-probny.mjs'
import * as display from './one/wybor-pomiaru.mjs'
const autumn=Date.parse('2026-10-25T00:10Z'),spring=Date.parse('2026-03-29T00:30Z'),night=Date.parse('2026-07-12T21:40Z')
const fmt=t=>new Intl.DateTimeFormat('pl',{timeZone:'Europe/Warsaw',dateStyle:'short',timeStyle:'medium'}).format(t)
const patch=!!display.roznicaZegara
test('UTC matrix',()=>{
 for(const [a,b] of [['fit','fit'],['fit','intervals'],['intervals','telefon'],['intervals','intervals'],['telefon','telefon']])
 for(const [name,base,delta] of [['autumn',autumn,3600],['spring',spring,3600],['night',night,3600],['same',night,0],['2h',night,7200],['3h',night,10800],['4h',night,14400],...[120,121,-120,-121].map(n=>['1h'+n,night,3600+n])]){
 const x={utc:base,metry:6200,czas:1850,dostawca:a},y={...x,utc:base+1000*delta,dostawca:b}
 const code=porownaj(x,y)
 assert.equal(code,porownaj(y,x))
 const expect=delta===0?'ten sam':patch&&a!=='telefon'&&delta<=10800&&Math.abs(delta-Math.round(delta/3600)*3600)<=120?'moze':'inny'
 console.log('PAIR',JSON.stringify({name,a,b,delta,utc:base,local:[fmt(base),fmt(y.utc)],code,expect}))
 assert.equal(code,expect)
 }
})
for(const [base,delta,choice] of [[autumn,3600,'duplikat'],[spring,3600,'osobny'],[night,3720,'duplikat'],[night,3721,'osobny']])test('FIT '+base+' '+delta,async t=>{
 const x=await swiat(t,{teraz:base+86400000,srodowisko:{beta:'Zamknięta Beta'}})
 const user=await x.wejdz('ania')
 const list=async()=> (await x.s.ok('treningi',{},user)).wpisy
 const upload=async j=>zatwierdzenie(await x.bieg('ania',user,base+delta*1000*j,{wersja:j,plan:j+1}),'synthetic'+j)
 await x.s.ok('heritage',await upload(0),user)
 const second=await upload(1),r=await x.s.post('heritage',second,user),pre=await list()
 const rec={base,delta,choice,status:r.s,pre:pre.map(w=>w.metry),response:Object.keys(r.j??{})}
 if(r.s===409){
 const {typ,...rest}=second
 const body={...rest,wybor:choice,dostawca:'fit',wpis:pre[0].id,dziennik:1}
 const decision=await x.s.ok('rozstrzygnijFit',body,user)
 for(let i=0;i<5;i++)assert.deepEqual(await x.s.ok('rozstrzygnijFit',body,user),decision)
 rec.retries=5
 }
 rec.after=(await list()).map(w=>w.metry)
 console.log('FLOW',JSON.stringify(rec))
 const conflict=patch&&delta<=3720
 assert.equal(r.s,conflict?409:200);assert.equal(pre.length,conflict?1:2)
 assert.equal(rec.after.length,conflict&&choice==='duplikat'?1:2)
})
