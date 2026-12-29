import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
export function missing(names,scheduled){
 if(names.length<59||new Set(names).size!==names.length||new Set(scheduled).size!==scheduled.length||
    scheduled.some((n,i)=>n!==names[i])||!scheduled.length)throw Error('Zmiana kolejności, duplikat lub usunięcie próby')
 return names.slice(scheduled.length)
}
export async function plan(cwd){
 const load=f=>import(pathToFileURL(resolve(cwd,'one/convergence',f)))
 const {BRAMKI,MUTACJE}=await load('kandydat.mjs')
 const {nazwyProb}=await load('warianty.mjs')
 const scheduled=BRAMKI.filter(b=>b.nazwa.startsWith('Chromium pod izolacją')).flatMap(b=>b.polecenie.slice(3))
 return {total:nazwyProb.length,scheduled:scheduled.length,missing:missing(nazwyProb,scheduled),mutations:MUTACJE.length}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const p=await plan(process.cwd())
 console.log(JSON.stringify(p))
 if(p.missing.length||p.mutations!==20)process.exitCode=1
}
