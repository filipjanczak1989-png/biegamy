import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const baza='08ee2340aea33b1aa0718655a1f67aa6466e0786'
test('gałąź integracji nie zmienia odziedziczonych zasobów, logiki ani historii',()=>{
  const zmiany=execFileSync('git',['diff','--name-only',baza,'--','.',':(exclude)one/**'],{cwd:new URL('../',import.meta.url),encoding:'utf8'})
  assert.equal(zmiany,'')
})
test('indeks na tym commicie jest odtwarzalny',async()=>{await import('./spis.mjs')})
