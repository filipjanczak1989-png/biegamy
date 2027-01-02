import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {runInNewContext} from 'node:vm'
import {klub} from './klub.mjs'
import {mkdtempSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {dziennikMedali} from './los-medalu.mjs'
import {ocena,katalog} from './odznaki.mjs'
process.env.TZ='Europe/Warsaw'

test('oryginalne 144 identyfikatory w 16 kategoriach i bramki wykluczeń',async()=>{
  const lista=runInNewContext(katalog+'\nBADGES',{window:{}})
  assert.equal(new Set(lista.map(b=>b.id)).size,144)
  assert.deepEqual(Object.values(Object.groupBy(lista,b=>b.cat)).map(g=>g.length),[5,9,13,9,12,6,16,9,21,3,7,5,3,6,14,6])
  const teraz=Date.parse('2026-01-01T12:00Z')
  for(const zrodlo of ['gra','symulacja','gps']){
    const ids=await ocena([{id:'a',typ:'Spokojny',zrodlo,metry:100000,utc:teraz}],teraz)
    if(zrodlo!=='gps')assert.deepEqual(ids,[])
    for(const b of lista)if(b.bez_reguly||b.z_bazy)assert.ok(!ids.includes(b.id))
  }
})

test('ponowna ocena po korekcie i usunięciu, konflikt, restart i izolacja',async t=>{
  const plik=join(mkdtempSync(join(tmpdir(),'proba-medali-')),'klub.db')
  klub(plik).zamknij()
  function otworz(){
    const db=new DatabaseSync(plik)
    const wpis=db.prepare('INSERT INTO zdarzenia(org,konto,rodzaj,data,autor,klucz,wartosc) VALUES(?,?,?,?,?,?,?) ON CONFLICT(org,konto,autor,klucz) DO NOTHING')
    return {db,...dziennikMedali(db,wpis)}
  }
  const zakres=['bm','b2']
  const data='2026-01-01'
  const utc=Date.parse(data+'T12:00Z')
  const ocen=metry=>ocena(metry?[{id:'a',typ:'Spokojny',zrodlo:'gps',metry,utc}]:[],utc)
  let d=otworz()
  t.after(()=>d.db.close())
  const zapisz=(v,ids)=>d.zapisz(zakres,'import',v,data,ids)
  const pelny=await ocen(5000)
  const krotszy=await ocen(4999)
  const id='pierwsza_5tka'
  assert.ok(zapisz(1,pelny).includes(id))
  assert.deepEqual(zapisz(1,pelny),[])
  assert.throws(()=>zapisz(1,krotszy),{kod:409})
  zapisz(2,krotszy)
  d.db.close()
  d=otworz()
  assert.deepEqual(d.zmiany(['inna','b2']),[])
  assert.deepEqual(d.zmiany(['bm','demo']),[])
  assert.throws(()=>zapisz(1,pelny),{kod:409})
  assert.deepEqual(zapisz(3,pelny),[])
  zapisz(4,await ocen(0))
  const historia=d.zmiany(zakres).filter(w=>w.id===id)
  assert.deepEqual(historia.map(w=>w.status),['przyznana','unieważniona','przyznana','unieważniona'])
  assert.ok(historia[1].powod)
  assert.equal(historia[0].regula.length,64)
  assert.equal(d.db.prepare("SELECT count(*) n FROM zdarzenia WHERE klucz='medal-pierwsza_5tka'").get().n,1)
})

import {rozstrzygnij} from './los-medalu.mjs'
import {platforma} from './platforma.mjs'
import {dane} from './dane.mjs'
test('utrata relacji nie usuwa osiągnięcia, okno i historia mają osobne zasady',()=>{
  for(const typ of ['sportowa','czasowa','organizacyjna','wydarzenie','charytatywna','wirtualna','demonstracyjna']){
    for(const z of ['zmiana trenera','wycofanie zgody'])assert.equal(rozstrzygnij(typ,z),'zachowaj')
    assert.equal(rozstrzygnij(typ,'potwierdzony błąd'),'unieważniona')
    assert.equal(rozstrzygnij(typ,'koniec okna'),typ==='czasowa'?'wygasła':'zachowaj')
    assert.equal(rozstrzygnij(typ,'koniec członkostwa'),typ==='organizacyjna'?'sprawdź warunki członkostwa':'zachowaj')
    for(const z of ['korekta','usunięcie']){
      assert.equal(rozstrzygnij(typ,z),['wydarzenie','charytatywna'].includes(typ)?'sprawdź historyczny regulamin':'ponów ocenę')
    }
  }
  assert.throws(()=>rozstrzygnij('sportowa','wymuś'))
})

test('cofnięcie zgody i zawieszenie dostępu nie zmieniają historii próby',async t=>{
  const k=klub()
  t.after(k.zamknij)
  const p=platforma(dane)
  const w=p.otworz('demo','bm','wlasciciel')
  const s=p.otworz('b2','bm','zawodnik')
  p.wykonaj(s,'importuj')
  p.wykonaj(s,'rozstrzygnij',{wersja:1,decyzja:'duplikat'})
  const dwa=await Promise.all([k.medale(p,s,{wersja:2}),k.medale(p,s,{wersja:2})])
  assert.equal(dwa.flatMap(r=>r.nowe).length,4)
  const przed=await k.medale(p,s,{})
  assert.equal(przed.zmiany.length,4)
  p.wykonaj(s,'zgoda',{tak:false})
  assert.deepEqual(await k.medale(p,s,{}),przed)
  p.wykonaj(w,'odwolaj',{konto:'b2'})
  await assert.rejects(k.medale(p,s,{}))
  p.wykonaj(w,'przywrocDemo',{konto:'b2'})
  assert.deepEqual(await k.medale(p,p.otworz('b2','bm','zawodnik'),{}),przed)
})
