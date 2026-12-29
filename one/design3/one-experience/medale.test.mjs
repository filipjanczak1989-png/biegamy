import test from 'node:test'
import assert from 'node:assert/strict'
import * as profil from '../../miasto/identity.mjs'
import {wspomnienia} from '../../miasto/kronika.mjs'

test('Wizytówka • powtórne przyznania jednego medalu pozostają pod jednym wizerunkiem',()=>{
 const medal=(id,czas)=>Object.freeze({b:{id,name:'Ta sama nazwa'},h:{czas}})
 const lista=Object.freeze([medal('a',1),medal('b',1),medal('a',2)])
 const grupy=profil.kolekcja(lista)
 assert.deepEqual(grupy.map(x=>[x.b.id,x.daty]),[['a',[1,2]],['b',[1]]])
 assert.equal(lista.length,3)
})
test('Kronika • wspólny bieg łączy progi, drugi bieg tego dnia nie łączy się z pierwszym',()=>{
 const jeden={utc:Date.parse('2026-12-01T10:00Z'),metry:5100},drugi={...jeden,utc:jeden.utc+3600000,metry:6100}
 const zapis=new Map(),dane={biegi:[jeden,drugi],maksimum:6100}
 const lista=wspomnienia(dane,(id,b)=>zapis.set(id,b))
 assert.ok(zapis.has('pierwszy'))
 assert.equal(zapis.get('pierwszy'),zapis.get('piatka'))
 assert.notEqual(zapis.get('najdluzszy'),zapis.get('piatka'))
 assert.deepEqual(lista,wspomnienia(dane))
})
