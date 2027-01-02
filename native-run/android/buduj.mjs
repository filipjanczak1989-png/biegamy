// Budowa APK. Wymaga Javy 17 i Android SDK 35 z Build Tools 35.0.0. Niczego nie instaluje i nie zna stałego klucza.
//   build/wydanie   paczka do instalacji, bez podpisu. Podpisuje ją właściciel klucza: native-run/podpis/PODPIS.md
//   build/proby     to samo z jednorazowym kluczem tej budowy, dla emulatora: odmiana z podglądem dziennika, następna wersja i wersja z obcym podpisem
// node native-run/android/buduj.mjs            APK, lint, silnik wobec wektorów, wzorca i egzaminu, kontrola statyczna NR-06
// node native-run/android/buduj.mjs --sprawdz  tylko: czy jest czym budować
import {sprawdz as sprawdzOne} from '../zgodnosc/one.mjs'
import {createHash} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync,copyFileSync,mkdirSync,rmSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {zloz} from '../aplikacja/zloz.mjs'
import {kontrola} from '../stanowisko/apk.mjs'
import {nowyKlucz,odciskCertyfikatu,podpisz} from '../podpis/apk.mjs'
const WERSJA='0.6-lab',KOD=6,PAKIET='run.biegamy.bieg.lab'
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
zloz(join(root,'build/zasoby'))
const gradle=(...a)=>uruchom(java,['-classpath',jar,'org.gradle.wrapper.GradleWrapperMain','--no-daemon',...a],{env:{...process.env,ANDROID_HOME:sdk}})
const wydanie=join(root,'build/wydanie'),proby=join(root,'build/proby'),niepodpisany=join(root,'app/build/outputs/apk/release/app-release-unsigned.apk')
for(const k of [wydanie,proby]){rmSync(k,{recursive:true,force:true});mkdirSync(k,{recursive:true})}
gradle(':app:assembleRelease','-Pkod='+(KOD+1))
const nastepna=readFileSync(niepodpisany)
gradle(':odtworz:installDist',':app:lintDebug',':app:lintRelease',':app:assembleDebug',':app:assembleRelease')
const klasy=join(root,'odtworz/build/install/odtworz/lib')+'/*'
uruchom(java,['-cp',klasy,'SamokontrolaKt'])
uruchom(java,['-Dfile.encoding=UTF-8','-cp',klasy,'SamokontrolaZapisuKt'])
for(const p of ['kontrakt/sprawdz','wzorzec/sprawdz-nr01','zgodnosc/porownaj','zgodnosc/egzamin'])uruchom(process.execPath,[join(root,'..',p+'.mjs'),java,'-Xmx2g','-cp',klasy,'OdtworzKt'])
const bezPodpisu=readFileSync(niepodpisany),cel=join(wydanie,'biegamy-bieg-'+WERSJA+'-niepodpisany.apk'),K=nowyKlucz('Jednorazowy klucz proby'),O=nowyKlucz('Obcy'),probny=join(proby,'wydanie.apk')
writeFileSync(cel,bezPodpisu)
writeFileSync(probny,podpisz(bezPodpisu,K.klucz,K.certyfikat))
writeFileSync(join(proby,'nastepna.apk'),podpisz(nastepna,K.klucz,K.certyfikat))
writeFileSync(join(proby,'obca.apk'),podpisz(nastepna,O.klucz,O.certyfikat))
copyFileSync(join(root,'app/build/outputs/apk/debug/app-debug.apk'),join(proby,'podglad.apk'))
// Opis paczki i kontrola statyczna Astry Lokalnej (NR-06) na paczce z jednorazowym podpisem: treść jest bajt w bajt ta sama, co w paczce do wydania.
const bt=join(sdk,'build-tools/35.0.0'),czytaj=(p,a)=>{const r=spawnSync(p,a,{encoding:'utf8',maxBuffer:1<<26,shell:win});if(r.status!==0)throw Error('Kontrola APK: '+p+'\n'+r.stderr+r.stdout.slice(-2000));return r.stdout},wymagaj=(ok,opis)=>{if(!ok)throw Error('Kontrola APK: '+opis)}
const aapt=(...a)=>czytaj(join(bt,win?'aapt.exe':'aapt'),['dump',...a]),sha=process.env.GITHUB_SHA||czytaj('git',['-C',root,'rev-parse','HEAD']).trim()
const zOne=sprawdzOne()
const opis={sha,sha256:skrot(bezPodpisu),pakiet:PAKIET,kod:KOD,wersja:WERSJA,kontrakt:'native-run-v1',etap:'A',one:zOne},sumaProbna=skrot(readFileSync(probny)),info=aapt('badging',probny),xml=aapt('xmltree',probny,'AndroidManifest.xml')
czytaj(join(bt,win?'zipalign.exe':'zipalign'),['-c','4',probny])
const wynik=kontrola({...opis,sha256:sumaProbna},sha,odciskCertyfikatu(K.certyfikat),sumaProbna,czytaj(join(bt,win?'apksigner.bat':'apksigner'),['verify','--verbose','--print-certs',probny]),info,xml)
// Zalecenia Cloud III po diagnozie na M12: bez kodu maszynowego i bez znacznika testOnly. Do tego nic z odmiany do prób.
wymagaj(!/native-code/.test(info),'kod maszynowy w paczce');wymagaj(!/android:testOnly\(0x[\da-f]+\)=\(type 0x12\)0xf/i.test(xml)&&!/testOnly=/.test(info),'testOnly')
wymagaj(!/application-debuggable/.test(info)&&!/android:debuggable\(0x[\da-f]+\)=\(type 0x12\)0xf/i.test(xml),'debuggable');wymagaj(!/E: (provider|receiver)\b/.test(xml),'obcy składnik')
writeFileSync(cel.replace(/\.apk$/,'.json'),JSON.stringify(opis,null,2)+'\n')
console.log('KONTROLA STATYCZNA '+wynik.statycznie+'\nDO PODPISU '+cel+'\nŹRÓDŁO '+sha+'\nONE '+zOne.wersja+' '+zOne.sha+'\nSHA-256 PACZKI BEZ PODPISU '+opis.sha256)
