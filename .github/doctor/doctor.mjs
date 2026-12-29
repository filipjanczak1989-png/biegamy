import fs from 'node:fs'
import os from 'node:os'
import {execFileSync,spawnSync} from 'node:child_process'
import {join,resolve,dirname,sep} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {randomUUID,createHash} from 'node:crypto'
import {hex,suite,release,januszIII,stateCheck} from './verdict.mjs'
import {plan} from './coverage.mjs'
import {panel} from './panel.mjs'
const [mode,sha,root,out,evidence,prior]=process.argv.slice(2)
const repo='filipjanczak1989-png/biegamy',branch='astra-cloud-i/PA3-09-proby',toolDir=dirname(fileURLToPath(import.meta.url))
const exec=(cmd,args,cwd)=>execFileSync(cmd,args,{cwd,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim()
if(!hex(sha)||!['QUICK','DAILY','FULL','NIGHT','RELEASE'].includes(mode))throw Error('Podaj tryb i pełny SHA')
if(!root){
 execFileSync('gh',['workflow','run','472193931','--repo',repo,'--ref',branch,'-f','sha='+sha,'-f','mode='+mode],{stdio:'inherit'})
 process.exit()
}
const cwd=fs.realpathSync(root),git=(...args)=>exec('git',args,cwd)
const remote=git('remote','get-url','origin').replace(/\.git$/,'')
if(git('rev-parse','HEAD')!==sha||git('status','--porcelain')||!['https://github.com/'+repo,'git@github.com:'+repo,'ssh://git@github.com/'+repo].includes(remote))throw Error('Obce lub zmienione drzewo')
const tool=exec('git',['rev-parse','HEAD'],toolDir)
if(exec('git',['status','--porcelain','--','.'],toolDir))throw Error('Niezatwierdzony mechanizm diagnostyki')
const dir=resolve(out||join(os.tmpdir(),'One-'+randomUUID()))
if(dir===cwd||dir.startsWith(cwd+sep))throw Error('Raport poza produktem')
fs.mkdirSync(dir,{recursive:false})
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const manifest=read(join(cwd,'one/alpha/mobile/wydanie.json'))
if(manifest.sha!==undefined&&manifest.sha!==sha)throw Error('Obcy manifest')
const product={...manifest,sha}
const regSha=process.env.DOCTOR_REGISTRY||sha
if(!hex(regSha))throw Error('Rejestr')
git('merge-base','--is-ancestor',sha,regSha)
const registry=JSON.parse(git('show',regSha+':one/koordynacja/REJESTR-WYDAN.json'))
const issues=git('show',regSha+':one/koordynacja/KNOWN-ISSUES.md').split('\n').filter(l=>/^\| [A-Z].*? \| P[012]/.test(l)).map(l=>l.split('|').slice(1,6).map(x=>x.trim()))
const version=cmd=>{try{return exec(cmd,['--version'],cwd)}catch{return null}}
const chrome=process.env.BM_CHROMIUM||'google-chrome',python=process.platform==='win32'?'python':'python3'
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>/^(PATH|SystemRoot|HOME|TEMP|TMP|USERPROFILE|LOCALAPPDATA|APPDATA|LD_LIBRARY_PATH|BM_PG_BIN|PLAYWRIGHT_BROWSERS_PATH)$/i.test(k)))
Object.assign(env,{BM_FILM:'0',BM_CHROMIUM:chrome,PYTHONDONTWRITEBYTECODE:'1',TZ:'Europe/Warsaw'})
const start=Date.now(),rows=[],run=process.env.GITHUB_RUN_ID||randomUUID()
const {sprawdzRejestr}=await import(pathToFileURL(join(cwd,'one/koordynacja/wydanie.mjs')))
if(sprawdzRejestr(registry).length)throw Error('Błąd rejestru integracji')
const report={repo,mode,run,tool,sha,product,regSha,branch:git('branch','--show-current')||'detached',started:new Date(start),registry:registry.biezace,
 host:{os:os.platform(),runner:process.env.GITHUB_ACTIONS?'GitHub hosted':'lokalne CLI',node:process.version,python:version(python),chrome:version(chrome),cpu:os.availableParallelism(),free:os.freemem(),disk:fs.statfsSync(dir).bavail*fs.statfsSync(dir).bsize},
 issues,checks:release(product,registry,evidence?read(evidence):{},issues.filter(i=>i[2].startsWith('otwarte'))),rows}
