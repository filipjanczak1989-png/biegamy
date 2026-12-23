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

test('Sezon obejmuje oba krańce na przełomie roku i nie łączy minut z kilometrami',()=>{
  const od='2025-12-31',doDnia='2026-03-29'
  assert.deepEqual(granice(od,'sezon',doDnia),[od,doDnia])
  assert.doesNotThrow(()=>granice(od,'sezon',od))
  assert.deepEqual(granice(od,'sezon',od),[od,od])
  for(const koniec of ['2025-12-30','2026-02-29','',null])assert.throws(()=>granice(od,'sezon',koniec))
  const a={id:1,data:od,plan:8000,wykonanie:{metry:7000}}
  const b={id:2,data:doDnia,plan:null,sekundy:1800,wykonanie:null}
  const r=raport([a,b,{...a,id:3,data:'2026-03-30'}],od,'sezon',doDnia)
  assert.deepEqual(r,{od,doDnia,liczba:2,powiazane:1,bezWyniku:1,planMetry:8000,
    planSekundy:1800,powiazanyPlanMetry:8000,wykonanoMetry:7000,procent:87.5})
})
