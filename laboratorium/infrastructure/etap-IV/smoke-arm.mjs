import {tmpdir} from 'node:os'
import {join,basename} from 'node:path'
import {mkdtempSync,rmSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
assert.equal(process.arch,'arm64')
assert.equal(process.version,'v24.12.0')
const sha=basename(process.cwd())
assert.equal(sha,'9ed3b0cbcf952614b4c6026b0c611b89d56666ab')
const load=p=>import(join(process.cwd(),'one',p))
await load('przygotuj.mjs')
assert.ok(!process.exitCode)
const {gospodarz}=await load('hosting/gospodarz.mjs')
const {sprawdzKopie,plikiW,spisKopii}=await load('hosting/kopie.mjs')
const {wydawcaProbny}=await load('convergence/wydawca-probny.mjs')
const dir=mkdtempSync(join(tmpdir(),'one-arm-')),w=wydawcaProbny([])
let app
try{
  const addr=await w.start(),katalog=join(dir,'db'),kopie=join(dir,'backup')
  app=await gospodarz({tryb:'proba',katalog,kopie,logowanie:{wydawca:addr,klucz:w.kluczPubliczny},commit:sha,pisz(){}})
  const r=await fetch('http://127.0.0.1:'+app.port+'/')
  assert.equal(r.status,200)
  await r.text()
  const b=Object.values(plikiW(katalog))
  assert.equal(b.length,5)
  assert.ok(b.every(p=>existsSync(p)))
  const backup=spisKopii(kopie)[0]
  assert.ok(backup && sprawdzKopie(backup.katalog).ok)
  console.log('PASS ARM64 HTTP 200, pięć baz i kontrola kopii')
}finally{
  await app?.stop()
  await w.zamknij()
  rmSync(dir,{recursive:true,force:true})
}
