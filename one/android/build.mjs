import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'

const root=fileURLToPath(new URL('./',import.meta.url))
const jar=join(root,'gradle/wrapper/gradle-wrapper.jar')
const sha='2db75c40782f5e8ba1fc278a5574bab070adccb2d21ca5a6e5ed840888448046'
const zadanie=':app:assembleDebug'
if(process.argv.length>3||![undefined,zadanie,'--sprawdz'].includes(process.argv[2]))throw Error('Dozwolony tylko build debug.')
const java=process.env.JAVA_HOME?join(process.env.JAVA_HOME,'bin',process.platform==='win32'?'java.exe':'java'):'java'
const sdk=process.env.ANDROID_HOME||process.env.ANDROID_SDK_ROOT
const jdk=spawnSync(java,['-version'],{encoding:'utf8'})
const dostepny=!!sdk&&existsSync(join(sdk,'platforms/android-35/android.jar'))&&
  existsSync(join(sdk,'build-tools/35.0.0',process.platform==='win32'?'aapt2.exe':'aapt2'))
const kompilator=process.env.JAVA_HOME?join(process.env.JAVA_HOME,'bin',process.platform==='win32'?'javac.exe':'javac'):'javac'
const javac=spawnSync(kompilator,['-version'],{encoding:'utf8'})
const poprawnyJdk=javac.status===0&&/^javac 17[.\s]/.test(javac.stdout)&&jdk.status===0&&/version "17[."]/.test(jdk.stderr)
const skrot=b=>createHash('sha256').update(b).digest('hex')
console.log('Java 17',poprawnyJdk,'SDK 35 i Build Tools 35.0.0',dostepny)
if(existsSync(jar)&&skrot(readFileSync(jar))!==sha)throw Error('Niezgodny wrapper.')
if(!poprawnyJdk||!dostepny)process.exit(2)
if(process.argv[2]==='--sprawdz')process.exit(0)
const {przygotuj,katalog}=await import('./pakiet.mjs')
przygotuj(katalog)
const znak=spawnSync(java,['-Djava.awt.headless=true','Znak.java'],{cwd:root,stdio:'inherit'})
if(znak.status!==0)process.exit(1)
if(!existsSync(jar)){
  if(process.env.ONE_OFFLINE==='1')throw Error('Brak sprawdzonego wrappera offline.')
  const r=await fetch('https://raw.githubusercontent.com/gradle/gradle/v8.11.1/gradle/wrapper/gradle-wrapper.jar',{redirect:'error',signal:AbortSignal.timeout(60000)})
  if(!r.ok)throw Error('Nie można pobrać wrappera.')
  const dane=Buffer.from(await r.arrayBuffer())
  if(skrot(dane)!==sha)throw Error('Niezgodna suma wrappera.')
  writeFileSync(jar,dane,{flag:'wx'})
}
const env={...process.env,ANDROID_HOME:sdk,GRADLE_USER_HOME:join(root,'.cache/gradle'),ANDROID_USER_HOME:join(root,'.cache/android')}
const wynik=spawnSync(java,['-classpath',jar,'org.gradle.wrapper.GradleWrapperMain','--no-daemon',...(process.env.ONE_OFFLINE==='1'?['--offline']:[]),zadanie],{cwd:root,env,stdio:'inherit'})
if(wynik.status!==0)process.exit(wynik.status??1)
const apk=join(root,'app/build/rc11/outputs/apk/debug/app-debug.apk')
console.log('SHA-256 APK',skrot(readFileSync(apk)))
