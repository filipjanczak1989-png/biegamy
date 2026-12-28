import test from 'node:test'
import assert from 'node:assert/strict'
import {cisza} from './finalizacja.mjs'

test('Pojedynczy impuls bez fragmentu nie kończy próby, koniec tylko raz',()=>{
  const f=cisza()
  for(let i=0;i<30;i++)assert.equal(f(i*100,0),false)
  f(3000,0.2)
  for(let i=31;i<52;i++)assert.equal(f(i*100,0),false)
  f(5200,'fragment')
  for(let i=53;i<71;i++)assert.equal(f(i*100,0),false)
  assert.equal(f(7100,0),true)
  assert.equal(f(7200,0),false)
})
test('Powrót mowy, fragment, brak pomiaru, przerwa zegara i Stop przerywają odliczanie',()=>{
 for(const z of [0.2,'fragment',null,'koniec',NaN,'zegar']){
  const f=cisza()
  f(0,0.05);f(1,'fragment')
  for(let i=1;i<=17;i++)assert.equal(f(i*100,0),false)
  if(z!=='zegar')assert.equal(f(1800,z),false)
  assert.equal(f(2100,0),false)
  if(z==='koniec')for(let i=22;i<54;i++)assert.equal(f(i*100,0),false)
 }
})
test('Kilka próbek sygnału bez wyników pozwala tylko poprosić silnik o finał',()=>{
 const f=cisza()
 for(let i=0;i<38;i++)assert.equal(f(i*100,i<3?0.04:0),false)
 assert.equal(f(3800,0),true)
})
