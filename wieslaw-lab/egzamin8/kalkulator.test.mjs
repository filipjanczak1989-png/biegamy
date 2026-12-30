// Brzmienie wyników kalkulatora Cloud II. Wyniki poniżej to ręczne kopie kształtu z kontraktu, bez uruchamiania kalkulatora.
import test from 'node:test'
import assert from 'node:assert/strict'
import {wypowiedzKalkulatora,sprawdzZdanieModelu,KONTRAKT_KALKULATORA as K} from '../inteligencja/kalkulator.mjs'
const L=(nazwa,zapis,niepewnosc={stan:'brak'})=>({nazwa,wartosc:zapis==null?null:1,jednostka:'s',zapis,zrodlo:'pytanie',podstawa:null,niepewnosc})
const W=(stan,liczby,reszta={})=>({kontrakt:K,funkcja:'tempo',stan,wejscie:{},liczby,zalozenia:[],uwagi:[],pytanie:null,zrodloObliczen:'one-rachunek',...reszta})
test('policzone: zdanie z zapisów, bez wartości surowych',()=>{
  const w=wypowiedzKalkulatora(W('policzone',[L('tempo','4:40/km'),L('prędkość','12,9 km/h',{stan:'zaokrąglenie',opis:'x'})]))
  assert.equal(w.tresc,'Tempo: 4:40/km. Prędkość: 12,9 km/h.');assert.deepEqual(w.zapisy,['4:40/km','12,9 km/h']);assert.equal(w.zrodlo,'one-rachunek')
})
test('dopytaj, sprzeczne, odmowa i brak danych nie niosą liczby jako wyniku',()=>{
  const d=wypowiedzKalkulatora(W('dopytaj',[],{pytanie:{co:'czas',opis:'czas: „46:75” ma minuty albo sekundy powyżej 59'}}))
  assert.match(d.tresc,/^Muszę dopytać: czas/);assert.equal(d.policzone,false);assert.deepEqual(d.zapisy,[])
  const s=wypowiedzKalkulatora(W('sprzeczne',[L('tempo całkowite','5:00/km')],{pytanie:{co:'sprzeczne pomiary',opis:'czas w ruchu jest dłuższy od czasu całkowitego'}}))
  assert.match(s.tresc,/nie pasują/);assert.doesNotMatch(s.tresc,/5:00/)
  const o=wypowiedzKalkulatora(W('odmowa',[L('prognoza: maraton',null,{stan:'brak liczby',opis:'wynik jest z dystansu ponad 2,2 razy innego'})]))
  assert.match(o.tresc,/nie podam, bo wynik jest z dystansu/)
  assert.match(wypowiedzKalkulatora(W('brak danych',[])).tresc,/Nie mam danych/)
})
test('przedział mówi się przedziałem, częściowe dane są nazwane, założenia ujawnione',()=>{
  const p=wypowiedzKalkulatora(W('policzone',[L('prognoza: 10 km','46:10',{stan:'przedział',od:2740,do:2800,zapis:'45:40 – 46:40',opis:'x'})],{zalozenia:['prognoza jest przedziałem, a nie obietnicą']}))
  assert.match(p.tresc,/45:40 – 46:40/);assert.doesNotMatch(p.tresc,/46:10/);assert.match(p.tresc,/Założenia: prognoza jest przedziałem/)
  assert.match(wypowiedzKalkulatora(W('policzone',[L('dystans w tygodniu','42 km',{stan:'częściowe dane',opis:'x'})])).tresc,/z części biegów/)
  const c=wypowiedzKalkulatora(W('czesciowe',[L('dystans odcinków','3 km'),L('czas odcinków',null,{stan:'brak liczby',opis:'odcinki zadane w metrach bez tempa'})]))
  assert.match(c.tresc,/3 km/);assert.match(c.tresc,/Czas odcinków: nie podam/)
})
test('obcy kontrakt, zepsuty wynik i nieznany stan nie dają liczby',()=>{
  assert.equal(wypowiedzKalkulatora({kontrakt:'inny',liczby:[]}),null);assert.equal(wypowiedzKalkulatora(null),null)
  assert.doesNotMatch(wypowiedzKalkulatora(W('błąd wywołania',[L('tempo','4:40/km')])).tresc,/\d/)
  assert.doesNotMatch(wypowiedzKalkulatora(W('policzone',[{nazwa:'tempo',zapis:{x:1},niepewnosc:{stan:'brak'}}])).tresc,/\d/)
})
test('zdanie modelu: tylko liczby z zapisów, a przy braku wyniku żadnych',()=>{
  const w=W('policzone',[L('tempo','4:40/km'),L('prędkość','12,9 km/h')])
  assert.equal(sprawdzZdanieModelu(w,'Wychodzi 4:40 na kilometr, czyli 12,9 km/h.'),null)
  assert.match(sprawdzZdanieModelu(w,'Wychodzi 4:36 na kilometr.'),/spoza wyniku: 4:36/)
  assert.match(sprawdzZdanieModelu(W('dopytaj',[]),'To będzie 4:40.'),/liczba przy stanie dopytaj/)
  assert.equal(sprawdzZdanieModelu(W('dopytaj',[]),'Podaj proszę czas z dwukropkiem.'),null)
})
