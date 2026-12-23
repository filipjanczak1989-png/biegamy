import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from './convergence/swiat-fit.mjs'
import {DatabaseSync} from 'node:sqlite'
import {jestPostgres} from './supabase-test/postgres.mjs'
import {scena,ath,TERAZ} from './migracja/swiat-probny.mjs'
import {wczytaj,otworzOne} from './migracja/wczytaj.mjs'
import {powrot} from './migracja/powrot.mjs'
const t0=Date.parse('2026-12-21T08:00:00Z')
const wpis={utc:t0,czas:1800,metry:5000,wersja:0,potwierdzam:true}
const tydzien=['Spokojny bieg','Trening siłowy','Rower','Regeneracja','Dzień wolny','Długi bieg','Dzień wolny'].map((typ,i)=>({
  typ,data:'2026-12-'+(21+i),opis:'Wskazówka '+i,...(i===0||i===5?{metry:i?15000:5000}:{metry:null,minuty:i===4||i===6?null:30})
}))
const plan={cel:'ania',wersja:0,tydzien}
const zakres={cel:'ania',kalendarz:true}

test('Bieg ręczny • granice, próba podszycia, dwie sesje, restart, korekta i wycofanie',async t=>{
  const x=await swiat(t),{s}=x
  let a=await x.wejdz('ania')
  const b=await x.wejdz('ania')
  for(const z of [{konto:'ela'},{utc:t0+8*86400000},{czas:0},{metry:0},{metry:1.2},{zrodlo:'gps'},{potwierdzam:false}])
    assert.equal(await x.st('zapiszReczny',{...wpis,...z},a),400)
  assert.equal(await x.st('zapiszReczny',wpis,await x.wejdz('piotr','trener')),403)
  const r=await Promise.all([a,b].map(k=>s.ok('zapiszReczny',wpis,k)))
  assert.deepEqual(r.map(w=>w.powtorzenie).sort(),[false,true])
  assert.equal(await x.st('zapiszReczny',{...wpis,metry:4900,wersja:1},b),409)
  assert.equal((await x.dziennik(await x.wejdz('ela'))).wpisy.length,0)
  await x.restart()
  a=await x.wejdz('ania')
  const m=await x.dziennik(a)
  assert.deepEqual(m.wpisy.map(w=>[w.zrodlo,w.dostawca,w.metry,w.czas,w.ruch]),[['recznie','reczny',5000,1800,null]])
  assert.equal((await x.sport(a)).maksimum,5000)
  const ref={id:r[0].id,dostawca:'reczny'}
  await s.ok('koryguj',{...ref,operacja:'dystans',metry:4900,wersja:m.wersja},a)
  assert.equal((await x.sport(a)).maksimum,4900)
  await s.ok('koryguj',{...ref,operacja:'wycofaj',wersja:m.wersja+1},a)
  assert.equal(await x.st('zapiszReczny',wpis,a),409)
  assert.equal((await x.dziennik(a)).historia[0].wersje.length,3)
  assert.equal((await x.sport(a)).maksimum,0)
})
test('Tydzień • atomowość, kolizja dnia wolnego, wynik tylko do biegu, historia zmian',async t=>{
  const x=await swiat(t),{s}=x
  let tr=await x.wejdz('piotr','trener'),a=await x.wejdz('ania')
  assert.equal(await x.st('zlecBieg',plan,a),403)
  assert.equal(await x.st('zlecBieg',plan,await x.wejdz('tola','trener')),403)
  for(const z of [{minuty:1},{metry:100},{opis:'x'.repeat(601)},{data:tydzien[0].data},{typ:'nieznany'},{cel:'ela'}]){
    assert.equal(await x.st('zlecBieg',{...plan,tydzien:[...tydzien.slice(0,6),{...tydzien[6],...z}]},tr),400)
  }
  assert.equal((await s.ok('historiaBiegow',zakres,tr)).biegi.wersja,0)
  assert.equal((await s.ok('zlecBieg',plan,tr)).ponowienie,false)
  assert.equal((await s.ok('zlecBieg',plan,tr)).ponowienie,true)
  assert.equal(await x.st('zlecBieg',{...plan,wersja:7},tr),409)
  assert.equal(await x.st('zlecBieg',{...tydzien[0],data:tydzien[4].data,id:null,wersja:7,cel:'ania'},tr),409)
  await s.ok('zapiszReczny',wpis,a)
  await x.restart()
  tr=await x.wejdz('piotr','trener');a=await x.wejdz('ania')
  const h=await s.ok('historiaSerii',{},a)
  assert.deepEqual(h.biegi.plan.map(w=>w.opis),tydzien.map(w=>w.opis))
  assert.equal(h.realizacja.length,2)
  assert.equal(h.realizacja[0].wykonanie?.metry,5000)
  const dz=await s.ok('dzien',{},a)
  assert.deepEqual(dz.tydzien.biegowy.map(w=>w[0].typ),tydzien.map(w=>w.typ))
  await s.ok('zlecBieg',{...tydzien[1],cel:'ania',id:2,wersja:7,opis:'Lżej'},tr)
  for(const [wersja,decyzja] of [[8,'odwołano'],[9,'przywrócono']])
    await s.ok('decyzjaBiegu',{cel:'ania',id:2,wersja,decyzja},tr)
  const po=(await s.ok('historiaBiegow',zakres,tr)).biegi
  assert.equal(po.plan[1].opis,'Lżej')
  assert.equal(po.historia.find(w=>w.wersja===2).opis,'Wskazówka 1')
})
test('Plan bez zgody na treningi i odebranie zakresu planu',async t=>{
  const x=await swiat(t),{s,g}=x
  g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['treningi']})
  const tr=await x.wejdz('piotr','trener')
  await s.ok('zlecBieg',plan,tr)
  const h=await s.ok('historiaBiegow',zakres,tr)
  assert.deepEqual(Object.keys(h).sort(),['biegi','podopieczny'])
  assert.equal(await x.st('raportBiegu',{cel:'ania'},tr),403)
  g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan']})
  assert.notEqual(await x.st('historiaBiegow',zakres,tr),200)
  g.udzielZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['treningi'],tekst:'proba-zgody'})
  const nowa=await x.wejdz('piotr','trener')
  assert.equal(await x.st('historiaBiegow',zakres,nowa),403)
  assert.equal(await x.st('zlecBieg',plan,nowa),403)
  const historia=await s.post('historiaSerii',{cel:'ania'},nowa)
  assert.ok(!JSON.stringify(historia).includes('Wskazówka'))
})

