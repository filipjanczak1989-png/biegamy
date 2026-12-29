import {zZegarka} from './kontrakt.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from '../convergence/swiat-zegarka.mjs'
import {opisAktywnosci} from '../convergence/intervals.mjs'

test('powrót po pięciu latach, stare 7,32 km a 7315 m z urządzenia, dwie kolejności importu',async t=>{
  const x=await swiat(t),{s,icu}=x,z=await x.wejdz('ola')
  const utc=Math.floor(Date.now()/86400000-1826)*86400000+10*3600000
  const jutro=utc+86400000
  const q={utc,metry:7320,czas:2475,potwierdzam:true,wersja:(await x.dziennik(z)).wersja}
  await s.ok('zapiszReczny',q,z)
  const id=icu.dodaj('i7',utc,7315,2475)
  icu.dodaj('i7',jutro,7315,2475)
  await x.polacz(z,'i7')
  const m=await x.dziennik(z)
  assert.deepEqual(m.wpisy.map(w=>w.metry).sort(),[7315,7320])
  assert.ok((await x.zeg(z,{typ:'stan'})).czekaja.some(w=>w.id===id&&w.metry===7315))
  assert.equal((await s.post('zapiszReczny',{...q,utc:jutro,wersja:m.wersja},z)).s,409)
  assert.equal((await x.dziennik(z)).wpisy.length,2)
  assert.equal((await s.post('zapiszReczny',{...q,zrodlo:'ocr'},z)).s,400)
  assert.equal((await s.post('zapiszReczny',{...q,odcinkiReczne:[]},z)).s,400)
})
test('adapter zegarka nie odtwarza brakujących pomiarów, nie pobiera linków ani danych zdrowotnych',()=>{
  const a={id:'i12',source:'COROS',type:'Run',start_date:'2021-11-02T07:00:00Z',distance:7315,elapsed_time:2535,moving_time:2475,timezone:'Europe/Warsaw'}
  const w=opisAktywnosci(a)
  assert.deepEqual(zZegarka(w).bledy,[])
  assert.equal(zZegarka(w).dane.metry,7315)
  assert.deepEqual([w.metry,w.czas,w.ruch],[7315,2535,2475])
  assert.deepEqual(w,opisAktywnosci({...a,average_heartrate:130,max_heartrate:170,calories:555,average_cadence:180,average_watts:250,total_elevation_gain:88}))
  assert.equal(opisAktywnosci({...a,moving_time:undefined}).ruch,null)
})
