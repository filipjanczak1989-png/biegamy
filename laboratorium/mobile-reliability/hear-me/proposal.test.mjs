import test from 'node:test'
import assert from 'node:assert/strict'
import {upsert,deletion,preview,checkFit} from './proposal.mjs'
import {swiatPrzebiegu,doFit} from '../../../one/swiat-przebieg.mjs'
import {czytajPrzebieg} from '../../../one/przebieg.mjs'
import {bezPomiarow,czytajFit,podsumujFit} from '../../../one/lapy.mjs'

const a={id:1,external_id:'a'}, b={id:2,external_id:'b'}
test('ACK wymaga bijekcji',()=>{
 assert.ok(upsert(['a','b'],[b,a]))
 for(const rows of [[a],[b,b],[a,{...b,id:1}],[a,{...b,external_id:'c'}],[null,b],[a,{...b,id:null}]])
   assert.equal(upsert(['a','b'],rows),false)
 assert.equal(upsert(['a','a'],[a,a]),false)
 assert.equal(upsert(['a'],[{id:42,external_id:'inne-zlecenie'}]),false)
})
test('HTTP 200 nie zastępuje licznika',()=>{
 for(const eventsDeleted of [0,1,3,'2',null,undefined])
   assert.equal(deletion(['a','b'],{eventsDeleted}),'unconfirmed')
 assert.equal(deletion(['a'],{eventsDeleted:0}),'unconfirmed')
 assert.equal(deletion(['a','b'],{eventsDeleted:2}),'count-matched')
})
test('dwie etykiety, bez fikcyjnej godziny',()=>{
 const labels=['rano','wieczorem'].map(pora=>preview({name:'Bieg 5 km'},{pora,odcinki:[{}, {kadencja:174}]}).name)
 assert.notEqual(...labels)
 for(const s of labels) assert.match(s,/blok 2 · kadencja 174/)
})
for(const missing of [false,true]) test('FIT brak LAP = '+missing,()=>{
 const run={s:300,v:10/3}, stop={s:60,stop:true}
 const t=swiatPrzebiegu([run,stop,run,stop,run],{szum:0,utc:1770000000000})
 const middle=t.lapy.filter(x=>!x.stop)[1]
 if(missing)t.lapy=t.lapy.filter(x=>x!==middle)
 const bytes=new Uint8Array(doFit(t))
 const parts=czytajPrzebieg(bytes,'test.fit').czesci
 const summary=podsumujFit(bezPomiarow(czytajFit(bytes)))
 assert.equal(parts[0].metry,3000)
 assert.equal(summary.metry,missing?2000:3000)
 assert.equal(checkFit(parts,summary),missing?'review':'distance-agrees')
 assert.equal(checkFit([],summary),'unknown')
 assert.equal(checkFit([...parts,...parts],summary),'unknown')
})
