// Jednorazowy odbiór następnej nominacji, bez crona i bez zmiany gałęzi produktu.
import {spawnSync,execFileSync} from 'node:child_process'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {dirname,resolve,join} from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
import {director} from './director6.mjs'
const here=dirname(fileURLToPath(import.meta.url))
const base='50cdf1ccb0f2f9414a4f47531252896050dcc9ca'
const ref='refs/heads/codex/claudius-master-integration'
const git=(...args)=>execFileSync('git',args,{cwd:here,encoding:'utf8'}).trim()
export function candidate(reg,read,ancestor){
 const sha=reg.kandydat
 if(sha===null)return null
 assert.match(sha,/^[a-f0-9]{40}$/)
 const [w,...rest]=reg.wydania.filter(x=>x.sha===sha)
 assert.ok(w&&rest.length===0&&w.stan==='kandydat'&&ancestor(sha),'Niespójna nominacja')
 const m=read(sha)
 assert.ok(m.version===w.wersja&&m.sequence===w.sekwencja&&Number.isSafeInteger(m.sequence)&&m.approved===true&&(!m.sha||m.sha===sha),'Niezgodny manifest')
 if(sha===base)return null
 assert.ok(m.sequence>12,'Nieaktualna sekwencja')
 return sha
}
function detectAt(ref){
 assert.match(git('remote','get-url','origin'),/^(?:https:\/\/github\.com\/|git@github\.com:)filipjanczak1989-png\/biegamy(?:\.git)?$/)
 const rev=git('ls-remote','--exit-code','origin',ref).split(/\s/)[0]
 assert.match(rev,/^[a-f0-9]{40}$/)
 git('fetch','--no-tags','--no-write-fetch-head','origin',rev)
 const read=(r,path)=>JSON.parse(git('show',r+':one/'+path))
 const registry=read(rev,'koordynacja/REJESTR-WYDAN.json')
 const sha=candidate(registry,s=>read(s,'alpha/mobile/wydanie.json'),s=>{git('merge-base','--is-ancestor',s,rev);return true})
 return {rev,sha}
}
function detect(){
 const options=[ref,'refs/heads/codex/claudius-stabilizacja-133'].map(detectAt)
 const fresh=options.filter(r=>r.sha)
 const seq=r=>JSON.parse(git('show',r.sha+':one/alpha/mobile/wydanie.json')).sequence
 const sorted=fresh.filter(r=>seq(r)>=14).sort((a,b)=>seq(b)-seq(a))
 if(sorted.length===2&&seq(sorted[0])===seq(sorted[1]))assert.equal(sorted[0].sha,sorted[1].sha,'Sprzeczne nominacje')
 return sorted[0]??{rev:options.map(x=>x.rev).join(' '),sha:null}
}
async function run(){
 const [mode,folder,expected]=process.argv.slice(2)
 assert.ok(['--check','--once','--wait'].includes(mode))
 if(mode!=='--check')assert.ok(folder&&git('status','--porcelain','--','.')==='')
 if(expected)assert.match(expected,/^[a-f0-9]{40}$/)
 let r
 do{
  r=detect()
  console.log(r.rev,r.sha??'Brak następnej nominacji')
  if(expected&&mode!=='--wait')assert.equal(r.sha,expected,'Brak zgodnej nominacji dla żądanego SHA')
  if(expected&&r.sha)assert.equal(r.sha,expected,'Inna nominacja')
  if(r.sha||mode!=='--wait')break
  await wait(300000)
 }while(true)
 if(mode==='--check')return
 assert.ok(r.sha,'INCOMPLETE — brak nominacji')
 const {rev,sha}=r,dir=resolve(folder,sha)
 const root=git('rev-parse','--show-toplevel')
 assert.ok(!dir.startsWith(root+'/'))
 fs.mkdirSync(resolve(folder),{recursive:true})
 fs.mkdirSync(dir)
 const cwd=join(dir,'product'),report={sha,rev,tool:git('rev-parse','HEAD'),status:'INCOMPLETE',steps:[]}
 const save=()=>{
  fs.writeFileSync(join(dir,'summary.json'),JSON.stringify(report,null,2))
  fs.writeFileSync(join(dir,'DYREKTOR.md'),director(report))
 }
 save()
 git('worktree','add','--detach',cwd,sha)
 const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>/^(PATH|HOME|TEMP|TMP|USERPROFILE|SystemRoot|LOCALAPPDATA|LD_LIBRARY_PATH|BM_PG_BIN|BM_CHROMIUM|PLAYWRIGHT_BROWSERS_PATH)$/i.test(k)))
 Object.assign(env,{DOCTOR_REGISTRY:rev,BM_FILM:'0',TZ:'Europe/Warsaw',PYTHONDONTWRITEBYTECODE:'1'})
 function step(name,args,command=process.execPath){
  assert.equal(git('-C',cwd,'rev-parse','HEAD'),sha)
  assert.equal(git('-C',cwd,'status','--porcelain'),'')
  const file=fs.openSync(join(dir,name+'.log'),'wx')
  let result
  try{result=spawnSync(command,args,{cwd,env,stdio:['ignore',file,file]})}finally{fs.closeSync(file)}
  const status=result.error||result.signal||result.status===null?'INCOMPLETE':result.status===0?'PASS':'FAIL'
  report.steps.push({name,status,code:result.status,signal:result.signal})
  save()
  return status==='PASS'
 }
 if(!step('setup',['one/instaluj.mjs']))throw Error('Nie przygotowano środowiska')
 const baseline=sha==='d3617f9e8ec7ee3351771a27522d618a5e8830f0'?'base133.json':'base135.json'
 step('maturity',[join(here,'maturity6.mjs'),sha,join(dir,'product-check'),join(here,baseline)])
 step('counters6',[join(here,'counters6.mjs'),sha])
 for(const n of [48,480,1800])step('years-'+n,[join(here,'years6.mjs'),sha,String(n)])
 for(const name of ['people7','race7','equipment7','compare8'])step(name,[join(here,name+'.mjs'),sha])
 for(const name of ['journey7','return7'])step(name,[join(here,name+'.py'),sha],process.platform==='win32'?'python':'python3')
 step('doctor',[join(here,'doctor.mjs'),'DAILY',sha,cwd,join(dir,'daily')])
 for(const name of ['history3','decision3','city3','cross3'])step(name,[join(here,name+'.mjs'),sha])
 for(const mode of ['late','mixed','legacy'])step('ledger3-'+mode,[join(here,'ledger3.mjs'),sha,mode,'--no-copy'])
 step('ledger3-copy',[join(here,'ledger3.mjs'),sha,'late'])
 step('evening4',[join(here,'decision3.mjs'),sha,'--evening'])
 step('calendar4',[join(here,'ledger3.mjs'),sha,'late','--no-copy','--calendar'])
 for(const name of ['missing4','cross4','order4','deletion4'])step(name,[join(here,name+'.mjs'),sha])
 for(const m of ['triple','edit','date','remove','undo'])step('meter5-'+m,[join(here,'meter5.mjs'),sha,m])
 step('sport8',['--test',join(here,'sport8.test.mjs')])
 step('periods5',['--test',join(here,'periods5.test.mjs')])
 step('balance4',['--test',join(here,'balance4.test.mjs')])
 const daily=JSON.parse(fs.readFileSync(join(dir,'daily/report.json')))
 assert.equal(daily.sha,sha)
 report.status=report.steps.some(s=>s.status==='INCOMPLETE')||daily.result==='INCOMPLETE'?'INCOMPLETE':report.steps.every(s=>s.status==='PASS')&&daily.result==='PASS'?'PASS':'BLOCK'
 save()
 if(report.status!=='PASS')process.exitCode=1
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await run()
