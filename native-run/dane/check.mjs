// Uruchomić z czystej kopii produktu. Dane prywatne nie mogą trafić na stdout.
import {spawnSync,execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {sha,verify} from './host.mjs'
const dir=fileURLToPath(new URL('.',import.meta.url))
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const tool=git('-C',dir,'rev-parse','HEAD')
if(git('-C',dir,'status','--porcelain','--','.'))throw Error('Niezatwierdzone narzędzia')
for(const part of ['zdarzenia.mjs','wektory.mjs']){
 if(git('rev-parse',sha+':native-run/kontrakt/'+part)!==git('-C',dir,'rev-parse',tool+':native-run/kontrakt/'+part))throw Error('Inna wersja kontraktu')
}
console.log(JSON.stringify({sha,tool,node:process.version}))
const cases=[
 ['contract',['--test','native-run/kontrakt/kontrakt.test.mjs'],6],
 ['journal',['--test',join(dir,'journal.test.mjs')],7],
 ['model',['--test',join(dir,'sync-contract.test.mjs')],5],
 ...Object.entries({port:6,sync:0,race:1,journey:2,gaps:2,'reader-gaps':2}).map(([name,n])=>[name,[join(dir,name+'.mjs'),sha],n])
]
let status=0
for(const [name,args,n] of cases){
 verify()
 const r=spawnSync(process.execPath,['--no-warnings',...args],{encoding:'utf8',timeout:120000})
 const log=[r.stdout,r.stderr].join('\n')
 const leak=/NR02_PRIVATE|NR02_PLAN|0\.01234567|-0\.07654321|"?(?:wlasciciel|lat|lon|planId|points|punkty)"?\s*[:=]/i.test(log)
 const complete=!r.error&&!r.signal&&(n?new RegExp('(?:ℹ tests |# tests )'+n+'\\b').test(log)&&!/(?:skipped|cancelled) [1-9]/.test(log):log.includes('afterCommit')&&log.includes('"confirmed":1000'))
 const result=leak?'PRIVACY BLOCK':!complete?'INCOMPLETE':r.status===0?'PASS':'BLOCK'
 console.log('##',name,result,'exit',r.status)
 if(!leak)for(const l of log.split('\n')){
  if(/^(?:✔|✖|ℹ |granice |\{|watch |strava |intervals |FIT |GPX |single | +(?:actual:|expected:|AssertionError))/.test(l)&&!l.includes(' at '))console.log(l.trimEnd())
 }
 if(result!=='PASS')status=Math.max(status,complete?1:2)
}
verify()
process.exitCode=status
