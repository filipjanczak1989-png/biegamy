import {resolve,join} from 'node:path'
import {tmpdir} from 'node:os'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
const {przebieg,sprawdz}=await import(resolve('one/genesis/przebieg.mjs'))
const dir=mkdtempSync(join(tmpdir(),'astra-kontrola-'))
try{
for(const [id,body] of Object.entries({
  czysty:"test('kontrola',()=>assert.equal(1,1))",
  asercja:"test('kontrola',()=>assert.equal(1,2))",
  bez_testu:"// brak testu",
  limit:"test('kontrola',()=>new Promise(r=>setTimeout(r,20000)))",
  infrastruktura:"before(()=>execFileSync('narzedzie-ktore-nie-istnieje-gc'));test('nie wykonano',()=>assert.equal(1,1))",
  plik:"test('brak danych pomocniczych',()=>readFileSync('nieistniejacy-plik-proby-gc'))"
})){
 const p=join(dir,id+'.mjs')
 writeFileSync(p,"import test,{before} from 'node:test';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {readFileSync} from 'node:fs';"+body)
 const result=await sprawdz([()=>przebieg([p],{limit:10000,test:800})])
 console.log(id,JSON.stringify(result))
}
}finally{rmSync(dir,{recursive:true,force:true})}
