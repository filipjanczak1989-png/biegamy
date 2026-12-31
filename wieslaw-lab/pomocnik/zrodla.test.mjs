// Zgodność przypiętej kopii Sports Brain z manifestem i jednego spisu obowiązujących plików z tym, co naprawdę się ładuje.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,existsSync} from 'node:fs'
import {OBOWIAZUJE} from './silnik.mjs'
const tu=p=>new URL('../'+p,import.meta.url)
test('Sports Brain: każdy plik kopii ma sumę z manifestu, a silnik ładuje tę wersję',()=>{
  const m=JSON.parse(readFileSync(tu('sports-brain-8/MANIFEST.json')));assert.equal(OBOWIAZUJE.sportsBrain,m.sha);assert.match(m.sha,/^[0-9a-f]{40}$/)
  for(const [p,h] of Object.entries(m.pliki))assert.equal(createHash('sha256').update(readFileSync(tu('sports-brain-8/'+p))).digest('hex'),h,p)
  assert.equal(JSON.parse(readFileSync(tu('sports-brain-8/one/sport-science/kontrakt-koncowy.json'))).kontrakt,'biegamy-sport-koncowy-v1')
})
test('spis obowiązujących plików wskazuje istniejące pliki',()=>{for(const [k,v] of Object.entries(OBOWIAZUJE))for(const [p] of v.matchAll(/[\w./-]+\.mjs/g))assert.ok(existsSync(tu(p)),k+' '+p)})
