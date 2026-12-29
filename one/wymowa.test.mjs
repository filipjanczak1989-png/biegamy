import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {licz,liczba,miara,porzadkowy,wymowa} from './wymowa.mjs'
const czytaj=f=>readFileSync(new URL(f,import.meta.url),'utf8'),PRZYKLADY=JSON.parse(czytaj('wymowa-przyklady.json'))

test('przeczytane przykłady: '+PRZYKLADY.length+' tekstów z ekranu brzmi dokładnie tak, jak zapisano',()=>{
  assert.ok(PRZYKLADY.length>=300&&new Set(PRZYKLADY.map(x=>x.ekran)).size>=300)
  assert.deepEqual(PRZYKLADY.map(x=>({...x,glos:wymowa(x.ekran)})).filter((x,i)=>x.glos!==PRZYKLADY[i].glos),[])
})
test('galeria i stanowisko odsłuchu pokazują te same przykłady',()=>{
  const galeria=[...czytaj('dokumenty/WYMOWA.md').split('## Galeria')[1].matchAll(/^\| (?!Na ekranie|---)(.+?) \| (.+?) \|$/gm)].map(m=>[m[1].replaceAll(' ⏎ ','\n').replaceAll('\\|','|'),m[2]])
  assert.ok(galeria.length>=50,'przykładów '+galeria.length)
  const wszystkie=new Map(PRZYKLADY.map(x=>[x.ekran,x.glos]))
  assert.deepEqual(galeria.filter(([a,b])=>wszystkie.get(a)!==b),[])
  assert.deepEqual(JSON.parse(/^const DANE=(.+)$/m.exec(czytaj('odsluch-wymowy.html'))[1]),PRZYKLADY)
})
test('głos nie dostaje cyfr przy jednostkach ani słowa „przecinek” przy zwykłych dystansach',()=>{
  for(let m=10;m<=43000;m+=130){
    const t=(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:3})+' km',g=wymowa('Dziś '+t+'.')
    assert.doesNotMatch(g,/\d|przecinek/,t)
    assert.match(g,/^Dziś .*(?:kilometr|metr)/,t)
  }
  for(let s=150;s<=900;s+=7){
    const t=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
    assert.doesNotMatch(wymowa('Tempo '+t+' min/km.'),/\d|godzin/,t)
  }
})
test('wartość wypowiedziana jest równa zapisanej: dystans z kilometrów i metrów składa się z powrotem w tę samą liczbę',()=>{
  const SLOWA=new Map(Array.from({length:1000},(_,i)=>[licz(i),i]))
  for(const m of [1,50,400,999,1001,7310,8200,9005,10550,21100,42195,99999]){
    const [,km='zero',mm='zero']=/^(?:(.+?) kilometr\p{L}*)?(?: i )?(?:(.+?) metr\p{L}*)?$/u.exec(miara((m/1000).toFixed(3).replace('.',','),'km'))
    assert.equal(SLOWA.get(km)*1000+SLOWA.get(mm),m,String(m))
  }
})
test('godzina na zegarze i czas biegu to dwie różne rzeczy',()=>{
  assert.equal(wymowa('Trening o 18:30.'),'Trening o osiemnastej trzydzieści.')
  assert.equal(wymowa('Pobiegłeś piątkę w 18:30.'),'Pobiegłeś piątkę w osiemnaście minut i trzydzieści sekund.')
  assert.equal(wymowa('Szybciej o 0:12 niż ostatnio.'),'Szybciej o dwanaście sekund niż ostatnio.')
  for(let h=0;h<24;h++)for(const m of ['00','05','30']){const g=wymowa('Start o '+String(h).padStart(2,'0')+':'+m+'.');assert.doesNotMatch(g,/\d|minut|sekund/,g)}
})
test('forma żeńska i męska idzie za wyborem osoby',()=>{
  const t='Zrobiłeś/aś to! Byłeś(-aś) szybki/szybka i gotowy/a.'
  assert.equal(wymowa(t,{plec:'k'}),'Zrobiłaś to! Byłaś szybka i gotowa.')
  assert.equal(wymowa(t,{plec:'m'}),'Zrobiłeś to! Byłeś szybki i gotowy.')
  assert.match(wymowa(t),/Zrobiłeś albo zrobiłaś/)
})
test('liczebniki porządkowe',()=>{
  assert.deepEqual([1,2,3,8,10,13,20,21,23,31].map(n=>porzadkowy(n,'dop')),['pierwszego','drugiego','trzeciego','ósmego','dziesiątego','trzynastego','dwudziestego','dwudziestego pierwszego','dwudziestego trzeciego','trzydziestego pierwszego'])
  assert.deepEqual([1,2,3,7,22].map(n=>porzadkowy(n,'zenDop')),['pierwszej','drugiej','trzeciej','siódmej','dwudziestej drugiej'])
  assert.equal(liczba('0,5'),'pół')
})
// World jest przypięty do wydania swojego właściciela (wersje.json), więc jego komentarze czekają na zmianę po jego stronie: WYM-01 w KNOWN-ISSUES.
test('każdy głos w One korzysta z tej warstwy',()=>{
  for(const [f,wzor] of [['mowa.mjs',/tekst=wymowa\(t\)/],['glos.mjs',/SpeechSynthesisUtterance\(wymowa\(w\.tekst\)\)/],['piper.mjs',/text:wymowa\(tekst\)/],['asysta.mjs',/SpeechSynthesisUtterance\(wymowa\(tekst\)\)/],['mirror/app.mjs',/SpeechSynthesisUtterance\(wymowa\(tekst\)\)/],
    ['alpha/mobile/glos-telefon.mjs',/SpeechSynthesisUtterance\(doMowy\(/],['studio/ekran/stanowisko.mjs',/SpeechSynthesisUtterance\(doMowy\(t\)\)/]])assert.match(czytaj(f),wzor,f)
})
test('wynik z setnymi, zakres dni i zakres tętna też brzmią naturalnie',()=>{
  assert.equal(wymowa('Półmaraton w 1:35:12,47.'),'Półmaraton w godzinę, trzydzieści pięć minut i dwanaście i czterdzieści siedem setnych sekundy.')
  assert.equal(wymowa('Wynik 1:35:12,00.'),'Wynik godzina, trzydzieści pięć minut i dwanaście sekund.')
  assert.equal(wymowa('Od 21 do 27 grudnia pobiegłaś 8,2 km.'),'Od dwudziestego pierwszego do dwudziestego siódmego grudnia pobiegłaś osiem kilometrów i dwieście metrów.')
  assert.equal(wymowa('Tydzień 21–27 grudnia.'),'Tydzień od dwudziestego pierwszego do dwudziestego siódmego grudnia.')
  assert.equal(wymowa('Od 28 grudnia do 3 stycznia.'),'Od dwudziestego ósmego grudnia do trzeciego stycznia.')
  assert.equal(wymowa('Trzymaj HR 140–150.'),'Trzymaj tętno od stu czterdziestu do stu pięćdziesięciu.')
  for(let a=1;a<31;a++)assert.doesNotMatch(wymowa('od '+a+' do '+(a+1)+' stycznia'),/\d|jeden do/)
})
