import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {macierz} from './macierz.mjs'
test('macierz uwzględnia cały aktualny rejestr oraz dowody',()=>{
  const raport=macierz()
  assert.equal(raport,readFileSync(new URL('./MACIERZ.md',import.meta.url),'utf8').replaceAll('\r',''))
  assert.ok(raport.match(/^[A-Z]+-\d+/gm).length>=179)
})
