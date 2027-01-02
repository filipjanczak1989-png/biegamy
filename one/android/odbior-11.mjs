// Odbiór lokalny Windows. Brak połączenia z telefonem i publikacji.
import {execFileSync} from 'node:child_process'
import {readFileSync,existsSync,mkdirSync,writeFileSync,copyFileSync,constants} from 'node:fs'
import {createHash} from 'node:crypto'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
import {przygotuj,katalog} from './pakiet.mjs'
const sha=plik=>createHash('sha256').update(readFileSync(plik)).digest('hex')
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const commit=git('rev-parse','HEAD')
const sprawdz=()=>{
  assert.equal(git('rev-parse','HEAD'),commit)
  assert.equal(git('status','--porcelain','--untracked-files=normal'),'','Wymagany czysty checkout')
}
sprawdz()
assert.equal(process.env.ONE_OFFLINE,'1')
assert.deepEqual(process.argv.slice(2),[commit],'Podaj pełny SHA kodu')
const dir=resolve('one/android')
const cache=join(dir,'.cache')
const cel=join(cache,'wersje','0.11-local')
assert.ok(!existsSync(cel),'Kopia odbiorowa już istnieje')
assert.ok(existsSync(join(cache,'android/debug.keystore')),'Brak poprzedniego klucza debug')
assert.ok(existsSync(join(dir,'gradle/wrapper/gradle-wrapper.jar')),'Brak wrappera offline')
const java=join(process.env.JAVA_HOME,'bin/java.exe')
const apk=join(dir,'app/build/rc11/outputs/apk/debug/app-debug.apk')
const uruchom=(exe,args,cwd=process.cwd())=>execFileSync(exe,args,{cwd,stdio:'inherit',windowsHide:true})
uruchom(process.execPath,['one/android/build.mjs'])
const pierwszy=sha(apk)
uruchom(java,['-classpath','gradle/wrapper/gradle-wrapper.jar','org.gradle.wrapper.GradleWrapperMain',
  '--offline','--no-daemon','--rerun-tasks',':app:assembleDebug'],dir)
assert.equal(sha(apk),pierwszy,'Różne APK po ponowieniu')
sprawdz()
// Ponownie przygotuj komplet z czystych źródeł. Java porówna bajty rozpakowane z ZIP.
const pliki=przygotuj(katalog)
uruchom(java,['-Djava.awt.headless=true','Znak.java'],dir)
uruchom(java,['one/android/SprawdzApk.java'])
const raport=pliki.sort().map(f=>sha(join(katalog,f))+'  assets/'+f).join('\n')
sprawdz()
assert.equal(sha(apk),pierwszy)
mkdirSync(cel)
const kopia=join(cel,'app-debug.apk')
copyFileSync(apk,kopia,constants.COPYFILE_EXCL)
assert.equal(sha(kopia),pierwszy)
for(const [nazwa,tekst] of [['COMMIT.txt',commit],['app-debug.apk.sha256',pierwszy+'  app-debug.apk'],['assets.sha256',raport]])
  writeFileSync(join(cel,nazwa),tekst+'\n',{flag:'wx'})
console.log('Kopia lokalna',kopia,commit,pierwszy)
