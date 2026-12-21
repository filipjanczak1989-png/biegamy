import test from 'node:test'
import assert from 'node:assert/strict'
import {wzorceBiegow} from './odcinki.mjs'

test('Biblioteka • nie kopiuje wyników, identyfikatorów ani prywatnych danych',()=>{
  const odcinki=[{rodzaj:'Bieg',sekundy:180,powtorzenia:1,przerwa:0,tempo:null}]
  const a={typ:'Bieg',metry:null,odcinki,data:'2026-04-04',id:7,wersja:8,comment:'prywatne',pomiary:[1]}
  const wynik=wzorceBiegow([a,{...a,data:'2026-03-01'},{...a,typ:'Interwały',decyzja:'odwołano'}])
  assert.equal(wynik.length,1)
  assert.equal(wynik[0].data,a.data)
  assert.deepEqual(wynik[0].jednostka,{typ:a.typ,metry:null,odcinki})
  wynik[0].jednostka.odcinki[0].sekundy=60
  assert.equal(a.odcinki[0].sekundy,180)
  assert.deepEqual(wzorceBiegow([]),[])
})
test('Biblioteka • różne cele pozostają osobne',()=>{
  const a={typ:'Bieg',metry:1000,data:'2026-03-01'}
  assert.equal(wzorceBiegow([a,{...a,metry:1001}]).length,2)
})

import {miesiacPlanu} from './okres.mjs'
test('Kalendarz • poniedziałek, przestępny luty, zmiana czasu i odwołanie',()=>{
  const wpis={data:'2024-02-29'}
  const luty=miesiacPlanu('2024-02',[wpis,wpis,{...wpis,decyzja:'odwołano'},{data:'2024-03-01'}])
  assert.equal(luty.odstep,3)
  assert.equal(luty.dni.length,29)
  assert.equal(luty.dni.at(-1).ile,2)
  assert.equal(miesiacPlanu('2024-01',[]).odstep,0)
  assert.equal(miesiacPlanu('2026-03',[]).dni[30].data,'2026-03-31')
  assert.throws(()=>miesiacPlanu('2026-13',[]))
})
