import test from 'node:test'
import assert from 'node:assert/strict'
import {powitanieDnia} from './polski.mjs'
import {dzisiaj,naUrzadzenie,zgodnyPowrot} from './pierwsze.mjs'
test('01:01 i wieczór, granice pór dnia',()=>{
 assert.deepEqual([0,1,4,5,12,17,18,23].map(h=>powitanieDnia(Date.UTC(2026,0,1,h-1,1))),['Dobry wieczór','Dobry wieczór','Dobry wieczór','Dzień dobry','Dzień dobry','Dzień dobry','Dobry wieczór','Dobry wieczór'])
})
test('Spacer ma własny czas, bez obietnicy kilometrów biegu',()=>{
 const dzis='2026-12-29'
 const [tytul,opis]=dzisiaj({t:{dzis,jednostki:[],pozaPlanem:[]},tr:{wpisy:[{grupa:'inne',rodzaj:'Spacer',dzien:dzis,czas:1320}]}})
 assert.match(tytul,/Spacer/)
 assert.match(tytul+' '+opis,/22/)
})
test('Powrót jest ograniczony do tej samej tożsamości, czasu i listy sekcji',()=>{
 const punkt={kto:'a',nr:1,czas:1000}
 assert.equal(zgodnyPowrot(punkt,'a',1100),true)
 for(const [kto,t] of [['b',1100],[null,1100],['a',999],['a',31000]])assert.equal(zgodnyPowrot(punkt,kto,t),false)
 assert.equal(zgodnyPowrot(punkt,'a',31000,1800000),true,'po zamknięciu aplikacji miejsce czeka pół godziny')
 assert.equal(zgodnyPowrot(punkt,'a',1801000,1800000),false)
 assert.deepEqual([naUrzadzenie({nr:2,szukaj:'tempo'}),naUrzadzenie({nr:2,szukaj:'boli kolano'})],[{nr:2,szukaj:'tempo'},{nr:2}],'na urządzeniu nie zostają słowa osoby')
 for(const nr of [-1,0.5,999])assert.equal(zgodnyPowrot({...punkt,nr},'a',1100),false)
})
