import test from 'node:test'
import {swiat} from '../../../one/convergence/swiat-fit.mjs'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
const ms=d=>Date.UTC(2026,6,d,12),rows=[]
test('Ten sam bieg przed zgodą, trzy historie relacji',async t=>{
 for(const mode of ['pierwsza','ponowna','transfer'])await t.test(mode,async u=>{
  const x=await swiat(u,{teraz:ms(mode==='pierwsza'?10:1),srodowisko:{beta:'Zamknięta Beta'}})
  const tr=mode==='transfer'?'tola':'piotr',org='bm',id='ania'
  const q={org,odbiorca:'piotr',zakresy:['treningi']}
  if(mode==='ponowna'){x.czas(ms(2));x.g.cofnijZgody(id,q)}
  x.czas(ms(10))
  if(mode==='ponowna')x.g.udzielZgody(id,{...q,tekst:'proba-zgody'})
  if(mode==='transfer'){
   x.g.rozlaczZTrenerem('ewa',{org,zawodnik:id,trener:'piotr',powod:'transfer'})
   x.g.polaczZTrenerem('ewa',{org,zawodnik:id,trener:tr})
   x.g.udzielZgody(id,{org,odbiorca:tr,zakresy:['plan','treningi','odczucia'],tekst:'proba-zgody'})
  }
  x.czas(ms(11))
  const a=await x.wejdz(id)
  await x.s.ok('zapiszReczny',{utc:ms(5),metry:4444,czas:1600,wersja:0,potwierdzam:true},a)
  await x.restart()
  const own=(await x.s.ok('treningi',{},await x.wejdz(id))).wpisy[0]
  assert.equal(own.metry,4444)
  const coach=(await x.s.ok('treningi',{cel:id},await x.wejdz(tr,'trener'))).wpisy
  rows.push({mode,meters:own.metry,flag:!!own.sprzedZgody,private:!!own.tylkoMoj,seen:coach.map(w=>w.metry)})
 })
 writeFileSync('transfer.json',JSON.stringify(rows,null,2))
})
