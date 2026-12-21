import {seriaSQLite} from './seria-sqlite.mjs'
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

const wpis={plan:1,nr:1,feel:'good',comment:'Po trzeciej serii',wersja:0,dlaTrenera:false}
test('Ocena odcinków wymaga wpisu i zgody. Widok trenera ukrywa prywatną treść oraz numer korekty',t=>{
  const {p,c,s,go,czytaj,plan,k}=start(t)
  const ocen=(x={},id=s)=>k.terminy.ocenaBiegu(p,id,{...wpis,...x})
  const trener=()=>czytaj(c,{cel}).ocena
  plan()
  assert.throws(()=>ocen({nr:0}),{kod:409})
  go()
  assert.throws(()=>ocen({},c),{kod:403})
  for(const z of [{cel},{feel:'ok'},{dlaTrenera:1},{comment:'x'.repeat(501)}])assert.throws(()=>ocen(z),{kod:400})
  assert.equal(ocen().nowy,true)
  assert.equal(ocen().nowy,false)
  assert.equal(trener(),null)
  assert.equal(czytaj().ocena.comment,wpis.comment)
  go({nr:1,sekundy:300})
  assert.throws(()=>ocen({wersja:1,dlaTrenera:true}),{kod:409})
  const udostepnij={nr:2,wersja:1,dlaTrenera:true}
  ocen(udostepnij)
  assert.deepEqual(trener(),{comment:wpis.comment,feel:'good'})
  assert.throws(()=>ocen({...udostepnij,feel:'bad'}),{kod:409})
  plan({id:1,wersja:1,data:'2026-03-05'})
  assert.equal(czytaj(s,{plan:2}).ocena,null)
  const rewizja=p.kontekst(c).rewizja
  ocen({nr:2,wersja:2})
  assert.equal(trener(),null)
  assert.ok(p.kontekst(c).rewizja>rewizja)
})
test('Po zmianie okresu zgody i restarcie nie wraca poprzednia widoczność oceny biegu',t=>{
  const dir=mkdtempSync(join(tmpdir(),'bm-ocena-biegu-'))
  for(let i=0;i<3;i++){
    const baza=seriaSQLite(join(dir,'seria.db'))
    const k=klub(join(dir,'biegi.db'))
    try{
      const p=platforma(dane,Date.now,undefined,baza)
      const s=p.otworz(cel,'bm','zawodnik'),c=p.otworz('demo','bm','trener')
      const trener=()=>k.terminy.pomiary(p,c,{plan:1,cel}).ocena
      const ocen=wersja=>k.terminy.ocenaBiegu(p,s,{...wpis,dlaTrenera:true,wersja})
      if(!i){
        k.terminy.zapisz(p,c,bieg)
        k.terminy.pomiar(p,s,q)
        ocen(0)
        assert.equal(trener().feel,'good')
        p.wykonaj(s,'zgoda',{tak:false})
      }else if(i===1){
        assert.throws(trener,{kod:403})
        p.wykonaj(s,'zgoda',{tak:true})
        assert.equal(trener(),null)
        const moj=k.terminy.pomiary(p,s,{plan:1}).ocena
        assert.equal(moj.comment,wpis.comment)
        assert.equal(moj.dlaTrenera,false)
        assert.throws(()=>ocen(0),{kod:409})
        ocen(1)
      }else assert.equal(trener().comment,wpis.comment)
    }finally{k.zamknij();baza.zamknij()}
  }
})

