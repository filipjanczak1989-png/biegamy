// U-01: stała regresja zerowego czasu ruchu. Wzorzec jest niezależny od produktu (wzorzec.mjs), egzamin pyta obliczenia i prawdziwy serwer One.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as W from './wzorzec.mjs'
import {obliczenia,serwer} from './egzamin.mjs'
import {zmierzonyRuch,sekundyTreningu,tempoBiegu} from '../rodzaje.mjs'
import {punkty,profil} from '../forma.mjs'
import {okresy} from '../nauka-okresow.mjs'
import {podsumujImporty} from '../dziennik.mjs'

const opis=l=>l.filter(w=>!w.zgodne).map(w=>w.nr+' '+w.nazwa+' · '+w.miara+': jest '+w.wynik+', ma być '+w.oczekiwane)
const bieg=(dzien,x={})=>({grupa:'bieg',rodzaj:'Spokojny',dzien,metry:10000,czas:3000,ruch:3000,...x})

test('U-01 samokontrola wzorca: sam łapie dawny błąd „zero jako zmierzone zero sekund”',()=>{
  const l=[bieg('2026-12-07'),bieg('2026-12-09'),bieg('2026-12-11',{ruch:0})],dawny=Math.round(l.reduce((n,w)=>n+(w.ruch??w.czas),0)/30000*1000)
  assert.equal(dawny,200,'dawny rachunek dawał 3:20/km')
  assert.equal(W.tempoSpokojne(l).tempo,300)
  assert.notEqual(W.tempoSpokojne(l).tempo,dawny)
  assert.equal(W.macierz().length>=50,true)
})
test('U-01 kontrakt: kiedy czas ruchu jest pomiarem',()=>{
  const w={metry:10000,czas:3300}
  for(const [ruch,ok] of [[3000,true],[3300,true],[1,true],[0,false],[-0,false],[null,false],[undefined,false],[3301,false],[-5,false],[NaN,false],[Infinity,false],['3000',false],['0',false]]){
    assert.equal(zmierzonyRuch({...w,ruch}),ok,String(ruch))
    assert.equal(sekundyTreningu({...w,ruch}),ok?ruch:3300,String(ruch))
  }
  assert.equal(sekundyTreningu({metry:10000,czas:3300}),3300,'bez pola')
  assert.equal(sekundyTreningu({czas:null,ruch:0}),null,'brak obu czasów zostaje brakiem')
  assert.equal(tempoBiegu({...w,ruch:0}),330,'tempo jednego biegu trzyma tę samą zasadę')
})
test('U-01 dyrektorski przypadek: 5:00/km, a nie 3:20/km',()=>{
  const l=[bieg('2026-12-07'),bieg('2026-12-09'),bieg('2026-12-11',{ruch:0})]
  assert.deepEqual(profil(l,'2026-12-23').tempoSpokojne,{biegow:3,tempo:300,podstawa:'calosc'})
  const t=okresy({wpisy:l,dzis:'2026-12-23',skala:'tydzien',ile:3})[0]
  assert.deepEqual([t.bieg.czas,t.tempoSpokojne,t.obciazenie.punkty,t.obciazenie.bezPunktow],[9000,{biegow:3,tempo:300,podstawa:'calosc'},225,0])
  assert.deepEqual(l.map(punkty),[75,75,75])
})
test('U-01 dystans nie wchodzi do tempa bez swojego czasu',()=>{
  // Podsumowanie dziennika: jeden bieg bez pomiaru ruchu zatrzymuje tempo w ruchu, zamiast je przyspieszać.
  const d=[bieg('2026-12-07'),bieg('2026-12-09',{ruch:0})]
  assert.deepEqual([podsumujImporty(d).ruch,podsumujImporty(d).tempo,podsumujImporty(d).kmh],[null,null,null])
  assert.equal(podsumujImporty([bieg('2026-12-07',{czas:3300}),bieg('2026-12-09',{czas:3300})]).tempo,300)
  // Bieg z dystansem, ale bez żadnego czasu, nie liczy się do tempa spokojnego ani licznikiem, ani mianownikiem.
  const l=[bieg('2026-12-07'),bieg('2026-12-08'),bieg('2026-12-09'),bieg('2026-12-11',{czas:0,ruch:0})]
  assert.deepEqual(profil(l,'2026-12-23').tempoSpokojne,{biegow:3,tempo:300,podstawa:'ruch'})
})
test('U-01 macierz obliczeń i źródeł',()=>{
  const l=obliczenia()
  assert.equal(new Set(l.map(w=>w.nr)).size>=85,true)
  assert.deepEqual(opis(l),[])
})
test('U-01 egzamin na serwerze One: zapis, korekta, usunięcie, duplikat, restart, dwa konta, trener, Wiesław',async t=>{
  const l=await serwer(t)
  assert.equal(new Set(l.map(w=>w.nr)).size,16)
  assert.deepEqual(opis(l),[])
})
