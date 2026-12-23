import {DatabaseSync} from 'node:sqlite'
import test from 'node:test'
import assert from 'node:assert/strict'
import {platforma} from './platforma.mjs'
import {dane} from './dane.mjs'
import {archiwum} from './archiwum.mjs'
import {seriaSQLite} from './seria-sqlite.mjs'
import {mkdtempSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
const plik=()=>join(mkdtempSync(join(tmpdir(),'one-zero-')),'test.sqlite')

test('B13 • klucze archiwum są rozłączne po restarcie',()=>{
  const f=plik()
  for(const n of [99,100,101,104,1000,Number.MAX_SAFE_INTEGER]){
    const a=archiwum(f)
    try{
      assert.equal(a.stan(n).nr,0)
      a.operacja(n,0,'wczytaj')
      assert.equal(a.stan(99).nr,1)
      for(const x of [0,-1,'100',100.1,Number.MAX_SAFE_INTEGER+1])assert.throws(()=>a.stan(x),{kod:400})
    }finally{a.zamknij()}
  }
})
test('B13 • wyczerpanie puli konta nie blokuje innych ani zmiany roli',()=>{
  let t=1
  const p=platforma(dane,()=>t)
  const ids=Array.from({length:100},()=>p.otworz('demo','bm','trener'))
  assert.throws(()=>p.otworz('demo','bm','trener'),{kod:429})
  const inny=p.otworz('b2','bm','zawodnik')
  const id=p.przelacz(ids[0],'bm','zawodnik')
  assert.throws(()=>p.przelacz(id,'bm','operator'),{kod:403})
  for(const s of [inny,id])assert.ok(p.wykonaj(s,'wlasne',{}))
  t+=1800001
  assert.ok(p.otworz('demo','bm','trener'))
})
test('B5 • odejście offline zwalnia rezerwację, ponowny restart nie powtarza zwolnienia',()=>{
  const f=plik(),d=structuredClone({...dane,tozsamosc:true})
  const bm=d.organizacje.find(o=>o.id==='bm')
  for(let i=0;i<3;i++){
    const db=seriaSQLite(f)
    try{
      const p=platforma(d,()=>1000,undefined,db)
      const r=p.otworz('recepcja','bm','pracownik')
      if(!i){
        p.wykonaj(r,'rezerwuj',{klient:'b2',zajecia:'rano'})
        for(const k of ['osoby','klienci'])bm[k]=bm[k].filter(a=>a.id!=='b2')
        d.konta=d.konta.filter(k=>k.id!=='b2')
      }else{
        const z=p.wykonaj(r,'studio',{}).zajecia.find(z=>z.id==='rano')
        assert.ok(!z.lista.includes('b2'))
        assert.equal(z.cykle.b2,1)
        assert.throws(()=>p.otworz('b2','bm','zawodnik'))
      }
    }finally{db.zamknij()}
  }
})

test('B10 • po zimnym starcie zapis innego konta nie wskrzesza usuniętego profilu',()=>{
  const f=plik(),db=seriaSQLite(f),sql=new DatabaseSync(f)
  try{
    // W Genesis nie ma już właściciela profilu 104. Jego numer zna wyłącznie one_profile.
    const d=structuredClone({...dane,tozsamosc:true})
    db.utrwal({format:3,odmowy:[],wizyty:[],profile:[{zakres:104},{zakres:105}]})
    const p=platforma(d,()=>1000,undefined,db)
    assert.throws(()=>p.zapomnij('demo'),{kod:409})
    p.zapomnij('byly')
    // Symulacja UPDATE migawka SET dane=? wykonywanego przez wyczyscPliki bez zmiany nr.
    const pl=db.migawka
    assert.ok(pl.profile.some(x=>x.zakres===104))
    pl.profile=pl.profile.filter(x=>x.zakres!==104)
    sql.prepare('UPDATE migawka SET dane=? WHERE id=1').run(JSON.stringify(pl))
    p.przyjmij(d)
    assert.deepEqual(db.migawka.profile.filter(x=>x.zakres>=104),[{zakres:105}])
  }finally{sql.close();db.zamknij()}
})
