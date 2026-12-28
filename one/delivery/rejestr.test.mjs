import test from 'node:test'
import assert from 'node:assert/strict'
import {wybierz,potwierdz} from './rejestr.mjs'
const sha='a'.repeat(40), drugi='b'.repeat(40)
const w={sha,wersja:'2.0.0',sekwencja:5,stan:'odrzucone',integrator:'A',galaz:'x'}
const r={schema:1,biezace:sha,kandydat:drugi,wyjatek:'tylko dane przykładowe',wydania:[{...w,sha:drugi,sekwencja:6,stan:'kandydat'},w]}
test('Centrum wybiera bieżące, nie czubek ani kandydata',()=>{
 assert.equal(wybierz(r).sha,sha)
 for(const x of [{...r,biezace:drugi},{...r,wyjatek:''},{...r,wyjatek:true},{...r,wydania:[]},{...r,wydania:[r.wydania[0],{...w,stan:'dopuszczone'}]}])assert.throws(()=>wybierz(x))
})
test('zmiana wydania tylko z niezależnym odbiorem, brak stałej sekwencji',()=>{
 const nowy={...r.wydania[0],stan:'dopuszczone',odbior:{kto:'B',dowod:'raport',wynik:'PASS'}}
 const zmiana={...r,biezace:drugi,kandydat:null,wydania:[nowy,w]}
 assert.equal(wybierz(zmiana).sha,drugi)
 assert.equal(potwierdz(zmiana,{sha:drugi,version:'2.0.0',sequence:6}),true)
})
test('manifest kandydata, obcy SHA i rozbieżności serwera są blokowane',()=>{
 const m={sha,version:'2.0.0',sequence:5}
 assert.equal(potwierdz(r,m),true)
 for(const x of [null,{...m,sha:drugi,sequence:6},{...m,sha:'c'.repeat(40)},{...m,sequence:6},{...m,version:'1.0.0'}])assert.throws(()=>potwierdz(r,x))
})
