import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {SYSTEM} from './genesis/genesis.mjs'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {LABORATORIUM} from './laboratorium.mjs'

const kod=n=>readFileSync(new URL(n,import.meta.url),'utf8')
const segment=od=>[od/1000-Date.UTC(1989,11,31)/1000,2400000,null,700000,null,null,null,null,null]

test('odpowiedź o prawie do zapisu z pliku zawsze zgadza się z tym, czy serwer zapis przyjmie',async t=>{
  const gpx=(x,s,wersja)=>x.st('zapiszGpx',{lapy:[segment(utc('2026-12-22T07:00:00Z'))],wersja,potwierdzam:true},s)
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'},dopusc:false}),{ok}=x.s
  let ania=await x.wejdz('ania')
  assert.deepEqual([await ok('prawoImportu',{},ania),await gpx(x,ania,0)],[{zapis:false},403])
  x.g.dopusc(SYSTEM,{org:'bm',bramka:'import-fit',tryb:'syntetyczny',powod:'próba'})
  ania=await x.wejdz('ania')
  assert.deepEqual([await ok('prawoImportu',{},ania),await gpx(x,ania,0)],[{zapis:true},200])
  assert.deepEqual(await ok('prawoImportu',{},await x.wejdz('piotr','trener')),{zapis:false},'trener niczego nie importuje')
  assert.equal(await x.st('prawoImportu',{cel:'ania'},ania),400)
  x.g.cofnijDopuszczenie(SYSTEM,{org:'bm',bramka:'import-fit',powod:'koniec'})
  ania=await x.wejdz('ania')
  assert.deepEqual([await ok('prawoImportu',{},ania),await gpx(x,ania,1)],[{zapis:false},403])
})

test('dopuszczenie na danych syntetycznych nie pokazuje przycisku tam, gdzie są prawdziwe osoby',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',trybFit:'rzeczywisty'}})
  assert.deepEqual(await x.s.ok('prawoImportu',{},await x.wejdz('ania')),{zapis:false})
})

test('Czesław Next i World mają oznaczenie laboratorium wszędzie, gdzie można je otworzyć, a ich kod zostaje',()=>{
  assert.deepEqual(Object.keys(LABORATORIUM),['Czesław Next','World'])
  // Jedyną drogą do tych modułów jest sekcja Laboratorium.
  for(const plik of ['panel.mjs','widok.mjs'])for(const linia of kod(plik).split('\n').filter(l=>/'(Czesław Next|World)'/.test(l)&&!l.includes("nazwa==='World'")))
    assert.match(linia,/laboratorium\(/,plik+': '+linia)
  assert.match(kod('panel.mjs'),/LABORATORIUM\?\.\[nazwa\]/)
})
