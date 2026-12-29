// Testy zgodności kontraktu danych Wiesława: dane z One wobec kalkulatora i wzorcowe odpowiedzi wobec danych.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {daneOTempie,WERSJA} from '../kontrakt-wieslawa.mjs'
import {wzorcowe,PYTANIA} from './wieslaw-wzorce.mjs'
import * as K from './kalkulator.mjs'
const b=(dzien,metry,czas,ruch,x={})=>({grupa:'bieg',rodzaj:'Spokojny',dzien,metry,czas,ruch,...x}),DZIS='2026-12-23'
const WPISY=[b('2026-12-17',10000,3300,3000),b('2026-12-19',10000,3300,3000),b('2026-12-21',10000,3300,null),b('2026-12-22',null,1800,null),{grupa:'rower',rodzaj:'Rower',dzien:'2026-12-20',metry:30000,czas:4500,ruch:null},b('2026-11-03',10000,3400,3350),b('2026-11-10',8000,2800,null)]
const d=daneOTempie({wpisy:WPISY,dzis:DZIS})
test('kontrakt: wersja, okresy i ich granice',()=>{
  assert.equal(WERSJA,3)
  assert.deepEqual(Object.fromEntries(Object.entries(d.okresy).map(([k,o])=>[k,[o.od,o.do,o.treningow,o.biegow]])),{ostatnie7dni:['2026-12-17','2026-12-23',5,4],biezacyTydzien:['2026-12-21','2026-12-23',2,2],poprzedniTydzien:['2026-12-14','2026-12-20',3,2],ostatnie30dni:['2026-11-24','2026-12-23',5,4],poprzednie30dni:['2026-10-25','2026-11-23',2,2]})
})
test('kontrakt: każdy okres zgodny z niezależnym kalkulatorem, rower nie wchodzi do tempa',()=>{
  for(const o of Object.values(d.okresy)){const {od,do:ko,treningow,...reszta}=o;assert.deepEqual(reszta,K.zbior(WPISY.filter(w=>w.dzien>=od&&w.dzien<=ko)))}
  assert.deepEqual(d.okresy.ostatnie7dni.calkowite,{biegow:3,metry:30000,sekundy:9900,tempo:330})
})
test('kontrakt: porównanie z poprzednim miesiącem rozstrzygają sumy, nie zaokrąglone tempa',()=>{
  assert.deepEqual(d.miesiacDoMiesiaca,{calkowite:{stan:'policzone',teraz:330,wczesniej:344,roznica:-14,kierunek:'szybciej',widoczna:true,biegow:[3,2]},wRuchu:{stan:'policzone',teraz:300,wczesniej:335,roznica:-35,kierunek:'szybciej',widoczna:true,biegow:[2,1],pelnyPomiar:false}})
  // 4:59,6 i 5:00,4 zaokrąglają się do tego samego 5:00, a kierunek dalej jest prawdziwy.
  const x=daneOTempie({wpisy:[b('2026-12-20',10000,2996,null),b('2026-11-20',10000,3004,null)],dzis:DZIS}).miesiacDoMiesiaca.calkowite
  assert.deepEqual([x.teraz,x.wczesniej,x.roznica,x.kierunek],[300,300,0,'szybciej'])
  assert.deepEqual(daneOTempie({wpisy:[b('2026-12-20',10000,3000,null)],dzis:DZIS}).miesiacDoMiesiaca.calkowite,{stan:'brak danych',brakuje:['wczesniej']})
})
test('kontrakt: udział w analizie i powody różnicy od zegarka niosą liczby',()=>{
  assert.deepEqual(d.udzialWAnalizie.ostatnie7dni,{biegow:4,wTempie:3,bezDystansu:1,bezCzasu:0,odrzucone:0,wszystkie:false})
  assert.deepEqual(d.roznicaOdZegarka.ostatnie7dni,[{kod:'postoje',sekundy:600,biegow:2},{kod:'biegi bez pomiaru czasu ruchu',biegow:1,metry:10000},{kod:'biegi bez dystansu poza tempem',biegow:1},{kod:'średnia z sum, nie średnia temp',biegow:3}])
  const zly=daneOTempie({wpisy:[...WPISY,b('2026-12-23',5000,'1500',NaN)],dzis:DZIS})
  assert.deepEqual([zly.udzialWAnalizie.ostatnie7dni.odrzucone,zly.okresy.ostatnie7dni.calkowite],[1,d.okresy.ostatnie7dni.calkowite])
})
test('wzorcowe odpowiedzi: osiem pytań, każda liczba pochodzi z kontraktu',()=>{
  assert.deepEqual(wzorcowe(d),[
    'Ostatnie 7 dni: średnie tempo całkowite, z postojami, 5:30/km z 3 biegów, 30 km w 2:45:00. W ruchu 5:00/km. Pomiar czasu ruchu mają 2 z 3 biegów (20 km z 30 km).',
    'W ruchu 1:40:00 w 2 biegach z pomiarem. Biegi bez pomiaru (1, 10 km) nie wchodzą do tej sumy.',
    'Na 2 z 4 treningów zarejestrowano 10 minut postojów. Dla pozostałych 2 brakuje pomiaru.',
    'Tempo w ruchu: 5:00/km z 20 km. Pomiar czasu ruchu mają 2 z 3 biegów (20 km z 30 km).',
    'Tak. Tempo całkowite z ostatnich 30 dni: 5:30/km teraz wobec 5:44/km wcześniej (3 biegi i 2 biegi). W ruchu: 5:00/km teraz wobec 5:35/km wcześniej (2 biegi i 1 bieg), ale nie każdy bieg ma pomiar czasu ruchu.',
    '20 km z 30 km (2 z 3 biegów).',
    'Nie. Do tempa weszły 3 z 4 biegów. Bez dystansu: 1.',
    'One podaje osobno tempo całkowite, a zegarek zwykle tempo w ruchu. Postoje w tym okresie: 10:00. Biegi bez pomiaru czasu ruchu (1, 10 km) nie wchodzą do tempa w ruchu. Biegi bez dystansu (1) nie wchodzą do tempa. Średnie tempo to łączny czas przez łączny dystans, a nie średnia z temp poszczególnych biegów, więc dłuższe biegi ważą więcej.'
  ].map((odpowiedz,i)=>({pytanie:PYTANIA[i],odpowiedz})))
})
test('wzorcowe odpowiedzi: bez danych Wiesław mówi, czego nie wie, i nie podaje liczby',()=>{
  const pusto=wzorcowe(daneOTempie({wpisy:[],dzis:DZIS})).map(x=>x.odpowiedz)
  for(const t of pusto)assert.doesNotMatch(t,/\d:\d\d\/km|NaN|null|undefined|Infinity/)
  const bez=wzorcowe(daneOTempie({wpisy:WPISY.map(w=>({...w,ruch:0})),dzis:DZIS})).map(x=>x.odpowiedz)
  assert.equal(bez[2],'Nie mam wystarczających danych, żeby policzyć czas postojów.');assert.match(bez[3],/^Nie podam tempa bez postojów/);assert.match(bez[0],/Żaden bieg nie ma pomiaru czasu ruchu/)
})
