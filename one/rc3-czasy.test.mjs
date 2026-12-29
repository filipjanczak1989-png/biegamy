import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from './convergence/swiat-fit.mjs'
import {podziel} from './rozszerzony-trening.mjs'
import {tempoBiegu} from './rodzaje.mjs'
import {podglad} from './skan/kontrakt.mjs'

const bieg={utc:Date.parse('2026-03-01T10:00Z'),metry:10000,czas:3300,ruch:3000}
test('RC3-02 • dwa czasy, brak pomiaru, zero i granice',()=>{
  assert.deepEqual(podziel(bieg).wpis,bieg)
  assert.equal(podziel({...bieg,ruch:0}).wpis.ruch,0)
  assert.ok(!Object.hasOwn(podziel({...bieg,ruch:null}).wpis,'ruch'))
  for(const ruch of [-1,3301,1.1,'3000',NaN])assert.throws(()=>podziel({...bieg,ruch}))
  const p=podglad('ocr',{km:10,czas:3300,ruch:3000})
  assert.equal(p.wyliczone.tempoCalkowite,330)
  assert.equal(p.wyliczone.tempoRuchu,300)
})
test('RC3-02 • 10 km 55/50, konflikt, idempotencja, restart',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),s=x.s,z=await x.wejdz('ania')
  const q={...podziel(bieg).wpis,wersja:(await s.ok('porownaj',{},z)).wersja,potwierdzam:true}
  for(const ruch of [-1,3301,'3000',1.25])assert.equal(await x.st('zapiszReczny',{...q,ruch},z),400)
  const {id}=await s.ok('zapiszReczny',q,z)
  assert.equal((await s.ok('zapiszReczny',q,z)).id,id)
  assert.equal(await x.st('zapiszReczny',{...q,ruch:3100},z),409)
  await x.restart()
  const {wpisy}=await s.ok('treningi',{},await x.wejdz('ania'))
  assert.deepEqual(wpisy.map(w=>[w.id,w.metry,w.czas,w.ruch,tempoBiegu(w)]),[[id,10000,3300,3000,300]])
})
test('X01 • odnośnik, którego One nie zapisze, jest wymieniony, a nie gubiony po cichu',()=>{
  assert.deepEqual(podziel({...bieg,link:'https://www.strava.com/activities/1'}).link,{adres:'https://www.strava.com/activities/1'})
  for(const link of ['https://www.strava.com/activities/1?utm=x','https://a.pl/b#c','http://a.pl/b','javascript:alert(1)']){
    const w=podziel({...bieg,link})
    assert.equal(w.link,undefined,link)
    assert.deepEqual(w.niezapisane.map(x=>x.pole),['link'],link)
  }
})
