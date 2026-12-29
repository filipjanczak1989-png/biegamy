import test from 'node:test'
import assert from 'node:assert/strict'
import {ileTreningow,ileDni,aktywneDni} from '../../miasto/pracownia.mjs'
import {wspomnienia} from '../../miasto/kronika.mjs'

test('Karty zawodnika • odmiana liczby treningów i dni',()=>{
  for(const [n,t,d,a] of [
    [0,'treningów','dni','aktywnych dni'],[1,'trening','dzień','aktywny dzień'],
    [2,'treningi','dni','aktywne dni'],[4,'treningi','dni','aktywne dni'],
    ...[5,11,12,13,14,21,101,112].map(n=>[n,'treningów','dni','aktywnych dni']),
    ...[22,23,24,102].map(n=>[n,'treningi','dni','aktywne dni'])
  ]){
    assert.equal(ileTreningow(n),n+' '+t)
    assert.equal(ileDni(n),n+' '+d)
    assert.equal(aktywneDni(n),n+' '+a)
  }
})
test('Miesiąc i rok • dwa biegi tego samego dnia nie tworzą drugiego dnia',()=>{
  const biegi=[]
  for(const [d,opis] of [[1,'1 trening · 1 dzień'],[1,'2 treningi · 1 dzień'],[2,'3 treningi · 2 dni']]){
    biegi.push({utc:Date.UTC(2026,0,d,8+biegi.length),metry:1000})
    const karta=wspomnienia({biegi,maksimum:1000})
    for(const id of ['2026','2026-01'])assert.equal(karta.find(w=>w.id===id).k,opis)
  }
})
