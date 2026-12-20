import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {porownaj,zestawienie} from './zaleznosci.mjs'

const plik=n=>readFileSync(new URL(n,import.meta.url),'utf8').replaceAll('\r','')
const baza=JSON.parse(plik('stan-6153e820.json'))
test('Porównanie zachowuje wszystkie identyfikatory i klasyfikację punktu odbioru',()=>{
  const ile=stan=>Object.values(baza).filter(w=>w===stan).length
  assert.deepEqual(['Demonstrator','W trakcie','Nie rozpoczęto','Przetestowano integracyjnie','Wymaga sprzętu','Wymaga zgody'].map(ile),[79,41,30,15,9,5])
  const s=plik('BIEGAMY_MASTER_REQUIREMENTS.md')
  assert.equal(zestawienie(),plik('POROWNANIE_IX.md'))
  assert.throws(()=>porownaj(s.replace(/^APP-001 .*$/m,''),baza))
  assert.throws(()=>porownaj(s.replace('APP-001 |','APP-002 |'),baza))
})
test('Innowacje poza mianownikiem, zależności prowadzą do rzeczywistych wymagań',()=>{
  const wykaz=plik('INNOWACJE.md').split('\n').filter(l=>/^INN-/.test(l))
  assert.equal(wykaz.length,15)
  wykaz.forEach((l,i)=>{
    const [id,,powiazania,proba,granica]=l.split(' | ')
    assert.equal(id,'INN-'+String(i+1).padStart(2,'0'))
    assert.ok(proba&&granica&&!baza[id])
    for(const z of powiazania.split(', '))assert.ok(baza[z],z)
  })
})
