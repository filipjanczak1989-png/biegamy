import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {platforma} from './platforma.mjs'
import {dane} from './dane.mjs'
import {seriaSQLite} from './seria-sqlite.mjs'

const q={klient:'b2',zajecia:'rano'}
const sciezka=()=>join(mkdtempSync(join(tmpdir(),'one-wizyta-')),'proba.sqlite')
function otworz(plik,t=1000){
  const db=seriaSQLite(plik)
  const p=platforma(dane,()=>t,undefined,db)
  const r=p.otworz('recepcja','bm','pracownik')
  const wywolaj=(typ,dane=q)=>p.wykonaj(r,typ,dane)
  return {db,p,wywolaj,stan:()=>wywolaj('studio',{})}
}

test('Po każdym kroku restart i ponowienie pozostawiają jedno wejście i jeden raport',()=>{
  const plik=sciezka()
  let czas=1000
  for(const typ of ['rezerwuj','obecnosc','rozpocznij','zakoncz']){
    const a=otworz(plik,czas)
    try{
      a.wywolaj(typ)
      const s=a.p.otworz('b2','bm','zawodnik')
      assert.throws(()=>a.p.wykonaj(s,typ,q),{kod:403})
    }finally{a.db.zamknij()}
    czas+=30000
    const b=otworz(plik,czas)
    try{
      assert.throws(()=>b.wywolaj(typ),{kod:409})
      const f=b.p.otworz('fit','fit','wlasciciel')
      assert.deepEqual(b.p.wykonaj(f,'studio').zajecia[0].lista,[])
      assert.equal(b.stan().klienci.find(x=>x.id==='b2').wejscia,typ==='rezerwuj'?4:3)
      if(typ==='zakoncz')assert.deepEqual(b.stan().zajecia[0].sesje,[{klient:'b2',start:61000,koniec:91000}])
    }finally{b.db.zamknij()}
  }
})

test('Błąd zapisu obecności i drugi proces nie zużywają kolejnego wejścia',()=>{
  const plik=sciezka()
  const a=otworz(plik)
  const b=otworz(plik)
  try{
    a.wywolaj('rezerwuj')
    assert.throws(()=>b.wywolaj('rezerwuj'),{kod:503})
    const zapis=a.db.utrwal
    a.db.utrwal=()=>{throw Error('dysk')}
    assert.throws(()=>a.wywolaj('obecnosc'),/dysk/)
    assert.equal(a.stan().klienci[1].wejscia,4)
    assert.deepEqual(a.stan().zajecia[0].obecni,[])
    a.db.utrwal=zapis
    a.wywolaj('obecnosc')
    const s=a.p.otworz('b2','bm','zawodnik')
    a.p.wykonaj(s,'zgoda',{tak:false})
  }finally{a.db.zamknij();b.db.zamknij()}
  const c=otworz(plik)
  try{
    assert.equal(c.stan().klienci[1].wejscia,3)
    const zapis=c.db.migawka
    zapis.wizyty.push(zapis.wizyty[1])
    c.db.utrwal(zapis)
    assert.throws(()=>platforma(dane,Date.now,undefined,c.db),{kod:503})
  }finally{c.db.zamknij()}
})

test('Dawny zapis nie wymyśla wizyt, brak dziennika w nowym formacie blokuje odczyt',()=>{
  const a=otworz(sciezka())
  try{
    a.wywolaj('rezerwuj')
    const m=a.db.migawka
    assert.equal(m.format,3)
    delete m.wizyty
    a.db.utrwal(m)
    assert.throws(()=>platforma(dane,Date.now,undefined,a.db),{kod:503})
    a.db.utrwal({...m,format:2})
    const p=platforma(dane,Date.now,undefined,a.db)
    const s=p.otworz('b2','bm','zawodnik')
    assert.deepEqual(p.wykonaj(s,'mojeWizyty'),{wejscia:4,wpisy:[]})
  }finally{a.db.zamknij()}
})

test('Paszport czyta tylko własne wizyty i ukrywa listę innych uczestników',()=>{
  const a=otworz(sciezka())
  try{
    const b=a.p.otworz('b2','bm','zawodnik')
    const d=a.p.otworz('demo','bm','zawodnik')
    const t=a.p.otworz('demo','bm','trener')
    const s=a.p.otworz('s1','klub','zawodnik')
    a.wywolaj('rezerwuj')
    const w=a.p.wykonaj(b,'mojeWizyty')
    assert.deepEqual(w.wpisy,[{godzina:'08:30',nazwa:'Mobilność',obecny:false,start:null,koniec:null}])
    assert.deepEqual(a.p.wykonaj(d,'mojeWizyty').wpisy,[])
    assert.throws(()=>a.p.wykonaj(d,'mojeWizyty',{cel:'b2'}),{kod:400})
    for(const id of [s,t])assert.throws(()=>a.p.wykonaj(id,'mojeWizyty'),{kod:403})
  }finally{a.db.zamknij()}
})

