// Kontrola obecności składników bez budowania i bez odczytu kluczy.
import {existsSync,readdirSync} from 'node:fs'
import {join,delimiter} from 'node:path'
import {fileURLToPath} from 'node:url'
const windows=process.platform==='win32'
const env=process.env
const jest=(k,n)=>!!k&&existsSync(join(k,n))
const lista=k=>{try{return readdirSync(k)}catch{return []}}
const nazwa=n=>windows?n+'.exe':n
const java=[env.JAVA_HOME&&join(env.JAVA_HOME,'bin'),...(env.PATH||'').split(delimiter)]
const sdk=[env.ANDROID_HOME,env.ANDROID_SDK_ROOT,env.LOCALAPPDATA&&join(env.LOCALAPPDATA,'Android','Sdk'),
  env.HOME&&join(env.HOME,'Android','Sdk')].filter(Boolean)
const baza=fileURLToPath(new URL('../',import.meta.url))
const projekt=[baza,join(baza,'android'),join(baza,'one','android')]
const wyniki={
  JDK:java.some(k=>jest(k,nazwa('java'))&&jest(k,nazwa('javac'))),
  'SDK i narzędzia w jednym katalogu':sdk.some(k=>
    lista(join(k,'platforms')).some(p=>jest(k,join('platforms',p,'android.jar')))&&
    lista(join(k,'build-tools')).some(p=>jest(k,join('build-tools',p,nazwa('aapt2'))))),
  'Projekt app z wrapperem':projekt.some(k=>jest(k,windows?'gradlew.bat':'gradlew')&&
    jest(k,'app/src/main/AndroidManifest.xml')&&['settings.gradle','settings.gradle.kts'].some(n=>jest(k,n)))
}
for(const [n,tak] of Object.entries(wyniki))console.log(n,tak?'wykryto':'brak')
if(!Object.values(wyniki).every(Boolean))process.exitCode=1
