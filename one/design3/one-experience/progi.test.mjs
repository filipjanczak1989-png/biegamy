import test from 'node:test'
import assert from 'node:assert/strict'
import * as profil from '../../miasto/identity.mjs'

const trening={utc:1767000000000,typ:'Bieg',metry:12000}
const prog=nazwa=>Object.freeze({...trening,nazwa,rodzaj:'Kamień milowy'})
const progi=Object.freeze([prog('Pierwszy trening'),prog('Pierwszy próg · 5 km'),prog('Pierwszy próg · 10 km')])

test('Profil • jeden trening zajmuje jedno miejsce, wszystkie progi pozostają czytelne',()=>{
 const widok=profil.polaczProgi([trening],progi)
 assert.equal(widok.length,1)
 assert.deepEqual(widok[0].progi,progi.map(x=>x.nazwa))
 assert.equal(widok[0].metry,trening.metry)
 assert.ok(progi.every(x=>!x.progi))
})
test('Profil • brak lub niejednoznaczność źródła uniemożliwia grupowanie',()=>{
 for(const zrodla of [[],[trening,trening],[{...trening,typ:'Rower'}]]){
  assert.deepEqual(profil.polaczProgi(zrodla,progi),progi)
 }
})
test('Profil • nie łącz dwóch biegów tego samego dnia, medali ani wspomnień',()=>{
 const drugi={...trening,utc:trening.utc+6000000}
 const medal={...trening,rodzaj:'Medal'},wpis={...trening,rodzaj:'Wspomnienie'}
 const widok=profil.polaczProgi([trening,drugi],[progi[0],medal,{...progi[1],...drugi},wpis,progi[2]])
 assert.equal(widok.length,4)
 assert.equal(widok[1],medal)
 assert.equal(widok[3],wpis)
 assert.equal(widok[2].utc,drugi.utc)
})
