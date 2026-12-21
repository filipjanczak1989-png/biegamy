// Uruchomić z katalogu głównego kopii Convergence. Tylko dane syntetyczne.
import test from 'node:test'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const modul=n=>import(pathToFileURL(process.cwd()+'/one/'+n+'.mjs'))
const {srodowisko}=await modul('convergence/srodowisko')
const {wykonaj,zOne}=await modul('genesis/migracja')
const {dane}=await modul('dane')
async function start(t){
  const s=srodowisko(t)
  await s.start(g=>wykonaj(g,{...zOne(dane,{wlasciciele:{klub:'solo'}}),syntetyczne:true}))
  t.after(()=>s.stop())
  const a=await s.zaloguj('b2','bm','zawodnik')
  await s.ok('importuj',{},a)
  await s.ok('rozstrzygnij',{wersja:1,decyzja:'duplikat'},a)
  return {s,a}
}
test('C2 • pełne zgody, aktywny trener, pierwsze otwarcie',async t=>{
  const {s}=await start(t)
  const tr=await s.zaloguj('demo','bm','trener')
  const r=await s.post('pulpit',{cel:null,tekst:'',strona:0},tr)
  assert.equal(r.s,200)
  assert.ok(r.j.osoby.length&&r.j.profil?.plan)
})
test('C1 • cofnięcie planu, odtworzenie i ponowne udzielenie',async t=>{
  const {s,a}=await start(t)
  const trener=()=>s.zaloguj('demo','bm','trener')
  const filtr={tekst:'Zawodnik 02',strona:0}
  const kontrola=async()=>{
    const tr=await trener()
    assert.equal((await s.post('raportSerii',{cel:'b2'},tr)).s,200)
    const r=await s.post('pulpit',filtr,tr)
    const jawny=await s.post('pulpit',{cel:'b2'},tr)
    const domyslny=await s.post('pulpit',{...filtr,cel:null},tr)
    for(const x of [jawny,r,domyslny]){
      assert.equal(x.s,200)
      const w=x.j.profil
      assert.equal(w.id,'b2')
      assert.equal(w.zakresy.plan,false)
      assert.ok(w.zakresy.treningi&&x.j.raport)
      for(const nazwa of ['plan','szkic','zlecenia','cel'])assert.equal(w[nazwa],null)
      assert.deepEqual(w.historia,[])
    }
    assert.ok(!(await s.ok('plan',{},tr)).osoby.some(o=>o.id==='b2'))
    assert.equal((await s.post('decyzjePlanu',{cel:'b2'},tr)).s,403)
  }
  assert.equal((await s.ok('pulpit',filtr,await trener())).profil.id,'b2')
  await s.ok('genesis',{typ:'cofnij',odbiorca:'demo',zakresy:['plan'],klucz:'odbior-plan'},a)
  await kontrola()
  await s.stop()
  await s.start()
  await kontrola()
  const b=await s.zaloguj('b2','bm','zawodnik')
  await s.ok('genesis',{typ:'udziel',odbiorca:'demo',zakresy:['plan'],klucz:'odbior-zgoda'},b)
  assert.ok((await s.ok('pulpit',{cel:'b2'},await trener())).profil.plan)
})

test('C1 • plan bez treningów nie zawiera raportu ani pomiarów',async t=>{
  const {s,a}=await start(t)
  await s.ok('genesis',{typ:'cofnij',odbiorca:'demo',zakresy:['treningi'],klucz:'odbior-treningi'},a)
  const tr=await s.zaloguj('demo','bm','trener')
  for(const q of [{cel:'b2'},{tekst:'Zawodnik 02',strona:0}]){
    const w=await s.ok('pulpit',q,tr)
    assert.equal(w.profil.id,'b2')
    assert.ok(w.profil.plan&&w.profil.zakresy.plan)
    assert.equal(w.raport,null)
    assert.equal(w.profil.metry,null)
    assert.equal(w.profil.tempo,null)
  }
  assert.equal((await s.post('raportSerii',{cel:'b2'},tr)).s,403)
})
