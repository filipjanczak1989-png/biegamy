import {test} from 'node:test'
import assert from 'node:assert/strict'
import {sesja} from '../next-lokalny/czeslaw-next/body/sesja.mjs'
test('Next w One prowadzi obie serie z pauzą i przerwą',()=>{
  let t=0
  const s=sesja({program:'mobilnosc',kamera:false},()=>t)
  for(let i=0;i<2;i++){
    assert.equal(s.stan().faza,'pokaz')
    t+=5000
    s.krok()
    s.krok('pauza')
    assert.equal(s.krok('dodaj').wartosc,0)
    s.krok('wznow')
    for(let n=0;n<8;n++)s.krok('dodaj')
    if(!i){
      assert.equal(s.stan().faza,'przerwa')
      t+=10000
      s.krok()
    }
  }
  assert.equal(s.stan().faza,'koniec')
  assert.equal(s.raport().length,2)
})
