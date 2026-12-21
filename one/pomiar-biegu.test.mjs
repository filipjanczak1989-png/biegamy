import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {klub} from './klub.mjs'
import {platforma} from './platforma.mjs'
import {dane} from './dane.mjs'

const cel='b2'
const bieg={cel,data:'2026-03-03',typ:'Interwały',metry:2000,id:null,wersja:0,odcinki:[
  {rodzaj:'Rozgrzewka',sekundy:300,przerwa:0,powtorzenia:1,tempo:null},
  {rodzaj:'Interwał',metry:1000,przerwa:0,powtorzenia:2,truchtSek:60,tempo:205,tempoDo:210}
]}
const q={plan:1,nr:0,etap:2,raz:1,metry:1000,sekundy:205}
function start(t,plik=':memory:'){
  const k=klub(plik)
  t.after(()=>k.zamknij())
  const p=platforma(dane)
  const c=p.otworz('demo','bm','trener'),s=p.otworz(cel,'bm','zawodnik')
  const go=(d={},id=s)=>k.terminy.pomiar(p,id,{...q,...d})
  const czytaj=(id=s,x={})=>k.terminy.pomiary(p,id,{plan:1,...x})
  const plan=d=>k.terminy.zapisz(p,c,{...bieg,...d})
  return {p,c,s,go,czytaj,plan,k}
}
test('Niepełna seria, dodatkowy etap, obie granice tempa i konflikt korekty',t=>{
  const {go,czytaj,plan,c}=start(t)
  plan()
  assert.equal(go().nr,1)
  let ponownie
  assert.doesNotThrow(()=>{ponownie=go()})
  assert.deepEqual(ponownie,{nr:1,powtorzenie:true})
  assert.throws(()=>go({sekundy:211}),{kod:409})
  assert.deepEqual(czytaj(),czytaj(c,{cel}))
  assert.equal(czytaj().wpisy[0].ocena,'W zakresie')
  go({nr:1,raz:2,sekundy:210})
  go({nr:2,etap:0,metry:null,sekundy:44})
  go({nr:3,etap:1,metry:null,sekundy:250})
  go({nr:4,sekundy:211})
  const r=czytaj()
  assert.deepEqual(r.wpisy.map(w=>w.ocena),['Wolniej','W zakresie','Bez dopasowania','Brak tempa'])
  assert.equal(r.wpisy[3].roznica,-50)
  assert.equal(r.historia.length,5)
  assert.equal(r.historia[0].sekundy,205)
})
test('Brak zapisu u trenera, po wycofaniu zgody i dla nieistniejącego powtórzenia',t=>{
  const {go,czytaj,plan,c,s,p}=start(t)
  plan()
  assert.throws(()=>go({},c),{kod:403})
  for(const z of [{cel},{raz:3},{etap:3},{raz:0},{sekundy:0},{metry:0},{metry:null,sekundy:null},{zrodlo:'gps'},{nr:-1}]){
    assert.throws(()=>go(z),{kod:400})
  }
  assert.equal(czytaj().nr,0)
  go()
  p.wykonaj(s,'zgoda',{tak:false})
  assert.throws(()=>czytaj(c,{cel}),{kod:403})
  assert.throws(()=>go({nr:1}),{kod:403})
})
test('Korekta planu nie przenosi starych pomiarów, dwa połączenia i ponowne otwarcie SQLite',t=>{
  const plik=join(mkdtempSync(join(tmpdir(),'odcinki-')),'klub.db')
  const a=start(t,plik)
  a.plan()
  const b=start(t,plik)
  a.go()
  assert.throws(()=>b.go({metry:500}),{kod:409})
  b.go({nr:1,metry:500})
  a.plan({id:1,wersja:1,data:'2026-03-04'})
  assert.throws(()=>a.go({nr:2}),{kod:409})
  const r=start(t,plik)
  assert.equal(r.czytaj().wpisy[0].roznica,-500)
  assert.equal(r.czytaj(r.s,{plan:2}).nr,0)
  assert.throws(()=>r.czytaj(r.p.otworz('demo','bm','zawodnik')),{kod:404})
})

test('Podsumowanie serii liczy wyłącznie aktualne pomiary tego etapu z obiema miarami',t=>{
  const {go,czytaj,plan,c}=start(t)
  plan()
  assert.deepEqual(czytaj().serie,[])
  go({sekundy:211})
  go({nr:1,raz:2,sekundy:null})
  go({nr:2,etap:0,sekundy:100})
  go({nr:3,etap:1,sekundy:300})
  const jeden={etap:2,zapisano:2,zTempem:1,wCelu:0,tempo:211}
  assert.deepEqual(czytaj(c,{cel}).serie,[jeden])
  go({nr:4,sekundy:205})
  go({nr:5,raz:2,metry:500,sekundy:110})
  assert.deepEqual(czytaj().serie,[{...jeden,zTempem:2,wCelu:1,tempo:210}])
  go({nr:6,metry:null})
  go({nr:7,raz:2,metry:null})
  assert.deepEqual(czytaj().serie,[{...jeden,zTempem:0,tempo:null}])
})
test('Powtórzenia na czas bez celu tempa nie są oceniane jako nieudane',t=>{
  const {go,czytaj,plan}=start(t)
  plan({metry:null,odcinki:[{...bieg.odcinki[0],powtorzenia:2}]})
  go({etap:1})
  assert.deepEqual(czytaj().serie,[{etap:1,zapisano:1,zTempem:1,wCelu:null,tempo:205}])
})
