// Egzamin 8: naturalna mowa polska. Zapis ekranowy zostaje w treści, a do głosu idzie tekst bez cyfr, skrótów i znaków.
import test from 'node:test'
import assert from 'node:assert/strict'
import {doMowy,wypowiedzGlosowa,GRANICE_MOWY} from '../rdzen/mowa.mjs'
import {bank} from '../voicepack/bank.mjs'
import {sloty} from '../voicepack/wybor.mjs'
import {nowy} from './narzedzia.mjs'

const PARY=[
  ['8,2 km','osiem kilometrów i dwieście metrów'],['5:30/km','pięć minut i trzydzieści sekund na kilometr'],['6 × 800 m','sześć razy osiemset metrów'],['14:30','czternasta trzydzieści'],
  ['10 km','dziesięć kilometrów'],['1 km','jeden kilometr'],['2 km','dwa kilometry'],['5 km','pięć kilometrów'],['22 km','dwadzieścia dwa kilometry'],['21,1 km','dwadzieścia jeden kilometrów i sto metrów'],
  ['0,5 km','pół kilometra'],['12,5 km','dwanaście i pół kilometra'],['7,3 km','siedem kilometrów i trzysta metrów'],['400 m','czterysta metrów'],['4:05/km','cztery minuty i pięć sekund na kilometr'],['6:00/km','sześć minut na kilometr'],
  ['Po 1 km zwolnij.','Po kilometrze zwolnij.'],['Start 30.12 o 14:30.','Start trzydziestego grudnia o czternastej trzydzieści.'],['3 biegi','trzy biegi'],['17 biegów','siedemnaście biegów'],['102 dni','sto dwa dni']
]
for(const [zapis,mowa] of PARY)test('„'+zapis+'” → „'+mowa+'”',()=>assert.equal(doMowy(zapis).replace(/\.$/,'').toLowerCase(),mowa.replace(/\.$/,'').toLowerCase()))
test('nigdzie nie pada „przecinek”, „dwukropek”, „ukośnik” ani cyfra',()=>{
  for(const t of ['W tym tygodniu: 3 biegi, 27,4 km, 2:31:07. Średnie tempo 5:31/km.','Rekord na 10 km: 48:41 z dnia 18 października 2026.','Interwały: 6 × 800 m, przerwa 2 min w truchcie, tempo 4:46–5:02/km.','Kilometr 12 w 5:07. Zostało 9,1 km.','Tętno 152 bpm, czas 1:02:03.']){
    const m=doMowy(t)
    assert.doesNotMatch(m,/\d|przecinek|dwukropek|ukośnik|×|\//,t+' → '+m)
  }
})
test('każdy tekst Voice Pack PL po wypełnieniu slotów daje mowę bez cyfr i skrótów',()=>{
  const dane=[{nr:1,z:6,tempo:330,czasKm:331,czas:3725,metryRazem:8200,metry:300},{nr:2,z:8,tempo:299,czasKm:302,czas:10800,metryRazem:21100,metry:1000},{nr:5,z:5,tempo:421,czasKm:359,czas:754,metryRazem:5000,ms:90000},{nr:22,z:12,tempo:600,czasKm:600,czas:59,metryRazem:42200,ms:120000}]
  let ile=0
  for(const w of bank())for(const d of dane){
    const s=sloty(d)
    if(!w.sloty.every(x=>s[x]!==undefined))continue
    const m=doMowy(w.tekst.replace(/\{(\w+)\}/g,(_,x)=>s[x]))
    assert.doesNotMatch(m,/\d|\{|\}|przecinek|\bkm\b|\bmin\b|\/|undefined/,w.id+' → '+m)
    ile++
  }
  assert.ok(ile>1200)
})
test('odpowiedzi rozmowy mają mowę dla każdej frazy, a w biegu fraza mieści się w limicie',async()=>{
  const {w}=nowy(),r=w.rozmowa('filip')
  for(const p of ['plan na ten tydzień','ile km w grudniu','jak mi poszło ostatnio','rekordy','kiedy mam start','porównaj grudzień z listopadem','jakie to tempo 10 km w 50 minut']){
    const k=await r.powiedz(p)
    assert.ok(k.mowa.length>=1)
    for(const f of k.mowa){assert.doesNotMatch(f.mowa,/\d/,f.mowa);assert.ok(f.tekst.length<=GRANICE_MOWY.fraza+60,f.tekst)}
    const b=await r.powiedz(p,{wBiegu:true})
    assert.ok(b.tresc.length<=GRANICE_MOWY.wBiegu+20,b.tresc)
  }
  assert.ok(wypowiedzGlosowa('Raz. Dwa. Trzy.').length>=1)
})
