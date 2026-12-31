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

test('metry na prośbę o metry, a „czy zmiana jest zapisana?” odpowiada stan w bazie (J17-05)',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{ok}=x.s
  await ok('zlecBieg',{cel:'ania',id:null,data:'2026-12-23',typ:'Interwały',metry:8000,wersja:0},await x.wejdz('piotr','trener'))
  const s=await x.wejdz('ania'),mow=async tekst=>ok('czeslaw',{miejsce:'ogolne',tekst},s)
  await ok('zapiszReczny',{utc:utc('2026-12-20T07:00:00Z'),metry:11277,czas:3992,wersja:0,potwierdzam:true},s)
  for(const z of ['Ile dokładnie metrów miał mój ostatni bieg?','Podaj ostatni bieg w metrach','Jaki dystans miał ostatni bieg, co do metra?'])assert.match((await mow(z)).tresc,/11.277 m\b/,z)
  assert.match((await mow('Czy zmiana została potwierdzona?')).tresc,/^Nie mam żadnej zmiany/)
  const p=(await mow('Przesuń trening na jutro')).propozycja
  for(const z of ['Czy ta zmiana jest już zapisana?','Potwierdzasz zmianę?','Czy to się już zmieniło w planie?'])assert.match((await mow(z)).tresc,/^Jeszcze nie\..*„Zatwierdź”/,z)
  assert.equal((await ok('tydzienPlanu',{},s)).jednostki.find(j=>j.metry===8000).data,'2026-12-23','pytanie niczego nie zatwierdza')
  await ok('czeslawZatwierdz',{id:p.id},s)
  assert.match((await mow('Czy zmiana została potwierdzona?')).tresc,/^Tak, zapisana/)
})
