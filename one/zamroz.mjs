// Kopia dla odbiorcy powstaje wyłącznie z plików commitu i sprawdzonych zależności.
import {mkdirSync,readFileSync,copyFileSync,constants,writeFileSync,renameSync,mkdtempSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {execFileSync,spawn} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
import {pipeline} from 'node:stream/promises'
import {wymagajNode} from './srodowisko.mjs'
wymagajNode()
const cwd=fileURLToPath(new URL('../',import.meta.url))
const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim()
if(git('branch','--show-current')!=='codex/biegamy-one-integration'||git('status','--porcelain'))throw Error('Wymagana czysta gałąź integracyjna.')
const sha=git('rev-parse','HEAD')
const baza=join(cwd,'one','.odbior')
mkdirSync(baza,{recursive:true})
const cel=mkdtempSync(join(baza,'przygotowanie-'))
const arch=spawn('git',['archive','--format=tar',sha],{cwd,stdio:['ignore','pipe','inherit']})
const tar=spawn('tar',['-xf','-'],{cwd:cel,stdio:['pipe','ignore','inherit']})
const [a,b]=await Promise.all([once(arch,'close'),once(tar,'close'),pipeline(arch.stdout,tar.stdin)])
if(a[0]!==0||b[0]!==0)throw Error('Nie udało się rozpakować commitu.')
const wersje=JSON.parse(readFileSync(join(cel,'one','wersje.json')))
for(const plik of [...Object.keys(wersje).filter(p=>/^(next-lokalny|world\/node_modules)\//.test(p)),'world/node_modules/three/package.json','world/node_modules/three/LICENSE']){
  const doPliku=join(cel,'one',plik)
  mkdirSync(dirname(doPliku),{recursive:true})
  copyFileSync(join(cwd,'one',plik),doPliku,constants.COPYFILE_EXCL)
}
execFileSync(process.execPath,['one/przygotuj.mjs'],{cwd:cel,stdio:'inherit'})
writeFileSync(join(cel,'WERSJA.txt'),sha,{flag:'wx'})
const gotowa=join(baza,sha.slice(0,12)+'-'+cel.slice(-6))
renameSync(cel,gotowa)
console.log(join(gotowa,'one','START-BIEGAMY.cmd'))
