import {info} from './rejestr.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {produktSha,katalogProduktu,personal} from './rc2.mjs'
test('Centrum zachowuje stare identyfikatory oraz oddzielne akcje Personal Alpha',()=>{
  const html=readFileSync(new URL('./index.html',import.meta.url),'utf8')
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1])
  assert.equal(new Set(ids).size,ids.length)
  for(const id of ['produkt','produkt-kasia','wersja-one','polacz','kanal','stan','glos-test','telefon','janusz'])assert.ok(ids.includes(id),id)
})
test('Personal Alpha używa osobnej kopii oraz pełnego SHA',{skip:!personal},()=>{
  assert.equal(produktSha,info?.sha??'')
  if(info)assert.ok(katalogProduktu.endsWith(info.sha.slice(0,8)))
})

import {ostatnieProby} from './panel-janusza.mjs'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
test('raport Janusza tylko dla właściwej wersji i bez zawartości wpisów',t=>{
  const dir=mkdtempSync(join(tmpdir(),'qa-prywatnosc-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const folder=join(dir,'20261228-135004-db8948')
  mkdirSync(folder)
  const sha='1'.repeat(40)
  const r={sha,mode:'standard',start:10,pulse:11,status:'REVIEW',planned:['ledger'],jobs:[{sha,job:'ledger',status:'DONE',issues:[['review','sekret']]}]}
  writeFileSync(join(folder,'run.json'),JSON.stringify(r))
  assert.equal(ostatnieProby('2'.repeat(40),dir),'')
  const s=ostatnieProby(sha,dir)
  assert.match(s,/STALE.*do przeglądu: 1/)
  assert.doesNotMatch(s,/sekret/)
  for(const mode of ['express','full']){
    writeFileSync(join(folder,'run.json'),JSON.stringify({...r,mode,status:'BLOCK',pulse:Date.now()/1000}))
    assert.match(ostatnieProby(sha,dir),new RegExp('^'+mode+' .*BLOCK'))
    assert.equal(ostatnieProby('2'.repeat(40),dir),'')
  }
})

import {szkicOffline} from './panel-janusza.mjs'
test('P1 dla obu treści komunikatu o utracie szkicu, także przy exit 0',()=>{
  const sha='3'.repeat(40)
  for(const after of ['Usunięto kopię','Szkic został usunięty']){
    const r={sha,before:'sekret',after,saved:0}
    assert.match(szkicOffline(r,sha),/^P1/)
    assert.equal(szkicOffline(r,'4'.repeat(40)),'')
    assert.doesNotMatch(szkicOffline({...r,saved:1},sha),/P1|sekret/)
  }
})
