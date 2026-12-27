import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {zlecenie} from './convergence/fit-probny.mjs'

test('Product First • konkretna aktywność wymaga zgodności z własnym dziennikiem, bez zapisu rozmowy o profilu',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),s=x.s
  const a=await x.wejdz('ania'),tr=await x.wejdz('piotr','trener')
  const pytaj=(tekst,kto=a)=>s.ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true},kto)
  await s.ok('zapiszReczny',{utc:utc('2026-12-22T07:00:00Z'),metry:4000,czas:1200,wersja:0,potwierdzam:true},a)
  const tekst='Podsumuj bieg z 2026-12-22 (4000 m, 1200 s).'
  assert.match((await pytaj(tekst)).tresc,/4 km.*20:00/)
  assert.doesNotMatch((await pytaj(tekst,tr)).tresc,/20:00/)
  assert.match((await pytaj(tekst.replace('4000','5000'))).tresc,/jednoznacznie/)
  assert.match((await pytaj('Jak mam na imię?')).tresc,/Konto ania/)
  assert.doesNotMatch(JSON.stringify((await s.ok('czeslawStart',{miejsce:'ogolne'},a)).historia),/Konto ania|4000 m|1200 s/)
  await s.ok('zapiszStart',{id:'1'.padStart(32,'0'),wersja:0,nazwa:'Bieg Wiosny',dzien:'2027-03-21',metry:10000,cel:2700},a)
  assert.match((await pytaj('Ile zostało do półmaratonu?')).tresc,/Nie widzę/)
  assert.match((await pytaj('Dlaczego nie odpowiadasz głosem?')).tresc,/tekstem/)
  await s.ok('zlecBieg',zlecenie('ania','2026-12-24'),tr)
  assert.match((await pytaj('Pokaż mi mój plan.')).tresc,/Interwały/)
  assert.match((await pytaj('Przełóż mi jutrzejszy trening.')).tresc,/na jaki dzień/)
  assert.ok((await pytaj('A na piątek?')).propozycja)
  assert.match((await pytaj('Co mam jutro?')).tresc,/Interwały/i)
})

test('Director • zmiana 14,5 → 9,5 km zmienia dopasowanie, Wiesław rozróżnia dzisiejszy plan, wynik i następny termin',async t=>{
  const x=await swiat(t,{teraz:Date.parse('2026-12-27T03:45:00Z'),srodowisko:{beta:'Zamknięta Beta'}})
  const a=await x.wejdz('ania'),tr=await x.wejdz('piotr','trener')
  const czytaj=()=>x.s.ok('tydzienPlanu',{},a)
  const pytaj=async tekst=>(await x.s.ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true},a)).tresc
  const plan=async(data,metry,id=null)=>x.s.ok('zlecBieg',{cel:'ania',data,typ:'Długi bieg',metry,id,wersja:(await czytaj()).wersje.trener},tr)
  await plan('2026-12-27',14500)
  await plan('2027-01-03',16000)
  await x.s.ok('zapiszReczny',{utc:utc('2026-12-27T01:10:00Z'),metry:6200,czas:2040,wersja:0,potwierdzam:true},a)
  const [przed]=(await czytaj()).jednostki
  assert.equal(przed.stan,'zaplanowany')
  assert.match(await pytaj('Kiedy mam długi bieg?'),/14,5 km/)
  await plan(przed.data,9500,przed.id)
  const [po]=(await czytaj()).jednostki
  assert.equal(po.stan,'wykonany')
  assert.equal(po.wykonanie.metry,6200)
  const odp=await pytaj('Kiedy mam długi bieg?')
  assert.match(odp,/Dziś.*9,5 km/)
  assert.match(odp,/6,2 km/)
  assert.match(await pytaj('Kiedy mam następny długi bieg?'),/16 km/)
})
