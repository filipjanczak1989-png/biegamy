import {odczytaj} from '../../../../kontrakt/zdarzenia.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const text=readFileSync(process.argv[2],'utf8')
const result=odczytaj(text)
assert.equal(result.uszkodzony,null)
assert.equal(result.uciety,false)
const events=result.zdarzenia
assert.equal(events.filter(x=>x.typ==='polozenie').length,203)
assert.equal(events.at(-1).typ,'zakoncz')
assert.ok(events.some(e=>e.typ==='przerwa'&&e.zegar==='utc'))
assert.equal(odczytaj(text.slice(0,-3)).uciety,true)
assert.equal(odczytaj('x'+text.slice(1)).uszkodzony,1)
console.log('OK native-run-v1, zdarzenia',events.length,'ucięcie i błędne CRC')
