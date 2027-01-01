import test from 'node:test'
import assert from 'node:assert/strict'
import {zestaw} from './zestaw-probny.mjs'
import {swiat} from '../convergence/swiat-fit.mjs'
import {bezPomiarow,czytajFit} from '../lapy.mjs'
test('zestaw próbny: telefon i zegarek z jednego biegu dają pytanie, wieczorny bieg wchodzi osobno, a data zawsze już minęła',async t=>{
  for(const d of ['2026-12-31T23:30:00Z','2027-01-01T00:10:00Z','2027-07-01T07:59:00Z']){const {start}=zestaw(Date.parse(d));assert.ok(start+12*3600000<Date.parse(d)&&start>Date.parse(d)-2*86400000,d)}
  const x=await swiat(t,{fit:true,srodowisko:{beta:'Zamknięta Beta',telefonBiegu:{}}}),{ok}=x.s,s=await x.wejdz('ania'),{pliki}=zestaw(Date.parse('2026-12-23T17:00:00Z'))
  const tel=n=>ok('telefonBiegu',{typ:'plik',tekst:pliki[n]},s),metry=async()=>(await ok('porownaj',{},s)).wpisy.map(w=>w.metry)
  assert.equal((await tel('1-rano-telefon.json')).stan,'zapisany')
  const lapy=bezPomiarow(czytajFit(pliki['2-rano-zegarek.fit'])),q=async o=>x.s.post('zapiszGpx',{lapy,wersja:(await ok('porownaj',{},s)).wersja,zrodlo:'fit',potwierdzam:true,...o},s)
  const pyta=await q({});assert.equal(pyta.s,409);assert.deepEqual(await metry(),[11940])
  assert.equal((await q({zamiast:true})).s,200);assert.deepEqual(await metry(),[12000])
  assert.equal((await tel('3-wieczor-telefon.json')).stan,'zapisany');assert.deepEqual((await metry()).sort((a,b)=>a-b),[5000,12000])
})
