import test from 'node:test'
import assert from 'node:assert/strict'
import {manifest,nominacja,bramki} from './operator.mjs'
import {wydanieOne,wspolneSha,poprzednieSha,historyczneSha} from './rc2.mjs'
test('Trzy osobne kopie',()=>{
  const wersje=['wspolne','poprzednie','archiwum'].map(wydanieOne)
  assert.deepEqual(wersje.map(x=>x.sha),[wspolneSha,poprzednieSha,historyczneSha])
  assert.equal(new Set(wersje.map(x=>x.dir)).size,3)
})
test('Nie przyjmuj innego kodu ani samej nazwy gałęzi',()=>{
  assert.equal(nominacja(manifest),wspolneSha)
  for(const zmiana of [{sha:poprzednieSha},{sha:'ffaa4a8f'},{node:'22'},{kontrole:{}},{status:'development'}])
    assert.throws(()=>nominacja({...manifest,...zmiana}))
})
test('Wszystkie przebiegi muszą dotyczyć właściwego push i SHA',async()=>{
 const symuluj=zmiana=>async url=>{
   const id=Number(url.split('/').pop()),name=Object.keys(manifest.kontrole).find(k=>manifest.kontrole[k]===id)
   return {ok:true,json:async()=>({name,id,event:'push',head_branch:'codex/one-grand-convergence-ii',head_sha:wspolneSha,status:'completed',conclusion:'success',repository:{full_name:'filipjanczak1989-png/biegamy'},...zmiana})}
 }
 await bramki(manifest,symuluj({}))
 for(const z of [{head_sha:poprzednieSha},{head_branch:'main'},{repository:{}},{event:'pull_request'},{status:'queued'},{conclusion:'failure'},{name:'inne'}])
   await assert.rejects(bramki(manifest,symuluj(z)))
 await assert.rejects(bramki(manifest,async()=>({ok:false})))
 await assert.rejects(bramki(manifest,async()=>{throw Error('offline')}))
})