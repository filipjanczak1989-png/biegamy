import {porownaj} from '../../../one/ten-sam-bieg.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import {swiat} from '../../../one/convergence/swiat-fit.mjs'
import {zatwierdzenie} from '../../../one/convergence/fit-probny.mjs'
const start=Date.parse('2026-10-25T00:10:00Z'),hour=3600000
const fmt=new Intl.DateTimeFormat('pl-PL',{timeZone:'Europe/Warsaw',hour:'2-digit',minute:'2-digit'})
console.log(JSON.stringify({warsaw:[start,start+hour].map(t=>fmt.format(t))}))
for(const [kind,h,seconds] of [['same',0,0],['dst',1,0],['shift2',2,0],['shift3',3,0],['edge',1,120],['outside',1,121],['phone',1,0],['separate',4,0]]){
 const counts={}
 for(let i=0;i<500;i++){
  const a={utc:start,czas:1500,metry:5000+i,dostawca:kind==='phone'?'telefon':'fit'}
  const b={...a,dostawca:kind==='phone'?'telefon':'intervals',utc:start+h*hour+seconds*1000}
  const code=i%2?porownaj(a,b):porownaj(b,a)
  counts[code]=(counts[code]||0)+1
 }
 console.log(JSON.stringify({kind,counts}))
}
for(const wybor of ['duplikat','osobny'])test('two FIT '+wybor,async t=>{
 const x=await swiat(t,{teraz:start+86400000,srodowisko:{beta:'Zamknięta Beta'}})
 const a=await x.wejdz('ania')
 for(let j=0;j<2;j++){
  const w=await x.bieg('ania',a,start+j*hour,{wersja:j,plan:j+1})
  const r=await x.s.post('heritage',zatwierdzenie(w,'fit'+j),a)
  const z=await x.s.ok('treningi',{},a)
  console.log(JSON.stringify({j,status:r.s,result:r.j,metres:z.wpisy.map(w=>w.metry)}).slice(0,600))
  if(j===1&&r.s===409){
   const {typ,...ref}=zatwierdzenie(w,'resolve')
   const q={...ref,wybor,dostawca:'fit',wpis:z.wpisy[0].id,dziennik:1}
   const decision=await x.s.ok('rozstrzygnijFit',q,a)
   for(let repeat=0;repeat<5;repeat++)assert.deepEqual(await x.s.ok('rozstrzygnijFit',q,a),decision)
   const result=(await x.s.ok('treningi',{},a)).wpisy.map(w=>w.metry)
   console.log(JSON.stringify({wybor,afterFiveRetries:result}))
   assert.equal(result.length,wybor==='duplikat'?1:2)
  }
 }
})
