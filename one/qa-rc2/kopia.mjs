// Uruchomić z katalogu głównego kopii Convergence. Tylko dane syntetyczne.
import test from 'node:test'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const modul=n=>import(pathToFileURL(process.cwd()+'/one/'+n+'.mjs'))
const {srodowisko}=await modul('convergence/srodowisko')
const {wykonaj,zOne}=await modul('genesis/migracja')
const {dane}=await modul('dane')
import {DatabaseSync,backup} from 'node:sqlite'
import {join} from 'node:path'
import {existsSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
test('Beta • kopia pięciu magazynów odłączonego serwera i odbiór po odtworzeniu',async t=>{
  const s=srodowisko(t),r=srodowisko(t)
  await s.start(g=>wykonaj(g,{...zOne(dane,{wlasciciele:{klub:'solo'}}),syntetyczne:true}))
  const login=inst=>inst.zaloguj('b2','bm','zawodnik')
  const a=await login(s)
  await s.ok('importuj',{},a)
  await s.ok('rozstrzygnij',{wersja:1,decyzja:'duplikat'},a)
  await s.ok('medale',{wersja:2},a)
  await s.her(a,{typ:'profil',nazwa:'Beta',widok:'publiczny',klucz:'profil'})
  const q={typ:'post',tresc:'Wpis kontrolny',widok:'publiczny',klucz:'test'}
  const wpis=(await s.her(a,q)).wpisy[0]
  await s.her(a,{typ:'cofnij',id:wpis.id,klucz:'cofnij'})
  await s.ok('genesis',{typ:'cofnij',odbiorca:'demo',zakresy:['plan'],klucz:'zgoda'},a)
  const porownaj=async(inst,id)=>{
    const sport=await inst.her(id,{typ:'sport'})
    const stan=await inst.her(id,{typ:'stan'})
    assert.equal(stan.wpisy.length,1)
    assert.equal(stan.wpisy[0].widok,'prywatny')
    assert.ok(sport.historia.length>0&&sport.biegi.length===1)
    return {wpisy:stan.wpisy,historia:sport.historia,biegi:sport.biegi,medale:await inst.ok('medale',{},id)}
  }
  const b=await login(s)
  const przed=await porownaj(s,b)
  await s.stop()
  const pliki=readdirSync(s.katalog).filter(x=>x.endsWith('.sqlite')).sort()
  assert.equal(pliki.length,5)
  function kontrola(db){
    assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
    assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[])
  }
  for(const f of pliki){
    const src=join(s.katalog,f),dst=join(r.katalog,f)
    assert.ok(!existsSync(dst))
    const z=new DatabaseSync(src,{readOnly:true})
    try{kontrola(z);await backup(z,dst)}finally{z.close()}
    const c=new DatabaseSync(dst,{readOnly:true})
    try{kontrola(c)}finally{c.close()}
    console.log(f,createHash('sha256').update(await readFile(dst)).digest('hex'))
  }
  await r.start()
  assert.notEqual((await r.post('kontekst',{},b)).s,200)
  const a2=await login(r)
  assert.deepEqual(await porownaj(r,a2),przed)
  await r.her(a2,q)
  assert.deepEqual(await porownaj(r,a2),przed)
  const inny=await r.zaloguj('demo','bm','zawodnik')
  assert.equal((await r.her(inny,{typ:'stan'})).wpisy.length,0)
  const tr=await r.zaloguj('demo','bm','trener')
  const pulpit=await r.ok('pulpit',{tekst:'Zawodnik 02'},tr)
  assert.equal(pulpit.profil.id,'b2')
  assert.equal(pulpit.profil.plan,null)
  assert.equal(pulpit.profil.zakresy.plan,false)
  await r.stop()
})

test('Akcje • zamknięta historia nie zależy od późniejszych importów ani zgód',async()=>{
  const {odczytAkcji,wyjasnij}=await modul('heritage/akcje')
  const {mkdtempSync}=await import('node:fs')
  const {tmpdir}=await import('node:os')
  const plik=join(mkdtempSync(join(tmpdir(),'qa-akcje-')),'wydarzenia.db')
  const okno={start:'2026-01-01',koniec:'2026-01-31',limitM:5000,celM:20000,zamknieta:true,wystartowala:true}
  for(const restart of [false,true]){
    const db=new DatabaseSync(plik)
    try{
      const czytaj=odczytAkcji(db,{
        wydarzenie:org=>({org,id:'ten-sam',okno,zatwierdzone:org!=='odmowa',metryKoncowe:restart?999:org==='a'?7000:null}),
        odczyt:()=>assert.fail('Odczyt bieżących aktywności archiwum'),
        zegar:()=>Date.UTC(2026,1,1)
      })
      assert.throws(()=>czytaj('odmowa'))
      for(const org of ['a','b']){
        const r=czytaj(org)
        assert.equal(r.stan,'archiwum')
        assert.equal(r.metry,org==='a'?7000:null)
        assert.equal(wyjasnij(r).wplata,null)
      }
    }finally{db.close()}
  }
})
