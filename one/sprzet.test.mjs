// Przebieg sprzętu, który stoi w miejscu. BEFORE 1.4.6 (Astra I, equipment7): 4257 m ze stadionu na bieżni i 40 km z ulicy na trenażerze.
import test from 'node:test'
import assert from 'node:assert/strict'
import {przypisane,sprzetZPrzebiegiem} from './sprzet.mjs'

const s=(id,rodzaj)=>({id,rodzaj,od:'2026-12-01',archiwum:null,domyslny:['*'],poczatek:0,korekta:0,limit:null})
const S=[s('but','Buty'),s('biez','Bieżnia'),s('row','Rower'),s('tren','Trenażer')],bieg={dostawca:'reczny',id:'1',dzien:'2026-12-21',grupa:'bieg',metry:4257},rower={...bieg,id:'2',grupa:'rower',metry:40000}
const ids=(w,sz)=>przypisane(S,w,sz).lista.map(x=>x.id)
test('stadion nie dopisuje się do bieżni, ulica do trenażera, a opis z hali i bieżni nadal tak',()=>{
  assert.deepEqual([ids(bieg,{teren:'Stadion'}),ids(rower,{teren:'Ulica'})],[['but'],['row']])
  assert.deepEqual([ids(bieg,{teren:'Bieżnia mechaniczna'}),ids(rower,{teren:'Hala'})],[['but','biez'],['row','tren']])
  assert.deepEqual([ids(bieg),ids(bieg,{nawierzchnia:'Asfalt'})],[['but','biez'],['but','biez']],'bez opisu miejsca zostaje ustawienie osoby')
  assert.deepEqual(ids(bieg,{teren:'Stadion',sprzet:['biez']}),['biez'],'ręczne wskazanie wygrywa')
  const m=Object.fromEntries(sprzetZPrzebiegiem(S,[bieg,rower],new Map([['reczny/1',{teren:'Stadion'}],['reczny/2',{teren:'Ulica'}]])).map(x=>[x.id,x.razem]))
  assert.deepEqual(m,{but:4257,biez:0,row:40000,tren:0})
})
