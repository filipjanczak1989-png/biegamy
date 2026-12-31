import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {uslugaObok,uslugaTu,gniazdoW,modelProbny} from './swiat.mjs'
import {operator} from './operator.mjs'
test('operator na działającej usłudze: wyłącza AI na stałe, ustawia limit osoby, a złe polecenia i kwoty są odrzucane',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'op-')),g=gniazdoW(dir);let u=await uslugaObok(g,'--katalog',dir);t.after(async()=>{await u.zabij();rmSync(dir,{recursive:true,force:true})})
  assert.equal((await operator(g,['stan'])).ai,true);assert.equal((await operator(g,['ai','wylacz'])).ai,false);await u.zabij();u=await uslugaObok(g,'--katalog',dir)
  assert.equal((await operator(g,['stan'])).ai,false);assert.equal((await operator(g,['ai','wlacz'])).ai,true);assert.equal((await operator(g,['limit','o/a','0.02','0.2'])).ok,true)
  for(const zle of [[],['ai','moze'],['limit','o/a','-1','1'],['limit','zly klucz','1','1'],['potwierdz','1']])await assert.rejects(operator(g,zle),JSON.stringify(zle))
  assert.equal((await operator(g,['potwierdz','99','0.01'])).potwierdzono,false)
})
test('limit osoby zatrzymuje model tylko u niej',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'op-')),g=gniazdoW(dir),m=modelProbny(),u=await uslugaTu(g,{katalog:dir,engine:m});t.after(async()=>{await u.stop();rmSync(dir,{recursive:true,force:true})})
  await operator(g,['limit','o/a','0','0']);const pyta=k=>u.app.open(k).run({text:'Byłem wczoraj w kinie.',consent:true})
  await pyta('o/a');assert.equal(m.zadania.length,0);await pyta('o/b');assert.equal(m.zadania.length,1)
})