test('Odpowiedź trenera dotyczy udostępnionej wersji i konkretnego pomiaru, ponowienie po restarcie',t=>{
  const plik=join(mkdtempSync(join(tmpdir(),'odpowiedz-')),'klub.db')
  const {p,k,c,s,go,plan,czytaj}=start(t,plik)
  plan()
  go()
  const tekst='Na drugim odcinku sprawdź rytm.'
  const odpowiedz=(q={},id=c)=>k.terminy.uwagaBiegu(p,id,{cel,plan:1,tekst,...q})
  const trener=()=>czytaj(c,{cel})
  k.terminy.ocenaBiegu(p,s,wpis)
  assert.equal(trener().znacznik,null)
  assert.throws(()=>odpowiedz({znacznik:'a'.repeat(64)}),{kod:403})
  k.terminy.ocenaBiegu(p,s,{...wpis,wersja:1,dlaTrenera:true})
  const {znacznik}=trener()
  assert.match(znacznik,/^[a-f0-9]{64}$/)
  assert.throws(()=>odpowiedz({znacznik},s),{kod:403})
  for(const z of [{tekst:''},{tekst:'   '},{tekst:'x'.repeat(501)},{tekst:null},{nr:4},{znacznik:'1'}]){
    assert.throws(()=>odpowiedz({znacznik,...z}),{kod:400})
  }
  go({nr:1,sekundy:206})
  assert.throws(()=>odpowiedz({znacznik}),{kod:409})
  const q={znacznik:trener().znacznik}
  assert.deepEqual(czytaj().uwagi,[])
  assert.equal(odpowiedz(q).nowy,true)
  const b=start(t,plik)
  assert.equal(b.k.terminy.uwagaBiegu(b.p,b.c,{cel,plan:1,tekst,...q}).nowy,false)
  assert.throws(()=>odpowiedz({...q,tekst:'Inna odpowiedź'}),{kod:409})
  assert.deepEqual(b.czytaj().uwagi.map(w=>[w.tekst,w.nr,w.aktualna]),[[tekst,2,true]])
  k.terminy.ocenaBiegu(p,s,{...wpis,nr:2,wersja:2})
  assert.throws(()=>odpowiedz(q),{kod:403})
  assert.deepEqual(trener().uwagi,[])
  assert.equal(czytaj().uwagi[0].aktualna,false)
  k.terminy.ocenaBiegu(p,s,{...wpis,nr:2,wersja:3,dlaTrenera:true})
  assert.throws(()=>odpowiedz(q),{kod:409})
  assert.deepEqual(trener().uwagi,[])
  assert.equal(odpowiedz({znacznik:trener().znacznik,tekst:'Po korekcie'}).nowy,true)
  assert.deepEqual(czytaj().uwagi.map(w=>w.tekst),[tekst,'Po korekcie'])
})

test('Skrzynka • inny odbiorca, korekta, stara karta, nowy okres zgody i wylogowanie',t=>{
  const {p,k,c,s,go,plan,czytaj}=start(t)
  const m=k.terminy
  const lista=(id=s,x={})=>m.sygnaly(p,id,x)
  const otworz=(q,id=s)=>m.otworzUwage(p,id,q)
  const wyslij=wersja=>{
    m.ocenaBiegu(p,s,{...wpis,dlaTrenera:true,wersja})
    const {znacznik}=czytaj(c,{cel})
    const q={cel,plan:1,znacznik,tekst:'Wróćmy do tego w piątek.'}
    assert.deepEqual(m.uwagaBiegu(p,c,q),{nowy:true})
    assert.deepEqual(m.uwagaBiegu(p,c,q),{nowy:false})
    return {odpowiedz:znacznik,plan:1}
  }
  plan()
  go()
  const a=wyslij(0)
  assert.equal(lista().ile,1)
  for(const id of [p.otworz('demo','bm','zawodnik'),p.otworz('s1','klub','zawodnik')]){
    assert.deepEqual(lista(id),{lista:[],ile:0,przed:null})
    assert.throws(()=>otworz(a,id),{kod:409})
  }
  assert.throws(()=>lista(c),{kod:403})
  assert.throws(()=>otworz(a,c),{kod:403})
  assert.throws(()=>otworz({...a,plan:2}),{kod:409})
  for(const z of [{cel},{przed:0},{przed:'1'}])assert.throws(()=>lista(s,z),{kod:400})
  assert.equal(otworz(a).nowy,true)
  assert.equal(otworz(a).nowy,false)
  const b=wyslij(1)
  assert.throws(()=>otworz(a),{kod:409})
  assert.equal(lista().ile,1)
  assert.equal(lista().lista.length,1)
  p.wykonaj(s,'zgoda',{tak:false})
  assert.throws(()=>otworz(b),{kod:403})
  p.wykonaj(s,'zgoda',{tak:true})
  assert.deepEqual(lista().lista,[])
  assert.throws(()=>otworz(b),{kod:409})
  p.zamknij(s)
  assert.throws(()=>otworz(b),{kod:401})
})

