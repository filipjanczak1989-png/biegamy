// Jedynie lokalna próba na syntetycznej bazie. Nie publikuje portu.
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {readFileSync,writeFileSync,mkdtempSync,unlinkSync,rmdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {zatwierdzone} from './kontrakt.mjs'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim()
const [expected,studio,mode]=process.argv.slice(2)
const sha=git('rev-parse','HEAD')
if(!studio||expected!==sha||git('status','--porcelain','--untracked-files=normal','--','one'))throw Error('Sprawdź SHA, katalog próby i czystość One.')
const m=JSON.parse(readFileSync(new URL('wydanie.json',import.meta.url)))
if(mode==='powrot'&&['1.0.1','1.1.1','1.2.1'].includes(m.version)){
  m.sequence=4
  m.rollback=true
  m.changes=['Zgodny powrót z C do B · bez cofania bazy.']
}else if(mode)throw Error('Nieobsługiwany powrót.')
const dane=zatwierdzone({...m,sha})
if(!dane.database)throw Error('Nieznana baza.')
const folder=mkdtempSync(join(tmpdir(),'one-manifest-'))
const path=join(folder,'release.json')
writeFileSync(path,JSON.stringify(dane),{mode:0o600})
process.on('exit',()=>{unlinkSync(path);rmdirSync(folder)})
process.env.BM_ONE_ALPHA=path
process.env.BM_ZYWE=resolve(studio)
process.env.BM_DIRECTOR_OPEN='0'
process.chdir(root)
process.argv=[process.execPath,fileURLToPath(new URL('../../zywe/start.mjs',import.meta.url)),'--director','--port-8191']
await import('../../product-first/para.mjs')
await import('../../product-first/obsada.mjs')
await import('../../zywe/start.mjs')
