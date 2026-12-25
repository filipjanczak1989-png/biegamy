import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,posix} from 'node:path'
import {przygotuj} from './android/pakiet.mjs'
import {spawnSync} from 'node:child_process'
const kod=f=>readFileSync(new URL('./android/'+f,import.meta.url),'utf8')
test('host debug, wyłącznie internet, brak mostka i adresu z intencji',()=>{
  const xml=kod('app/src/main/AndroidManifest.xml')
  assert.deepEqual([...xml.matchAll(/uses-permission android:name="([^"]+)"/g)].map(m=>m[1]),['android.permission.INTERNET'])
  const kt=kod('app/src/main/java/run/biegamy/one/lab/Panel.kt')
  assert.match(kt,/encodedAuthority == "127\.0\.0\.1:8191"/)
  assert.match(kt,/request\.deny\(\)/)
  assert.doesNotMatch(kt,/addJavascriptInterface|intent\.|allowFileAccess = true|evaluateJavascript/)
  assert.match(kod('app/src/main/res/xml/siec.xml'),/cleartextTrafficPermitted="false"/)
  assert.match(kod('app/build.gradle.kts'),/withBuildType\("release"\).*enable = false/)
})
test('skrypt nie przyjmuje zadań publikacji i przerywa przy braku narzędzi',()=>{
  const sprawdz=param=>spawnSync(process.execPath,['build.mjs',param],{cwd:new URL('./android/',import.meta.url),env:{...process.env,JAVA_HOME:'./brak',ANDROID_HOME:'./brak'},encoding:'utf8'})
  assert.equal(sprawdz(':app:assembleRelease').status,1)
  assert.equal(sprawdz(':app:assembleDebug').status,2)
  assert.match(kod('gradle/wrapper/gradle-wrapper.properties'),/distributionSha256Sum=[0-9a-f]{64}/)
})

test('host zasłania okno i wymaga nowego widoku po zatrzymaniu',()=>{
  const kt=kod('app/src/main/java/run/biegamy/one/lab/Panel.kt')
  assert.match(kt,/onPause\(\)[\s\S]*visibility = View.INVISIBLE/)
  assert.match(kt,/onStop\(\)[\s\S]*wymagajLogowania = true/)
  assert.match(kt,/onResume\(\)[\s\S]*if \(wymagajLogowania\) \{\s*recreate\(\)\s*return/)
  assert.match(kod('build.mjs'),/javac.status===0/)
})

test('Android 13 mieści się w zakresie, aktualizacja zachowuje pakiet i oryginalną ikonę',()=>{
  const cfg=kod('app/build.gradle.kts')
  assert.match(cfg,/applicationId = "run[.]biegamy[.]one[.]lab"/)
  assert.ok(Number(cfg.match(/minSdk = (\d+)/)[1])<=33)
  assert.ok(Number(cfg.match(/targetSdk = (\d+)/)[1])>=33)
  assert.ok(Number(cfg.match(/versionCode = (\d+)/)[1])>=3)
  assert.match(kod('app/src/main/AndroidManifest.xml'),/android:icon="@mipmap\/biegamy"/)
  assert.deepEqual(readFileSync(new URL('./android/app/src/main/res/mipmap-xxxhdpi/biegamy.png',import.meta.url)),readFileSync(new URL('../icon-maskable-192.png',import.meta.url)))
})

test('Wersja, katalog zasobów, ikona i weryfikator korzystają z jednego numeru pakietu',()=>{
  const cfg=kod('app/build.gradle.kts')
  const nr=Number(cfg.match(/versionCode = (\d+)/)[1])
  assert.ok(nr>=10)
  assert.ok(cfg.includes('versionName = "0.'+nr+'-local"'))
  for(const f of ['app/build.gradle.kts','pakiet.mjs','Znak.java']){
    assert.ok(kod(f).includes('.cache/pakiet-v'+nr),f)
  }
  assert.ok(kod('SprawdzApk.java').includes('int aktualna = '+nr+';'))
})

test('paczka ma każdy moduł, który jej skrypty wczytują przy starcie',t=>{
  const cel=mkdtempSync(join(tmpdir(),'paczka-'))
  t.after(()=>rmSync(cel,{recursive:true,force:true}))
  przygotuj(cel)
  const html=readFileSync(join(cel,'index.html'),'utf8'),kolejka=[...html.matchAll(/<script[^>]+src="\/?([^"]+)"/g)].map(m=>m[1]),widziane=new Set(),brak=[]
  assert.ok(kolejka.length)
  for(const f of kolejka){
    if(widziane.has(f))continue
    widziane.add(f)
    if(!existsSync(join(cel,f))){brak.push(f);continue}
    for(const [,m] of readFileSync(join(cel,f),'utf8').matchAll(/^import\s[^'"\n]*['"]([./][^'"]+)['"]/gm))kolejka.push(m[0]==='/'?m.slice(1):posix.join(posix.dirname(f),m))
  }
  assert.deepEqual(brak,[])
  assert.ok(widziane.has('panel.mjs')&&widziane.has('signature.mjs'))
})
