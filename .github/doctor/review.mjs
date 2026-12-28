import fs from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {hex,same} from './verdict.mjs'
const [action,...dirs]=process.argv.slice(2)
if(!dirs.length||!['compare','flaky'].includes(action))throw Error('compare lub flaky i katalogi raportów')
const seen=new Set()
const reports=dirs.map(dir=>{
 const r=JSON.parse(fs.readFileSync(join(dir,'report.json')))
 if(!hex(r.sha)||r.product.sha!==r.sha||!hex(r.tool)||!r.run||seen.has(r.run)||!r.rows.length)throw Error('Brak tożsamości albo duplikat')
 seen.add(r.run)
 for(const x of r.rows){
  if(!/^group-\d+\.txt$/.test(x.file))throw Error('Brak dowodu '+x.name)
  const data=fs.readFileSync(join(dir,x.file))
  if(createHash('sha256').update(data).digest('hex')!==x.hash)throw Error('Zmieniony dowód '+x.name)
  x.scenarios=[...data.toString().matchAll(/^PROBA (.+?) +(?:kod (\d+)|PRZERWANA).*? · nieoczekiwane (.+?) · inne /gm)].map(m=>[m[1],!m[2]?'INCOMPLETE':m[2]==='0'&&m[3]==='brak'?'PASS':'FAIL'])
 }
 return r
})
const [a,b]=reports
if(action==='compare'){
 if(reports.length!==2)throw Error('Potrzebne dwa raporty')
 const lookup=(r,name)=>r.rows.find(x=>x.name===name)
 console.log(JSON.stringify({reports:reports.map(r=>({sha:r.sha,version:r.product.version,mode:r.mode,tool:r.tool,elapsed:r.elapsed,host:r.host})),
 sameScope:a.mode===b.mode&&a.tool===b.tool,changes:[...new Set(reports.flatMap(r=>r.rows.map(x=>x.name)))].map(name=>{
  const before=lookup(a,name),after=lookup(b,name)
  return {name,before:before?.status||'NOT TESTED',after:after?.status||'NOT TESTED',deltaMs:before&&after?after.ms-before.ms:null}
 })},null,2))
}else{
 const groups=new Map()
 for(const r of reports.sort((a,b)=>Date.parse(a.started)-Date.parse(b.started))){
  if(!same(a.product,r.product)||a.tool!==r.tool||a.host.os!==r.host.os||a.host.chrome!==r.host.chrome)throw Error('Niezgodne środowiska lub SHA')
  for(const x of r.rows)for(const [name,status] of x.scenarios.length?x.scenarios:[[x.name,x.status]]){
   const group=groups.get(name)||{name,total:0,failures:0,passed:0,incomplete:0,history:[]}
   group.total++
   if(status==='FAIL'){group.failures++;group.firstFailure??=r.started}
   else if(status==='PASS')group.passed++
   else group.incomplete++
   group.history.push({run:r.run,file:x.file,status})
   group.flaky=!!(group.passed&&group.failures)
   groups.set(name,group)
  }
 }
 console.log(JSON.stringify({sha:a.sha,tool:a.tool,ranking:[...groups.values()].sort((a,b)=>b.failures/b.total-a.failures/a.total)},null,2))
}
