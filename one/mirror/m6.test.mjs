import test from 'node:test'
import assert from 'node:assert/strict'
import {porownaj,rejestr} from './diagnostyka.mjs'
import {regulator} from './lab.mjs'
import {licznik,pokaz} from './ruch.mjs'

test('Obserwator i korekta to różne liczby. Brak automatu nie daje zera',()=>{
 const d=rejestr(0)
 for(const n of [0,1,2])d.zmierz(n*150,{ile:0,pewnosc:0},'prywatny tekst',true)
 d.zmierz(500,{ile:1,pewnosc:90,faza:'Pozycja startowa'})
 const r=porownaj(1,2,3,d.wynik())
 assert.equal(r.roznica,-1);assert.equal(r.zatwierdzono,3)
 assert.equal(r.przerwy,1);assert.equal(r.odrzucone,3)
 assert(!JSON.stringify(r).includes('prywatny'))
 assert.equal(porownaj(1,0,0,null).roznica,null)
 assert.throws(()=>porownaj(1,NaN,0,null))
 assert.equal(porownaj(6,60,58,null).jednostka,'s')
})
test('Profil uwzględnia rzeczywiste odstępy, nawet przy tanim modelu',()=>{
 const r=regulator(12)
 for(let i=0;i<24;i++)r.dodaj(15,i*230)
 assert.equal(r.poziom,'niski')
 for(let i=24;i<48;i++)r.dodaj(15,6000+i*100)
 assert.equal(r.poziom,'pełny')
})
test('Podniesienie tylko jednego ramienia nie potwierdza pełnego ruchu',()=>{
 const l=licznik(6)
 for(let j=0;j<90;j++){
  const p=pokaz(6,j/22)
  p[14]=pokaz(6,0)[14]
  assert.equal(l(p,100*j).ile,0)
 }
})
