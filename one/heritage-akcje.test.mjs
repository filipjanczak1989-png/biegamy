import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import test from 'node:test'
import assert from 'node:assert/strict'
import {odczytAkcji} from './heritage/akcje.mjs'
import {portAktywnosci} from './heritage/aktywnosci.mjs'

const t=Date.parse('2026-03-30T12:00Z')
const okno={start:'2026-03-28',koniec:'2026-03-31',limitM:5000,celM:9000,wystartowala:true,zamknieta:false}
const e={zatwierdzone:true,org:'test',id:'okno-proby',okno,uczestnicy:['a'],wersja:1}
function proba(db,wydarzenie,zmiany){
  const odczyt=portAktywnosci(db,{zegar:()=>t,autoryzuj:konto=>({org:konto==='obcy'?'inna':'test',
    konto,uzytkownik:konto,rewizja:1,prawa:konto==='brak'?[]:['akcja']}),
    pobierz:k=>({...k,zmiany:zmiany.map(z=>({...z,org:k.org,konto:k.konto,zatwierdzona:true})),
      kompletna:true,wersja:zmiany.length})})
  return odczytAkcji(db,{wydarzenie,odczyt,zegar:()=>t})
}
test('wspólny limit, odrębne źródła, World i symulacja poza sumą, korekta daty i usunięcie',()=>{
  const db=new DatabaseSync(':memory:')
  const z=['gps','sprzet','recznie','world','symulacja'].map((zrodlo,i)=>({
    id:String(i),zrodlo,metry:1000*(i+1),utc:t,typ:'Spokojny',aktywna:true,wersja:1}))
  const raport=proba(db,()=>e,z)
  z.push(z[0])
  assert.deepEqual(raport(),{stan:'otwarte',metry:5000,brutto:{gps:1000,sprzet:2000,recznie:3000},progi:[]})
  z.push({...z[1],wersja:2,utc:t-86400000})
  assert.equal(raport().metry,6000)
  z.push({...z[2],wersja:2,aktywna:false})
  assert.equal(raport().metry,3000)
  z.push({...z[0],wersja:2,metry:500})
  assert.equal(raport().metry,2500)
  db.close()
})
test('archiwum trwa przez restart, bez odtwarzania wyników lub otwierania zamkniętego wydarzenia',()=>{
  const plik=join(mkdtempSync(join(tmpdir(),'akcja-')),'proba.db')
  let db=new DatabaseSync(plik)
  const zamkniete={...e,okno:{...okno,zamknieta:true},uczestnicy:['brak']}
  const wynik=proba(db,()=>zamkniete,[])()
  assert.deepEqual(wynik,{stan:'archiwum',metry:null,progi:[],brutto:null})
  db.close()
  db=new DatabaseSync(plik)
  assert.deepEqual(proba(db,()=>e,[])(),wynik)
  db.close()
})
test('brak zgody, duplikat konta, obca organizacja i zmiana regulaminu przerywają cały odczyt',()=>{
  const db=new DatabaseSync(':memory:')
  for(const uczestnicy of [['a','a'],['brak'],['obcy']]){
    assert.throws(proba(db,()=>({...e,uczestnicy}),[]))
  }
  let wersja=0
  assert.throws(proba(db,()=>({...e,wersja:++wersja}),[]))
  db.close()
})
import {mojWklad} from './heritage/akcje.mjs'
test('V · moje pozycje wyjaśniają wspólny limit, bez World i aktywności innej osoby',()=>{
  const k={org:'bm',konto:'a'}
  const zmiany=['gps','recznie','world'].map((zrodlo,i)=>({id:'i'+i,zrodlo,metry:4000,typ:'Spokojny',ext:null,wersja:1,aktywna:true,utc:t-100+i}))
  const m={...k,zakres:'akcja',zmiany,sprawdzAktualnosc(){}}
  assert.deepEqual(mojWklad(m,okno,t,k).pozycje.map(x=>x.metry),[4000,1000])
  assert.throws(()=>mojWklad(m,okno,t,{...k,konto:'b'}))
  assert.deepEqual(mojWklad(m,{...okno,zamknieta:true},t,k).pozycje,[])
})
