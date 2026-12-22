import test from 'node:test'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const modul=n=>import(pathToFileURL(process.cwd()+'/one/'+n+'.mjs'))
const {srodowisko}=await modul('convergence/srodowisko')
const {wykonaj,zOne}=await modul('genesis/migracja')
const {dane}=await modul('dane')
test('B2 • rzeczywista wartość z próbki znika po odebraniu zakresu tętna',async t=>{
  const s=srodowisko(t)
  await s.start(g=>wykonaj(g,{...zOne(dane,{wlasciciele:{klub:'solo'}}),syntetyczne:true}))
  const a=await s.zaloguj('s1','klub','zawodnik')
  const trener=()=>s.zaloguj('solo','klub','trener')
  const pokaz=async id=>(await s.ok('pulpit',{cel:'s1'},id)).profil
  const zmien=(typ,zakresy,klucz)=>s.ok('genesis',{typ,odbiorca:'solo',zakresy,klucz},a)
  assert.equal((await pokaz(await trener())).tetno,null)
  await zmien('udziel',['tetno'],'tak')
  const stara=await trener()
  assert.equal((await pokaz(stara)).tetno,143)
  await zmien('cofnij',['tetno'],'nie')
  assert.equal((await s.post('pulpit',{cel:'s1'},stara)).s,401)
  const p=await pokaz(await trener())
  assert.equal(p.tetno,null)
  assert.ok(p.tempo&&p.plan)
  await zmien('cofnij',['treningi','plan'],'koniec')
  assert.equal((await s.post('pulpit',{cel:'s1'},await trener())).s,403)
})
