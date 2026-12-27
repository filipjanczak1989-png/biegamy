import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,writeFileSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {raportJanusza} from './janusz.mjs'
test('Janusz: tylko agregaty z zakończonego pomiaru właściwego wydania',()=>{
  const p=mkdtempSync(join(tmpdir(),'bm-janusz-')),sha='a'.repeat(40),dir=join(p,'BiegaMy-Delivery','janusz',sha)
  mkdirSync(dir,{recursive:true})
  const r=()=>raportJanusza(p,sha)
  assert.match(r().stan,/brak/)
  assert.match(raportJanusza(p,'../').stan,/SHA/)
  const set=a=>writeFileSync(join(dir,'trace.json'),JSON.stringify(a))
  const t={sha,start:1,finish:2,issues:[['P1','secret']],render:[{}],after:'secret'}
  set(t)
  assert.deepEqual(r(),{stan:'odczyt',czas:2000,ile:1,p0:0,p1:1})
  set({...t,sha:'b'.repeat(40)})
  assert.equal(r().stan,'inne wydanie')
  for(const delta of [{finish:null},{render:[]},{issues:[['inny']]},{finish:0}]){
    set({...t,...delta})
    assert.equal(r().stan,'niepełny raport')
  }
})