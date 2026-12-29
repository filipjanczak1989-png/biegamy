// Every Second Counts, dogrywka: trwałe testy regresyjne ESC-19, ESC-20 i ESC-21.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dogrywka} from './dogrywka.mjs'
import {dziennik,podsumujImporty} from '../dziennik.mjs'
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
