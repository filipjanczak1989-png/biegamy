import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {szlakiOne} from '../one/szlaki.mjs'
import {kierunki,profil} from '../one/world/atlas.mjs'
const k={org:'a',konto:'x',rola:'zawodnik'}
const z={n:6,droga:[0,1],tryb:'rower',naped:'symulator',format:'trening',bez:true,t:404}
test('1 • przełęcze, rozjazdy i izolacja zapisu',()=>{
 const db=new DatabaseSync(':memory:'),a=szlakiOne(db)
 for(let i=0;i<6;i++){
   assert.equal(profil(i).length,81)
   assert.ok(kierunki(i).every(j=>kierunki(j).includes(i)))
 }
 a(k,{op:'etap',z})
 assert.deepEqual(szlakiOne(db)(k,{op:'stan'}).etap,z)
 assert.equal(a({...k,org:'b'},{op:'stan'}).etap,undefined)
 assert.throws(()=>a(k,{op:'etap',z:{...z,droga:[0,3]}}))
 db.close()
})
import {prowadz} from '../one/world/atlas.mjs'
test('2 • odcinki, odpoczynek, rekord i ostatni duch',()=>{
 const p=prowadz([{rodzaj:'Bieg',metry:50,powtorzenia:2,postojSek:10}])
 assert.equal(p(50,15).nazwa,'Postój')
 assert.equal(p(50,25).nazwa,'Bieg')
 assert.equal(p(100,50).nazwa,'Odcinki ukończone')
 const db=new DatabaseSync(':memory:'),a=szlakiOne(db)
 const q={op:'duch',klucz:'iten/rower/symulator/true',slad:Array.from({length:161},(_,i)=>i)}
 a(k,q);a(k,{...q,slad:q.slad.map(i=>2*i)})
 assert.equal(a(k,{op:'stan'}).duchy[0].czas,160)
 assert.equal(a({...k,konto:'y'},{op:'stan'}).duchy.length,0)
 assert.throws(()=>a(k,{...q,slad:[0]}))
 db.close()
})
import {sezon} from '../one/heritage/sezony.mjs'
test('3 • dni bez World, dobrowolny klub, wycofanie',()=>{
 const utc=Date.parse('2026-03-30T12:00Z'),x={utc,aktywna:true,zrodlo:'gps'}
 assert.equal(sezon([x,x,{...x,utc:utc-86400000,zrodlo:'world'}],utc,'2026-03-30').xp,10)
 const a=szlakiOne(new DatabaseSync(':memory:')),q={op:'klub',klub:'KLUB',ramka:'miedz'}
 a(k,q)
 assert.equal(a({...k,konto:'y'},q).zespol,2)
 assert.equal(a({...k,org:'b'},q).zespol,1)
 a(k,{...q,klub:''})
 assert.equal(a({...k,konto:'y'},q).zespol,1)
})
