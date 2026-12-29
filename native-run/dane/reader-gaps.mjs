import test from 'node:test'
import assert from 'node:assert/strict'
import {przebieg} from '../kontrakt/wektory.mjs'
import {odczytaj,wiersz} from '../kontrakt/zdarzenia.mjs'
const first=przebieg().zdarzenia[0]
test('NR02-03 · pełny wiersz v2 wymaga aktualizacji, nie jest uciętym v1',()=>{
 const r=odczytaj(wiersz({...first,v:2}))
 console.log({uciety:r.uciety,uszkodzony:r.uszkodzony})
 assert.equal(r.uciety,false)
 assert.ok(r.wymagaAktualizacji||r.powod==='wersja')
})
test('NR02-04 · pełny ostatni wiersz z błędem CRC musi być odróżnialny od częściowego zapisu',()=>{
 const head=wiersz(first)
 const end=wiersz({v:1,sesja:first.sesja,nr:2,t:1,typ:'zakoncz',utc:first.utc+1})
 const broken=(end[0]==='f'?'0':'f')+end.slice(1)
 const a=odczytaj(head+broken),b=odczytaj(head+end.slice(0,-1))
 assert.ok(a.uciety!==b.uciety||a.uszkodzony!==b.uszkodzony)
})
