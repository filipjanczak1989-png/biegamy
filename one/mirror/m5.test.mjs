import {test} from 'node:test'
import assert from 'node:assert/strict'
import {kalibracja} from './lab.mjs'
import {licznik,pokaz} from './ruch.mjs'
import {rejestr} from './diagnostyka.mjs'
function start(i){
 const k=kalibracja(i)
 for(let t=0;t<=1000;t+=100)assert.equal(k(pokaz(i,0),t,640,600,128).ok,t>=850)
 return (t,p,n=1)=>k(p,t,640,600,128,n,true)
}
test('Jedna słaba próbka nie wymaga 850 ms, dwie już tak',()=>{
 const k=start(0),p=pokaz(0,0),z=pokaz(0,0)
 z[25].q=z[26].q=.1
 assert(k(1100,z).pauza)
 assert(k(1200,p).ok)
 assert(k(1300,z).pauza)
 assert(!k(1400,z).pauza)
 assert(!k(1500,p).ok)
})
test('Osoba znika, pojawia się druga lub występuje przerwa → pełna kalibracja',()=>{
 for(const [t,n] of [[1100,0],[1100,2],[1401,1]]){
  const k=start(0),p=pokaz(0,0),z=k(t,n?p:null,n)
  assert(!z.ok&&!z.pauza)
  assert(!k(t+100,p).ok)
 }
})
test('Potwierdzony dół przeżywa lukę, pojedynczy obraz dołu nie wystarcza',()=>{
 for(const [ile,dt,cel] of [[2,200,1],[1,200,0],[2,401,0]]){
  const l=licznik(0),a=pokaz(0,0),b=pokaz(0,.5)
  l(a,0);l(a,100)
  if(ile===2)l(b,500)
  l(b,600);l(null,700,{pauza:true})
  l(a,600+dt);assert.equal(l(a,700+dt).ile,cel)
 }
})
test('Deska nie dolicza luki ani pierwszej obserwacji po niej',()=>{
 const l=licznik(9),p=pokaz(9,0)
 l(p,0);l(p,100);l(null,200,{pauza:true});l(p,300)
 assert.equal(l(p,400).czas,200)
})
test('Orientacja na granicy nie staje się nowym trwałym ustawieniem',()=>{
 const k=start(0),p=pokaz(0,0)
 p[12].x=p[11].x+84
 assert(k(1100,p).ok)
 assert(!k(1400,p).ok)
 assert(!k(1500,pokaz(0,0)).ok)
})
test('Eksport zawiera agregaty i kody, bez tekstów wejścia i punktów',()=>{
 const r=rejestr(0)
 for(let j=0;j<800;j++)r.zmierz(j*150,{ile:0,pewnosc:0,faza:'Ustawienie'},'tekst prywatny',j%2,j)
 const a=r.wynik()
 assert(!JSON.stringify(a).includes('prywatny'))
 assert.equal(a.przebieg.length,250);assert.equal(a.utraconeKlatki,799)
 assert.equal(a.hz,6.7);assert.equal(a.odrzucone,800)
})
test('Pojedynczy powrót prosi o obraz, wyjście z fazy ostrzega bez zaliczenia',()=>{
 const l=licznik(0),d=rejestr(0)
 for(const [t,f] of [[0,0],[100,0],[400,.5],[500,.5],[700,0],[810,.5]]){
  const z=l(pokaz(0,f),t)
  d.zmierz(t,z)
  assert.equal(z.ile,0)
  if(t===700)assert.equal(z.sprawdz,true)
 }
 assert.equal(d.tempo,true)
 assert.equal(d.wynik().niepotwierdzone,1)
})
