import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {przebieg} from './genesis/przebieg.mjs'

test('Bez podwójnego startu, po limicie następna jawna próba jest możliwa',async()=>{
  const katalog=mkdtempSync(join(tmpdir(),'bm-nadzor-'))
  const plik=join(katalog,'proba.mjs')
  writeFileSync(plik,'setTimeout(()=>{},5000)')
  const pierwsza=przebieg([plik],{limit:350})
  await assert.rejects(przebieg([plik]),/nadal działa/)
  await assert.rejects(pierwsza,/limit czasu/)
  writeFileSync(plik,'import test from "node:test";test("próba",()=>{})')
  assert.equal((await przebieg([plik],{limit:8000})).czysty,true)
  await assert.rejects(przebieg([]),/zakres/)
})
test('Dziewięć wejść do mutacji sprawdza platformę przed ładowaniem sterownika',async()=>{
  for(const f of ['mutacje','mutacje-akcji','mutacje-ix','genesis/mutacje','convergence/mutacje','convergence/mutacje-zgod','heritage/mutacje','migracja/mutacje','migracja/mutacje-kilometrow']){
    assert.match(readFileSync(new URL(f+'.mjs',import.meta.url),'utf8'),/^import '[.]{1,2}\/bramka-mutacji.mjs'/)
  }
  if(process.platform==='win32')await assert.rejects(import('./bramka-mutacji.mjs'),/Linux/)
})
