import {execFileSync,spawnSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {join,resolve,sep,dirname} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {candidate} from './next.mjs'
const here=dirname(fileURLToPath(import.meta.url))
const [sha,output,prev]=process.argv.slice(2)
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:24e6}).trim()
const root=git('rev-parse','--show-toplevel'),dir=resolve(output)
assert.ok(!dir.startsWith(root+sep))
const check=()=>{
 assert.match(sha,/^[a-f0-9]{40}$/)
 assert.equal(git('rev-parse','HEAD'),sha)
 assert.equal(git('status','--porcelain'),'')
}
check()
mkdirSync(dir)
const json=p=>JSON.parse(readFileSync(p))
const reg=process.env.DOCTOR_REGISTRY||sha
assert.match(reg,/^[a-f0-9]{40}$/)
const registry=JSON.parse(git('show',reg+':one/koordynacja/REJESTR-WYDAN.json'))
const nominated=candidate(registry,s=>JSON.parse(git('show',s+':one/alpha/mobile/wydanie.json')),s=>{
 git('merge-base','--is-ancestor',s,reg);return true
})
const manifest=json('one/alpha/mobile/wydanie.json')
const files=git('ls-tree','-r',sha,'--','one').split('\n')
const tree=git('rev-parse',sha+':one')
const groups=['coach-pro','convergence-moderacja','dziennik-jedzenia','heritage-spolecznosc','kalendarz-osoby','odznaki','profil-porownanie','studio-os-dostep','zawody','zgody-osoby','migracja-powrot']
const prior=prev?json(prev):null
if(prior){
 assert.match(prior.sha,/^[a-f0-9]{40}$/)
 assert.notEqual(prior.sha,sha)
 git('merge-base','--is-ancestor',prior.sha,sha)
 assert.equal(prior.tree,git('rev-parse',prior.sha+':one'))
 assert.equal(prior.complete,true)
}
const report={sha,tree,manifest,reg,registered:registry.kandydat,nominated:nominated===sha,
 files:files.length,baseline:prior?.sha??null,complete:false,checks:{},regressions:[],missing:[],status:'INCOMPLETE'}
const save=()=>writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2))
save()
const digest=x=>createHash('sha256').update(x).digest('hex')
const diff=prior?git('diff','--name-status',prior.sha,sha,'--','one'):''
writeFileSync(join(dir,'changes.txt'),diff)
writeFileSync(join(dir,'sources.txt'),files.join('\n'))
report.sourceDigest=digest(files.join('\n'))
for(const group of [...groups,'rollback','calendar','types']){
 check()
 const file=group==='rollback'?'one/migracja-przejscie.test.mjs':group==='types'?join(here,'checks133.mjs'):group==='calendar'?join(here,'calendar133.py'):'one/'+group+'.test.mjs'
 if(!existsSync(file)){report.missing.push(file);continue}
 const py=group==='calendar'
 const args=py||group==='types'?[file,sha]:['--test','--test-reporter=tap',...(group==='rollback'?['--test-name-pattern=przełączenie sprawdza']:[]),file]
 const run=spawnSync(py?'python3':process.execPath,args,{encoding:'utf8',maxBuffer:16e6,env:{...process.env,BM_FILM:'0',TZ:'Europe/Warsaw',PYTHONDONTWRITEBYTECODE:'1'}})
 const log=(run.stdout??'')+(run.stderr??'')
 writeFileSync(join(dir,group+'.log'),log)
 const metric=k=>Number(log.match(new RegExp('^[#ℹ] '+k+' (\\d+)','m'))?.[1])
 const tests=py?Number(log.includes('Kalendarz zespołu')&&log.includes(sha)):metric('tests')
 const status=run.error||run.signal?'INCOMPLETE':run.status!==0?'FAIL':!tests||(!py&&(metric('pass')!==tests||metric('skipped')!==0))?'INCOMPLETE':'PASS'
 report.checks[group]={status,tests,digest:digest(log),script:digest(readFileSync(file))}
 save()
}
check()
if(prior)for(const [k,v] of Object.entries(prior.checks)){
 const r=report.checks[k]
 if(v.status==='PASS'&&(r?.status!=='PASS'||r.tests<v.tests))report.regressions.push(k)
}
report.complete=!report.missing.length&&Object.values(report.checks).every(x=>x.status!=='INCOMPLETE')
report.status=!report.complete||!prior?'INCOMPLETE':!report.nominated||report.regressions.length||Object.values(report.checks).some(x=>x.status!=='PASS')?'BLOCK':'PASS'
save()
console.log(JSON.stringify(report))
if(report.status!=='PASS')process.exitCode=1