test('Powiadomienia • strony i licznik przy 10, 100 i 1000 odpowiedzi',t=>{
  const {p,k,c,s}=start(t)
  const m=k.terminy
  const zapisz=n=>{
    m.zapisz(p,c,{...bieg,data:n%2?bieg.data:"2026-03-04",wersja:n-1,id:n===1?null:1})
    m.pomiar(p,s,{...q,plan:n})
    m.ocenaBiegu(p,s,{...wpis,plan:n,dlaTrenera:true})
    const {znacznik}=m.pomiary(p,c,{cel,plan:n})
    m.uwagaBiegu(p,c,{cel,plan:n,tekst:'Do omówienia',znacznik})
  }
  for(let n=1;n<=1000;n++){
    zapisz(n)
    if(![10,100,1000].includes(n))continue
    const poczatek=performance.now()
    const pierwsza=m.sygnaly(p,s,{})
    const ms=performance.now()-poczatek
    assert.equal(pierwsza.ile,n)
    assert.equal(pierwsza.lista.length,Math.min(n,20))
    assert.ok(JSON.stringify(pierwsza).length<5000)
    const numery=[]
    let r=pierwsza
    for(;;){
      numery.push(...r.lista.map(x=>x.plan))
      if(!r.przed)break
      assert.equal(r.lista.length,20)
      assert.ok(numery.length<n)
      r=m.sygnaly(p,s,{przed:r.przed})
    }
    assert.deepEqual(numery,Array.from({length:n},(_,i)=>n-i))
    t.diagnostic(n+' • licznik i pierwsza strona '+ms.toFixed(2)+' ms, '+JSON.stringify(pierwsza).length+' B')
  }
  const stara=m.sygnaly(p,s,{}).lista[0]
  zapisz(1001)
  m.otworzUwage(p,s,{plan:stara.plan,odpowiedz:stara.odpowiedz})
  const stan=m.sygnaly(p,s,{})
  assert.equal(stan.ile,1000)
  assert.equal(stan.lista[0].odczyt,null)
  assert.ok(stan.lista[1].odczyt)
})

test('Błąd zapisu powiadomienia cofa także odpowiedź',async t=>{
  const {DatabaseSync}=await import('node:sqlite')
  const plik=join(mkdtempSync(join(tmpdir(),'one-atom-')),'klub.db')
  const {p,k,c,s,go,plan,czytaj}=start(t,plik)
  plan()
  go()
  k.terminy.ocenaBiegu(p,s,{...wpis,dlaTrenera:true})
  const q={cel,plan:1,znacznik:czytaj(c,{cel}).znacznik,tekst:'Do omówienia'}
  const db=new DatabaseSync(plik)
  try{
    db.exec("CREATE TRIGGER przerwa BEFORE INSERT ON sygnaly_biegu BEGIN SELECT RAISE(ABORT,'przerwano'); END")
    assert.throws(()=>k.terminy.uwagaBiegu(p,c,q),/przerwano/)
    assert.equal(db.prepare('SELECT count(*) n FROM uwagi_biegu').get().n,0)
    assert.equal(k.terminy.sygnaly(p,s,{}).ile,0)
    // Baza próbna pozostaje w stanie awarii. Osobna próba poniżej
    // sprawdza niedostępną treść bez usuwania danych z tabel.
  }finally{db.close()}
})

test('Osierocone powiadomienie nie daje dostępu ani nie zwiększa licznika',async t=>{
  const {DatabaseSync}=await import('node:sqlite')
  const plik=join(mkdtempSync(join(tmpdir(),'one-brak-')),'klub.db')
  const {p,k,c,s,go,plan,czytaj}=start(t,plik)
  plan()
  go()
  k.terminy.ocenaBiegu(p,s,{...wpis,dlaTrenera:true})
  const q={znacznik:czytaj(c,{cel}).znacznik}
  const db=new DatabaseSync(plik)
  try{
    db.prepare('INSERT INTO sygnaly_biegu(org,konto,trener,plan,odpowiedz,okres,ocena,czas) VALUES(?,?,?,?,?,?,?,?)')
      .run('bm',cel,'demo',1,q.znacznik,p.odbiorcaOceny(s,cel),1,Date.now())
    assert.equal(k.terminy.sygnaly(p,s,{}).ile,0)
    assert.throws(()=>k.terminy.otworzUwage(p,s,{plan:1,odpowiedz:q.znacznik}),{kod:409})
  }finally{db.close()}
})
