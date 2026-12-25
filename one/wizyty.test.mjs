import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {DatabaseSync} from 'node:sqlite'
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
    const zapis=a.db.utrwal,dopis=a.db.dopiszWizyty
    a.db.dopiszWizyty=a.db.utrwal=()=>{throw Error('dysk')}
    assert.throws(()=>a.wywolaj('obecnosc'),/dysk/)
    assert.equal(a.stan().klienci[1].wejscia,4)
    assert.deepEqual(a.stan().zajecia[0].obecni,[])
    a.db.utrwal=zapis;a.db.dopiszWizyty=dopis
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

test('Dziennik wizyt: skreślony albo zmieniony wpis zapisuje się na swoim miejscu, a dziura w dzienniku zamyka bazę',()=>{
  const plik=sciezka(),a=otworz(plik)
  a.wywolaj('rezerwuj')
  const w=nr=>({org:'bm',klient:'b'+nr,numer:nr}),pelny=wizyty=>a.db.utrwal({...a.db.migawka,wizyty})
  pelny([1,2,3,4].map(w))
  assert.deepEqual(a.db.migawka.wizyty.map(x=>x.numer),[1,2,3,4])
  pelny([w(1),w(3),w(5)])
  assert.deepEqual(a.db.migawka.wizyty.map(x=>[x.klient,x.numer]),[['b1',1],['b3',3],['b5',5]])
  a.db.zamknij()
  const b=seriaSQLite(plik)
  assert.deepEqual(b.migawka.wizyty.map(x=>x.numer),[1,3,5])
  // Pełny zapis bez jednego profilu usuwa go z tabeli. Zapis części zostawia pozostałe.
  const m=b.migawka,nr=()=>[...b.zakresy()].sort((x,y)=>x-y)
  b.utrwal({...m,profile:[{zakres:901},{zakres:902}]})
  b.utrwal({...m,profile:[{zakres:903}]},{czesc:true})
  assert.deepEqual(nr(),[901,902,903])
  b.utrwal({...m,profile:[{zakres:902}]})
  assert.deepEqual(nr(),[902])
  b.zamknij()
  const db=new DatabaseSync(plik),tabela=db.prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name LIKE '%wizyt%'").get().name
  db.exec(`DELETE FROM ${tabela} WHERE nr=2`)
  db.close()
  assert.throws(()=>seriaSQLite(plik),{kod:503,message:'Nieciągły dziennik wizyt.'})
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

test('Kolejka nie zajmuje miejsca i nie pobiera wejścia. Po zwolnieniu awans przetrwa restart',()=>{
  const plik=sciezka()
  const q={zajecia:'rano',cykl:0}
  const a=otworz(plik)
  try{
    const b=a.p.otworz('b2','bm','zawodnik')
    const ja=(typ,d=q)=>a.p.wykonaj(b,typ,d)
    assert.throws(()=>ja('czekaj'),{kod:409})
    a.wywolaj('rezerwuj',{...q,klient:'demo'})
    assert.throws(()=>ja('czekaj',{...q,klient:'demo'}),{kod:400})
    assert.throws(()=>ja('czekaj',{...q,org:'fit'}),{kod:403})
    ja('czekaj')
    assert.throws(()=>ja('czekaj'),{kod:409})
    const widok=ja('mojeWizyty',{grafik:true})
    assert.equal(widok.terminy[0].pozycja,1)
    assert.deepEqual(widok.wpisy,[])
    assert.equal(JSON.stringify(widok).includes('demo'),false)
    assert.equal(a.stan().zajecia[0].lista.length,1)
    assert.throws(()=>a.wywolaj('obecnosc'),{kod:409})
    ja('nieCzekaj')
    assert.throws(()=>ja('czekaj'),{kod:409})
    ja('czekaj',{...q,cykl:1})
  }finally{a.db.zamknij()}
  const r=otworz(plik)
  try{
    assert.deepEqual(r.stan().zajecia[0].kolejka,['b2'])
    const zapis=r.db.utrwal,dopis=r.db.dopiszWizyty
    const przed=r.stan()
    r.db.dopiszWizyty=r.db.utrwal=()=>{throw Error('dysk')}
    assert.throws(()=>r.wywolaj('zwolnij',{...q,klient:'demo'}),/dysk/)
    assert.deepEqual(r.stan(),przed)
    r.db.utrwal=zapis;r.db.dopiszWizyty=dopis
    r.wywolaj('zwolnij',{...q,klient:'demo'})
    assert.throws(()=>r.wywolaj('zwolnij',{...q,klient:'demo'}),{kod:409})
    assert.deepEqual(r.stan().zajecia[0].lista,['b2'])
  }finally{r.db.zamknij()}
  const c=otworz(plik)
  try{
    const b=c.p.otworz('b2','bm','zawodnik')
    const stan=()=>c.p.wykonaj(b,'mojeWizyty',{grafik:true})
    assert.equal(stan().wejscia,4)
    assert.equal(stan().wpisy[0].obecny,false)
    assert.deepEqual(c.stan().zajecia[0].kolejka,[])
    assert.throws(()=>c.p.wykonaj(b,'nieCzekaj',{...q,cykl:1}),{kod:409})
    assert.throws(()=>c.wywolaj('obecnosc',{...q,klient:'b2',cykl:1}),{kod:409})
    assert.equal(stan().terminy[0].cykl,2)
    c.wywolaj('obecnosc',{...q,klient:'b2',cykl:2})
    assert.equal(stan().wejscia,3)
  }finally{c.db.zamknij()}
})
test('Wycofane członkostwo nie przydziela miejsca także po odtworzeniu kolejki',()=>{
  const plik=sciezka(),a=otworz(plik)
  const q={klient:'demo',zajecia:'rano'}
  try{
    a.wywolaj('rezerwuj',q)
    const b=a.p.otworz('b2','bm','zawodnik')
    const w=a.p.otworz('demo','bm','wlasciciel')
    a.p.wykonaj(b,'czekaj',{zajecia:'rano',cykl:0})
    a.p.wykonaj(w,'odwolaj',{konto:'b2'})
    a.wywolaj('zwolnij',q)
    assert.deepEqual(a.stan().zajecia[0].lista,[])
  }finally{a.db.zamknij()}
  const r=otworz(plik)
  try{
    assert.deepEqual(r.stan().zajecia[0].lista,[])
    assert.deepEqual(r.stan().zajecia[0].kolejka,[])
  }finally{r.db.zamknij()}
})

test('Pierwszeństwo kolejki, trzy osoby po odtworzeniu grafiku',()=>{
  const wzor=structuredClone(dane)
  const o=wzor.organizacje.find(x=>x.id==='bm')
  for(const id of ['b3','b4']){
    wzor.konta.push({id,role:[{org:'bm',rola:'zawodnik',miejsca:['a']}]})
    o.osoby.push({...structuredClone(o.osoby[1]),id,nazwa:'Próba '+id})
    o.klienci.push({id,miejsce:'a',wejscia:1,nazwa:'Próba '+id})
  }
  const plik=sciezka()
  function uruchom(){
    const db=seriaSQLite(plik)
    const p=platforma(wzor,Date.now,undefined,db)
    const r=p.otworz('recepcja','bm','pracownik')
    const widok=()=>p.wykonaj(r,'studio').zajecia[0]
    const klient=(id,typ,q)=>p.wykonaj(p.otworz(id,'bm','zawodnik'),typ,q)
    return {db,widok,klient}
  }
  const q={zajecia:'rano',cykl:0}
  const a=uruchom()
  try{
    a.klient('demo','zapiszMnie',q)
    for(const id of ['b4','b2','b3'])a.klient(id,'czekaj',q)
    assert.equal(a.klient('b3','mojeWizyty',{grafik:true}).terminy[0].pozycja,3)
    a.klient('demo','wypiszMnie',q)
    assert.deepEqual(a.widok().lista,['b4'])
    assert.deepEqual(a.widok().kolejka,['b2','b3'])
  }finally{a.db.zamknij()}
  const b=uruchom()
  try{
    b.klient('b4','wypiszMnie',{...q,cykl:1})
    assert.deepEqual(b.widok().lista,['b2'])
    assert.deepEqual(b.widok().kolejka,['b3'])
    assert.equal(b.klient('b3','mojeWizyty',{grafik:true}).terminy[0].pozycja,1)
  }finally{b.db.zamknij()}
})
