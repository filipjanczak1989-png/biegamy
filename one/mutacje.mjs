import './bramka-mutacji.mjs'
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {samWzorce} from './wzorce-usterek.mjs'
const katalog=mkdtempSync(join(tmpdir(),'one-mutacje-'))
const czytaj=f=>readFileSync(new URL(f,import.meta.url),'utf8').replaceAll('\r','')
const kod=czytaj('platforma.mjs')
const mutacje=[
  ["['gra','symulacja'].includes(zrodlo)",'true'],
  ['metry<=800','true'],
  ['stary.punkty===punkty','true'],
  ['gry.get(a)','gry.get(0)'],
  ['q.wersja===wersja,409','true,409'],
  ["zakresy.get(o.id+'/'+s.konto)",'1'],
  ['s.do>zegar()','true'],
  ['zdolnosci[s.rola].includes(typ)','true'],
  ['zamknij(id)\n    return nastepna','return nastepna'],
  ['q.org===o.id','true'],
  ['a.trener===s.konto&&a.zgoda','true'],
  ['q.wersja===cel.wersja','true'],
  // Wejście. Niezależną blokadę rezygnacji po wejściu sprawdza mutacje-ix.
  ['pokryte&&!z.obecni.includes(k.id)','pokryte&&true'],
  ['z.lista.length<z.limit','true'],
  ['pary.delete(kod)\n    wymagaj','wymagaj'],
  ['x.do>zegar()','true'],
  ['stan[k]<=nowy.limity[k]','true'],
  ['x.org===cel.id','false'],
  ['Object.keys(q).length===2&&Number','true&&Number'],
  ['Object.keys(q).length===2 && [','true && ['],
  ["['gra','symulacja'].includes(q.zrodlo)",'true'],
  ['mapa.size===lista.length','true'],
  ['poOsobie.get(o.id),s.konto','poOsobie.get("bm"),s.konto'],
  // Dwa inne miejsca z tym samym odczytem (porównywarka, ślad dziennika) sprawdza mutacje-wspolne, bo ich próby potrzebują całego serwera.
  ["poOsobie.get(o.id),konto)\n    if(s.rola==='trener')","poOsobie.get(\"bm\"),konto)\n    if(s.rola==='trener')"],
  ["zdolnosci[s.rola].includes('rezerwuj')","true"],
  ["!ma(a.trener,'trener')","false"]
]
const bledy=[
  ['stan.wersja===wersja','true'],
  ['stan.aktywny&&metry','metry'],
  ['stan?.aktywny===false','false'],
  ['metry:stan.metry','metry:w.metry'],
  ['utc>=Date.UTC(1899,11,30)','true'],
  ['...p,stan:{...wersje(p.dostawca,p.id).at(-1)}','...p,stan:wersje(p.dostawca,p.id).at(-1)']
]
samWzorce([...mutacje.map(([z])=>[new URL('platforma.mjs',import.meta.url),z]),...bledy.map(([z])=>[new URL('dziennik.mjs',import.meta.url),z])])
function proba(s){
  writeFileSync(join(katalog,'platforma.mjs'),s)
  return spawnSync(process.execPath,['--test','--test-reporter=tap','platforma.test.mjs'],{cwd:katalog,encoding:'utf8',timeout:20000})
}
try{
  for(const f of ['dane.mjs','cele.mjs','decyzje.mjs','postep.mjs','dziennik.mjs','uklad.mjs','dzien-polski.mjs','platforma.test.mjs'])writeFileSync(join(katalog,f),czytaj(f))
  assert.equal(proba(kod).status,0)
  for(const [z,na] of mutacje){
    assert.equal(kod.split(z).length,2,z)
    const w=proba(kod.replace(z,na))
    assert.ok(w.status===1&&w.stdout.includes('ERR_ASSERTION'),z)
    console.log('Wykryto',z)
  }
  const dziennik=czytaj('dziennik.mjs')
  writeFileSync(join(katalog,'korekty.test.mjs'),czytaj('korekty.test.mjs'))
  function korekta(s){
    writeFileSync(join(katalog,'dziennik.mjs'),s)
    return spawnSync(process.execPath,['--test','--test-reporter=tap','korekty.test.mjs'],{cwd:katalog,encoding:'utf8',timeout:20000})
  }
  assert.equal(korekta(dziennik).status,0)
  for(const [z,na] of bledy){
    assert.equal(dziennik.split(z).length,2,z)
    const w=korekta(dziennik.replace(z,na))
    assert.ok(w.status===1&&w.stdout.includes('ERR_ASSERTION'),z)
    console.log('Wykryto',z)
  }
  console.log('Wykryto wszystkie',mutacje.length+bledy.length)
}finally{
  rmSync(katalog,{recursive:true})
}
