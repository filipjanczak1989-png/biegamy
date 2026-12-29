import test from 'node:test'
import assert from 'node:assert/strict'
import {czytajPrzebieg,przebieg,miary} from '../przebieg.mjs'
import {swiatPrzebiegu,doFit,doGpx,doTcx} from '../swiat-przebieg.mjs'
import {pomiarPliku} from './pomiar-pliku.mjs'
import {sygnalyOcr} from './sport.mjs'
import {zPrzebiegu} from './kontrakt.mjs'
const opis={zakres:'test',idSesji:'s',id:'1',dzien:'2026-10-03'}
for(const metry of [21096,21097,21097.5,21098]){
 test('Półmaraton '+metry+' m, setne przed projekcją do dziennika',()=>{
  const t=5712.47,s=swiatPrzebiegu([{s:5712,v:metry/t}],{szum:0})
  Object.assign(s.probki.at(-1),{t,d:metry})
  s.lapy.at(-1).do=t
  for(const fn of [doFit,doGpx,doTcx]){
    const plik=czytajPrzebieg(fn(s)),p=przebieg(plik),m=miary(p)
    const w=pomiarPliku(plik,0,opis)
    assert.equal(w.calkowiteCs,571247)
    assert.equal(w.potwierdzono,false)
    assert.equal(w.oficjalneCs,undefined)
    assert.equal(w.nominalneMm,undefined)
    if(fn===doGpx){
      assert.equal(w.metoda,'gps')
      assert.equal(w.zmierzoneMm,Math.round(m.metry)*1000)
    }else assert.equal(w.zmierzoneMm,metry*1000)
    const stary=zPrzebiegu(p,m).dane
    console.log(p.format,metry,w.zmierzoneMm,w.calkowiteCs,stary.metry,stary.czas)
  }
 })
}
test('OCR rozdziela dystans nominalny i zmierzony oraz setne od 00 do 99',()=>{
 for(let i=0;i<100;i++){
   const cc=String(i).padStart(2,'0')
   const w=sygnalyOcr(['Dystans nominalny 21,0975 km\nDystans 21098 m\nCzas oficjalny 1:35:12,'+cc])
   assert.deepEqual(w.fakty,{nominalneMm:21097500,zmierzoneMm:21098000,oficjalneCs:571200+i})
 }
})
