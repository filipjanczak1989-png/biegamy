import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from '../../../one/convergence/swiat-fit.mjs'
test('Prywatna wiadomość pozostaje poza skrzynką następcy',async t=>{
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}})
 const {ok,post}=x.s,org='bm',cel='ania'
 const a=await x.wejdz(cel),p=await x.wejdz('piotr','trener')
 const inbox=async tr=>JSON.stringify(await ok('skrzynka',{cel},tr))
 await ok('wiadomosc',{klucz:'a'.repeat(32),tekst:'RC28 STARA'},a)
 assert.match(await inbox(p),/RC28 STARA/)
 x.g.odbierzRole('ewa',{org,konto:'piotr',rola:'trener',powod:'zmiana'})
 assert.equal((await post('skrzynka',{cel},p)).s,401)
 x.g.polaczZTrenerem('ewa',{org,zawodnik:cel,trener:'tola'})
 x.g.udzielZgody(cel,{org,odbiorca:'tola',zakresy:['plan','treningi','odczucia'],tekst:'proba-zgody'})
 await ok('wiadomosc',{klucz:'b'.repeat(32),tekst:'RC28 NOWA'},await x.wejdz(cel))
 await x.restart()
 const body=await inbox(await x.wejdz('tola','trener'))
 assert.match(body,/RC28 NOWA/)
 assert.doesNotMatch(body,/RC28 STARA/)
})
