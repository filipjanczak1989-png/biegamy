// Różnicowa próba CP-04. Bez sieci, śladu użytkownika i zapisu do dziennika.
import assert from 'node:assert/strict'
import {splityKm} from '../supabase/functions/_shared/szczegol-treningu.mjs'
import {probaFit} from './syntetyczny-fit.mjs'
import {czytajFit,miary,kroki,proponuj} from './lapy.mjs'

const lapy=czytajFit(probaFit())
const t=[0],d=[0]
for(const w of lapy.map(miary)){
  t.push(t.at(-1)+w.czasLapu)
  d.push(d.at(-1)+w.metry)
}
const km=splityKm(t,d,null,null)
assert.equal(t.at(-1),3398)
assert.equal(d.at(-1),12000)
assert.equal(km.length,12)
assert.equal(lapy.length,13)
assert.equal(km[3].pace_s,205)
assert.equal(km[4].pace_s,285) // 120 s przerwy i 80% drugiego tysiąca
assert.equal(miary(lapy[3]).tempo,206)
assert.ok(km.every(w=>w.hr_avg===null))
assert.throws(()=>proponuj(km,kroki([{metry:1000,powtorzenia:6}])),{kod:400})
console.log('Próba syntetyczna • 12 splitów kilometrowych, 13 okrążeń FIT. Kilometr 5 w 285 s, drugie powtórzenie w 206 s.')

import {archiwum} from './archiwum.mjs'
import {klub} from './klub.mjs'
import {platforma} from './platforma.mjs'
import {dane} from './dane.mjs'
import {podgladImportu,realizacjaBiegow} from './plan-importu.mjs'
import {kalendarzBiegow} from './terminy.mjs'
import {probnyHash} from './lapy.mjs'

// Świadome przypisanie do innej daty. Nie wolno na tej podstawie
// utożsamiać pliku z wpisem dostawcy dobranym według dnia.
const baza=archiwum(':memory:')
const k=klub()
try{
  const p=platforma(dane,Date.now,baza,null,k.korekty)
  const cel='b2'
  const a=p.otworz(cel,'bm','zawodnik'),c=p.otworz('demo','bm','trener')
  const odcinki=[{rodzaj:'Bieg',metry:1000,powtorzenia:10,przerwa:0,tempo:null}]
  const m=k.terminy
  const z={cel,id:null,wersja:0,data:'2026-01-01',typ:'Długi bieg',metry:10000,odcinki}
  m.zapisz(p,c,z)
  const wykonanie=async()=>{
    const plan=m.czytaj(p,a)
    const podglad=await podgladImportu(p,a,kalendarzBiegow(plan))
    const trenera=await podgladImportu(p,c,kalendarzBiegow(m.czytaj(p,c,cel)),cel)
    assert.deepEqual(podglad,trenera)
    return realizacjaBiegow(plan,podglad)?.[0].wykonanie
  }
  m.importFit(p,a,{nr:0,plan:1,lapy,mapa:proponuj(lapy,kroki(odcinki)),hash:probnyHash})
  const stan=()=>m.pomiary(p,a,{plan:1})
  const oryginal=stan()
  assert.equal(oryginal.bilans.ile,6)
  assert.equal(await wykonanie(),null)
  p.wykonaj(a,'importuj')
  assert.equal(await wykonanie(),undefined)
  p.wykonaj(a,'rozstrzygnij',{decyzja:'duplikat',wersja:1})
  assert.equal((await wykonanie()).dostawca,'telefon')
  assert.deepEqual(stan(),oryginal)
  await k.koryguj(p,a,{operacja:'dystans',dostawca:'telefon',wersja:2,metry:4999})
  assert.equal(await wykonanie(),null)
  assert.deepEqual(stan(),oryginal)
  await k.koryguj(p,a,{operacja:'wycofaj',dostawca:'telefon',wersja:3})
  assert.equal(await wykonanie(),null)
  assert.deepEqual(stan(),oryginal)
  console.log('Obie role • próg 50%, duplikat, korekta i wycofanie importu bez naruszenia przypisań FIT')
}finally{k.zamknij();baza.zamknij()}
