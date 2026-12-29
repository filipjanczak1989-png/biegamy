// Every Second Counts: egzamin jako test. Każda warstwa musi być w całości zgodna z niezależnym kalkulatorem.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {obliczenia,ZLE} from './egzamin.mjs'
import * as R from '../rodzaje.mjs'
const w=obliczenia(),niezgodne=f=>w.filter(x=>f(x)&&!x.zgodne).map(x=>x.nr+' '+x.nazwa+' | '+x.miara+' | oczekiwane '+x.oczekiwane.slice(0,200)+' | wynik '+x.wynik.slice(0,200))
// Kontrakt tempa (U-02) dochodzi w checkpoincie C.
const GOTOWE=x=>x.warstwa==='U-03 walidacja'&&!/kontrakt/.test(x.miara)
test('U-03: jeden zepsuty rekord nie psuje miesiąca, a odrzucone pole jest nazwane',()=>{
  assert.equal(Object.keys(ZLE).length,40)
  assert.deepEqual(niezgodne(GOTOWE),[])
})
test('U-03: sekundy zapisane jako tekst nie sklejają się z sumą',()=>{
  const b=(czas,ruch)=>({grupa:'bieg',metry:10000,czas,ruch})
  assert.deepEqual(R.tempoOkresu([b(3300,3000),b('3300','3000')]),{biegow:1,metry:10000,czas:3300,wRuchu:{biegow:1,metry:10000,czas:3300,sekundy:3000}})
  assert.deepEqual(R.wadyPomiaru(b('3300','3000')),['czas','ruch'])
  assert.equal(R.sekundyTreningu(b('3300','3000')),null)
})
test('U-03: brak pomiaru to nie wada, a wada to nie pomiar',()=>{
  for(const ruch of [0,null,undefined])assert.deepEqual([R.wadyPomiaru({metry:1000,czas:300,ruch}),R.sekundyTreningu({metry:1000,czas:300,ruch})],[[],300])
  for(const ruch of [-1,NaN,Infinity,'280',301,true,{}])assert.deepEqual([R.wadyPomiaru({metry:1000,czas:300,ruch}),R.sekundyTreningu({metry:1000,czas:300,ruch})],[['ruch'],300])
  assert.deepEqual(R.wadyPomiaru({metry:0,czas:0,ruch:0}),[])
  assert.deepEqual(R.wadyPomiaru({metry:R.GRANICE_POMIARU.metry+1,czas:R.GRANICE_POMIARU.sekundy+1}),['dystans','czas'])
})
