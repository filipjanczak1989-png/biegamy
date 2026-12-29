import test from 'node:test'
import assert from 'node:assert/strict'
import {diagnozaPL,dopuszczony,przyczynaPL} from '../mowa.mjs'
const baza={secure:true,top:true,origin:'https://telefon.test:8443'}
test('HTTPS wymaga dokładnego zatwierdzonego origin, bez ramek',()=>{
 for(const a of [null,'https://telefon.test','https://telefon.test:8443/','*'])assert.equal(dopuszczony(baza,a),false)
 assert.ok(dopuszczony(baza,baza.origin))
 for(const item of [{top:false},{secure:false},{origin:'http://telefon.test'}])assert.equal(dopuszczony({...baza,...item},item.origin||baza.origin),false)
 assert.ok(dopuszczony({...baza,origin:'http://127.0.0.1:5531'}))
})
test('Wyłącznie lokalny tryb i ponowne odpytanie po instalacji',async()=>{
 class S{}
 assert.equal((await diagnozaPL()).kod,'no-api')
 assert.equal((await diagnozaPL(S)).kod,'no-local')
 S.prototype.processLocally=false
 assert.equal((await diagnozaPL(S)).kod,'no-check')
 for(const v of ['downloadable','downloading','available','unavailable']){
   S.available=async opts=>{assert.deepEqual(opts,{processLocally:true,langs:['pl-PL']});return v}
   assert.equal((await diagnozaPL(S)).kod,v)
 }
 S.available=async()=>{throw new DOMException('secret','NotAllowedError')}
 assert.equal((await diagnozaPL(S)).kod,'NotAllowedError')
})
test('Rozróżniamy przyczyny odmowy i błędy wejścia',()=>{
 const kody=['aborted','no-speech','network','not-allowed','service-not-allowed','language-not-supported','NotFoundError','NotReadableError','OverconstrainedError','NotAllowedError']
 assert.equal(new Set(kody.map(przyczynaPL)).size,kody.length)
})
import {poCiszy} from '../mowa.mjs'
test('Cisza wymaga sygnału i tekstu, przerwa zegara nie kończy tury',()=>{
 const s=poCiszy()
 for(let i=0;i<30;i++)assert.equal(s(i*100,0),false)
 for(let i=30;i<34;i++)assert.equal(s(i*100,.03),false)
 s(3400,'tekst')
 assert.equal(s(3500,0),false)
 for(let i=100;i<118;i++)assert.equal(s(i*100,0),false)
 assert.equal(s(11800,0),true)
 assert.equal(s(11900,0),false)
})
