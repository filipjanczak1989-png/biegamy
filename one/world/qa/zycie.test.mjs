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

import {regulatorObrazu} from '../zycie.mjs'
import {program,prowadz} from '../atlas.mjs'
import {rozpisz} from '../../odcinki.mjs'
import {naped} from '../gra.mjs'

test('Intel UHD 605 • dwa złe okna, blokada, opóźniona poprawa, odrzucenie przerwy',()=>{
  const a=regulatorObrazu()
  a.reset('UHD605')
  const okna=(n,ms)=>{for(let i=0;i<n*Math.ceil(1100/ms);i++)a.probka(ms)}
  okna(1,60)
  assert.equal(a.probka(501),0)
  okna(1,60)
  assert.equal(a.poziom(),1)
  okna(3,60)
  okna(9,25)
  assert.equal(a.poziom(),1)
  okna(1,25)
  assert.equal(a.poziom(),0)
  okna(7,80)
  assert.equal(a.poziom(),0)
  okna(20,80)
  assert.equal(a.poziom(),3)
})
test('One • czas, dystans, powtórzenie po postoju, progresja, symulator i powrót',()=>{
  const lista=[
    {rodzaj:'Rozgrzewka',sekundy:60},
    {rodzaj:'Interwał',metry:100,powtorzenia:2,postojSek:10,tempo:300,tempoDo:320,strefa:4},
    {rodzaj:'Progresja',metry:100,tempo:290},
    {rodzaj:'Schłodzenie',sekundy:60}
  ].map(x=>({powtorzenia:1,przerwa:0,tempo:null,...x}))
  const p=rozpisz(lista)
  assert.equal(p.metry,300)
  assert.equal(p.sekundy,130)
  let f=prowadz(lista)
  assert.match(f(0,0).dalej,/Interwał/)
  assert.match(f(120,60,3,null,3).cel,/5:00–5:20.*Z4 · Z3/)
  assert.equal(f(220,90).nazwa,'Postój')
  f=prowadz(lista,f.stan())
  assert.equal(f(220,100).nr,3)
  assert.equal(f(320,130).nazwa,'Progresja')
  assert.equal(f(420,159).nazwa,'Schłodzenie')
  assert.equal(f(540,219).nr,6)
  assert.match(f.raport(),/6 \/ 6/)
  assert.match(prowadz(program('moc'))(110,25,6,naped('rower',85).wat).cel,/150 W · 152 W/)
})
test('Symulacja przyspieszona • 40 km, 50 sektorów, stan pilota przez wszystkie bramy',()=>{
  const droga=Array.from({length:50},(_,i)=>i%6)
  assert.ok(trasa(droga))
  const cele=[{rodzaj:'Bieg',metry:1000,powtorzenia:40}]
  let suma=0,kursor,czas=0
  for(const id of droga){
    assert.ok(szlaki[id])
    const g=gra('rower'),f=prowadz(cele,kursor)
    g.akcja('start')
    for(let i=0;i<1001&&g.s.m<800;i++){
      g.krok(.1,8)
      f(suma+g.s.m,czas+g.s.t,8)
    }
    assert.equal(g.s.m,800)
    suma+=g.s.m
    czas+=g.s.t
    kursor=f.stan()
  }
  assert.equal(kursor.nr,40)
  assert.equal(suma,40000)
  assert.ok(Math.abs(czas-5000)<.001)
})
