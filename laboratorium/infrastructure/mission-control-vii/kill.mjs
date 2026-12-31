import {DatabaseSync} from 'node:sqlite'
import {writeSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const [home,src,mode]=process.argv.slice(2)
const load=name=>import(pathToFileURL(home+'/one/'+name+'.mjs'))
const kop=await load('hosting/kopie')
const pliki=kop.plikiW(src)
const die=()=>{writeSync(1,mode);process.kill(process.pid,'SIGKILL')}
if(mode==='alarm'){
 const {straz}=await load('czeslaw/bezpieczenstwo')
 const db=new DatabaseSync(pliki.klub)
 const guard=straz({db,zegar:()=>Date.UTC(2026,11,23,17)})
 db.exec('BEGIN IMMEDIATE')
 guard.zapisz('ania','112')
 if(db.prepare("select count(*) n from czeslaw_alarmy where konto='ania'").get().n===1)die()
}else kop.zrobKopie({pliki,cel:src+'/partial',punkt:n=>{if(n===mode)die()}})
throw Error('missing fault')
