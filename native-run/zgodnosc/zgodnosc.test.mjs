import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PROGI,licz} from '../wzorzec/silnik.mjs'
import {WEKTORY} from '../kontrakt/wektory.mjs'
import {sprawdzZdarzenie} from '../kontrakt/zdarzenia.mjs'
import {biegacz,chaos,porownaj} from './porownaj.mjs'
import {pelne,wV1} from './kotlin.mjs'
import {PLIKI,skroty,sprawdz} from './one.mjs'
test('stałe w Kotlinie: te same nazwy i wartości co we wzorcu, ani jednej więcej',()=>{
  const k=readFileSync(new URL('../android/silnik/src/main/kotlin/run/biegamy/bieg/silnik/Progi.kt',import.meta.url),'utf8')
  const jest=Object.fromEntries([...k.matchAll(/^\s+(?:const )?val (\w+) = (?:intArrayOf\(([^)]*)\)|([\d.]+))$/gm)].map(m=>[m[1],m[2]?m[2].split(',').map(Number):+m[3]]))
  assert.deepEqual(jest,{...PROGI})
})
const jakKotlin=zd=>{const w=structuredClone(licz(zd));w.wypowiedziane=[];return w}
test('porównanie widzi centymetry, milisekundy, brakujące pole i brakujący komunikat',()=>{
  const zd=WEKTORY.find(w=>w.nazwa.startsWith('N03')).zdarzenia
  assert.deepEqual(porownaj(zd,jakKotlin(zd)),[])
  for(const psuj of [w=>{w.stan.metryZmierzone+=.03},w=>{w.stan.metrySzacowane=0},w=>{w.stan.czasAktywnyMs+=2},w=>{w.stan.kilometry.pop()},w=>{w.komunikaty.pop()},w=>{delete w.stan.czasRuchuMs},w=>{w.szczegoly.jakosc.ocena='pełna'},w=>{w.szczegoly.czas.postojeMs+=5},w=>{w.szczegoly.komunikaty[0].t+=2}]){
    const w=jakKotlin(zd);psuj(w);assert.ok(porownaj(zd,w).length,String(psuj))
  }
})
test('wylosowane dzienniki są poprawnymi dziennikami v1 i zawierają to, co mają sprawdzać',()=>{
  const typy={};let postojow=0,luk=0
  for(let z=1;z<=150;z++)for(const zd of [chaos(z),biegacz(z)]){
    assert.ok(wV1(zd));let pop=null
    for(const e of pelne(zd)){sprawdzZdarzenie(e,pop);pop=e;typy[e.typ]=(typy[e.typ]??0)+1}
    const s=licz(zd).szczegoly;postojow+=s?.postojow??0;luk+=s?.luki.razem??0
  }
  assert.ok(['start','polozenie','takt','pauza','wznow','okrazenie','przerwa','zakoncz','wycofaj'].every(k=>typy[k]>10),JSON.stringify(typy))
  assert.ok(postojow>100&&luk>100)
})
test('paczka wie, z którego One powstała, i odmawia, gdy choć jeden plik mostu jest z innego wydania',()=>{
  const w=sprawdz(),jest=skroty();assert.match(w.sha,/^[0-9a-f]{40}$/)
  const zapis={...w,pliki:jest};assert.deepEqual(sprawdz(zapis,jest),w)
  for(const p of PLIKI)assert.throws(()=>sprawdz(zapis,{...jest,[p]:'0'.repeat(64)}),new RegExp(p.replaceAll('.','\\.')))
  assert.throws(()=>sprawdz({...zapis,sha:'b710dbcf'},jest),/pełnego numeru/)
})
