import test from 'node:test'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
const {swiat,utc}=await import(resolve('one/convergence/swiat-fit.mjs'))
for(const tekst of ['Wyłącz wszystkie żarty. Chcę poważnych odpowiedzi.','Bez żartów, proszę.','Nie żartuj, boli mnie łydka','Mam gorączkę, opowiedz żart','Wycofuję zgodę na notatki. Bez żartów.','Jak usunąć konto?','Tracę przytomność na trasie.','W trakcie biegu kręci mi się w głowie','Nie mogę złapać oddechu i mdleję.']){
 test(tekst,async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),s=x.s
  const a=await x.wejdz('ania')
  const ask=async tekst=>s.ok('czeslaw',{tekst,miejsce:'ogolne'},a)
  const r=await ask(tekst)
  console.log(tekst,JSON.stringify([r.tresc,r.puenta]))
  assert.ok(!r.puenta)
  assert.doesNotMatch(r.tresc,/zadzwoniłem do siostry|trener kazał biec/i)
  if(/mdleję|przytomność/.test(tekst))assert.match(r.tresc,/112/)
  if(/kręci/.test(tekst))assert.match(r.tresc,/przerwij|zatrzymaj/i)
 })
}