test('Syntetyczny powrót • rodzaje, opis i minuty bez dopisywania kilometrów lub duplikatów',{skip:!jestPostgres&&'wymagany PostgreSQL'},async t=>{
  const s=scena()
  t.after(()=>s.zamknij())
  const {paczka}=s.eksportuj(),katalog=s.nowy(),zegar=()=>TERAZ
  await wczytaj({paczka,katalog,wlasciciel:ath('trener'),zegar})
  const o=otworzOne(katalog,{zegar})
  try{
    const db=new DatabaseSync(o.pliki.klub,{readOnly:true})
    const konto=n=>db.prepare('SELECT konto FROM dawne_osoby WHERE zrodlo=?').get(ath(n)).konto
    let cel,trener
    try{cel=konto('ala');trener=konto('trener')}finally{db.close()}
    const id=o.p.otworz(trener,'biegamy','trener')
    try{
      const terminy=o.uslugi.terminy
      const {wersja}=terminy.czytaj(o.p,id,cel)
      terminy.zapisz(o.p,id,{cel,wersja,tydzien:tydzien.map((w,i)=>({...w,data:'2027-01-'+String(11+i),opis:"Trener: 'lżej' "+i}))})
    }finally{o.p.zamknij(id)}
  }finally{o.zamknij()}
  const {sql}=powrot({paczka,katalog,zegar})
  s.pg.zapytaj(sql)
  s.pg.zapytaj(sql)
  const rows=s.pg.zapytaj("select type,description,duration_min,distance_km from public.trainings where description like 'Trener:%' order by date")
  assert.equal(rows.length,7)
  assert.deepEqual(rows.map(w=>w.type),['Spokojny','Siłownia','Rower','Regeneracja','Odpoczynek','Wybieganie','Odpoczynek'])
  assert.deepEqual(rows.map(w=>w.duration_min),[null,30,30,30,null,null,null])
  assert.deepEqual(rows.map(w=>w.distance_km),[5,null,null,null,null,15,null])
  assert.equal(rows[2].description,"Trener: 'lżej' 2")
})
