process.env.TZ='Europe/Warsaw'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {rozlicz500} from './odbior/dziesiec-lat.mjs'
import {biegacz} from './odbior/dziesiec-lat-dane.mjs'
import {zPrawdziwaBramka} from './odbior/dziesiec-lat-bramka.mjs'
import {macierz,poprawkiOsoby} from './odbior/audyt-korekt.mjs'
import {OSOBY,przypadek} from './odbior/siedem-przypadkow.mjs'
import {przyklady} from './odbior/przyklady-wyjasnienia.mjs'
import {pochodzenieOkresu} from './pochodzenie-kilometra.mjs'
import {wyjasnij} from './wyjasnienie-zmiany.mjs'
const W=JSON.parse(readFileSync(new URL('./odbior/wyniki-147/sb7.json',import.meta.url),'utf8')),json=x=>JSON.parse(JSON.stringify(x))
test('dziesięć lat jednej osoby jest powtarzalne, a suma trenera i pochodzenie zgadzają się z dziennikiem',()=>{
  assert.deepEqual(json(biegacz(5)),json(biegacz(5)))
  const a=rozlicz500(5,2027),b=rozlicz500(5,2027);assert.deepEqual(json(a),json(b))
  for(const [n,t] of Object.entries(a))if(t?.pochodzenieRozne!==undefined)assert.equal(t.pochodzenieRozne,0,n)
})
test('model symulacji odpowiada tak samo jak prawdziwa bramka One',async()=>{const w=await zPrawdziwaBramka([1],120,{zegar:true});assert.deepEqual(w.roznice,[]);assert.ok(w.pytan>0);assert.ok(w.pomiarow>=100)})
test('zapisane wyniki: 500 osób, dwa ziarna, żadna suma trenera ani pochodzenie się nie rozjeżdża',()=>{
  assert.equal(W.dziesiecLat.length,2)
  for(const r of W.dziesiecLat){assert.equal(r.osob,500);for(const t of ['dziś','z łatką 03','z łatkami 03 i 04']){assert.equal(r[t].trener.sumRoznychOdDziennika,0);assert.equal(r[t].pochodzenie.latZRozniaca,0)}}
  assert.equal(W.wzorzecPython.roznic,0)
})
test('siedem niesłusznych odznak z Sports Brain VI ma przyczynę i odtwarza się z ziarna',()=>{assert.equal(OSOBY.length,7);assert.deepEqual(json(przypadek(3)),W.siedem.filter(x=>x.osoba===3));for(const x of W.siedem)assert.ok(x.zmierzone>=x.progM&&x.prawdziwe<x.progM,x.odznaka)})
test('macierz poprawek: nazwa i zniesione poprawki nic nie zmieniają, zamknięta akcja i gablota zostają',()=>{
  const m=macierz();assert.deepEqual(json(m),W.poprawki.macierz)
  for(const k of ['sama nazwa','dwie poprawki, które się znoszą','drugi zapis tego samego biegu ukryty'])assert.ok(Object.values(m[k]).every(n=>n===0),k)
  assert.ok(Object.values(m).every(x=>x.archiwum===0));assert.equal(m['ukrycie biegu'].gablota,0)
  const p=[1,2,3].flatMap(n=>poprawkiOsoby(n,2027));assert.ok(p.length>5);assert.ok(p.every(x=>x.obce===0&&x.gablotaUbylo===0))
})
test('pochodzenie: suma pozycji to suma roku, poprawka ma autora, ukryty bieg nie wchodzi',()=>{
  const w=(id,m,x=[])=>({dostawca:'garmin',id,zrodlo:'sprzet',dzien:'2027-03-0'+id,wersje:[{typ:'pomiar',wersja:1,metry:m,aktywny:true,zapisano:1},...x]})
  const r=pochodzenieOkresu({historia:[w(1,10000),w(2,8000,[{typ:'dystans',wersja:2,metry:7500,aktywny:true,zapisano:2}]),w(3,5000,[{typ:'wycofaj',wersja:2,metry:5000,aktywny:false,zapisano:3}])]},'2027')
  assert.equal(r.metry,17500);assert.equal(r.pozycje.reduce((n,p)=>n+p.metry,0),r.metry);assert.equal(r.skad.osoba.metry,7500);assert.equal(r.pozycje[1].bylo,8000);assert.equal(r.ukryte.length,1);assert.equal(r.braki.urzadzenie.wpisow,1)
})
test('ekran wyjaśnienia: sześć przykładów mówi o tym, co zostaje, i nigdy o odebraniu odznaki',()=>{
  const l=przyklady();assert.equal(l.length,6);for(const x of l){assert.ok(x.naglowek&&x.powod);assert.doesNotMatch(JSON.stringify(x),/undefined|NaN|null null|odebra/)}
  assert.throws(()=>wyjasnij({zmiana:{co:'ukrycie',kto:'osoba',dzien:'2027-03-01'},roznice:[{klucz:'gablota|granice',rodzina:'gablota',bylo:1,jest:null}],nazwy:{}}),/nie może zniknąć/)
  assert.throws(()=>wyjasnij({zmiana:{co:'ukrycie',kto:'osoba',dzien:'2027-03-01'},roznice:[{klucz:'archiwum|x',rodzina:'archiwum',bylo:1,jest:2}],nazwy:{}}),/nie może się zmienić/)
})
