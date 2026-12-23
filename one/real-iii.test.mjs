import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from './convergence/swiat-fit.mjs'
const start=(Date.parse('2026-03-03T08:00:00Z')-Date.UTC(1989,11,31))/1000
const segment=(t,ms,cm)=>[t,ms,null,cm,null,null,null,null,null]
const lapy=[segment(start,100000,50010),segment(start+120,110500,50060)]
const q={lapy,potwierdzam:true,wersja:0}
test('Samodzielny GPX • dwie karty, izolacja, korekta, wycofanie i restart',async t=>{
  const x=await swiat(t),{s}=x
  let a=await x.wejdz('ania')
  const druga=await x.wejdz('ania'),ela=await x.wejdz('ela')
  for(const z of [{potwierdzam:false},{konto:'ela'},{lapy:[]},{lapy:[segment(start,1,1)]},{lapy:[[start,1000,1,100,null,null,null,null,null]]}]){
    assert.equal((await s.post('zapiszGpx',{...q,...z},a)).s,400)
  }
  assert.equal((await s.post('zapiszGpx',q,await x.wejdz('piotr','trener'))).s,403)
  const r=await Promise.all([a,druga].map(k=>s.ok('zapiszGpx',q,k)))
  assert.deepEqual(r.map(w=>w.powtorzenie).sort(),[false,true])
  const id=r[0].id
  assert.equal((await x.dziennik(ela)).wpisy.length,0)
  assert.equal((await s.post('zapiszGpx',{...q,wersja:1,lapy:[segment(start,111000,50000)]},a)).s,409)
  await x.restart()
  a=await x.wejdz('ania')
  const m=await x.dziennik(a)
  assert.equal(m.wpisy.length,1)
  const [w]=m.wpisy
  assert.deepEqual([w.id,w.metry,w.czas,w.ruch,w.lukaMs,w.zrodlo],[id,1001,231,null,20000,'recznie'])
  await x.sport(a)
  await s.ok('koryguj',{id,dostawca:'gpx',wersja:m.wersja,operacja:'dystans',metry:1004},a)
  assert.ok((await s.ok('zapiszGpx',q,a)).powtorzenie)
  assert.equal((await x.dziennik(a)).wpisy[0].metry,1004)
  await s.ok('koryguj',{id,dostawca:'gpx',wersja:m.wersja+1,operacja:'wycofaj'},a)
  assert.equal((await s.post('zapiszGpx',q,a)).s,409)
  assert.equal((await x.dziennik(a)).wpisy.length,0)
})
test('GPX • brak dopuszczenia organizacji',async t=>{
  const x=await swiat(t,{dopusc:false}),a=await x.wejdz('ania')
  assert.equal((await x.s.post('zapiszGpx',q,a)).s,403)
  assert.deepEqual((await x.dziennik(a)).wpisy,[])
})

test('Generator BiegaMy i odtworzenie etykiety po restarcie',async t=>{
  const x=await swiat(t),{s}=x
  let a=await x.wejdz('ania')
  const dane={dystans:'10k',dataStartu:'2027-03-21',dniWTygodniu:4,km:30,tempo:300,cel:null,bol:0}
  const przed=await s.ok('wlasne',{},a)
  const plan=await s.ok('generator',dane,a)
  assert.ok(plan.ok&&plan.treningi.length>=70)
  const ostrozny=await s.ok('generator',{...dane,bol:3},a)
  assert.equal(ostrozny.meta.objetosciFaktyczne[0],0)
  assert.notEqual(ostrozny.plan.ai_warnings,plan.plan.ai_warnings)
  assert.equal((await s.ok('generator',{...dane,dataStartu:'2026-12-24'},a)).ok,false)
  assert.equal((await s.post('generator',{...dane,dataStartu:'2027-02-30'},a)).s,400)
  assert.deepEqual(await s.ok('wlasne',{},a),przed)
  const danePorcji={gramy:130,kcal:300,bialko:5,tluszcz:12,wegle:43}
  const data='2026-12-23'
  await s.ok('porcja',{...danePorcji,data,pora:0,klucz:'a'.repeat(32)},a)
  const {lista}=await s.ok('posilkiDnia',{data},a)
  const ref={data,nr:lista[0].nr}
  await x.restart()
  a=await x.wejdz('ania')
  assert.deepEqual(await s.ok('etykietaPorcji',ref,a),danePorcji)
  assert.equal((await s.post('etykietaPorcji',ref,await x.wejdz('ela'))).s,404)
  assert.deepEqual((await s.ok('posilkiDnia',{data},a)).lista,lista)
})

test('Ulubione własne przepisy • wersja, prywatność, restart i usunięcie',async t=>{
  const x=await swiat(t),{s}=x
  let a=await x.wejdz('ania')
  const data='2026-12-23'
  const zapisz=q=>s.ok('kuchnia',{data,...q},a)
  await zapisz({title:'Płatki',wersja:0,kcal:300,bialko:10,tluszcz:5,wegle:55})
  const k=await zapisz({title:'Owsianka',instrukcja:'Wymieszaj.',wersja:1,ingredients:[{id:1,gramy:50}]})
  const q={rodzaj:'reczny',przepis_id:k.przepisy[0].id,ulubiony:true,wersja:2}
  const wynik=await zapisz(q)
  assert.deepEqual(await zapisz(q),wynik)
  assert.equal((await s.post('kuchnia',{data,...q,ulubiony:false},a)).s,409)
  await x.restart()
  a=await x.wejdz('ania')
  assert.deepEqual((await s.ok('kuchnia',{},a)).ulubione,[{rodzaj:'reczny',przepis_id:q.przepis_id}])
  assert.equal((await s.ok('kuchnia',{},await x.wejdz('ela'))).ulubione,undefined)
  assert.deepEqual((await zapisz({...q,wersja:3,ulubiony:false})).ulubione,[])
})
