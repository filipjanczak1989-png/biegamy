import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const czytaj=n=>readFileSync(new URL(n+'.md',import.meta.url),'utf8')
test('Każdy rozdział Legacy prowadzi do istniejącego zakresu One',()=>{
  const cele=new Set(['MACIERZ','INNOWACJE'].flatMap(n=>czytaj(n).match(/^[A-Z]+-\d+(?= \|)/gm)))
  assert.equal(cele.size,179+15)
  const wiersze=czytaj('EXECUTION_LEDGER').split(/\r?\n/).filter(l=>/^\d+ \|/.test(l))
  assert.equal(wiersze.length,60)
  wiersze.forEach((l,i)=>{
    const [nr,nazwa,zakres]=l.split(' | ')
    assert.equal(Number(nr),i+1)
    assert.ok(nazwa.trim())
    for(const id of zakres.split(', '))assert.ok(cele.has(id),id)
  })
})
