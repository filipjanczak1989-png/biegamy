import test from 'node:test'
import assert from 'node:assert/strict'
import {trasaProbna,doNativeRun} from './trasy-probne.mjs'
import {doFit} from '../swiat-przebieg.mjs'
import {przygotuj} from './przestrzen.mjs'
import {indeks} from './zbior.mjs'
import {odczyt,telefon} from './telefon.mjs'
import {zPliku} from './zrodla.mjs'
const t=trasaProbna([{s:480,v:3}]),z=doNativeRun(t),id=z[0].sesja
test('Native v1 · tylko jedna zakończona sesja i dostęp przed i po',async()=>{
 const most=async q=>{
  assert.deepEqual(q,{v:1,typ:'przebieg',sesja:id})
  return {ok:true,v:1,przebieg:{zdarzenia:z}}
 }
 let n=0
 await assert.rejects(odczyt(most,id,()=>++n===1),/dostępu/)
 await assert.rejects(odczyt(most,id,()=>false),/dostępu/)
 assert.equal((await odczyt(most,id,()=>true)).czas,480)
 for(const x of [z.slice(0,-1),[z[0],...z.slice(2)],z.map((e,i)=>i===12?{...e,t:0}:e),z.map((e,i)=>i===12?{...e,sesja:'00000000-0000-4000-8000-0000000000cc'}:e)])assert.throws(()=>telefon(x,id))
})
test('chronologia, błędna wysokość, utrata pozycji i rozdzielenie indeksu',()=>{
 const p=zPliku(doFit(t),'a.fit')
 p.probki[4].wys=100000
 assert.equal(przygotuj(p).p.probki[4].wys,undefined)
 p.probki.splice(40,40)
 const m=przygotuj(p)
 assert.equal(indeks(m).length,2)
 assert.equal(m.w(45).metry,null)
 p.probki[3].t=1
 assert.throws(()=>przygotuj(p),/czas/)
})
