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

import {wyborDystansu} from './widok-startow.mjs'
import {zCzasu} from './widok-samodzielny.mjs'
test('Piątka nad rzeką • jawny wybór, odległość w pełnych metrach',()=>{
 let select,input,opis
 const el=(parentElement,t)=>{
   const x={parentElement}
   if(t==='input')input=x
   if(t==='output')opis=x
   return x
 }
 const lista=(r,n,o,value)=>select={value}
 const m=wyborDystansu({},null,{el,lista})
 assert.equal(m(),null)
 for(const dystans of [400,800,1609,5000,10000,21098,42195]){
   select.value=String(dystans)
   select.onchange()
   assert.equal(m(),dystans)
   assert.ok(opis.textContent.includes(dystans+' m'))
 }
 select.value=''
 for(const [km,metry] of [['21,0975',21098],['42.195',42195],['1.6093',1609],['110,125',110125],['7.312',7312],['0.01',null],['5e2',null],['1001',null]]){
   input.value=km
   input.oninput()
   assert.equal(m(),metry)
 }
 assert.equal(zCzasu('1:45:10'),6310)
})

test('Dzisiaj • po pierwszej jednostce nadal widać drugą',()=>{
 const trening={stan:'zaplanowany',typ:'Rytmy',minuty:20}
 const [tytul,opis]=stan([{stan:'wykonany'},trening],{...wpis,dzien:dzis})
 assert.match(tytul,/6,2 km/)
 assert.match(opis,/pozostały plan/)
})
