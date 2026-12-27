import test from 'node:test'
import assert from 'node:assert/strict'
import {dzisiaj} from './pierwsze.mjs'
const dzis='2026-12-23'
const startDzis={nazwa:'Bieg nad rzeką'}
const wpis={dzien:'2026-12-22',metry:6200,czas:1800}
const stan=(j=[],w=wpis,zawody=null,pozaPlanem=[])=>dzisiaj({
 t:{dzis,jednostki:j.map(x=>({data:dzis,...x})),pozaPlanem},
 tr:{wpisy:w?[w]:[],ile:w?1:0},startDzis:zawody
})
test('Dzisiaj • brak planu nie oznacza braku dziennika ani braku dostępu',()=>{
 assert.equal(stan([],null)[3],'Plan i wykonanie')
 assert.equal(stan([],null)[4],'poczatek')
 assert.equal(stan()[0],'Dziś bez planu')
 assert.equal(stan([],{...wpis,dzien:'2026-12-01'})[0],'Dobrze Cię widzieć')
 assert.equal(dzisiaj({t:null})[3],'Dzisiaj')
})
test('Dzisiaj • odpoczynek, opuszczona jednostka, trening oraz zawody',()=>{
 assert.equal(stan([{stan:'odpoczynek'}])[0],'Dzień odpoczynku')
 assert.equal(stan([{stan:'niewykonany'}])[0],'Zmiana planów')
 const j={typ:'Rytmy',stan:'zaplanowany',minuty:30}
 assert.deepEqual(stan([j]).slice(0,2),['Rytmy','30 min'])
 assert.equal(stan([j],wpis,startDzis)[3],'Starty')
 assert.equal(stan([{...j,data:'2026-12-24'}])[0],'Dziś bez planu')
})
test('Dzisiaj • wynik wykonania z dziennika lub planu, bez sumowania kopii',()=>{
 const w={...wpis,dzien:dzis}
 for(const s of [stan([],w),stan([{stan:'wykonany',wykonanie:w}]),stan([],wpis,null,[w]),stan([{stan:'wykonany',wykonanie:w}],w,null,[w])]){
   assert.match(s[0],/6,2.*km/)
   assert.equal(s[3],'Dziennik treningów')
   assert.equal(s[4],'wynik')
 }
})
