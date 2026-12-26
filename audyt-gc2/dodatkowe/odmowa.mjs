import {resolve} from 'node:path'
import test from 'node:test'
import assert from 'node:assert/strict'
const {swiat,utc}=await import(resolve('one/convergence/swiat-fit.mjs'))
test('Wyłączenie i restart • główna odpowiedź, puenta, preferencje i ręczny bieg',async t=>{
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),s=x.s
 let a=await x.wejdz('ania')
 await s.ok('zapiszReczny',{utc:utc('2026-12-22T07:00:00Z'),metry:8000,czas:2700,wersja:0,potwierdzam:true},a)
 const ask=async tekst=>{
  const w=await s.ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one'},a)
  console.log(tekst,w.tresc,w.prezentacja.emocja.humor)
  return w
 }
 const stan=async k=>Object.fromEntries((await s.ok('czeslawPamiec',{},k)).preferencje.map(p=>[p.rodzaj,p.wartosc]))
 const q='Jak mi wczoraj poszło?'
 const first=await ask(q)
 assert.match(first.tresc,/8 km, 45:00, 5:38\/km/)
 await ask('Wyłącz wszystkie żarty. Chcę poważnych odpowiedzi.')
 assert.deepEqual(await stan(a),{humor:'wyłączony'})
 await x.restart()
 a=await x.wejdz('ania')
 assert.deepEqual(await stan(a),{humor:'wyłączony'})
 assert.deepEqual(await stan(await x.wejdz('ela')),{})
 const after=await ask(q)
 assert.equal(first.tresc,after.tresc)
 assert.deepEqual(first.czesci,after.czesci)
 assert.deepEqual(first.propozycja,after.propozycja)
 const r=await ask('Opowiedz dowcip.')
 assert.ok(!r.puenta&&!r.prezentacja.emocja.humor)
 assert.match(r.tresc,/wyłącz|bez żartów|nie żart|powag|żartować|nie opowiem/i)
})