test('Rezygnacja zwalnia miejsce. Stara karta nie może potwierdzić ani odwołać nowej rezerwacji',()=>{
  const plik=sciezka()
  const a=otworz(plik)
  try{
    a.wywolaj('rezerwuj')
    const inne={klient:'demo',zajecia:'rano'}
    assert.throws(()=>a.wywolaj('rezerwuj',inne),{kod:409})
    const s=a.p.otworz('b2','bm','zawodnik')
    assert.throws(()=>a.p.wykonaj(s,'zwolnij',q),{kod:403})
    const obcy=a.p.otworz('fit','fit','wlasciciel')
    assert.throws(()=>a.p.wykonaj(obcy,'zwolnij',q),{kod:403})
    a.wywolaj('zwolnij',q)
    assert.equal(a.stan().klienci[1].wejscia,4)
    assert.deepEqual(a.p.wykonaj(s,'mojeWizyty').wpisy,[])
    assert.throws(()=>a.wywolaj('rezerwuj'),{kod:409})
    a.wywolaj('rezerwuj',inne)
    a.wywolaj('zwolnij',inne)
    a.wywolaj('rezerwuj',{...q,cykl:1})
  }finally{a.db.zamknij()}
  const b=otworz(plik)
  try{
    for(const typ of ['obecnosc','zwolnij']){
      assert.throws(()=>b.wywolaj(typ),{kod:409})
      assert.throws(()=>b.wywolaj(typ,{...q,cykl:0}),{kod:409})
      assert.throws(()=>b.wywolaj(typ,{...q,cykl:'1'}),{kod:400})
    }
    const nowa={...q,cykl:1}
    b.wywolaj('obecnosc',nowa)
    assert.throws(()=>b.wywolaj('zwolnij',nowa),{kod:409})
    b.wywolaj('rozpocznij',nowa)
    b.wywolaj('zakoncz',nowa)
    assert.equal(b.stan().klienci[1].wejscia,3)
    assert.equal(b.db.migawka.wizyty.filter(x=>x.typ==='zwolnij').length,2)
  }finally{b.db.zamknij()}
})

test('Klient i recepcja dzielą ostatnie miejsce. Identyfikator klienta pochodzi tylko z sesji',async()=>{
  const plik=sciezka()
  let a=otworz(plik)
  const daneTerminu={zajecia:'rano',cykl:0}
  const moje=(id,typ='mojeWizyty',q={grafik:true})=>a.p.wykonaj(id,typ,q)
  try{
    const b=a.p.otworz('b2','bm','zawodnik')
    const drugi=a.p.otworz('demo','bm','zawodnik')
    const klub=a.p.otworz('s1','klub','zawodnik')
    const fit=a.p.otworz('f1','fit','zawodnik')
    assert.throws(()=>moje(klub,'zapiszMnie',daneTerminu),{kod:403})
    assert.throws(()=>moje(b,'zapiszMnie',{...daneTerminu,klient:'demo'}),{kod:400})
    assert.throws(()=>moje(b,'zapiszMnie',{...daneTerminu,org:'fit'}),{kod:403})
    assert.throws(()=>moje(b,'zapiszMnie',{zajecia:'rano'}),{kod:400})
    const r=await Promise.allSettled([b,drugi].map(async id=>moje(id,'zapiszMnie',daneTerminu)))
    assert.equal(r[0].value,true)
    assert.equal(r[1].reason.kod,409)
    assert.equal(moje(drugi).terminy[0].wolne,0)
    assert.deepEqual(moje(drugi).wpisy,[])
    assert.equal(moje(fit).terminy[0].wolne,1)
    assert.deepEqual(a.stan().zajecia[0].lista,['b2'])
    assert.throws(()=>moje(drugi,'wypiszMnie',daneTerminu),{kod:409})
    assert.equal(moje(b,'wypiszMnie',daneTerminu),true)
    assert.equal(moje(b).wejscia,4)
    assert.equal(moje(b).terminy[0].cykl,1)
    assert.throws(()=>moje(b,'zapiszMnie',daneTerminu),{kod:409})
    moje(b,'zapiszMnie',{...daneTerminu,cykl:1})
  }finally{a.db.zamknij()}
  a=otworz(plik,2000)
  try{
    const b=a.p.otworz('b2','bm','zawodnik')
    assert.equal(moje(b).wpisy[0].zajecia,'rano')
    assert.throws(()=>moje(b,'wypiszMnie',daneTerminu),{kod:409})
    for(const typ of ['obecnosc','rozpocznij','zakoncz'])a.wywolaj(typ,{...q,cykl:1})
    assert.throws(()=>moje(b,'wypiszMnie',{zajecia:'rano',cykl:1}),{kod:409})
    assert.equal(moje(b).wejscia,3)
    assert.equal(moje(b).wpisy[0].koniec,2000)
    assert.equal(moje(b).terminy.some(t=>t.zajecia==='rano'),false)
  }finally{a.db.zamknij()}
})
