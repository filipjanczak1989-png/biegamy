// Próba Astry Cloud (Universe 4, 614023d0), bez zmian w treści. Granica renderera, własne drogi, wznowienie programu, zapis Atlasu i migracja sumy.
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {kopiaPlikow,wyczyscPliki,pozostalosci} from './convergence/dane-osobowe.mjs'
import {szlakiOne} from './szlaki.mjs'
import {kadr,gra} from './world/gra.mjs'
import {program,prowadz,trasa} from './world/atlas.mjs'
import {sezon} from './heritage/sezony.mjs'
const k={org:'bm',konto:'igor',rola:'zawodnik'}
test('Renderer nie może zmieniać gry, 12–120 Hz, stop po 500 ms',()=>{
  for(const fps of [12,25,30,60,120]){
    const g=gra()
    g.akcja('start')
    for(let i=0;i<60*fps;i++)g.krok(1/fps,3)
    const w=kadr(g)
    assert.throws(()=>w.s.m=0)
    assert.ok(Math.abs(g.s.m-180)<1e-6)
    assert.equal(g.krok(.501,3),'przerwa')
    assert.equal(g.s.m,w.s.m)
  }
})
test('Powrót, nielegalny skrót, wznowienie mieszanego planu i zmiana planu',()=>{
  assert.equal(trasa([0,5,4,5,0]),true)
  assert.equal(trasa([0,3]),false)
  const l=[{rodzaj:'Bieg',metry:120,tempo:300,powtorzenia:2,truchtSek:20,strefa:2}]
  const p=prowadz(l)
  p(130,65)
  const z=p.stan()
  assert.equal(prowadz(l,z)(138,69).pozostalo,'11 s')
  assert.equal(prowadz(l,z)(142,71).nazwa,'Trucht')
  assert.equal(prowadz(l,z)(162,81).nazwa,'Bieg')
  assert.throws(()=>prowadz([{...l[0],metry:121}],z))
  for(const typ of ['fartlek','ciagly','marsz','progresja','interwaly','moc']){
    const pilot=prowadz(program(typ))
    assert.equal(pilot(800,320).nazwa,'Odcinki ukończone')
  }
})
test('Atlas zapis i restart, osobny eksport i usunięcie z czterech plików One',t=>{
  const dir=mkdtempSync(join(tmpdir(),'atlas-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const pliki=Object.fromEntries(['heritage','klub','serie','proba'].map(n=>[n,join(dir,n)]))
  for(const f of Object.values(pliki))new DatabaseSync(f).close()
  const z={n:1,droga:[0],t:0,format:'marsz',punkt:{m:11,t:5},tryb:'trening',naped:'symulator',bez:true}
  const db=new DatabaseSync(pliki.heritage),q=szlakiOne(db)
  q(k,{op:'etap',z})
  q(k,{op:'duch',klucz:'iten/rower/symulator/true',slad:Array.from({length:161},(_,i)=>i)})
  q({...k,konto:'anna'},{op:'klub',klub:'KLUB-ANNY',ramka:'miedz'})
  db.close()
  const db2=new DatabaseSync(pliki.heritage)
  assert.deepEqual(szlakiOne(db2)(k,{op:'stan'}).etap,z)
  db2.close()
  const dane=JSON.stringify(kopiaPlikow(pliki,'igor'))
  assert.match(dane,/Atlas World/)
  assert.match(dane,/Duchy World/)
  assert.doesNotMatch(dane,/ANNY/)
  assert.equal(wyczyscPliki(pliki,'igor').wiersze,6)
  assert.deepEqual(pozostalosci(pliki,'igor'),[])
  assert.match(JSON.stringify(kopiaPlikow(pliki,'anna')),/KLUB-ANNY/)
  assert.equal(wyczyscPliki(pliki,'igor').wiersze,0)
})
test('Miesiąc bez obowiązku serii ani premii za liczbę treningów',()=>{
 const a=[1,1,1,9,24].map(d=>({utc:Date.UTC(2026,1,d),aktywna:true,zrodlo:'gps'}))
 const s=sezon(a,Date.UTC(2026,1,27),'2026-02-23')
 assert.equal(s.miesiac,3)
 assert.equal(s.xp,30)
})
import {sumaPoUsunieciu} from './heritage/miasto-one.mjs'
import {odczytAkcji} from './heritage/akcje.mjs'
test('Miasto • migracja jednej sumy V3, ponowienie i odmowa dodania spornych sald',()=>{
 const db=new DatabaseSync(':memory:')
 try{
   db.exec("CREATE TABLE u3_suma(org TEXT,id TEXT,metry INTEGER,n INTEGER,PRIMARY KEY(org,id));INSERT INTO u3_suma VALUES('bm','las',3500,3)")
   const e={org:'bm',id:'las',zatwierdzone:true,wersja:1,uczestnicy:[],okno:{start:'2026-03-28',koniec:'2026-03-31',limitM:5000,celM:15000,wystartowala:true,zamknieta:false}}
   for(let i=0;i<2;i++){
     const {suma}=sumaPoUsunieciu(db)
     assert.deepEqual(suma('bm','las'),{metry:3500,n:3})
     const raport=odczytAkcji(db,{wydarzenie:()=>e,zegar:()=>Date.parse('2026-03-30T12:00Z')})
     assert.equal(raport('las').metry,3500)
   }
   db.exec('UPDATE u3_suma SET metry=500')
   assert.throws(()=>sumaPoUsunieciu(db))
   assert.equal(db.prepare('SELECT metry FROM u3_suma').get().metry,500)
 }finally{db.close()}
})
