import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {poLudzku,doPrzeczytania,bezSkrotow} from './odpowiedz.mjs'
import {wymowa} from './wymowa.mjs'

const NAZWY=/Fakty|Rekomendacja|Granice interpretacji|Czego brakuje:|Hipoteza|Uwaga:/
const c=(rodzaj,tekst)=>({rodzaj,tekst})
test('bez nazw części, a żadne zdanie nie ginie',()=>{
  const czesci=[c('fakt','Pierwszy.'),c('fakt','Drugi.'),c('fakt','Trzeci.'),c('fakt','Czwarty.'),c('hipoteza','Może zmęczenie.'),c('rekomendacja','Jutro lekko.'),c('uwaga','Mało danych.'),c('uwaga','Ból to sprawa dla lekarza.')]
  const x=poLudzku({czesci})
  assert.deepEqual(x.glowne.map(p=>p.tekst),['Pierwszy.','Drugi.','Trzeci.','Może zmęczenie.','Jutro lekko.','Ból to sprawa dla lekarza.'])
  assert.deepEqual(x.szczegoly.map(p=>p.tekst),['Czwarty.','Mało danych.'])
  assert.equal(doPrzeczytania({czesci}),'Pierwszy. Drugi. Trzeci. Możliwe wyjaśnienie. Może zmęczenie. Jutro lekko. Ból to sprawa dla lekarza.')
  assert.equal(doPrzeczytania({tresc:'Zwykłe zdanie.'}),'Zwykłe zdanie.')
  assert.equal(poLudzku({czesci:[]}),null)
})
test('zdrowie, pilna sprawa i propozycja zmiany zostają na wierzchu w całości',()=>{
  const czesci=[...Array.from({length:6},(_,i)=>c('fakt','Fakt '+i+'.')),c('uwaga','Zastrzeżenie.'),c('granica','Granica.')]
  for(const q of [{zdrowie:true},{pilne:true},{propozycja:{id:'x'}}])assert.deepEqual([poLudzku({czesci,...q}).glowne.length,poLudzku({czesci,...q}).szczegoly.length],[8,0])
  // Gdy jedyną treścią jest to, czego brakuje, ona jest odpowiedzią.
  assert.equal(poLudzku({czesci:[c('brak','Nie mam jeszcze biegów.'),c('rekomendacja','Dopisz pierwszy.')]}).glowne[0].tekst,'Nie mam jeszcze biegów.')
})
test('prawdziwe odpowiedzi serwera: ani ekran, ani głos nie mówi nazwami części, a liczby się zgadzają',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),z=await x.wejdz('ania')
  let wersja=0
  for(const [d,m] of [['2026-11-20',9000],['2026-12-01',8000],['2026-12-03',10000],['2026-12-08',9000],['2026-12-12',14000],['2026-12-20',16000],['2026-12-22',8000]])await x.s.ok('zapiszReczny',{utc:utc(d+'T07:00:00Z'),metry:m,czas:Math.round(m*.33),wersja:wersja++,potwierdzam:true},z)
  let zCzesciami=0
  for(const tekst of ['Dlaczego ostatni bieg był wolniejszy?','Jak wygląda moja forma?','Czy robię postępy?','Co powinienem poprawić?','Jak spałem?','Porównaj ten miesiąc z poprzednim','Boli mnie kolano','Dodaj bieg 6 km jutro','Czy jestem gotowy na start?']){
    const w=await x.s.ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one'},z),glos=doPrzeczytania(w),u=poLudzku(w)
    assert.doesNotMatch(glos,NAZWY,tekst);assert.doesNotMatch(wymowa(glos),/\d/,tekst+' → '+wymowa(glos))
    if(!u)continue
    zCzesciami++
    assert.deepEqual([...u.glowne,...u.szczegoly].map(p=>p.tekst).sort(),w.czesci.map(p=>p.tekst).sort(),tekst)
    if(w.zdrowie||w.propozycja)assert.equal(u.szczegoly.length,0,tekst)
  }
  assert.ok(zCzesciami>=5,String(zCzesciami))
})
test('zawodnik nie dostaje skrótów z wykresu, a pytanie o skrót dostaje jego nazwę',()=>{
  assert.equal(bezSkrotow('Forma dziś: CTL 58,3, ATL 60,2, TSB -1,9. Tydzień temu: CTL 57,6, TSB -5,6.'),'Forma dziś: 58,3, zmęczenie 60,2, świeżość -1,9. Tydzień temu: forma 57,6, świeżość -5,6.')
  assert.equal(bezSkrotow('TSB jest ujemne (-1,9): jesteś w trakcie obciążenia.'),'Świeżość jest na minusie (-1,9): jesteś w trakcie obciążenia.')
  assert.equal(bezSkrotow('Dziś forma (CTL) 52, zmęczenie (ATL) 58, świeżość (TSB) -6.'),'Dziś forma 52, zmęczenie 58, świeżość -6.')
  const opis='TSB, czyli świeżość, to forma minus zmęczenie.'
  assert.equal(bezSkrotow(opis),opis)
  assert.equal(doPrzeczytania({tresc:'Forma dziś: CTL 52.'},{trener:true}),'Forma dziś: CTL 52.')
})
