import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync} from 'node:fs'
import {request} from 'node:http'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {pakiet} from './pakiet.mjs'
import {nasluch,serwer} from './serwer.mjs'

test('PWA • stały adres, ścisły Host, brak API i dostępu do plików spoza paczki',async t=>{
  const dir=join(mkdtempSync(join(tmpdir(),'one-static-')),'www')
  const {lista}=pakiet(dir)
  assert.throws(()=>pakiet(dir),{code:'EEXIST'})
  assert.ok(lista.every(f=>!f.includes('sqlite')))
  const s=serwer(dir)
  t.after(()=>s.close())
  const port=await nasluch(s,0)
  assert.equal(s.address().address,'127.0.0.1')
  await assert.rejects(nasluch(serwer(dir),port),{code:'EADDRINUSE'})
  const url='http://127.0.0.1:'+port
  for(const path of ['/v1','/start.mjs','/sw.js?sekret=1','/.git/config','/index.html','/klub-lokalny.sqlite']){
    assert.equal((await fetch(url+path)).status,404)
  }
  assert.equal((await fetch(url+'/',{method:'POST'})).status,405)
  const obcy=await new Promise((ok,blad)=>request(url,{headers:{Host:'inny.test'}},r=>{r.resume();ok(r.statusCode)}).on('error',blad).end())
  assert.equal(obcy,403)
  for(const f of lista){
    const r=await fetch(url+'/'+(f==='index.html'?'':f))
    assert.equal(r.status,200)
    assert.equal(r.headers.get('cache-control'),'no-store')
    assert.deepEqual(Buffer.from(await r.arrayBuffer()),readFileSync(join(dir,f)))
  }
})
