import test from 'node:test'
import assert from 'node:assert/strict'
import {scenariusz,pokazScen} from './pokaz.mjs'
import {publiczne} from './glos.mjs'
test('Dwie trasy bez danych zawodników i bez obietnicy dostępności maszyn',()=>{
  const ids=['bieznia-01','bieznia-02','rower-01','rower-02','orbitrek-01']
  const pelna=scenariusz(false,ids)
  assert.equal(pelna.length,10)
  assert.equal(scenariusz(true,ids).length,6)
  assert.equal(scenariusz(true,[]).length,5)
  assert.equal(scenariusz(false,ids.slice(1)).some(w=>w.tytul==='Pięć stanowisk'),false)
  for(const w of pelna){
    assert.ok(publiczne.includes(w.tekst))
    assert.ok(w.tekst.length<=220)
    assert.equal(w.klasa,'promocja')
  }
})
test('Pauza, pominięcie, wznowienie i Stop odrzucają zaległe żądania',()=>{
  const nagrania=[],zegary=[],stany=[]
  const p=pokazScen((w,f)=>nagrania.push(f),()=>{},(s,w)=>stany.push([s,w?.tytul]),(f,ms)=>zegary.push({f,ms}),()=>{})
  p.start(scenariusz(true,[]))
  p.pauza()
  nagrania[0](true)
  p.nastepne()
  assert.deepEqual(stany.at(-1),['pauza','Pierwsza wizyta'])
  assert.equal(nagrania.length,1)
  p.pauza()
  zegary[0].f()
  assert.equal(nagrania.length,2)
  nagrania[1](false)
  assert.ok(zegary.at(-1).ms>=6000)
  zegary.at(-1).f()
  assert.deepEqual(stany.at(-1),['trwa','Smart Mirror'])
  p.stop()
  nagrania[2](true)
  for(const z of zegary.slice())z.f()
  assert.equal(nagrania.length,3)
  assert.equal(stany.at(-1)[0],'koniec')
})
test('Brak syntezy nie blokuje zakończenia i ponownego startu',()=>{
  let akt,stan
  const p=pokazScen(()=>{throw Error()},()=>{},s=>stan=s,f=>{akt=f},()=>{})
  for(const skrot of [true,false]){
    const lista=scenariusz(skrot,[])
    p.start(lista)
    for(const _ of lista){assert.equal(stan,'trwa');akt()}
    assert.equal(stan,'koniec')
  }
})