const fallback='649aff2abdf08c957ddf92a6ed7abaf88d41079d'
try{
 const source=process.env.DOCTOR_JANUSZ||fallback
 if(!hex(source))throw Error('Nieprawidłowy identyfikator')
 git('merge-base','--is-ancestor',fallback,source)
 const raw=JSON.parse(git('show',source+':janusz/pa3/wynik/decyzja.json'))
 report.janusz=januszIII(raw,sha,source)
 if(!report.janusz.history&&report.checks.Janusz!=='BLOCK'){
  report.checks.Janusz=report.janusz.state
  // Historyczna, przypięta kopia nigdy nie jest podstawą do nowej zgody.
  if(report.checks.Janusz==='PASS'&&!process.env.DOCTOR_JANUSZ)report.checks.Janusz='INCOMPLETE'
 }
}catch{report.janusz={state:'NOT TESTED'};if(report.checks.Janusz!=='BLOCK')report.checks.Janusz='NOT TESTED'}
const access=join(cwd,'one/koordynacja/dopuszczenie.mjs')
if(fs.existsSync(access)){
 const {dopuszczenie}=await import(pathToFileURL(access))
 report.access=dopuszczenie(registry,sha)
}
report.host.caddy=(()=>{try{return exec('caddy',['version'],cwd).split(' ')[0]}catch{return null}})()
report.host.platform=process.platform==='win32'&&process.env.GITHUB_ACTIONS?'Windows GitHub':process.platform==='linux'?'Linux':'lokalne, fizyczność niepotwierdzona'
report.host.browserScope=mode==='QUICK'?'NOT APPLICABLE':'Chromium, w tym emulacja telefonu'
const {nazwyProb}=await import(pathToFileURL(join(cwd,'one/convergence/warianty.mjs')))
report.scenarios=nazwyProb.length
report.coverage=await plan(cwd)
console.log('Lista Chromium',JSON.stringify(report.coverage))
const daily=['konta','trasa-tydzien','offline',...(nazwyProb.includes('telefony')?['telefony']:[])]
const prev=prior?read(prior):null
function save(){
 report.elapsed=Date.now()-start
 fs.writeFileSync(join(dir,'report.tmp'),JSON.stringify(report,null,2))
 fs.renameSync(join(dir,'report.tmp'),join(dir,'report.json'))
 fs.writeFileSync(join(dir,'index.html'),panel(report,prev))
}
report.result='INCOMPLETE'
save()
console.log(dir)
function group(name,args,check,extra={}){
 const t=Date.now()
 if(git('rev-parse','HEAD')!==sha||git('status','--porcelain'))throw Error('Niezgodna kopia')
 const r=spawnSync(process.execPath,['--no-warnings',...args],{cwd,env:{...env,...extra},encoding:'utf8',timeout:3300000,maxBuffer:64*1024*1024})
 const log=(r.stdout||'')+'\n'+(r.stderr||'')
 const status=r.error||r.signal||/^PROBA .* PRZERWANA,/m.test(log)?'INCOMPLETE':
   /Cannot find module|No module named|EADDRINUSE|ENOSPC|ERR_MODULE_NOT_FOUND/.test(log)?'INFRA ERROR':check(log,r.status)
 const file='group-'+rows.length+'.txt'
 fs.writeFileSync(join(dir,file),log)
 rows.push({name,status,code:r.status,ms:Date.now()-t,file,hash:createHash('sha256').update(log).digest('hex'),
 failed:[...log.matchAll(/^PROBA (.+?) +(?:PRZERWANA|kod (?!0 · nieoczekiwane brak · inne ))/gm)].map(x=>x[1]),
 counts:log.match(/^ℹ (pass|fail|skipped|todo|cancelled) \d+/gm),attempt:1})
 console.log(name,status,rows.at(-1).failed.join(', '))
 save()
}
const browser=names=>(log,code)=>{
 const rows=[...log.matchAll(/^PROBA (.+?) +kod (\d+) · nieoczekiwane (.+?) · inne /gm)]
 if(rows.length!==names.length||names.some(n=>!rows.some(x=>x[1]===n)))return 'INCOMPLETE'
 if(code||rows.some(x=>x[2]!=='0'||x[3]!=='brak'))return 'FAIL'
 return log.split(/\r?\n/).includes('Wszystkie próby czyste: '+names.length)?'PASS':'INCOMPLETE'
}
const ok=pattern=>(l,c)=>c?'FAIL':pattern.test(l)?'PASS':'INCOMPLETE'
const tests=(name,...paths)=>group(name,['--test','--test-concurrency=2','--test-timeout=180000',...paths],suite)
const at=f=>join(toolDir,f)
group('Zależności',['one/przygotuj.mjs'],ok(/Sprawdzono składniki [1-9]\d* Błędy 0/))
group('Rejestr',['one/koordynacja/wydanie.mjs'],ok(/BIEŻĄCE/))
tests('Kontrakty','one/koordynacja/wydanie.test.mjs','one/alpha/mobile/mobile.test.mjs')
group('Start, HTTP, klient i serwer',[at('smoke.mjs'),JSON.stringify(product)],ok(/HTTP 200 · klient i serwer/))
if(mode!=='QUICK'){
 tests('Dzień i trener','one/rc3-plan-tygodnia.test.mjs','one/beta-plan-wykonanie.test.mjs','one/dziennik.test.mjs','one/wieslaw.test.mjs')
 tests('Konta, zgody i PWA','one/genesis-integracja.test.mjs','one/jedno-konto.test.mjs','one/pwa.test.mjs','one/convergence-zdrowie.test.mjs')
 tests('Migracja','one/convergence-migracja.test.mjs')
 for(const tz of ['UTC','Europe/Warsaw'])group('Symulacja '+tz,[at('clock.mjs')],ok(/13\/13/),{TZ:tz,LANG:'en_US.UTF-8'})
 if(!report.host.caddy||!report.host.chrome||!report.host.python||spawnSync(python,['-c','import playwright.sync_api'],{cwd,env,timeout:5000}).status!==0)rows.push({name:'Chromium',status:'INFRA ERROR'})
 else group('Chromium',['one/convergence/proby.mjs',...daily],browser(daily))
 group('RC2-12',['one/convergence/siec.mjs','--',python,at('state.py')],stateCheck)
}
if(['FULL','NIGHT','RELEASE'].includes(mode)){
 const nested=git('ls-files','one/*/*.test.mjs').split('\n').filter(Boolean)
 if(!nested.length)throw Error('Brak prób zagnieżdżonych')
 tests('Moduły zagnieżdżone',...nested)
 const extra=report.coverage.missing
 if(extra.length){
  // Osobny dowód bez zastępowania niezaliczonej kontroli spójności.
  group('Poza podziałem integratora',['one/convergence/proby.mjs',...extra],browser(extra))
 }
}
if(['NIGHT','RELEASE'].includes(mode)){
 const {binPG}=await import(pathToFileURL(join(cwd,'one/supabase-test/bin-pg.mjs')))
 for(const scenario of ['--pokaz','historia','konta','trasa-tydzien']){
  if(scenario==='historia'&&!binPG()){rows.push({name:scenario,status:'INFRA ERROR'});continue}
  for(let n=1;n<=2;n++)group(scenario+' · '+n,['one/convergence/proby.mjs',scenario],browser([scenario]))
 }
}
if(git('rev-parse','HEAD')!==sha||git('status','--porcelain'))throw Error('Zmiana drzewa po wykonaniu')
report.result=rows.find(x=>x.status!=='PASS')?.status||'PASS'
for(const row of rows.filter(r=>r.name.endsWith(' · 2'))){
 const first=rows.find(x=>x.name===row.name.slice(0,-1)+'1')
 if(first&&[first.status,row.status].sort().join()==='FAIL,PASS')report.result='FLAKY'
}
if(!['QUICK','DAILY'].includes(mode)&&report.result==='PASS')report.result='INCOMPLETE'
if(mode==='RELEASE'&&Object.values(report.checks).some(v=>v!=='PASS'))report.result='BLOCK'
save()
if(rows.some(x=>x.status!=='PASS')||(!process.env.GITHUB_ACTIONS&&report.result!=='PASS'))process.exitCode=1
