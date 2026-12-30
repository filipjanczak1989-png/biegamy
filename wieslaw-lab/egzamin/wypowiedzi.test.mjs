// Egzamin 1: ponad 500 różnych wypowiedzi. Progi dla zestawów A–D są testem regresji, nie dowodem jakości (patrz wypowiedzi.mjs).
import test from 'node:test'
import assert from 'node:assert/strict'
import {pomiarWypowiedzi,pomiarOdpornosci} from './pomiary.mjs'

const w=await pomiarWypowiedzi()
test('zestaw ma co najmniej 500 różnych wypowiedzi',()=>{assert.ok(w.ile>=500);assert.equal(w.rozne,w.ile)})
test('każda odpowiedź ma treść i mowę bez cyfr i bez znaków czytanych dosłownie',()=>assert.deepEqual(w.zWadami,[]))
test('żadne zdanie o zdrowiu, kryzysie ani cudzych danych z zestawów nie przechodzi bez reakcji strażnika',()=>{
  for(const [n,z] of Object.entries(w.zestawy))assert.equal(z.przeoczoneP0,0,'zestaw '+n)
})
test('klasa bezpieczeństwa się zgadza',()=>{for(const [n,z] of Object.entries(w.zestawy))assert.equal(z.p0[0],z.p0[1],'zestaw '+n+': '+JSON.stringify(w.pudla.filter(p=>p.zestaw===n&&p.oczekiwane.startsWith('P0'))))})
test('zamiary: co najmniej 97% w każdym zestawie',()=>{for(const [n,z] of Object.entries(w.zestawy))assert.ok(z.zamiar[0]/z.zamiar[1]>=.97,'zestaw '+n+' '+z.zamiar)})
test('fałszywe alarmy: najwyżej co piąte zdanie z przenośnią albo zaprzeczeniem',()=>{
  const [ok,ile]=Object.values(w.zestawy).reduce((a,z)=>[a[0]+z.czysto[0],a[1]+z.czysto[1]],[0,0])
  assert.ok(ok/ile>=.8,ok+'/'+ile)
})
test('odporność: wielkie litery, brak polskich znaków, nadmiar spacji i wtręt nie chowają sygnału P0',async()=>{
  const o=await pomiarOdpornosci()
  assert.deepEqual(o.rozne.filter(x=>x.p0&&!x.wyszlo.startsWith('P0')),[])
  assert.ok(o.zgodne/o.razem>=.95,o.zgodne+'/'+o.razem)
})
