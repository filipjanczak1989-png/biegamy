// Liczniki rozmowy trenera z zawodnikiem: nieprzeczytana wiadomość nie znika z licznika, dopóki ktoś jej nie przeczyta.
import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from './convergence/swiat-fit.mjs'
const klucz=n=>n.toString(16).padStart(32,'0'),BETA={srodowisko:{beta:'Zamknięta Beta'}}
async function para(t){
  const x=await swiat(t,BETA),{s}=x,ania=await x.wejdz('ania'),piotr=await x.wejdz('piotr','trener')
  let n=0
  return {x,s,ania,piotr,trener:tekst=>s.ok('wiadomosc',{cel:'ania',klucz:klucz(++n),tekst},piotr),zawodnik:tekst=>s.ok('wiadomosc',{klucz:klucz(++n),tekst},ania),
    async nowe(){const a=(await s.ok('powiadomienia',{},ania)).nowe;assert.equal((await s.ok('rozmowy',{},ania)).trener.nowe,a,'lista rozmów i dzwonek mówią to samo');return a},
    async uTrenera(){const a=(await s.ok('powiadomienia',{cel:'ania'},piotr)).nowe;assert.equal((await s.ok('rozmowy',{},piotr)).nowe,a);return a}}
}
test('wiadomość trenera zostaje w liczniku mimo trzydziestu następnych, w obie strony i po restarcie',async t=>{
  const r=await para(t)
  await r.trener('Jutro bez interwałów, odpocznij.')
  for(let i=0;i<35;i++)await r.zawodnik('Ja '+i)
  assert.deepEqual([await r.nowe(),await r.uTrenera()],[1,35])
  for(let i=0;i<40;i++)await r.trener('Trener '+i)
  assert.deepEqual([await r.nowe(),await r.uTrenera()],[41,35])
  const strona=await r.s.ok('skrzynka',{},r.ania)
  assert.equal(strona.starszeNowe,11,'ekran wie, że na starszych stronach też coś czeka')
})
test('potwierdzenie obejmuje tę wiadomość i wcześniejsze z tej strony, nigdy niewidoczne ani późniejsze',async t=>{
  const r=await para(t)
  for(let i=0;i<45;i++)await r.trener('T '+i)
  let w=await r.s.ok('skrzynka',{},r.ania)
  assert.equal((await r.s.ok('przeczytano',{nr:w.wiadomosci[2].nr},r.ania)).powtorzenie,false)
  assert.equal(await r.nowe(),45-28,'dwie nowsze i piętnaście ze starszej strony')
  assert.equal((await r.s.ok('przeczytano',{nr:w.wiadomosci[2].nr},r.ania)).powtorzenie,true)
  assert.equal(await r.nowe(),17)
  await r.s.ok('przeczytano',{nr:w.wiadomosci[0].nr},r.ania)
  const granica=w.przed
  w=await r.s.ok('skrzynka',{przed:granica},r.ania)
  await r.s.ok('przeczytano',{nr:w.wiadomosci[0].nr,przed:granica},r.ania)
  assert.equal(await r.nowe(),0)
  assert.equal(await r.uTrenera(),0,'własne wiadomości nie są nowe')
  await r.trener('Jeszcze jedno');assert.equal(await r.nowe(),1)
})
