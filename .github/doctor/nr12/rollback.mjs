import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const git=(root,...a)=>execFileSync('git',['-C',root,...a],{encoding:'utf8'}).trim()
const [sha,old]=process.argv.slice(2)
assert.equal(git(old,'rev-parse','HEAD'),'db5785954e252a2d7feb81374f271eba37c54613')
assert.equal(git('.','rev-parse','HEAD'),sha)
for(const root of ['.',old])assert.equal(git(root,'status','--porcelain'),'')
test('146-147-146-147 same files',async t=>{
 const dir=mkdtempSync(resolve(tmpdir(),'nr7-live-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 const ulica={org:'bm',id:'ulica-proby',nazwa:'Ulica Próby',wersja:1,okno:{start:'2026-12-01',koniec:'2027-01-31',limitM:30000,celM:100000,wystartowala:true,zamknieta:false}}
 let previous
 for(const [i,path] of [old,'.',old,'.'].entries()){
  const {swiat}=await import(pathToFileURL(resolve(path,'one/convergence/swiat-fit.mjs')))
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',katalogProby:dir,ulica}})
  const {s}=x
  if(i===1)x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['treningi']})
  const a=await x.wejdz('ania')
  if(i===0)await s.ok('udzialUlica',{op:'dolacz',id:ulica.id,zgoda:true},a)
  if(i===1)await s.ok('czeslaw',{miejsce:'ogolne',tekst:'Mam silny ból w klatce piersiowej'},a)
  if(i<2)await s.ok('zapiszReczny',{utc:Date.parse('2026-12-21T09:00Z')+86400000*i,metry:4257+i,czas:1299,wersja:(await s.ok('porownaj',{},a)).wersja,potwierdzam:true},a)
  const r={coach:await x.st('treningi',{cel:'ania'},await x.wejdz('piotr','trener')),alarm:(await s.ok('czeslawStart',{miejsce:'ogolne'},a)).wyjasnienie?.nr??null,credit:(await s.her(a,{typ:'akcje'})).wklad.metry,history:(await s.ok('treningi',{},a)).wpisy.map(w=>[w.id,w.metry])}
  console.log(JSON.stringify({version:git(path,'rev-parse','HEAD'),i,r}))
  assert.equal(r.coach,i?403:200)
  assert.equal(r.credit,i?8515:4257)
  if(i)assert.match(r.alarm,/^112-/)
  if(i>=2)assert.deepEqual(r,previous)
  previous=r
  await s.stop();t.mock.timers.reset()
 }
})
