// Gotowy plik jest aktualny, a łatki pasują do wskazanego One dokładnie raz. ONE=<One> node --test
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
const tu=new URL('.',import.meta.url).pathname,node=(...a)=>execFileSync(process.execPath,['--no-warnings',...a],{cwd:tu,encoding:'utf8'})
test('gotowe/ odpowiada źródłom',()=>{node('zlacz.mjs','--sprawdz')})
test('Łatki pasują; drugi raz na to samo One nie wchodzą',async()=>{
  const {dopasuj,ZMIANY}=await import('./adapter.mjs'),p=readFileSync(join(process.env.ONE,'one/pierwsze.mjs'),'utf8');const m=dopasuj(process.env.ONE);assert.ok(ZMIANY&&m);assert.match(node('adapter.mjs',process.env.ONE,'--latka'),/one-wiechu/);assert.equal(readFileSync(join(process.env.ONE,'one/pierwsze.mjs'),'utf8'),p,'adapter nie rusza oryginału')
  assert.throws(()=>node('adapter.mjs',process.env.ONE,process.env.ONE))
})
test('Reguły ochrony są takie same jak w wydaniu Wicedyrektora',async t=>{
  let w;try{w=readFileSync(join(process.env.ONE,'laboratorium/wicedyrektor/oracle/wiechu.mjs'),'utf8')}catch{return t.skip('to One nie ma jego modułu')}
  const r=s=>[...s.matchAll(/\/(?:[^/\\\n]|\\.)*zawal(?:[^/\\\n]|\\.)*\/[gimu]*/g)].map(x=>x[0]);const a=r(w);assert.ok(a.length);for(const x of a)assert.ok(readFileSync(join(tu,'zdrowie.mjs'),'utf8').includes(x),x.slice(0,60))
})
