import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {gospodarz,miejsca} from '../zycie.mjs'
import {trasa} from '../atlas.mjs'
import {szlaki} from '../trasy.mjs'
import {gra} from '../gra.mjs'

test('Alive 1A • ten sam zegar, cofnięcie zgody na widoczność, żadnych danych sesji w paczce',()=>{
  const scena=new T.Scene(),opcje={trener:'Przy trasie',stan:'powitanie',usta:2}
  const a=gospodarz(T,scena,(m,x)=>new T.Vector3(x,0,-m),()=>0,opcje)
  const obiekt=new T.Group(),zdarzenia=[]
  let sek=0,koniec=0
  assert.ok(a.podlacz((lib,g)=>{
    assert.equal(lib,T)
    assert.equal(g,obiekt)
    return {obiekt,stan(...v){zdarzenia.push(v)},usta(n){assert.equal(n,2)},krok(dt){sek+=dt},zwolnij(){koniec++}}
  },obiekt))
  const s=Object.freeze({m:1,x:0,stan:'gra',imie:'próba',plan:'dane testowe'})
  a.krok(s,.3,'Potato')
  assert.equal(obiekt.visible,false)
  a.krok(s,0,'Low')
  assert.equal(obiekt.visible,true)
  a.krok(s,.1,'Low')
  a.krok({...s,stan:'pauza'},.2,'Low')
  opcje.stabilna=true
  a.krok(s,.2,'High')
  opcje.cisza=true
  a.krok(s,.2,'High')
  assert.equal(obiekt.visible,false)
  assert.equal(sek,.1)
  assert.deepEqual(zdarzenia,[['powitanie',{sila:.7}]])
  a.zwolnij()
  a.zwolnij()
  assert.equal(koniec,1)
  assert.equal(scena.children.length,0)
})
test('Alive 1A • awaria modelu nie przerywa treningu',()=>{
  const scena=new T.Scene(),a=gospodarz(T,scena,()=>new T.Vector3(),()=>0,{})
  assert.equal(a.podlacz(()=>{throw Error()}),false)
  assert.equal(a.podlacz(()=>({})),false)
  a.podlacz(()=>({obiekt:new T.Group(),stan(){},usta(){},krok(){throw Error()},zwolnij(){}}))
  a.krok({stan:'gra',m:0},.2,'High')
  assert.equal(scena.children.length,0)
})
test('Atlas • każdy punkt należy do istniejącej trasy, gotowe wyprawy używają legalnych krawędzi',()=>{
  assert.deepEqual(Object.keys(miejsca),szlaki.map(s=>s.id))
  for(const d of ['123','654','234561'])assert.ok(trasa([...d].map(x=>Number(x)-1)))
})
test('Symulator • 500 ms dozwolone, 501 ms zatrzymuje przed zmianą dystansu',()=>{
  const g=gra('trening')
  g.akcja('start')
  g.krok(.5,4)
  assert.equal(g.s.m,2)
  g.krok(.501,4)
  assert.equal(g.s.m,2)
  assert.equal(g.s.stan,'pauza')
})
