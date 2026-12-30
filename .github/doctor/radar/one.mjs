import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const base=pathToFileURL(process.cwd()+'/one/')
const {CWICZENIA,sprawdzZestaw}=await import(new URL('silownia.mjs',base))
const {RUCH,sprawdzPlan,doZestawu}=await import(new URL('studio/ruch.mjs',base))
const names=Object.values(CWICZENIA).flat()
assert.equal(names.length,new Set(names).size)
for(const name of names)assert(Object.hasOwn(RUCH,name))
const probe=nazwa=>sprawdzPlan({nazwa:'Radar',bloki:[{uklad:'serie',rundy:1,przerwa:30,cwiczenia:[{nazwa,powt:1,kg:0}]}]})
for(const id of Object.keys(RUCH)){
 const z=doZestawu(probe(id))
 assert(sprawdzZestaw(z))
 assert.equal(z.cwiczenia[0].nazwa,id)
}
assert.throws(()=>probe('lab:próba'))
console.log(JSON.stringify({names,RUCH}))
