import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const legacy='51cdcf41e515ffefafd384bf5efecb4c2ace77b0'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:12e6}).trimEnd()
assert.match(process.argv[2],/^[a-f0-9]{40}$/)
assert.equal(git('rev-parse','HEAD'),process.argv[2])
assert.equal(git('status','--porcelain'),'')
const {TABELE}=await import(pathToFileURL(process.cwd()+'/one/migracja/mapa-zrodla.mjs'))
const rows=readFileSync(new URL('PRZEWAGI6.md',import.meta.url),'utf8').split('\n').filter(l=>/^\d\d \|/.test(l))
assert.equal(rows.length,30)
let drift=0
for(const line of rows){
 const [id,,loc,field]=line.split(' | '),[file,at]=loc.split(':'),[table,column]=field.split('.')
 const old=git('show',legacy+':'+file).split('\n')[Number(at)-1]
 const match=!!old?.includes(column??table),rule=TABELE[table]
 const reason=column?rule?.pomijane?.[column]:rule?.los==='zostaje'?rule.powod:null
 console.log(JSON.stringify({id,loc,match,field,reason}))
 if(!match||!reason)drift++
}
if(drift)process.exitCode=1
