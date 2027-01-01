import test from 'node:test'
import assert from 'node:assert/strict'
import {klub} from './klub.mjs'
import {platforma} from './platforma.mjs'
import {dane,laboratoriumFit} from './dane.mjs'

// Rozgrzewka, zawody i schłodzenie z zegarka, a telefon nagrał wszystko jednym ciągiem. Po zamianie na pomiar z telefonu
// żadna z części nie może wejść do dziennika drugi raz bez pytania, także wtedy, gdy wpis zaczyna się od ostatniej.
const U=Date.parse('2026-06-03T07:00Z'),CZESCI=[[0,2000,720],[1800,10000,2700],[5100,1500,600]]
for(const pierwsza of [0,1,2])test('po zamianie na dłuższy pomiar One pyta o każdą jego część, pierwsza była '+(pierwsza+1),t=>{
  const k=klub(':memory:',laboratoriumFit);t.after(()=>k.zamknij())
  const p=platforma(dane,()=>Date.parse('2026-07-01T12:00Z'),null,null,k.korekty,k.wyniki,k.importy.odczyt),s=p.otworz('b2','bm','zawodnik')
  const zegarek=([o,metry,czas])=>k.importy.zrodlo(p,s,'intervals',[{id:'i'+o,utc:U+o*1000,metry,czas,strefa:'Europe/Warsaw',ruch:null,zrodlo:'sprzet'}])[0].stan
  assert.equal(zegarek(CZESCI[pierwsza]),'zapisana')
  k.importy.telefon(p,s,{id:'t',utc:U,metry:13700,czas:5700,strefa:'Europe/Warsaw',ruch:4100},{zamiast:true})
  for(const c of CZESCI)if(c!==CZESCI[pierwsza])assert.equal(zegarek(c),'kolizja')
  // Trening z innej pory nadal wchodzi bez pytania.
  assert.equal(zegarek([40000,6000,2000]),'zapisana')
  const {wpisy}=p.wykonaj(s,'porownaj',{})
  assert.deepEqual(wpisy.map(x=>x.metry).sort(),[13700,6000])
  // Podpisany start wpisu zostaje, a prawdziwa pora nowego pomiaru jest obok.
  assert.equal(wpisy.find(x=>x.metry===13700).utc,U+CZESCI[pierwsza][0]*1000)
})
