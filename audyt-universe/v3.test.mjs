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
