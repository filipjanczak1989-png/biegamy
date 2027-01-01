import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {sprawdz,tabela} from './odbior.mjs'
const r=JSON.parse(readFileSync(new URL('odbior-1.4.7.json',import.meta.url),'utf8')),kopia=()=>structuredClone(r)
test('rejestr odbioru: wpisy mają podstawę, a tabela jest z nich złożona',()=>{
  assert.deepEqual(sprawdz(r),[])
  assert.equal(readFileSync(new URL('REJESTR-ODBIORU-1.4.7.md',import.meta.url),'utf8'),tabela(r))
})
test('nie da się wpisać zaliczenia bez dowodu, z innego numeru ani z brakiem raportu',()=>{
  for(const [zmien,wzor] of [[w=>{w.dowod=null},/dowód/],[w=>{w.produkt='0'.repeat(40)},/innego numeru/],[w=>{w.stan='OK'},/nieznany stan/],[w=>{w.dostawa='2a66da10'},/pełnego numeru/],[w=>{w.waga='P1'},/z wagą/]]){
    const k=kopia();zmien(k.wpisy.find(w=>w.stan==='PASS'));assert.match(sprawdz(k).join(' '),wzor)
  }
  const k=kopia();k.wpisy.find(w=>w.stan==='NOT TESTED').stan='PASS';assert.ok(sprawdz(k).length)
})
