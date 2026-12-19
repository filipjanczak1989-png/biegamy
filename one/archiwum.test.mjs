import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {spawnSync} from 'node:child_process'
import {archiwum} from './archiwum.mjs'
function proba(t){
  const dir=mkdtempSync(join(tmpdir(),'one-odzyskanie-'))
  t.after(()=>rmSync(dir,{recursive:true}))
  return join(dir,'przyklad.db')
}
test('drugie połączenie widzi zatwierdzoną wersję i nie powtarza decyzji',t=>{
  const plik=proba(t)
  const a=archiwum(plik)
  const b=archiwum(plik)
  try{
    a.operacja(1,0,'wczytaj')
    b.operacja(1,1,'duplikat')
    assert.throws(()=>a.operacja(1,1,'osobny'),e=>e.kod===409)
    assert.throws(()=>a.operacja(1,2,'osobny'),e=>e.kod===409)
    assert.equal(b.stan(2).nr,0)
    assert.equal(a.stan(1).decyzja,'duplikat')
    b.operacja(1,2,'cofnij')
    a.operacja(1,3,'osobny')
  }finally{a.zamknij();b.zamknij()}
  const c=archiwum(plik)
  try{assert.deepEqual(c.stan(1),{nr:4,decyzja:'osobny'})}finally{c.zamknij()}
})
test('przerwanie procesu między zapisem a zatwierdzeniem nie dopisuje wyniku',t=>{
  const plik=proba(t)
  const a=archiwum(plik)
  a.operacja(1,0,'wczytaj')
  a.zamknij()
  const w=spawnSync(process.execPath,['-e',`
    const db=new (require('node:sqlite').DatabaseSync)(process.argv[1])
    db.exec("BEGIN IMMEDIATE; INSERT INTO proba VALUES('1',2,'osobny')")
    process.exit(17)
  `,plik],{timeout:10000})
  assert.equal(w.status,17)
  const b=archiwum(plik)
  try{
    assert.deepEqual(b.stan(1),{nr:1,decyzja:'wczytaj'})
    b.operacja(1,1,'duplikat')
  }finally{b.zamknij()}
})
test('brak zdarzenia i nieznana wersja blokują odtworzenie',t=>{
  const plik=proba(t)
  const a=archiwum(plik)
  a.operacja(1,0,'wczytaj')
  const b=new DatabaseSync(plik)
  try{
    b.exec("INSERT INTO proba VALUES('1',3,'osobny')")
    assert.throws(()=>a.stan(1),e=>e.kod===503)
    b.exec('PRAGMA user_version=9')
  }finally{a.zamknij();b.close()}
  assert.throws(()=>archiwum(plik),e=>e.kod===503)
})

import {serwer} from './serwer.mjs'
import {once} from 'node:events'
test('restart HTTP przywraca tylko decyzję próby i wymusza nową sesję',async t=>{
  const plik=proba(t)
  async function uruchom(akcja){
    const zapis=archiwum(plik)
    const http=serwer(zapis).listen(0,'127.0.0.1')
    await once(http,'listening')
    const origin='http://127.0.0.1:'+http.address().port
    async function api(typ,q,sesja,kod=200){
      const r=await fetch(origin+'/v1',{method:'POST',
        headers:{origin,'content-type':'application/json'},body:JSON.stringify({typ,q,sesja})})
      assert.equal(r.status,kod)
      return r.json()
    }
    try{
      assert.equal((await fetch(origin+'/proba-lokalna.sqlite')).status,403)
      await akcja(api)
    }finally{
      await new Promise(resolve=>http.close(resolve))
      zapis.zamknij()
    }
  }
  let stara
  await uruchom(async api=>{
    stara=await api('demo',{konto:'b2'})
    const w=await api('importuj',{},stara)
    assert.equal(w.trwale,true)
    assert.equal(w.wersja,1)
    await api('rozstrzygnij',{decyzja:'osobny',wersja:1},stara)
  })
  await uruchom(async api=>{
    await api('porownaj',{},stara,401)
    const nowa=await api('demo',{konto:'b2'})
    const w=await api('porownaj',{},nowa)
    assert.equal(w.raport.metry,9990)
    assert.equal(w.wersja,2)
    const obca=await api('demo',{konto:'s1'})
    assert.equal((await api('porownaj',{},obca)).wersja,0)
    await api('rozstrzygnij',{decyzja:'cofnij',wersja:2},nowa)
    await api('rozstrzygnij',{decyzja:'osobny',wersja:1},nowa,409)
  })
  await uruchom(async api=>{
    const nowa=await api('demo',{konto:'b2'})
    const w=await api('porownaj',{},nowa)
    assert.equal(w.raport.metry,5000)
    assert.equal(w.raport.doSprawdzenia,1)
    assert.equal(w.wersja,3)
  })
})

test('obca baza z tym samym numerem wersji pozostaje nietknięta',t=>{
  const plik=proba(t)
  const db=new DatabaseSync(plik)
  try{
    db.exec('PRAGMA user_version=1; PRAGMA application_id=42')
    assert.throws(()=>archiwum(plik),e=>e.kod===503)
    assert.equal(db.prepare('PRAGMA application_id').get().application_id,42)
    assert.equal(db.prepare('SELECT count(*) n FROM sqlite_master').get().n,0)
  }finally{db.close()}
})
