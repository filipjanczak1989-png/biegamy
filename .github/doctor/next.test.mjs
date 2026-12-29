import {candidate} from './next.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
const sha='a'.repeat(40)
const check=(sequence=13,s=sha,approved=true,ancestor=true,version='1.3.4')=>candidate({kandydat:s,wydania:[{sha:s,stan:'kandydat',sekwencja:sequence,wersja:'1.3.4'}]},()=>({sequence,version,approved}),()=>ancestor)
test('następna nominacja',()=>assert.equal(check(),sha))
test('pusty rejestr kandydatów',()=>assert.equal(check(13,null),null))
test('dotychczasowy numer nie uruchamia powtórki',()=>assert.equal(check(12,'50cdf1ccb0f2f9414a4f47531252896050dcc9ca'),null))
for(const [name,args] of [['krótki SHA',[13,'aaa']],['stary numer',[12]],['obce pochodzenie',[13,sha,true,false]],['manifest',[13,sha,true,true,'1.3.2']],['brak zatwierdzenia',[13,sha,false]]])
 test(name,()=>assert.throws(()=>check(...args)))
