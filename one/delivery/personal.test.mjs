import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {produktSha,katalogProduktu,personal} from './rc2.mjs'
test('Centrum zachowuje stare identyfikatory oraz oddzielne akcje Personal Alpha',()=>{
  const html=readFileSync(new URL('./index.html',import.meta.url),'utf8')
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1])
  assert.equal(new Set(ids).size,ids.length)
  for(const id of ['produkt','produkt-kasia','wersja-one','polacz','kanal','stan','glos-test','telefon','janusz'])assert.ok(ids.includes(id),id)
})
test('Personal Alpha używa osobnej kopii oraz pełnego SHA',{skip:!personal},()=>{
  assert.equal(produktSha,'6dc69308bc083f9a7c6237d6fa47b196776a35fe')
  assert.equal(katalogProduktu,'pa-6dc69308')
})
