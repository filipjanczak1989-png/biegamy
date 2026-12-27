import test from 'node:test'
import assert from 'node:assert/strict'
import {podsumowanie} from './panel-janusza.mjs'
import {konfiguracja} from './glos-pf.mjs'
test('nie przenoś wyniku między wersjami, ukryj treść błędów i wygaszaj po dobie',()=>{
 const sha='1'.repeat(40)
 const r={sha,start:1,pulse:2,status:'REVIEW',planned:['day','voice'],jobs:[{job:'day',status:'DONE',issues:[['P0','prywatne'],['P1','inne']]}]}
 const opis=(x,now=3)=>podsumowanie({sha,runs:[x]},sha,now)
 assert.match(opis(r),/REVIEW · P0: 1 · P1: 1 .*voice/)
 assert.doesNotMatch(opis(r),/prywatne/)
 assert.match(opis({...r,sha:'a'.repeat(40)}),/Brak/)
 assert.match(opis({...r,status:'PASS'},90000),/STALE/)
 assert.match(opis({...r,status:'RUNNING'},30),/INCOMPLETE/)
})
test('zamontowanie tylko w głównym lokalnym One, wymagany przypięty dostawca',()=>{
 assert.throws(()=>konfiguracja('https://example.org'))
 const src=konfiguracja('http://127.0.0.1:1234')
 assert.match(src,/stanProby,wersja:/)
 assert.match(src,/processLocally=true/)
 assert.match(src,/r\.start\(track\)/)
 assert.doesNotMatch(src,/\br\.start\(\)/)
 new Function(src)
})