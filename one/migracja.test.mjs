import test from 'node:test'
import assert from 'node:assert/strict'
import {migracja} from './migracja.mjs'
function proba(){
  return {wersja:1,tryb:'syntetyczny',tabele:{
    konta:[{id:'test-1'},{id:'test-2'}],organizacje:[{id:'test-3'}],
    czlonkostwa:[{id:'test-4',konta:'test-1',organizacje:'test-3'}],
    plany:[{id:'test-5',czlonkostwa:'test-4',wersja:3}],
    treningi:[{id:'test-6',plany:'test-5',zrodlo:'symulacja',metry:0}],
    posilki:[{id:'test-7',konta:'test-1',ilosc:0.75,jednostka:'porcja'}],
    odznaki:[{id:'test-8',konta:'test-1',kod:'testowa',historia:[1,3]}],
    wydarzenia:[{id:'test-9',stan:'zamkniete'}],
    relacje:[{id:'test-10',konta:'test-1',znajomy:'test-2'}]
  }}
}
test('pełna próba w pamięci, weryfikacja treści i wycofanie',()=>{
  const dane=proba()
  const wynik=migracja(dane)
  assert.equal(Object.values(wynik.sprawdz()).reduce((a,b)=>a+b),10)
  wynik.v2.get('wydarzenia').get('test-9').stan='otwarte'
  assert.throws(wynik.sprawdz)
  assert.deepEqual(wynik.wycofaj(),proba())
  assert.deepEqual(dane,proba())
})
test('przerwanie, utrata relacji i duplikaty blokują przełączenie',()=>{
  for(const zmien of [
    d=>d.konta.pop(),d=>d.odznaki.push(d.odznaki[0]),
    d=>d.plany.length=0,d=>d.nieznane=[]
  ]){
    const d=proba()
    zmien(d.tabele)
    assert.throws(()=>migracja(d))
  }
  const m=migracja(proba())
  m.v2.get('posilki').clear()
  assert.throws(m.sprawdz)
  assert.deepEqual(m.wycofaj(),proba())
})
