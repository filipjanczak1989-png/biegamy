import test from 'node:test'
import assert from 'node:assert/strict'
import {IMIE,ODMIANA,ZWROTY,bezZwrotu} from './czeslaw/tozsamosc.mjs'
import {normalizuj} from './czeslaw/jezyk.mjs'
test('Oficjalne formy i pełne wołacze, bez zmiany słów rozmówcy',()=>{
  assert.equal(IMIE,'Wiesław')
  assert.deepEqual(Object.values(ODMIANA),['Wiesław','Wiesława','Wiesławowi','Wiesława','Wiesławem','Wiesławie','Wiesławie'])
  for(const imie of [...ZWROTY,'Czeslaw','Czeslawie']){
    for(const tekst of [imie+', co mam jutro?', 'Co mam jutro, '+imie+'?',imie.toUpperCase()+'! Co mam jutro?']){
      const n=normalizuj(tekst)
      assert.equal(n.oryginal,tekst)
      assert.equal(normalizuj(bezZwrotu(tekst)).kanon,normalizuj('Co mam jutro?').kanon,tekst)
    }
  }
  assert.equal(bezZwrotu('Co robi Wiesław?'),'Co robi Wiesław?')
  assert.match(normalizuj('Co robi Wiesław?').kanon,/wieslaw/)
  assert.equal(bezZwrotu('Wieśku!'),'cześć')
})

test('Źródło nazwy nie importuje silnika, bazy ani usług',async()=>{
  const {readFileSync}=await import('node:fs')
  const s=readFileSync(new URL('./czeslaw/tozsamosc.mjs',import.meta.url),'utf8')
  assert.doesNotMatch(s,/\b(import|require|fetch|process|localStorage|sessionStorage|document|window|DatabaseSync)\b/)
})
