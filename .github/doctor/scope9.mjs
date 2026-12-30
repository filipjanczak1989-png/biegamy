import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:32e6}).trim()
const legacy='51cdcf41e515ffefafd384bf5efecb4c2ace77b0'
assert.equal(git('rev-parse','HEAD'),process.argv[2])
assert.equal(git('status','--porcelain'),'')
const {TABELE}=await import(pathToFileURL(resolve('one/migracja/mapa-zrodla.mjs')))
const hits=new Map()
const pattern=Object.keys(TABELE).join('|')
const found=git('grep','-nwE','-o',pattern,legacy,'--','*.html','js/*.mjs','js/*.js','sb.js','supabase/functions/*.ts')
for(const line of found.split('\n')){
 const [,name,number,key]=line.split(':')
 if(Object.hasOwn(TABELE,key)&&!hits.has(key))hits.set(key,name+':'+number)
}
const all=Object.entries(TABELE).map(([key,v])=>({key,legacy:hits.get(key)??null,policy:v.los,reason:v.powod,excluded:v.pomijane}))
console.log(JSON.stringify({sha:process.argv[2],legacy,all},null,2))
