// Budowa laboratoryjnego APK. Wymaga Javy 17 i Android SDK 35 z Build Tools 35.0.0. Niczego nie instaluje i nie podpisuje do wydania.
// node native-run/android/buduj.mjs            APK, lint, silnik wobec wektorów
// node native-run/android/buduj.mjs --sprawdz  tylko: czy jest czym budować
import {createHash} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync,copyFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
const root=fileURLToPath(new URL('./',import.meta.url)),win=process.platform==='win32',skrot=b=>createHash('sha256').update(b).digest('hex')
const java=process.env.JAVA_HOME?join(process.env.JAVA_HOME,'bin',win?'java.exe':'java'):'java',sdk=process.env.ANDROID_HOME||process.env.ANDROID_SDK_ROOT
const jdk=/version "17[."]/.test(spawnSync(java,['-version'],{encoding:'utf8'}).stderr??''),android=!!sdk&&existsSync(join(sdk,'platforms/android-35/android.jar'))&&existsSync(join(sdk,'build-tools/35.0.0'))
console.log('Java 17: '+(jdk?'jest':'brak')+'. Android SDK 35 i Build Tools 35.0.0: '+(android?'są':'brak')+'.')
if(!jdk||!android)process.exit(2)
if(process.argv[2]==='--sprawdz')process.exit(0)
const jar=join(root,'gradle/wrapper/gradle-wrapper.jar'),SHA='2db75c40782f5e8ba1fc278a5574bab070adccb2d21ca5a6e5ed840888448046'
if(!existsSync(jar)){
  const r=await fetch('https://raw.githubusercontent.com/gradle/gradle/v8.11.1/gradle/wrapper/gradle-wrapper.jar',{redirect:'error',signal:AbortSignal.timeout(60000)})
  const b=Buffer.from(await r.arrayBuffer())
  if(!r.ok||skrot(b)!==SHA)throw Error('Niezgodny wrapper Gradle.')
  writeFileSync(jar,b,{flag:'wx'})
}
if(skrot(readFileSync(jar))!==SHA)throw Error('Niezgodny wrapper Gradle.')
const uruchom=(p,a,o={})=>{const r=spawnSync(p,a,{cwd:root,stdio:'inherit',...o});if(r.status!==0)process.exit(r.status??1)}
uruchom(java,['-classpath',jar,'org.gradle.wrapper.GradleWrapperMain','--no-daemon',':odtworz:installDist',':app:lintDebug',':app:assembleDebug'],{env:{...process.env,ANDROID_HOME:sdk}})
const klasy=join(root,'odtworz/build/install/odtworz/lib')+'/*'
uruchom(java,['-cp',klasy,'SamokontrolaKt'])
uruchom(process.execPath,[join(root,'../kontrakt/sprawdz.mjs'),java,'-cp',klasy,'OdtworzKt'])
const apk=join(root,'app/build/outputs/apk/debug/app-debug.apk'),cel=join(root,'build/biegamy-bieg-0.1-lab.apk')
mkdirSync(join(root,'build'),{recursive:true});copyFileSync(apk,cel)
console.log('APK '+cel+'\nSHA-256 '+skrot(readFileSync(cel)))
