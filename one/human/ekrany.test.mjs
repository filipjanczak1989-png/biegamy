import test from 'node:test'
import assert from 'node:assert/strict'
import {ekrany,kontekst,przekaz} from './ekrany.mjs'
test('Kontekst hosta nie może wskazać osoby, zmienić powierzchni ani ujawnić odpowiedzi grupie',()=>{
 const dane={tresc:'Prywatny dystans 7 km',zrodlo:'lokalna'}
 for(const e of ekrany){
  const k=kontekst(e)
  assert.ok(k)
  for(const z of [{cel:'inny'},{konto:'x'},{powierzchnia:'one'},{tekst:'X'}])assert.equal(kontekst(e,z),null)
  assert.doesNotMatch(JSON.stringify(przekaz(e,dane,{grupa:true})),/Prywatny/)
  if(k.wspolny){
    assert.doesNotMatch(JSON.stringify(przekaz(e,dane)),/Prywatny/)
    assert.match(przekaz(e,{...dane,zdrowie:true,pilne:true}).tresc,/112/)
  }
 }
 assert.equal(kontekst('constructor'),null)
 assert.equal(kontekst('analiza',{odSek:50,doSek:20}),null)
 assert.equal(kontekst('analiza',{odSek:5,doSek:20}).wybor.odSek,5)
 assert.equal(kontekst('plan',{dzien:'2026-02-29'}),null)
 assert.equal(kontekst('stadion',{pozostalo:3}).wybor.pozostalo,3)
 assert.equal(kontekst('mirror',{przerwaSek:25}).wybor.przerwaSek,25)
})
