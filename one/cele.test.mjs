import test from 'node:test'
import assert from 'node:assert/strict'
import {celTygodnia} from './cele.mjs'
import {kamienie} from './akcje.mjs'
import {wyzwania} from './odznaki.mjs'
test('wspólny cel trenera i zawodnika, braki, prawdziwe zero i przekroczenie',()=>{
  const wynik=(metry,cel=30000)=>celTygodnia({metry,cel})
  assert.deepEqual(wynik([5200,6800]),{suma:12000,pozostalo:18000,procent:40})
  assert.deepEqual(wynik([]),{suma:0,pozostalo:30000,procent:0})
  assert.deepEqual(wynik([31000]),{suma:31000,pozostalo:0,procent:103})
  for(const n of [null,NaN,Infinity,-5,0.5,'1'])assert.equal(wynik([n]),null)
  assert.equal(wynik([1],0),null)
})
test('ostatni próg niepełnego tysiąca, korekta bez resetu, brak wyniku bez źródła',()=>{
  const wynik=(suma,stare)=>kamienie(12500000,suma,stare)
  assert.equal(wynik(null),null)
  assert.deepEqual(wynik(999999),[])
  assert.deepEqual(wynik(1000000),[1000000])
  assert.equal(wynik(12499999).length,12)
  const komplet=wynik(12500000)
  assert.equal(komplet.at(-1),12500000)
  assert.equal(komplet.length,13)
  assert.deepEqual(wynik(0,komplet),komplet)
  assert.deepEqual(wynik(13000000,komplet),komplet)
  assert.throws(()=>wynik(0,[123]))
  assert.throws(()=>wynik(-1))
  assert.equal(kamienie(1000000,2000000).length,1)
  assert.equal(wyzwania.find(x=>x.id==='100km_wrzesien_2026').km,100)
})
