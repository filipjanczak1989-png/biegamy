import test from 'node:test'
import assert from 'node:assert/strict'
import {biblioteka,kalibracja,regulator,ruch,obserwacja} from './lab.mjs'
import {pokaz} from './ruch.mjs'
test('Katalog ma unikalne nazwy i jawny zakres analizy',()=>{
 assert.equal(biblioteka.length,40)
 for(const x of biblioteka){
  assert.equal(ruch(x.n),x)
  assert.equal(x.i<0,x.klasa==='C')
 }
 assert.equal(ruch('inne').klasa,'C')
})
test('Kalibracja od początku po zmianie kamery lub utracie osoby',()=>{
 const k=kalibracja(0),p=pokaz(0,0)
 const a=(t,pkt=p,w=640,j=128,n=1)=>k(pkt,t,w,600,j,n)
 for(const t of [0,300,600])assert.equal(a(t).ok,false)
 assert(a(900).ok)
 assert(!a(920,p,650).ok)
 assert(!a(940,null).ok)
 assert.match(a(960,p,640,12).tekst,/oświetlenie/)
 assert.match(a(980,p,640,120,2).tekst,/więcej/)
 assert.match(a(990,pokaz(2,0)).tekst,/bokiem/)
 p[27].q=.3
 assert.match(a(1000).tekst,/stóp/)
 p[27].q=.9;p[27].y=595
 assert.match(a(1100).tekst,/kroku/)
})
test('Regulator wycofuje obciążenie szybko i przywraca je dopiero po trzech oknach',()=>{
 const r=regulator(9)
 for(let i=0;i<24;i++)r.dodaj(100)
 assert.equal(r.hz,7)
 for(let i=0;i<71;i++)r.dodaj(15)
 assert.equal(r.hz,7)
 r.dodaj(15);assert.equal(r.hz,8)
})
test('Niska pewność wyklucza wskazówkę techniczną',()=>{
 const a=obserwacja(2)
 assert.deepEqual(a({pewnosc:62,v:99,opis:'Brak'},1000,null),{tekst:'Brak'})
})
