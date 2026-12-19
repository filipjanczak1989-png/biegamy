import test from 'node:test'
import assert from 'node:assert/strict'
import {dane} from './dane.mjs'
import {platforma} from './platforma.mjs'

import {grupa} from './zespol.mjs'
for(const n of [5,25,100,500])test('wybór, zamiana dni i odczyt zespołu '+n,()=>{
  const p=platforma(grupa(n))
  const s=p.otworz('demo','bm','trener')
  const wywolaj=q=>p.wykonaj(s,'pulpit',q)
  const poprzedni=p.wykonaj(s,'plan')
  const lista=wywolaj({})
  assert.equal(lista.liczba,n)
  assert.equal(lista.osoby.length,Math.min(n,12))
  assert.deepEqual(Object.keys(lista.osoby[0]),['id','nazwa','wersja'])
  assert.equal(wywolaj({tekst:'brak'}).liczba,0)
  assert.throws(()=>wywolaj({strona:-1}),{kod:400})
  const cel='test'+n
  const strona=Math.ceil(n/12)-1
  const a=wywolaj({strona,cel}).profil
  assert.equal(a.id,cel)
  const q={cel,z:cel,wersja:1,wersjaZ:1,dzien:1,przenies:0}
  assert.throws(()=>p.wykonaj(s,'szkic',{...q,przenies:7}),{kod:400})
  p.wykonaj(s,'szkic',q)
  const zmiana=wywolaj({tekst:a.nazwa}).profil
  assert.equal(zmiana.id,cel)
  assert.deepEqual(zmiana.plan,a.plan)
  assert.equal(zmiana.szkic.plan[0],a.plan[1])
  p.wykonaj(s,'zatwierdz',{cel,wersja:2})
  assert.equal(wywolaj({strona,cel}).profil.plan[1],a.plan[0])
  const pomiar=f=>{
    const t=[]
    for(let i=0;i<100;i++){
      const start=performance.now()
      f()
      t.push(performance.now()-start)
    }
    return t.sort((a,b)=>a-b)[94].toFixed(3)
  }
  const rozmiar=x=>Buffer.byteLength(JSON.stringify(x))
  console.log(n,rozmiar(poprzedni),rozmiar(lista),pomiar(()=>p.wykonaj(s,'plan')),pomiar(()=>wywolaj({cel,strona})))
})
test('zmiana zgody usuwa profil także z wyszukania i skrótu',()=>{
  const p=platforma(dane)
  const s=p.otworz('demo','bm','trener')
  const b=p.otworz('b2','bm','zawodnik')
  assert.equal(p.wykonaj(s,'pulpit',{cel:'b2'}).profil.id,'b2')
  p.wykonaj(b,'zgoda',{tak:false})
  assert.equal(p.wykonaj(s,'pulpit',{tekst:'02',cel:'b2'}).profil,undefined)
  assert.equal(p.wykonaj(s,'pulpit',{cel:'b2'}).profil.id,'demo')
  assert.throws(()=>p.wykonaj(b,'pulpit'),{kod:403})
})
