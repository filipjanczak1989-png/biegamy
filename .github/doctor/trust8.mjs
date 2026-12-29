import {execFileSync,spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join,resolve,sep} from 'node:path'
import assert from 'node:assert/strict'
const [sha,out]=process.argv.slice(2)
assert.match(sha,/^[a-f0-9]{40}$/)
const tool=fileURLToPath(new URL('.',import.meta.url))
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const verify=()=>{
 assert.equal(git('rev-parse','HEAD'),sha)
 assert.equal(git('status','--porcelain'),'')
}
verify()
const dir=resolve(out)
assert.ok(!dir.startsWith(git('rev-parse','--show-toplevel')+sep))
mkdirSync(dir)
const report={sha,tool:git('-C',tool,'rev-parse','HEAD'),toolDirty:Boolean(git('-C',tool,'status','--porcelain','--','.')),status:'INCOMPLETE',steps:[]}
const save=()=>writeFileSync(join(dir,'summary.json'),JSON.stringify(report,null,2))
save()
for(const name of ['sport8','compare8','counters6','undo','edit','date','remove','deletion4']){
 verify()
 const meter=['undo','edit','date','remove'].includes(name)
 const args=name==='sport8'?['--test',join(tool,'sport8.test.mjs')]:[join(tool,(meter?'meter5':name)+'.mjs'),sha,...(meter?[name]:[])]
 const r=spawnSync(process.execPath,args,{encoding:'utf8',maxBuffer:10e6,env:{...process.env,TZ:'Europe/Warsaw',BM_FILM:'0'}})
 const log=(r.stdout??'')+(r.stderr??'')+(r.error?.message??'')
 writeFileSync(join(dir,name+'.log'),log)
 const json=log.split('\n').filter(l=>l.startsWith('{')).map(l=>JSON.parse(l))
 const finished=meter?json.some(x=>x.mode===name&&Number.isInteger(x.bad)):name==='counters6'?json.some(x=>x.stage==='repeat'&&x.action==='dla-fabianka'):new RegExp('(?:ℹ tests |# tests )'+({sport8:9,compare8:1,deletion4:8})[name]+'(?:\\s|$)').test(log)&&!/(?:cancelled|skipped) [1-9]/.test(log)
 const status=!finished||r.error||r.signal?'INCOMPLETE':r.status===0?'PASS':'BLOCK'
 const rows=json.filter(x=>x.book)
 report.steps.push({name,status,code:r.status,book:name==='deletion4'?'One/ulica-fabianka':meter||name==='counters6'?'legacy':'sport',rows})
 console.log(name,status,rows.length)
 save()
 verify()
}
report.status=report.steps.some(s=>s.status==='INCOMPLETE')?'INCOMPLETE':report.steps.every(s=>s.status==='PASS')?'PASS':'BLOCK'
save()
if(report.status!=='PASS')process.exitCode=report.status==='INCOMPLETE'?2:1
