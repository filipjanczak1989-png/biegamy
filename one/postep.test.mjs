import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {platforma} from './platforma.mjs'
import {dane} from './dane.mjs'
import {seriaSQLite} from './seria-sqlite.mjs'

const zegar=()=>Date.parse('2026-01-01T10:00Z')
const q={tydzien:'2025-12-29',dzien:1,wersja:0,plan:1}
function baza(t){
  const dir=mkdtempSync(join(tmpdir(),'one-serie-'))
  t.after(()=>rmSync(dir,{recursive:true}))
  return join(dir,'seria.db')
}
for(const gdzie of ['przed','po','zatwierdzono'])test('przerwanie procesu '+gdzie,t=>{
  const plik=baza(t)
  const url=new URL('./seria-sqlite.mjs',import.meta.url).href
  const w=spawnSync(process.execPath,['--input-type=module','-e',`
    import {seriaSQLite} from '${url}'
    const db=seriaSQLite(process.argv[1],etap=>{if(etap===process.argv[2])process.exit(17)})
    db.dopisz('2/2025-12-29/1',0)
  `,plik,gdzie],{timeout:15000})
  assert.equal(w.status,17)
  const db=seriaSQLite(plik)
  try{
    const p=platforma(dane,zegar,null,db)
    const a=p.otworz('b2','bm','zawodnik')
    assert.equal(p.wykonaj(a,'seria').serie[1],gdzie==='zatwierdzono'?1:0)
    assert.equal(p.wykonaj(a,'krok',q),1)
    assert.equal(p.wykonaj(a,'krok',q),1)
    const nowa=platforma(dane,zegar,null,db)
    assert.throws(()=>nowa.wykonaj(a,'seria'),{kod:401})
    for(const [org,konto] of [['bm','demo'],['fit','f1'],['klub','s1']]){
      assert.equal(nowa.wykonaj(nowa.otworz(konto,org,'zawodnik'),'seria').serie[1],0)
    }
    const b=nowa.otworz('b2','bm','zawodnik')
    assert.equal(nowa.wykonaj(b,'seria').serie[1],1)
    for(let i=1;i<16;i++)assert.equal(nowa.wykonaj(b,'krok',{...q,wersja:i}),i+1)
    assert.throws(()=>nowa.wykonaj(b,'krok',q),{kod:409})
    assert.throws(()=>nowa.wykonaj(b,'krok',{...q,wersja:16}),{kod:400})
    const trener=nowa.otworz('demo','bm','trener')
    assert.equal(nowa.wykonaj(trener,'raportSerii',{cel:'b2'}).serie[1],16)
    nowa.wykonaj(b,'zgoda',{tak:false})
    assert.throws(()=>nowa.wykonaj(trener,'raportSerii',{cel:'b2'}),{kod:403})
  }finally{db.zamknij()}
})
test('obcy tydzień, zmiana planu, pominięcie i błędne pole pozostają bez skutku',()=>{
  const p=platforma(dane,zegar)
  const a=p.otworz('b2','bm','zawodnik')
  for(const z of [{wersja:2},{dzien:0},{dzien:-1},{plan:3},{tydzien:'2026-01-05'},{konto:'demo'}]){
    assert.throws(()=>p.wykonaj(a,'krok',{...q,...z}))
  }
  assert.equal(p.wykonaj(a,'seria').serie[1],0)
})
