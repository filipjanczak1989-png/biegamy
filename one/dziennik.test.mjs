import test from 'node:test'
import assert from 'node:assert/strict'
import {dziennik} from './dziennik.mjs'
const t={id:'a',utc:Date.parse('2025-12-31T23:10:00Z'),strefa:'Europe/Warsaw',metry:5000,czas:1670,ruch:1500}
test('5 km w 25 minut ruchu plus 170 sekund postoju po lokalnej zmianie roku',()=>{
  const d=dziennik(),a=d.otworz('bm','demo')
  const dodaj=a.port('gps','zegarek')
  assert.equal(dodaj(t),'zapisano')
  assert.equal(dodaj({...t}),'powtorzenie')
  assert.equal(dodaj({...t,metry:5500}),'konflikt')
  assert.equal(a.raport('2025-12').liczba,0)
  assert.deepEqual(a.raport('2026-01-01'),{metry:5000,ruch:1500,czas:1670,liczba:1,tempo:300,kmh:12,doSprawdzenia:0,wirtualne:0})
  assert.equal(d.otworz('bm','inne').raport('2026').liczba,0)
  assert.equal(d.otworz('fit','demo').raport('2026').liczba,0)
})
test('dwa importy, przesunięcie zegara, ponowienie i niezależny drugi trening',()=>{
  const a=dziennik().otworz('bm','demo')
  a.port('gps','telefon')(t)
  const importuj=a.port('sprzet','zegarek')
  const drugie={...t,id:'drugie',utc:t.utc+100000,metry:4990}
  assert.equal(importuj(drugie),'do sprawdzenia')
  assert.equal(importuj(drugie),'powtorzenie')
  assert.equal(a.raport('2026').metry,5000)
  assert.equal(a.raport('2026').doSprawdzenia,1)
  assert.equal(importuj({...t,id:'trzecie',utc:t.utc+3600000}),'zapisano')
  assert.equal(a.raport('2026').metry,10000)
})
test('czas letni i zimowy zachowują dwa różne wysiłki w tej samej godzinie lokalnej',()=>{
  const a=dziennik().otworz('bm','demo')
  const port=a.port('recznie','panel')
  for(const godz of ['00','01'])port({...t,id:godz,utc:Date.parse('2026-10-25T'+godz+':10:00Z')})
  assert.equal(a.raport('2026-10-25').liczba,2)
})
test('gra i symulator pozostają odrębne przy wszystkich ponowieniach',()=>{
  const a=dziennik().otworz('bm','demo')
  for(const z of ['gra','symulacja']){
    const port=a.port(z,z)
    for(let i=0;i<100;i++)port(t)
    assert.throws(()=>port({...t,zrodlo:'gps'}))
  }
  assert.equal(a.raport('2026').metry,0)
  assert.equal(a.raport('2026').wirtualne,2)
})
test('brakujące pomiary, nieprawidłowe daty i dzielenie przez zero',()=>{
  for(const ruch of [null,0]){
    const a=dziennik().otworz('bm','demo'),dodaj=a.port('gps','telefon')
    for(const blad of [{ruch:2000},{czas:0},{strefa:'nieznana'},{metry:-1},{metry:NaN},{ruch:Infinity}])assert.throws(()=>dodaj({...t,...blad}))
    assert.throws(()=>a.raport('2026-02-29'))
    dodaj({...t,ruch})
    assert.equal(a.raport('2026').tempo,null)
    assert.equal(a.raport('2026').kmh,null)
  }
})

test('osobne przestrzenie importu i granice lokalnego roku',()=>{
  const a=dziennik().otworz('bm','demo')
  a.port('gps','pierwszy')(t)
  assert.equal(a.port('sprzet','drugie')(t),'do sprawdzenia')
  assert.equal(a.port('symulacja','drugie')(t),'wirtualne')
  assert.equal(a.raport('2026').liczba,1)
  const port=a.port('recznie','archiwum')
  assert.throws(()=>port({...t,utc:Date.parse('2099-12-31T23:59:00Z')}))
  port({...t,utc:Date.parse('1999-12-31T20:00:00Z')})
  assert.equal(a.raport('1999').liczba,1)
})
