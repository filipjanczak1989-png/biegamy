import test from 'node:test'
import assert from 'node:assert/strict'
import {karta,zestawienie} from './pomiar.mjs'
const d={...karta(),fizyczny:false,minuty:15}
test('brak obserwacji nie daje zera ani zaliczenia',()=>{
  const r=zestawienie(d)
  assert.equal(r.pojedynczyWpis,null)
  assert.equal(r.spadekBateriiPp,null)
  assert.equal(r.rodzaj,'syntetyczne')
})
test('wyliczenia dla krótkiego spaceru i duplikat',()=>{
  const r=zestawienie({...d,stoperMs:900000,pomiarMs:899000,wzorzecM:1000,pomiarM:970,
    bateriaStart:81,bateriaKoniec:79,wpisyPoSync:1,wpisyPoPonowieniu:2})
  assert.deepEqual([r.roznicaCzasuMs,r.odchylenieProcent,r.spadekBateriiPp,r.pojedynczyWpis],[1000,3,2,false])
})
test('odrzuć trasę, dane tekstowe i niemożliwe wartości',()=>{
  for(const x of [{lat:0},{telefon:'x'},{powrot:'x'},{lukaMs:-1},{bateriaStart:101},{minuty:0},{wzorzecM:0}])
    assert.throws(()=>zestawienie({...d,...x}))
})