import test from 'node:test'
import assert from 'node:assert/strict'
import {powitanie,dzisiaj} from '../pierwsze.mjs'
test('01:01 i wieczór, granice pór dnia',()=>{
 assert.deepEqual([0,1,4,5,12,17,18,23].map(powitanie),['Dobry wieczór','Dobry wieczór','Dobry wieczór','Dzień dobry','Dzień dobry','Dzień dobry','Dobry wieczór','Dobry wieczór'])
})
test('Spacer ma własny czas, bez obietnicy kilometrów biegu',()=>{
 const dzis='2026-12-29'
 const [tytul,opis]=dzisiaj({t:{dzis,jednostki:[],pozaPlanem:[]},tr:{wpisy:[{grupa:'inne',rodzaj:'Spacer',dzien:dzis,czas:1320}]}})
 assert.match(tytul,/Spacer/)
 assert.match(tytul+' '+opis,/22/)
})
