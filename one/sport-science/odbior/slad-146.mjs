// F16 i F20: czy próg sprzecznego śladu w Fair Play jest tym samym progiem, którym One 1.4.6 ostrzega. KOPIA=<czyste wydanie> node --test odbior/slad-146.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {sladSprzeczny,przeglad} from '../zasady-wysilku.mjs'
const {sladObokLicznika}=await import(process.env.KOPIA+'/one/lapy.mjs')
// Ślad na południku: 1 m to 1/111194,9 stopnia (promień 6 371 000 m jak w One). Licznik i ślad rosną równo przez 100 próbek.
const probki=(licznik,slad)=>Array.from({length:101},(_,i)=>({t:i*10,cm:licznik*i,sz:50+slad*i/100/(6371000*Math.PI/180),dl:20}))
test('granica 300 m i 25% taka sama w One i w Fair Play',()=>{
  let n=0;for(const l of [800,1000,1199,1200,1201,3000,5000,10000,42195])for(const s of [0,1,l-301,l-299,l+299,l+301,Math.floor(l*.75)-2,Math.ceil(l*.75)+2,Math.floor(l/.75)-2,Math.ceil(l/.75)+2,l*2,l]){if(s<0)continue
    const one=!!sladObokLicznika(probki(l,s)),my=sladSprzeczny({metry:l,slad:s,miejsce:'teren'});assert.equal(my,one,JSON.stringify({l,s,one,my}));n++}
  assert.ok(n>90);console.log('SPRAWDZEŃ',n)
})
test('F16 i F20: aktywność zostaje, rekord i klasyfikacja czekają',()=>{
  const p=(slad,metry=5000)=>({id:'a',zapisano:0,utc:0,czas:1500,ruch:null,metry,zrodlo:'sprzet',dyscyplina:'bieg',miejsce:'teren',luki:0,slad,poprawki:[]})
  for(const [n,x] of [['F16: pozycja zamrożona',p(0)],['F20: ślad podwojony',p(10000)]]){const [w]=przeglad([x]);assert.deepEqual(w.dziennik,['a'],n);assert.equal(w.czesci[0].rekord.stan,'do wyjaśnienia',n);assert.equal(w.doKlasyfikacji[0].klasyfikacja.stan,'do wyjaśnienia',n)}
})
