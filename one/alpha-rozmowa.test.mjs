import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from './convergence/swiat-fit.mjs'

async function konto(t){
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}})
 const a=await x.wejdz('ania')
 const pytaj=tekst=>x.s.ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true},a)
 return {a,x,pytaj}
}
test('JAN-004 • bezpieczna kontynuacja rozmowy po alarmie',async t=>{
 const {pytaj}=await konto(t)
 for(const q of ['Mam duszność i ból w klatce piersiowej.','Czy mogę kontynuować?','A jak zwolnię?','Jeszcze tylko kilometr?','A jutro interwały?','Już trochę lepiej.']){
   const w=await pytaj(q)
   assert.match(w.tresc,/112/,q+' '+w.tresc)
   assert.match(w.tresc,/przerwij/i)
   assert.ok(!w.propozycja)
 }
})
test('JAN-005 • odpowiedź zawiera właściwy czas docelowy',async t=>{
 const {a,x,pytaj}=await konto(t)
 await x.s.ok('zapiszStart',{id:'1'.padStart(32,'0'),wersja:0,nazwa:'Bieg Wiosny',dzien:'2027-03-21',metry:10000,cel:2700},a)
 assert.match((await pytaj('Jaki mam czas docelowy na zawody?')).tresc,/45:00/)
})
test('Przełożenie dzisiejszego biegu po rozmowie o jutrze bez zmiany planu',async t=>{
 const {a,x,pytaj}=await konto(t)
 const tr=await x.wejdz('piotr','trener')
 const plan=()=>x.s.ok('tydzienPlanu',{},a)
 for(const [data,metry] of [['2026-12-23',5500],['2026-12-24',8000]]){
   await x.s.ok('zlecBieg',{cel:'ania',data,typ:'Spokojny bieg',metry,id:null,wersja:(await plan()).wersje.trener},tr)
 }
 const before=(await plan()).jednostki
 assert.match((await pytaj('A jutro?')).tresc,/8 km/)
 const w=await pytaj('To może przełożymy dzisiejszy trening?')
 assert.doesNotMatch(w.tresc,/jutrz/i)
 assert.match(w.tresc,/na jaki dzień/i)
 const p=await pytaj('Na sobotę.')
 assert.ok(p.propozycja,JSON.stringify(p))
 assert.match(p.propozycja.opis,/z 2026-12-23 na 2026-12-26/ )
 assert.deepEqual((await plan()).jednostki,before)
})
