import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {dane} from './dane.mjs'
import {platforma} from './platforma.mjs'
import {seriaSQLite} from './seria-sqlite.mjs'

const q={wzor:'rano',od:'2026-03-22',tygodnie:4,wyjatki:['2026-04-05']}
const termin={zajecia:'rano-2026-03-29',cykl:0}
function otworz(plik,czas='2026-03-01T10:00Z'){
  const db=seriaSQLite(plik)
  const p=platforma(dane,()=>Date.parse(czas),undefined,db)
  const sesja=(id,r,org='bm')=>{
    const s=p.otworz(id,org,r)
    return (typ,x)=>p.wykonaj(s,typ,x)
  }
  return {db,szef:sesja('demo','wlasciciel'),recepcja:sesja('recepcja','pracownik'),
    a:sesja('b2','zawodnik'),b:sesja('demo','zawodnik'),obcy:sesja('fit','wlasciciel','fit')}
}
const baza=()=>join(mkdtempSync(join(tmpdir(),'one-cykl-')),'proba.sqlite')
test('Cykl • zmiana czasu, wyjątek, konflikt jednego dnia, uprawnienia i atomowość',()=>{
  const {db,szef,a,recepcja,obcy}=otworz(baza())
  try{
    for(const f of [a,recepcja])assert.throws(()=>f('cyklGrafiku',q),{kod:403})
    for(const x of [{od:'2026-02-31'},{tygodnie:0},{tygodnie:13},{wyjatki:['2026-03-30']}])
      assert.throws(()=>szef('cyklGrafiku',{...q,...x}),{kod:400})
    assert.throws(()=>szef('cyklGrafiku',{...q,org:'fit'}),{kod:403})
    const zapis=db.utrwal,dopis=db.dopiszWizyty
    db.dopiszWizyty=db.utrwal=()=>{throw Error('dysk')}
    assert.throws(()=>szef('cyklGrafiku',q),/dysk/)
    db.utrwal=zapis;db.dopiszWizyty=dopis
    assert.equal(szef('studio').zajecia.length,2)
    assert.equal(szef('cyklGrafiku',q).dodano,3)
    assert.equal(szef('cyklGrafiku',q).dodano,0)
    assert.throws(()=>szef('cyklGrafiku',{...q,od:'2026-03-15',wyjatki:[]}),{kod:409})
    assert.deepEqual(recepcja('studio').zajecia.slice(2).map(x=>[x.data,x.godzina]),[
      ['2026-03-22','08:30'],['2026-03-29','08:30'],['2026-04-12','08:30']])
    assert.equal(obcy('studio').zajecia.length,2)
    assert.throws(()=>obcy('odwolajTermin',{zajecia:termin.zajecia}))
    assert.throws(()=>a('zapiszMnie',{...termin,zajecia:'rano-2026-04-05'}))
  }finally{db.zamknij()}
})

test('Cykl • kolejka, odwołanie pustego terminu, obecność tylko w dniu wizyty i paszport',()=>{
  const plik=baza()
  const wpis={...termin,klient:'demo',cykl:1}
  const odwolany={zajecia:'rano-2026-04-12'}
  const x=otworz(plik)
  try{
    x.szef('cyklGrafiku',q)
    x.a('zapiszMnie',termin)
    assert.throws(()=>x.b('zapiszMnie',termin),{kod:409})
    x.b('czekaj',termin)
    x.a('wypiszMnie',termin)
    assert.throws(()=>x.szef('odwolajTermin',{zajecia:termin.zajecia}),{kod:409})
    x.szef('odwolajTermin',odwolany)
    assert.throws(()=>x.recepcja('obecnosc',wpis),{kod:409})
    assert.equal(x.b('mojeWizyty').wejscia,4)
  }finally{x.db.zamknij()}
  const y=otworz(plik,'2026-03-29T06:30Z')
  try{
    assert.throws(()=>y.a('zapiszMnie',{...odwolany,cykl:0}),{kod:409})
    assert.throws(()=>y.a('zapiszMnie',{zajecia:'rano-2026-03-22',cykl:0}),{kod:409})
    assert.deepEqual(y.a('mojeWizyty',{grafik:true}).terminy.slice(2).map(x=>x.data),['2026-03-29'])
    y.recepcja('obecnosc',wpis)
    y.recepcja('rozpocznij',{...wpis,stanowisko:'rower-01'})
    y.recepcja('zakoncz',wpis)
  }finally{y.db.zamknij()}
  const z=otworz(plik,'2026-03-29T22:01Z')
  try{
    const w=z.b('mojeWizyty')
    assert.equal(w.wejscia,3)
    assert.equal(w.wpisy[0].data,'2026-03-29')
    assert.equal(w.wpisy[0].stanowisko,'Rower spinningowy 01')
    assert.equal(z.a('mojeWizyty',{grafik:true}).terminy.length,2)
    assert.throws(()=>z.recepcja('obecnosc',wpis),{kod:409})
  }finally{z.db.zamknij()}
})

test('Cykl • zmiana przyszłego wzoru nie zmienia wcześniej przyjętego grafiku',()=>{
  const plik=baza()
  const x=otworz(plik)
  try{x.szef('cyklGrafiku',q)}finally{x.db.zamknij()}
  const kopia=structuredClone(dane)
  const wzor=kopia.organizacje[0].zajecia[0]
  wzor.godzina='10:00'
  wzor.limit=5
  const db=seriaSQLite(plik)
  try{
    const p=platforma(kopia,Date.now,undefined,db)
    const s=p.otworz('recepcja','bm','pracownik')
    const z=p.wykonaj(s,'studio').zajecia[2]
    assert.equal(z.godzina,'08:30')
    assert.equal(z.limit,1)
  }finally{db.zamknij()}
})

// Klient, który nie przyszedł, mógł następnego dnia „odwołać” rezerwację i zniknąć z listy nieobecności.
test('Termin, który minął, zostaje w historii: nie da się go odwołać po fakcie, a dziś jeszcze można',()=>{
  const plik=baza()
  const x=otworz(plik)
  try{
    x.szef('cyklGrafiku',q)
    x.a('zapiszMnie',termin)
  }finally{x.db.zamknij()}
  const y=otworz(plik,'2026-03-29T22:01Z')
  try{
    assert.throws(()=>y.a('wypiszMnie',termin),{kod:409})
    assert.deepEqual(y.a('mojeWizyty').wpisy.map(w=>[w.data,w.obecny]),[['2026-03-29',false]])
  }finally{y.db.zamknij()}
  const z=otworz(plik,'2026-03-29T06:30Z')
  try{
    z.a('wypiszMnie',termin)
    assert.deepEqual(z.a('mojeWizyty').wpisy,[])
  }finally{z.db.zamknij()}
})
