// Macierz odbiorowa 1.4.6 na module z tej gałęzi: każdy przypadek ma przejść. Oczekiwania powstają w macierzy, bez modułów kalkulatora.
import test from 'node:test'
import assert from 'node:assert/strict'
import {przebieg} from './odbior/odbior-146.mjs'
import {ROZMOWY,NARZEDZIA} from './odbior/macierz-146.mjs'
test('macierz 1.4.6: rozmowy i narzędzia',async()=>{
  const w=await przebieg()
  assert.equal(w.length,ROZMOWY.length+NARZEDZIA.length)
  assert.deepEqual(w.filter(p=>!p.ok).map(p=>p.grupa+' '+p.nazwa),[])
  assert.deepEqual([...new Set(w.map(p=>p.grupa))].sort().join(''),'ABCDEFGHIJKLMOP')
})
