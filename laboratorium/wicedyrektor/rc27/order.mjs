import test from 'node:test'
import {randomBytes} from 'node:crypto'
import {swiat} from '../../../one/convergence/swiat-fit.mjs'
import {intervalsProbny} from '../../../one/convergence/intervals-probny.mjs'
import {UJAWNIENIE} from '../../../one/convergence/intervals.mjs'
import {zestaw} from '../../../one/rekordy.mjs'
import {field} from './field.mjs'
import {writeFileSync} from 'node:fs'
import {now} from './team.mjs'
import assert from 'node:assert/strict'
test('Ta sama para pomiarów w dwóch kolejnościach',async t=>{
 const icu=intervalsProbny()
 await icu.start()
 t.after(()=>icu.zamknij())
 const zegarek={ustawienia:{klient:icu.klient,sekret:icu.sekret,powrot:'http://127.0.0.1:1/zegarek',klucz:randomBytes(32),adresy:icu.adresy()},zegar:()=>Date.now()}
 const x=await swiat(t,{teraz:now+5*3600000,srodowisko:{telefonBiegu:{},zegarek,beta:'Zamknięta Beta'}})
 const rows=[]
 for(const [k,id] of ['ania','ela'].entries()){
  const a=await x.wejdz(id),tr=await x.wejdz('piotr','trener')
  const trening=field[0].t
  const send=(typ,q)=>x.s.ok(typ,q,a)
  const phone=()=>send('telefonBiegu',{typ:'plik',tekst:JSON.stringify({v:1,typ:'biegamy-podsumowanie',trening})})
  const watch=async()=>{
   icu.dodaj('i'+(100+k),new Date(now).toISOString(),42195,trening.czas)
   const {adres}=await send('zegarek',{typ:'polacz',ujawnienie:UJAWNIENIE.wersja})
   await send('zegarek',{typ:'powrot',kod:icu.wydaj('i'+(100+k)),stan:new URL(adres).searchParams.get('state')})
   await x.s.zegarek().gotowe()
  }
  if(k){await phone();await watch()}else{await watch();await phone()}
  const source=k?'zegarek':'telefonBiegu'
  const state=await send(source,{typ:'stan'})
  assert.equal(state.czekaja.length,1)
  const c=state.czekaja[0]
  await send(source,{typ:'rozstrzygnij',wybor:'duplikat',dziennik:state.dziennik,...(k?{id:c.id}:{sesja:c.sesja})})
  const own=(await send('treningi',{})).wpisy,coach=(await x.s.ok('treningi',{cel:id},tr)).wpisy
  assert.equal(own.length,1);assert.equal(coach.length,1)
  const {metry,dostawca,czas}=own[0]
  const marathon=zestaw([{metry,setne:czas*100,dzien:'2026-09-27',zrodlo:'trening'}],'2026-09-27').some(r=>r.metry===42195)
  const http=(await send('analiza',{})).rekordy.find(x=>x.dystans==='maraton').wyniki
  assert.equal(http.length>0,marathon)
  rows.push({first:k?'phone':'watch',phone:trening.metry,watch:42195,dostawca,metry,coach:coach[0].metry,marathon,http})
 }
 writeFileSync('order.json',JSON.stringify(rows,null,2))
 console.log(rows)
})
