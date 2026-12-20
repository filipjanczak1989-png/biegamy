import test from 'node:test'
import assert from 'node:assert/strict'
import {granice,raport} from './okres.mjs'
test('Granice planu obejmują rok przestępny, niedzielę i przełom roku',()=>{
  assert.deepEqual(granice('2024-02-13','miesiac'),['2024-02-01','2024-02-29'])
  assert.deepEqual(granice('2026-01-04','tydzien'),['2025-12-29','2026-01-04'])
  assert.deepEqual(granice('2026-03-29','tydzien'),['2026-03-23','2026-03-29'])
  assert.throws(()=>granice('2025-02-29','rok'))
  assert.throws(()=>granice('2025-02-28','sezon'))
})
test('Iloraz sum odróżnia niepowiązany bieg od zera i wyklucza rekord spoza okresu',()=>{
  const data='2026-01-01'
  const a={id:1,data,plan:8000,wykonanie:{metry:4000}}
  const b={id:2,data,plan:2000,wykonanie:{metry:2000}}
  const c={id:3,data,plan:3000,wykonanie:null}
  const r=raport([a,b,c,{...a,id:4,data:'2025-12-31'}],data,'rok')
  assert.equal(r.procent,60)
  assert.equal(r.planMetry,13000)
  assert.equal(r.bezWyniku,1)
  assert.equal(raport([c],data,'dzien').wykonanoMetry,null)
  const zero=[{...a,wykonanie:{metry:0}}]
  assert.doesNotThrow(()=>raport(zero,data,'dzien'))
  assert.equal(raport(zero,data,'dzien').procent,0)
  assert.throws(()=>raport([a,a],data,'rok'))
  assert.throws(()=>raport([{...a,plan:0}],data,'rok'))
  assert.throws(()=>raport([{...a,wykonanie:{metry:NaN}}],data,'rok'))
})
