import test from 'node:test'
import assert from 'node:assert/strict'
import {daneKarty,formaty} from './design3/share.mjs'

test('Share nie dołącza danych do grafiki bez wyboru',()=>{
  const pola=[['Dystans','12 km'],['Czas','50:10']]
  assert.deepEqual(daneKarty(pola,[]),[])
  assert.deepEqual(daneKarty(pola,[false,true]),[pola[1]])
  assert.deepEqual(daneKarty(pola,[true,false]),[pola[0]])
})
test('Share odrzuca puste wartości, brak pomiaru i obiekty',()=>{
  assert.deepEqual(daneKarty([['Dystans',null],['Czas',''],['Trasa',{lat:1}]], [true,true,true]),[])
})
test('Wymiary eksportu pozostają niezależne od rozmiaru okna',()=>{
  assert.deepEqual(formaty.map(([,w,h])=>[w,h]),[[1080,1920],[1080,1350],[1200,630],[1080,1080]])
})
