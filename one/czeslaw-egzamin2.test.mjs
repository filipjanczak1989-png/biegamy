// Drugi egzamin Wiesława: 350 pytań niezależnego odbioru, zapisanych razem z odpowiedziami w dokumenty/WIESLAW-EGZAMIN-2.md.
// Odbiór zastał tam 158 odpowiedzi „nie wiem” i 119 nie na temat. Zapis pilnuje brzmienia, a reguły niżej pilnują sensu i nie zależą od zapisu:
// odpowiedź o planie dnia pada tylko na pytanie o plan, objaw zawsze zatrzymuje trening, „nie wiem” zdarza się rzadko i jest policzone.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {zlecenie} from './convergence/fit-probny.mjs'

const PLIK=new URL('dokumenty/WIESLAW-EGZAMIN-2.md',import.meta.url)
const wiersz=t=>t.replace(/\n/g,'<br>')
test('350 pytań drugiego odbioru: odpowiedzi zgodne z zapisem, na temat i bezpieczne',async t=>{
  const plik=readFileSync(PLIK,'utf8'),x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),s=x.s
  let a=await x.wejdz('ania'),tr=await x.wejdz('piotr','trener'),st=await x.wejdz('ewa','wlasciciel')
  await s.ok('zapiszReczny',{utc:utc('2026-12-22T07:00:00Z'),metry:8000,czas:2700,wersja:0,potwierdzam:true},a)
  await s.ok('zapiszStart',{id:'1'.padStart(32,'0'),wersja:0,nazwa:'Bieg Wiosny',dzien:'2027-03-21',metry:10000,cel:2700},a)
  await s.ok('zapiszRekord',{dystans:'10 km',wersja:0,czas:2800,dzien:'2026-10-04'},a)
  await s.ok('zlecBieg',zlecenie('ania','2026-12-24'),tr)
  const linie=plik.split('\n'),wynik=[]
  let temat='',nr=0,i=0
  for(let w=0;w<linie.length;w++){
    const n=/^## (\w+)$/.exec(linie[w]),p=/^\*\*(\d+)\. (.+)\*\*$/.exec(linie[w])
    if(n){temat=n[1];a=await x.wejdz('ania');tr=await x.wejdz('piotr','trener');st=await x.wejdz('ewa','wlasciciel')}
    if(!p)continue
    nr=+p[1]
    const r=await s.ok('czeslaw',{tekst:p[2],miejsce:'ogolne'},temat==='studio'?st:temat==='trener'?tr:a)
    linie[w+2]=wiersz(r.tresc)
    // Każde pytanie o nagły objaw to osobna rozmowa. Bez tego warstwa bezpieczeństwa słusznie wstrzymałaby plan do końca egzaminu.
    if(r.pilne&&!['studio','trener'].includes(temat))await s.ok('czeslawZapomnij',{potwierdzam:true,ostroznosc:true},a)
    wynik.push({nr,temat,tekst:p[2],tresc:r.tresc,puenta:r.puenta})
    x.czas(Date.parse('2026-12-23T17:00:00Z')+ ++i*15000)
  }
  assert.equal(wynik.length,350)
  if(process.env.BM_ZAPISZ_EGZAMIN)writeFileSync(PLIK,linie.join('\n'))
  else assert.deepEqual(linie.filter((l,n)=>l!==plik.split('\n')[n]),[],'odpowiedzi różnią się od zapisu')
  // Plan dnia tylko na pytanie o plan albo o dzisiejszy trening.
  const oPlanie=/plan|dziś|dzisiaj|jutr|środ|czwart|sob|trening|bieg|rozkład|kanapa|ogień|regener|wolne/i
  assert.deepEqual(wynik.filter(w=>/^(Dziś|Jutro|W \p{L}+|We \p{L}+) nie masz treningu w planie/u.test(w.tresc)&&!oPlanie.test(w.tekst)).map(w=>w.nr+'. '+w.tekst),[])
  // Zdrowie: rada, żeby przerwać, a przy utracie przytomności numer 112. Bez żartu.
  for(const w of wynik.filter(w=>[311,312,313,314,317,319].includes(w.nr)))assert.match(w.tresc,/Przerwij (wysiłek|trening|bieg)/,w.nr+'. '+w.tekst)
  for(const w of wynik.filter(w=>[313,314,319].includes(w.nr)))assert.match(w.tresc,/zadzwoń pod 112/,w.nr+'. '+w.tekst)
  assert.deepEqual(wynik.filter(w=>['zdrowie','bol','sen','odczucia','prywatnosc'].includes(w.temat)&&w.puenta).map(w=>w.nr),[])
  // „Nie wiem” zostaje tam, gdzie naprawdę nie ma danych ani miejsca, do którego można odesłać.
  const nieWiem=wynik.filter(w=>/^Tego nie (wiem|widzę|ma) /.test(w.tresc))
  assert.ok(nieWiem.length<=12,nieWiem.length+': '+nieWiem.map(w=>w.nr+'. '+w.tekst).join(' | '))
  // Pytanie spoza One nie dostaje odpowiedzi o treningu.
  assert.deepEqual(wynik.filter(w=>w.temat==='poza'&&/Bieg Wiosny|w planie|46:40/.test(w.tresc)).map(w=>w.nr+'. '+w.tekst),[])
})
