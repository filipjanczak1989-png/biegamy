// Osobna kopia robocza do oceny. Bez Gradle, podpisywania, sieci i publikowania.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,existsSync,mkdirSync,mkdtempSync,copyFileSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {przygotuj} from './pakiet.mjs'

const root=dirname(fileURLToPath(import.meta.url))
const czytaj=f=>readFileSync(join(root,f),'utf8').replaceAll('\r','')
const hash=f=>createHash('sha256').update(readFileSync(f)).digest('hex')
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim()
export const id='run.biegamy.one.internal'

function zamien(s,a,b){
  if(s.split(a).length!==2)throw Error('Zmienione źródła Androida. Sprawdź konfigurację przed przygotowaniem.')
  return s.replace(a,()=>b)
}
export function konfiguracja(nr,poprzedni){
  if(![nr,poprzedni].every(Number.isSafeInteger)||nr<=poprzedni||poprzedni<0||nr>2100000000)
    throw Error('Sprawdź versionCode i najwyższy użyty numer w Play Console.')
  let s=czytaj('app/build.gradle.kts')
  for(const [a,b] of [
    ['layout.buildDirectory.set(layout.projectDirectory.dir("build/rc11"))',''],
    ['compileSdk = 35','compileSdk = 36'],['targetSdk = 35','targetSdk = 36'],
    ['applicationId = "run.biegamy.one.lab"','applicationId = "'+id+'"'],
    ['versionCode = 11','versionCode = '+nr],
    ['versionName = "0.11-local"','versionName = "RC1.'+nr+'"'],
    ['sourceSets.getByName("main").assets.srcDir(rootProject.file(".cache/pakiet-v11"))',
      'buildTypes.getByName("release") { isDebuggable = false; signingConfig = null }'],
    ['beforeVariants(selector().withBuildType("release")) { it.enable = false }',
      'beforeVariants(selector().withBuildType("debug")) { it.enable = false }']
  ])s=zamien(s,a,b)
  if(!s.includes('buildConfigField("boolean", "SERWER", "false")')||
    /signingConfigs|storeFile|keyPassword|storePassword|applicationIdSuffix/.test(s))throw Error('Sprawdź izolację.')
  return s
}
export function projekt(dir,nr,poprzedni){
  const cfg=konfiguracja(nr,poprzedni)
  const zapis=(f,s)=>{
    mkdirSync(dirname(join(dir,f)),{recursive:true})
    writeFileSync(join(dir,f),s,{flag:'wx'})
  }
  zapis('app/build.gradle.kts',cfg)
  zapis('settings.gradle.kts',zamien(czytaj('settings.gradle.kts'),'rootProject.name = "BiegaMyOne"','rootProject.name = "OneInternal"'))
  zapis('gradle.properties',czytaj('gradle.properties'))
  const main='app/src/main/'
  zapis(main+'AndroidManifest.xml',zamien(czytaj(main+'AndroidManifest.xml'),'BiegaMy One • Próba','BiegaMy One • RC'))
  for(const f of ['java/run/biegamy/one/lab/Panel.kt','res/mipmap-xxxhdpi/biegamy.png','res/xml/siec.xml'])
    zapis(main+f,readFileSync(join(root,main+f)))
  const assets=join(dir,main,'assets')
  const pliki=przygotuj(assets)
  const index=join(assets,'index.html')
  writeFileSync(index,zamien(readFileSync(index,'utf8'),'data-wersja="0.11-local"','data-wersja="RC1.'+nr+'"'))
  zapis('assets.sha256',pliki.sort().map(f=>hash(join(assets,f))+'  base/assets/'+f).join('\n')+'\n')
  return pliki.length
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [tryb,sha,nr,ostatni,...inne]=process.argv.slice(2)
  if(inne.length||!['--sprawdz','--przygotuj'].includes(tryb))throw Error('Dozwolony tylko przegląd lub przygotowanie źródeł.')
  const cache=join(root,'.cache')
  const platforma=existsSync(join(cache,'sdk/platforms/android-36/android.jar'))
  console.log('ID proponowane',id,'• Platform 36',platforma?'obecna':'BRAK')
  if(tryb==='--sprawdz'){
    konfiguracja(1,0)
    if(!platforma)process.exitCode=2
  }else{
    if(!/^[a-f0-9]{40}$/.test(sha)||git('rev-parse','HEAD')!==sha||git('status','--porcelain'))
      throw Error('Wymagany czysty, zamrożony SHA.')
    if(!/^[1-9]\d*$/.test(nr)||!/^(0|[1-9]\d*)$/.test(ostatni))throw Error('Podaj nowy i poprzedni versionCode.')
    konfiguracja(Number(nr),Number(ostatni))
    const wrapper='gradle/wrapper/gradle-wrapper.jar'
    if(hash(join(root,wrapper))!=='2db75c40782f5e8ba1fc278a5574bab070adccb2d21ca5a6e5ed840888448046')throw Error('Niezgodny wrapper.')
    const dir=mkdtempSync(join(cache,'play-src-'))
    console.log(dir)
    const n=projekt(dir,Number(nr),Number(ostatni))
    mkdirSync(join(dir,'gradle/wrapper'),{recursive:true})
    for(const f of [wrapper,'gradle/wrapper/gradle-wrapper.properties'])copyFileSync(join(root,f),join(dir,f))
    if(git('rev-parse','HEAD')!==sha||git('status','--porcelain'))throw Error('Zmieniono źródła w trakcie przygotowania.')
    writeFileSync(join(dir,'COMMIT.txt'),sha+'\n',{flag:'wx'})
    console.log('Tylko źródła • zasoby',n,'• bez AAB i bez kluczy')
  }
}
