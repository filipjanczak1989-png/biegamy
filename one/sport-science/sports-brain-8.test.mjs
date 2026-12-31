process.env.TZ='Europe/Warsaw'
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {PLIKI,DOKUMENTY,STATYSTYKI,mapa,uzywane,macierzMetod,kontrakt} from './odbior/generuj-sb8.mjs'
import {drogaPomiaru} from './odbior/droga-pomiaru.mjs'
import {PRZYPADKI} from './przypadki-pomiaru.mjs'
import {OSTROZNIE} from './odbior/odznaki-po-integracji.mjs'
const czytaj=p=>readFileSync(new URL('./'+p,import.meta.url),'utf8')
test('mapa, macierz metod i kontrakt są świeże i mają dowód w kodzie',()=>{for(const [n,f] of Object.entries(PLIKI))assert.equal(czytaj(n),f(),n);assert.ok(mapa().filter(x=>x.stan==='w One').every(x=>x.kod))})
test('One używa dokładnie pięciu plików tego katalogu',()=>assert.deepEqual(Object.keys(uzywane()),['jednostki.mjs','ocena.mjs','odznaki-okresy.mjs','zasady-wysilku.mjs','zrodlo-liczby.mjs']))
test('jest jeden obowiązujący kontrakt; zastąpione pliki mówią to na górze i istnieją',()=>{
  for(const [n,z] of Object.entries(DOKUMENTY.zastapione)){assert.ok(existsSync(new URL('./'+n,import.meta.url)),n);if(n.endsWith('.md'))assert.ok(czytaj(n).startsWith('> **Zastąpiony')&&czytaj(n).split('\n')[0].includes(z),n)}
  for(const n of Object.keys(DOKUMENTY.aktualne))assert.ok(existsSync(new URL('./'+n,import.meta.url)),n)
  assert.equal(kontrakt().kontrakt,'biegamy-sport-koncowy-v1')
})
test('każda liczba ma źródło, jednostkę, okres, zaokrąglenie i ograniczenie; każda metoda ma rodzaj',()=>{
  for(const x of STATYSTYKI)for(const [k,v] of Object.entries(x))assert.ok(v,x.nazwa+' '+k)
  assert.ok(macierzMetod().every(x=>x.rodzaj&&x.dlaCzlowieka&&x.ograniczenia.length))
})
test('droga pomiaru: wszystkie przypadki na prawdziwej bramce',async()=>{const w=await drogaPomiaru();assert.equal(w.przypadkow,PRZYPADKI.length);assert.equal(w.zgodnych,w.przypadkow,JSON.stringify(w.wyniki.filter(x=>!x.zgodny)))})
test('One wstrzymuje dokładnie cztery odznaki z samopoczucia i komentarzy',()=>assert.deepEqual([...kontrakt().odznaki.wstrzymane].sort(),['7_usmiechow','kiepski_dzien','pierwszy_koment','wieczny_optymista']))
test('odznaki po integracji: nic ponad regułę, nic nie ginie, 144 przeniesione zachowują datę',()=>{
  const {przeliczenieWlaczone:p,odznaki}=JSON.parse(czytaj('odznaki-po-integracji.json'));assert.equal(odznaki.length,144)
  for(const k of ['podProgiem','zaRower','zaSymulacje','bledyPoPoprawce','bledyPoRestarcie','podwojne','przeniesioneZmienione'])assert.deepEqual(p[k],[],k)
  const znane=new Set(odznaki.map(x=>x.id));assert.ok(Object.values(OSTROZNIE).flat().every(x=>znane.has(x)));assert.ok(OSTROZNIE.bezReguly.every(id=>odznaki.find(x=>x.id===id).regula==='brak'))
})
