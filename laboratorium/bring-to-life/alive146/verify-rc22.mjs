// Odczytuje gotowe dowody z osobnej kopii laboratorium RC22.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const dir=process.argv[2]||'.'
const load=name=>JSON.parse(readFileSync(join(dir,name+'.json'),'utf8'))
const {tests,race}=load('race')
const http=load('after')
for(const action of ['revoke','forget','stop','interrupt']){
 const item=http.find(x=>x.action===action)
 assert.equal(item?.late,0,action)
 assert.equal(item?.previousTextInNext,false,action)
 assert.equal(item?.answer?.stale,true,action)
}
for(const phase of ['reader','model']){
 for(const action of ['revoke','forget','stop','cancel','alert']){
  const item=race.find(x=>x.phase===phase&&x.action===action)
  assert.equal(item?.result?.stale,true,phase+' '+action)
  assert.equal(item.after,0)
  assert.equal(item.calls,phase==='reader'?0:1)
  if(action==='alert')assert.equal(item.held,true)
 }
}
console.log('HTTP 4/4 • kolejność 10/10')
console.log(tests.filter(x=>x.ok).length,'/',tests.length)
console.table(tests.filter(x=>!x.ok))
