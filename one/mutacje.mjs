import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const katalog=mkdtempSync(join(tmpdir(),'one-mutacje-'))
const czytaj=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const kod=czytaj('platforma.mjs')
const mutacje=[
  ['q.wersja===stan.nr','true'],
  ["zakresy.get(o.id+'/'+s.konto)",'1'],
  ['s.do>zegar()','true'],
  ['zdolnosci[s.rola].includes(typ)','true'],
  ['zamknij(id)\n    return nastepna','return nastepna'],
  ['q.org===o.id','true'],
  ['a.trener===s.konto&&a.zgoda','true'],
  ['q.wersja===cel.wersja','true'],
  ['!z.obecni.includes(k.id)','true'],
  ['z.lista.length<z.limit','true'],
  ['pary.delete(kod)\n    wymagaj','wymagaj'],
  ['x.do>zegar()','true'],
  ['stan[k]<=nowy.limity[k]','true'],
  ['x.org===cel.id','false'],
  ['Object.keys(q).length===2&&Number','true&&Number'],
  ['Object.keys(q).length===2 && [','true && ['],
  ["['gra','symulacja'].includes(q.zrodlo)",'true'],
  ['mapa.size===lista.length','true'],
  ['poOsobie.get(o.id)','poOsobie.get("bm")']
]
function proba(s){
  writeFileSync(join(katalog,'platforma.mjs'),s)
  return spawnSync(process.execPath,['--test','--test-reporter=tap','platforma.test.mjs'],{cwd:katalog,encoding:'utf8',timeout:20000})
}
try{
  for(const f of ['dane.mjs','decyzje.mjs','dziennik.mjs','platforma.test.mjs'])writeFileSync(join(katalog,f),czytaj(f))
  assert.equal(proba(kod).status,0)
  for(const [z,na] of mutacje){
    assert.equal(kod.split(z).length,2,z)
    const w=proba(kod.replace(z,na))
    assert.ok(w.status===1&&w.stdout.includes('ERR_ASSERTION'),z)
    console.log('Wykryto',z)
  }
  console.log('Wykryto wszystkie',mutacje.length)
}finally{
  rmSync(katalog,{recursive:true})
}
