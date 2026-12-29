// Every Second Counts, dogrywka: trwałe testy regresyjne ESC-19, ESC-20 i ESC-21.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dogrywka} from './dogrywka.mjs'
import {dziennik,podsumujImporty} from '../dziennik.mjs'
import {daneOTempie} from '../kontrakt-wieslawa.mjs'
import {wzorcowe} from './wieslaw-wzorce.mjs'
const w=dogrywka(),niezgodne=warstwa=>w.filter(x=>x.warstwa.startsWith(warstwa)&&!x.zgodne).map(x=>x.nr+' '+x.nazwa+' | '+x.miara+' | oczekiwane '+x.oczekiwane.slice(0,200)+' | wynik '+x.wynik.slice(0,200))
const wpis=(id,dzien,metry,czas,ruch)=>({id,utc:Date.parse(dzien+'T06:00:00Z'),strefa:'Europe/Warsaw',metry,czas,ruch})
test('ESC-19: wpis bez dystansu zostaje w historii i w czasie, a tempo liczy się z wpisów z dystansem',()=>{
  const a=dziennik().otworz('bm','demo'),port=a.port('gps','zegarek')
  assert.equal(port(wpis('pierwszy','2026-06-01',5000,1500,1500)),'zapisano')
  assert.equal(port(wpis('drugi','2026-06-02',0,600,600)),'zapisano')
  assert.deepEqual(a.raport('2026'),{metry:5000,czas:2100,ruch:2100,liczba:2,tempo:300,kmh:12,doSprawdzenia:0,wirtualne:0})
  assert.equal(a.wpisy().length,2)
  // Korekta dystansu do zera wyjmuje wpis z tempa, przywrócenie dystansu go zwraca.
  port(wpis('trzeci','2026-06-03',5000,1600,1600))
  assert.deepEqual((r=>[r.metry,r.czas,r.tempo,r.kmh])(a.raport('2026')),[10000,3700,310,3.6*10000/3100])
  a.zmien('zegarek','trzeci',1,'dystans',0)
  assert.deepEqual((r=>[r.metry,r.czas,r.ruch,r.liczba,r.tempo,r.kmh])(a.raport('2026')),[5000,3700,3700,3,300,12])
  a.zmien('zegarek','trzeci',2,'dystans',5000)
  assert.deepEqual((r=>[r.metry,r.tempo])(a.raport('2026')),[10000,310])
  // Usunięcie biegu z dystansem zostawia sam czas aktywności bez tempa.
  a.zmien('zegarek','trzeci',3,'wycofaj');a.zmien('zegarek','pierwszy',1,'wycofaj')
  assert.deepEqual(a.raport('2026'),{metry:0,czas:600,ruch:600,liczba:1,tempo:null,kmh:null,doSprawdzenia:0,wirtualne:0})
})
test('ESC-19: brak pomiaru ruchu wpisu z dystansem zabiera tempo, a wpisu bez dystansu nie',()=>{
  const z=(metry,czas,ruch)=>({metry,czas,ruch})
  assert.deepEqual((r=>[r.ruch,r.tempo,r.kmh])(podsumujImporty([z(5000,1500,1500),z(0,600,null)])),[null,300,12])
  assert.deepEqual((r=>[r.ruch,r.tempo,r.kmh])(podsumujImporty([z(5000,1500,null),z(0,600,600)])),[null,null,null])
  assert.deepEqual((r=>[r.metry,r.czas,r.ruch,r.tempo,r.kmh])(podsumujImporty([z(0,600,600),z(0,900,900)])),[0,1500,1500,null,null])
  assert.deepEqual(podsumujImporty([]),{metry:0,czas:0,ruch:null,liczba:0,tempo:null,kmh:null})
})
test('ESC-19: egzamin dogrywki zgodny z kalkulatorem (dziennik importów, pomiarTempa, tempoOkresu)',()=>assert.deepEqual(niezgodne('ESC-19'),[]))
const bieg=(dzien,metry,czas,ruch=null)=>({grupa:'bieg',rodzaj:'Spokojny',dzien,metry,czas,ruch}),DZIS='2026-12-23'
const miesiac=(teraz,wczesniej)=>daneOTempie({wpisy:[bieg('2026-12-20',...teraz),bieg('2026-11-10',...wczesniej)],dzis:DZIS}).miesiacDoMiesiaca.calkowite
test('ESC-20: równe tempo na różnych dystansach to „bez zmiany” w obu kierunkach',()=>{
  // 100,02 s na 333,4 m i 3000 s na 10 km to dokładnie 5:00/km. Iloczyn zmiennoprzecinkowy dawał 'wolniej'.
  assert.equal(100.02*10000<3000*333.4||100.02*10000>3000*333.4,true,'reprodukcja: iloczyny zmiennoprzecinkowe równych temp się różnią')
  assert.deepEqual(miesiac([333.4,100.02],[10000,3000]),{stan:'policzone',teraz:300,wczesniej:300,roznica:0,kierunek:'bez zmiany',widoczna:false,biegow:[1,1]})
  assert.equal(miesiac([10000,3000],[333.4,100.02]).kierunek,'bez zmiany')
  assert.equal(miesiac([12295.5,3688.65],[38192.2,11457.66]).kierunek,'bez zmiany')
})
test('ESC-20: różnica niewidoczna po formatowaniu zostaje różnicą, a pole widoczna to mówi',()=>{
  assert.deepEqual((x=>[x.teraz,x.wczesniej,x.kierunek,x.widoczna])(miesiac([10000,2996],[10000,3004])),[300,300,'szybciej',false])
  assert.deepEqual((x=>[x.kierunek,x.widoczna])(miesiac([10000,3004],[10000,2996])),['wolniej',false])
  assert.deepEqual((x=>[x.kierunek,x.widoczna])(miesiac([300000,90000.01],[300000,90000])),['wolniej',false])
  assert.deepEqual((x=>[x.kierunek,x.widoczna])(miesiac([10000,2990],[10000,3010])),['szybciej',true])
  assert.deepEqual(miesiac([10000,3000],[10000,null]),{stan:'brak danych',brakuje:['wczesniej']})
  const d=daneOTempie({wpisy:[bieg('2026-12-20',333.4,100.02),bieg('2026-11-10',10000,3000)],dzis:DZIS})
  assert.deepEqual(JSON.parse(JSON.stringify(d)),d)
})
test('ESC-20: wzorcowa odpowiedź nie ogłasza poprawy ani pogorszenia, gdy tempo się nie zmieniło albo różnicy nie widać',()=>{
  const zdanie=(teraz,wczesniej)=>wzorcowe(daneOTempie({wpisy:[bieg('2026-12-20',...teraz),bieg('2026-11-10',...wczesniej)],dzis:DZIS}))[4].odpowiedz
  assert.match(zdanie([333.4,100.02],[10000,3000]),/^Bez zmiany\. Tempo całkowite z ostatnich 30 dni: 5:00\/km teraz wobec 5:00\/km wcześniej/)
  assert.match(zdanie([10000,3004],[10000,2996]),/^Praktycznie bez zmiany: różnica jest mniejsza niż sekunda na kilometr\./)
  assert.match(zdanie([10000,2990],[10000,3010]),/^Tak\. /)
  assert.match(zdanie([10000,3010],[10000,2990]),/^Nie\. /)
})
test('ESC-20: egzamin dogrywki zgodny z kalkulatorem (162 porównania w obu kierunkach)',()=>assert.deepEqual(niezgodne('ESC-20'),[]))
