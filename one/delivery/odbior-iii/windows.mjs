// Odbiór lokalny. Nowe katalogi, żadnych kopii baz, profili ani danych użytkownika.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,statfsSync,mkdirSync,copyFileSync,readFileSync,writeFileSync,constants} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {tmpdir} from 'node:os'
import {strict as assert} from 'node:assert'
import {atleta3Sha,sprawdz} from '../rc2.mjs'
import {centrum} from '../centrum.mjs'

const dostawa=fileURLToPath(new URL('../',import.meta.url))
const zrodlo=resolve(dostawa,'../../../real-athlete-iii')
const sha='f93149603160838ddf00e5c086bc0d44db98e6d4'
const git=(cwd,...args)=>execFileSync('git',args,{cwd,encoding:'utf8',windowsHide:true}).trim()
function miejsce(){
  const {bavail,bsize}=statfsSync(tmpdir())
  assert.ok(bavail*bsize>=5*1024**3,'Mniej niż 5 GiB wolnego miejsca w TEMP')
}
export async function przygotuj(){
  assert.equal(process.platform,'win32')
  assert.equal(process.versions.node,'24.12.0')
  assert.equal(atleta3Sha,sha)
  miejsce()
  await sprawdz(zrodlo,sha)
  const tmp=mkdtempSync(join(tmpdir(),'ra3-windows-'))
  const cwd=join(tmp,'real-athlete-iii')
  console.log('Katalog próby',tmp)
  git(tmp,'clone','--shared','--quiet','--no-checkout','--single-branch','--branch','codex/real-athlete-iii',zrodlo,cwd)
  git(cwd,'switch','--detach','--quiet',sha)
  await sprawdz(cwd,sha)
  const {kopiujZaleznosci}=await import(pathToFileURL(join(cwd,'one/kopiuj-zaleznosci.mjs')))
  kopiujZaleznosci(zrodlo,cwd)
  const run=(...args)=>{
    miejsce()
    execFileSync(process.execPath,args,{cwd,stdio:'inherit',windowsHide:true,env:{...process.env,TZ:'Europe/Warsaw'}})
  }
  console.log('Kod',sha,'Centrum',git(dostawa,'rev-parse','HEAD'))
  run('one/przygotuj.mjs')
  return {tmp,cwd,run}
}
export async function panel({tmp,cwd}){
  await sprawdz(cwd,sha)
  // Adresy wydań w rc2.mjs są względne. Tylko ten moduł uruchomienia ma wskazywać na nowy klon.
  const plik=join(tmp,'launcher','one','delivery','rc2.mjs')
  mkdirSync(resolve(plik,'..'),{recursive:true})
  const oryginal=join(dostawa,'rc2.mjs')
  copyFileSync(oryginal,plik,constants.COPYFILE_EXCL)
  assert.deepEqual(readFileSync(plik),readFileSync(oryginal))
  const {laboratorium}=await import(pathToFileURL(plik))
  const atleta3=laboratorium(tmp,false,'atleta3')
  const c=await centrum({profil:tmp,atleta3})
  return {c,atleta3}
}
if(resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const proba=await przygotuj()
  const {run,cwd,tmp}=proba
  run('one/odbior-restart.mjs')
  run('--test','--test-concurrency=1','--test-timeout=180000','one/real-iii.test.mjs','one/klub.test.mjs','one/tydzien.test.mjs','one/convergence-fit-kontrakt.test.mjs','one/zywienie.test.mjs','one/lapy.test.mjs')
  for(const parametry of [['--pliki','--gpx'],['--zapis','--tekst'],['--zapis','--generator'],['--pliki','--kalendarz'],['--zapis']]){
    run('one/convergence/real-athlete.mjs',...parametry)
  }
  await sprawdz(cwd,sha)
  writeFileSync(join(tmp,'automatyczne-ok.txt'),sha+'\n',{flag:'wx'})
  console.log('Zakończono automatyczny zakres Windows. Odbiór ręczny i hosting są osobne.')
}
