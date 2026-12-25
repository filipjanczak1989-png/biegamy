import {sprawdz} from './renderer.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
test('kontrola samego walidatora • nie jest odbiorem postaci',()=>{
 for(const a of [[false,'stan',['troska',{sila:1}]],[true,'stan',['spoczynek']],[true,'usta',[4]],[false,'mow',[false]],[false,'pauza',[true]],[true,'zwolnij',[]]])sprawdz(...a)
 for(const a of [[true,'stan',['troska']],[true,'stan',['ostrzezenie']],[false,'stan',['namysl',{sila:1,konto:1}]],[false,'usta',[5]],[false,'mow',['imię']],[false,'pauza',[true,'HR']],[false,'rozmowa',[]]])assert.throws(()=>sprawdz(...a))
})
