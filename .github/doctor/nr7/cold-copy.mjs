import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,cpSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const git=(...a)=>execFileSync('git',a,{encoding:'utf8'}).trim()
const sha=git('rev-parse','HEAD')
assert.equal(sha,process.argv[2])
assert.equal(git('status','--porcelain'),'')
const {swiat}=await import(pathToFileURL(resolve('one/convergence/swiat-fit.mjs')))
test('KOP-01 snapshot before revocation',async t=>{
 const dir=mkdtempSync(resolve(tmpdir(),'nr7-copy-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const db=resolve(dir,'data'),back=resolve(dir,'snapshot')
 mkdirSync(db)
 async function phase(path,label){
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',katalogProby:path}})
  if(label==='seed')await x.s.ok('zapiszReczny',{utc:Date.parse('2026-12-22T09:00Z'),metry:4257,czas:1299,wersja:0,potwierdzam:true},await x.wejdz('ania'))
  if(label==='revoke')x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['treningi']})
  const r=await x.s.post('treningi',{cel:'ania'},await x.wejdz('piotr','trener'))
  const seen=r.j.wpisy?.map(w=>w.metry)??[]
  console.log(JSON.stringify({sha,label,status:r.s,seen}))
  await x.s.stop()
  t.mock.timers.reset()
  return [r.s,seen]
 }
 assert.deepEqual(await phase(db,'seed'),[200,[4257]])
 cpSync(db,back,{recursive:true})
 assert.deepEqual(await phase(db,'revoke'),[403,[]])
 assert.deepEqual(await phase(db,'restart'),[403,[]])
 assert.deepEqual(await phase(back,'restored'),[403,[]])
})
