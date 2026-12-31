process.env.TZ='Europe/Warsaw'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {audyt,tabela,stara,nowa,faktyOne,oneMaOdczucia} from './odbior/audyt-odznak.mjs'
import {GRUPY,ROWER,PROPOZYCJE,UWAGI} from './odbior/odznaki-propozycje.mjs'
const w=await audyt(),po=f=>w.filter(f).map(x=>x.id),czytaj=p=>readFileSync(new URL(p,import.meta.url),'utf8')
const bieg=(km,tempo,o={})=>[{dzien:'2027-01-20',km,tempo,typ:'Spokojny',h:12,m:0,feel:null,...o}]
test('144 odznaki, 111 reguł działa i trzyma próg w starej aplikacji',()=>{
  assert.equal(w.length,144)
  const z=w.filter(x=>x.stara!==undefined)
  assert.equal(z.length,111)
  assert.ok(z.every(x=>x.stara&&!x.podProgiem&&!x.onePodProgiem))
  assert.deepEqual(po(x=>x.stara===undefined&&!['brak','baza'].includes(x.regula)),[])
})
test('One podaje regułom cztery liczby i dlatego nie przyzna jedenastu odznak',()=>{
  assert.deepEqual(faktyOne,['wyslane','wygrane','znajomi','obserwowani']);assert.equal(oneMaOdczucia,false)
  assert.equal(po(x=>x.one===false).length,11);assert.equal(po(x=>x.dostepnosc==='tak').length,98)
})
test('31 odznak bez reguły ma grupę, uwagę i propozycję',()=>{
  const bez=po(x=>x.regula==='brak');assert.equal(bez.length,31)
  assert.deepEqual(Object.values(GRUPY).flat().sort(),[...bez].sort())
  assert.ok(bez.every(id=>UWAGI[id]&&PROPOZYCJE[id]))
  const znane=new Set(w.map(x=>x.id));assert.ok([...Object.keys(UWAGI),...Object.keys(PROPOZYCJE)].every(id=>znane.has(id)))
})
test('uwagi o rozjazdach opisu i reguły wynikają z uruchomienia',async()=>{
  assert.equal(ROWER.length,13);assert.equal(po(x=>x.tylkoWOkresie).length,26)
  assert.ok(ROWER.filter(id=>id!=='urodzinowy_run').every(id=>w.find(x=>x.id===id).rower))
  assert.ok((await stara(bieg(1,360,{typ:'Rower'}),{urodziny:'1980-01-20'})).has('urodzinowy_run'))
  assert.deepEqual([...await nowa(bieg(5,150,{typ:'Rower'}))],[])
  assert.ok(!(await stara(bieg(10,240))).has('sub_25'))
  const noc=await stara(bieg(5,360,{h:0,m:30}));assert.ok(noc.has('nocny_wojownik')&&noc.has('early_bird'))
  assert.ok(!(await stara(bieg(101,360))).has('setka_dokladna'))
  assert.ok((await stara(bieg(.95,360))).has('tylko_jeden'))
  const sila=[18,19,20].flatMap(d=>bieg(0,360,{dzien:'2027-01-'+d,typ:'Siła'}))
  assert.ok((await stara(sila)).has('3_z_rzedu'));assert.ok(!(await nowa(sila)).has('3_z_rzedu'))
})
test('raport i kontrakt są świeże i pełne',()=>{
  assert.ok(czytaj('./ODZNAKI-AUDYT.md').includes(tabela(w)))
  assert.deepEqual(JSON.parse(czytaj('./audyt-odznak.json')).odznaki,JSON.parse(JSON.stringify(w)))
  assert.equal(tabela(w).split('\n').length,146)
})
