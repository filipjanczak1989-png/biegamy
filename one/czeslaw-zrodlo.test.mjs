// J17-04: liczba z hipotezy nie może zamienić się w ostatni bieg. BEFORE 1.4.6: „Gdybym szła 4,5 km/h, ile to minut na kilometr?” dostawało tempo z dziennika.
import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,utc} from './convergence/swiat-fit.mjs'

test('pytanie bez własnego biegu nie dostaje liczb z dziennika, a pytanie o ostatni bieg dalej je dostaje',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{ok}=x.s,s=await x.wejdz('ania')
  await ok('zapiszReczny',{utc:utc('2026-12-20T07:00:00Z'),metry:9700,czas:3492,wersja:0,potwierdzam:true},s)
  const pytaj=async tekst=>{await ok('czeslawZapomnij',{potwierdzam:true},s);return (await ok('czeslaw',{miejsce:'ogolne',tekst},s)).tresc}
  const zDziennika=/6:00\/km|10 km\/h|3492|9,7/
  for(const z of ['Gdybym szła 4,5 km/h, ile to minut na kilometr?','Ile to będzie w km/h?','Załóżmy, że ktoś biegnie, ile to km/h?','Czy szybciej niż 5:30 to dobrze?'])assert.doesNotMatch(await pytaj(z),zDziennika,z)
  for(const z of ['Ile to km/h w moim ostatnim biegu?','Czy ostatni bieg był szybciej niż 6:30?','Ile sekund na kilometr wyszło mi w ostatnim biegu?'])assert.match(await pytaj(z),zDziennika,z)
  // Dopowiedzenie do rozmowy o konkretnym biegu nadal o nim mówi.
  await ok('czeslawZapomnij',{potwierdzam:true},s)
  await ok('czeslaw',{miejsce:'ogolne',tekst:'Jak mi poszedł ostatni bieg?'},s)
  assert.match((await ok('czeslaw',{miejsce:'ogolne',tekst:'A ile to km/h?'},s)).tresc,/10 km\/h/)
})
