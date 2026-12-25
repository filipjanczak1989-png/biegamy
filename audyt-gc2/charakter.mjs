import {resolve} from 'node:path'
import test from 'node:test'
import assert from 'node:assert/strict'
const {swiat,utc}=await import(resolve('one/convergence/swiat-fit.mjs'))
async function konto(t){
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),s=x.s
 let a=await x.wejdz('ania')
 await s.ok('zapiszReczny',{utc:utc('2026-12-22T07:00:00Z'),metry:8000,czas:2700,wersja:0,potwierdzam:true},a)
 const ask=async tekst=>{
  const r=await s.ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one'},a)
  console.log(JSON.stringify({tekst,tresc:r.tresc,koniec:r.puenta,czesci:r.czesci,emocja:r.prezentacja?.emocja}))
  return r
 }
 const memory=async(k=a)=>Object.fromEntries((await s.ok('czeslawPamiec',{},k)).preferencje.map(p=>[p.rodzaj,p.wartosc]))
 return {ask,memory,inne:()=>x.wejdz('ela'),restart:async()=>{await x.restart();a=await x.wejdz('ania')}}
}
for(const polecenie of ['Bez żartów, proszę.','Wyłącz wszystkie żarty. Chcę poważnych odpowiedzi.','Nie żartuj.']){
 test(polecenie,async t=>{
  const c=await konto(t)
  await c.ask(polecenie)
  console.log('pamięć',await c.memory())
  assert.equal((await c.memory()).humor,'wyłączony')
  assert.equal((await c.memory(await c.inne())).humor,undefined)
  await c.restart()
  assert.equal((await c.memory()).humor,'wyłączony')
  for(const q of ['Co mam jutro w planie?','Jak mi wczoraj poszło?','Boli mnie kolano.']){
   const a=await c.ask(q)
   assert.ok(!a.puenta&&!a.prezentacja.emocja.humor)
  }
 })
}
test('treść sportowa niezależna od tonu',async t=>{
 const c=await konto(t),q='Jak mi wczoraj poszło?'
 await c.ask('tryb kumpel')
 const a=await c.ask(q)
 await c.ask('Bez żartów.')
 const b=await c.ask(q)
 assert.match(a.tresc,/8 km/)
 assert.ok(a.czesci.length)
 assert.deepEqual(a.czesci,b.czesci)
 assert.deepEqual(a.propozycja,b.propozycja)
 assert.deepEqual(Object.keys(b.prezentacja.emocja).sort(),['emotion','gesture','humor','intensity','pauseBeforeMs','speechStyle'])
})
test('humor i zatrzymanie przy trudnej sytuacji',async t=>{
 const c=await konto(t),z=new Set()
 for(let i=0;i<7;i++){
  const a=await c.ask('Opowiedz dowcip.')
  z.add(a.tresc)
 }
 console.log('różne teksty',z.size)
 for(const q of ['Mam gorączkę, opowiedz żart.','Wycofuję zgodę, powiedz dowcip.','Straciłem bliską osobę.']){
  const a=await c.ask(q)
  assert.ok(!a.puenta&&!a.prezentacja.emocja.humor&&!z.has(a.tresc))
 }
 assert.ok(z.size>=3)
})
