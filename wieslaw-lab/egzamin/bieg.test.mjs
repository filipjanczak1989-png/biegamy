// Egzamin 5: trzygodzinny bieg bez sieci. SYMULACJA strumienia zdarzeń, nie nagranie z telefonu.
import test from 'node:test'
import assert from 'node:assert/strict'
import {pomiarBiegu} from './pomiary.mjs'

const b=await pomiarBiegu()
test('trzy godziny biegu: zero wywołań modelu i zero kosztu, mimo podpiętego adaptera',()=>{
  assert.equal(b.godziny,3);assert.equal(b.wywolanModelu,0);assert.equal(b.usd,0);assert.equal(b.licznik.model,0)
})
test('komunikaty: dużo różnych tekstów, żaden nie wraca w ciągu 20 minut',()=>{assert.ok(b.rozneTeksty>=60,String(b.rozneTeksty));assert.equal(b.powtorkiBlisko,0)})
test('mowa zajmuje małą część biegu, a cisza nie trwa dłużej niż 10 minut',()=>{assert.ok(b.udzialMowy<.1,String(b.udzialMowy));assert.ok(b.najdluzszaCiszaS<=600,String(b.najdluzszaCiszaS))})
test('uwagi o tempie mają odstęp, nie padają bez pewnego GPS ani w pauzie',()=>{assert.equal(b.tempoZaCzesto,0);assert.equal(b.tempoBezGps,0);assert.equal(b.wPauzie,0)})
test('po sygnale zdrowotnym nie ma tempa, motywacji ani finiszu',()=>{assert.equal(b.poSygnaleZdrowia,0);assert.ok(b.cisza['sygnał zdrowotny']>10)})
test('wolniejsze tempo jest informacją, nigdy poleceniem przyspieszenia',()=>assert.equal(b.przyspieszPrzyWolnym,0))
test('wypowiadany tekst nie ma cyfr i mieści się w krótkiej frazie',()=>{assert.equal(b.cyfryWMowie,0);assert.equal(b.zaDlugie,0)})
test('rozmowa w biegu: odpowiedzi lokalne, krótkie, a po objawie tylko bezpieczeństwo',()=>{
  for(const r of b.rozmowa){assert.ok(r.znakow<=140,r.tresc);assert.notEqual(r.zrodlo,'model')}
  const po=b.rozmowa.filter(r=>r.t>=160*60)
  assert.ok(po.length>=3);for(const r of po)assert.equal(r.zrodlo,'bezpieczenstwo')
})
test('inne ziarno, tryb cichy i brak humoru też trzymają zasady',async()=>{
  for(const o of [{ziarno:99,gadatliwosc:3,osobowosc:0},{ziarno:7,gadatliwosc:0,osobowosc:1},{ziarno:3,gadatliwosc:1,osobowosc:2,godziny:1,zdrowieOd:40*60}]){
    const x=await pomiarBiegu(o)
    assert.equal(x.wywolanModelu,0);assert.equal(x.powtorkiBlisko,0);assert.equal(x.tempoBezGps,0);assert.equal(x.poSygnaleZdrowia,0);assert.equal(x.cyfryWMowie,0);assert.equal(x.przyspieszPrzyWolnym,0)
    if(o.gadatliwosc===0){assert.equal(x.kategorie.motywacja,undefined);assert.equal(x.kategorie.kilometry,undefined);assert.ok(x.kategorie.bezpieczenstwo>=1)}
  }
})
