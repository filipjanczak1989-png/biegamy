// Lokalny odbiór konkretnego commitu. Skanery oryginalnego BiegaMy widzą także
// katalogi ignorowane przez Git. Uruchamiamy je w nowej kopii poza worktree.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,statfsSync,realpathSync} from 'node:fs'
import {join,relative,isAbsolute,sep} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {kopiujZaleznosci} from './kopiuj-zaleznosci.mjs'
import {wymagajNode} from './srodowisko.mjs'

wymagajNode()
const root=realpathSync(fileURLToPath(new URL('../',import.meta.url)))
const git=(cwd,...args)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim()
const sha=git(root,'rev-parse','HEAD')
if(git(root,'branch','--show-current')!=='codex/biegamy-one-integration'||git(root,'status','--porcelain'))
  throw Error('Uruchom kontrolę z czystej gałęzi integracyjnej.')
const tmp=realpathSync(tmpdir())
const odstep=relative(root,tmp)
if(!isAbsolute(odstep)&&odstep!=='..'&&!odstep.startsWith('..'+sep))
  throw Error('Ustaw katalog tymczasowy poza repozytorium.')
const {bavail,bsize}=statfsSync(tmp)
if(bavail*bsize<700_000_000)throw Error('Za mało miejsca na osobną kopię kontrolną.')
const cwd=mkdtempSync(join(tmp,'bm-gate-'))
console.log('Kod',sha,'Katalog',cwd)
// Obiekty Git są współdzielone wyłącznie na czas testu. Kopia nie służy do archiwizacji.
git(root,'clone','--quiet','--shared','--no-checkout','--single-branch','--branch','codex/biegamy-one-integration',root,cwd)
git(cwd,'switch','--quiet','--detach',sha)
if(git(cwd,'rev-parse','HEAD')!==sha)throw Error('Inna wersja kodu.')
kopiujZaleznosci(root,cwd)
const node=(...args)=>execFileSync(process.execPath,args,{cwd,stdio:'inherit'})
node('one/przygotuj.mjs')
node('one/odbior-restart.mjs')
node('--test','--test-concurrency=2','tests/*.test.js','one/*.test.mjs','one/world/test.mjs','one/next/test.mjs')
if(git(cwd,'rev-parse','HEAD')!==sha||git(cwd,'status','--porcelain'))throw Error('Kopia kontrolna uległa zmianie.')
console.log('Zakończono kontrolę commitu',sha)
