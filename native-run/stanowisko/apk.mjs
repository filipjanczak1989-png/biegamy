// NR-06 • kontrola statyczna etapu A. Bez uruchamiania APK, ADB i Gradle.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {createReadStream,readFileSync,realpathSync,statSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const wymagaj=(v,kod)=>{if(!v)throw Error(kod)}
const hex64=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x)
const dozwolone=['ACCESS_COARSE_LOCATION','ACCESS_FINE_LOCATION','FOREGROUND_SERVICE',
  'FOREGROUND_SERVICE_LOCATION','POST_NOTIFICATIONS','WAKE_LOCK','INTERNET','ACCESS_NETWORK_STATE'].map(x=>'android.permission.'+x)

export function metadane(m,sha,cert){
  wymagaj(typeof sha==='string'&&/^[0-9a-f]{40}$/.test(sha)&&m?.sha===sha,'SHA')
  wymagaj(hex64(cert)&&hex64(m.sha256),'ODCISK')
  wymagaj(m.etap==='A'&&m.kontrakt==='native-run-v1','KONTRAKT')
  wymagaj(typeof m.pakiet==='string'&&/^[a-zA-Z]\w*(\.[a-zA-Z]\w*)+$/.test(m.pakiet)
    &&m.pakiet!=='run.biegamy.one.lab'&&m.pakiet!=='pl.biegamy.proba'&&m.pakiet!=='run.biegamy.app','PAKIET')
  wymagaj(Number.isSafeInteger(m.kod)&&m.kod>0&&typeof m.wersja==='string'
    &&/^[a-zA-Z0-9._+-]{1,60}$/.test(m.wersja),'WERSJA')
}

export function kontrola(m,sha,cert,suma,podpis,info,xml){
  metadane(m,sha,cert)
  wymagaj(m.sha256===suma,'SUMA')
  const podpisy=[...podpis.matchAll(/^Signer #\d+ certificate SHA-256 digest: ([0-9a-f]{64})\s*$/gmi)]
  wymagaj(/^Number of signers: 1\s*$/m.test(podpis)&&podpisy.length===1&&podpisy[0][1].toLowerCase()===cert,'PODPISUJACY')
  wymagaj(/^Verified using v[23](\.1)? scheme .*: true\s*$/m.test(podpis),'PODPIS')
  const dane=info.match(/^package: name='([^']+)' versionCode='(\d+)' versionName='([^']+)'/m)
  wymagaj(dane?.[1]===m.pakiet&&dane[2]===String(m.kod)&&dane[3]===m.wersja,'IDENTYFIKACJA')
  const uprawnienia=[...xml.matchAll(/^    E: uses-permission[^\r\n]*\r?\n((?:      A: [^\r\n]+(?:\r?\n|$))*)/gm)]
    .map(x=>x[1].match(/android:name\(0x[\da-f]+\)="([^"]+)"/i)?.[1])
  wymagaj(uprawnienia.length===(xml.match(/^\s*E: uses-permission/gm)||[]).length&&
    dozwolone.every(x=>uprawnienia.includes(x))&&uprawnienia.every(x=>dozwolone.includes(x)),'UPRAWNIENIA')
  wymagaj(/android:allowBackup\(0x[\da-f]+\)=\(type 0x12\)0x0\s*$/im.test(xml),'BACKUP')
  const uslugi=xml.split(/^      E: service\b/m).slice(1).map(s=>s.split(/^      E: /m)[0])
  wymagaj(uslugi.some(s=>/android:foregroundServiceType\(0x[\da-f]+\)=\(type 0x1[01]\)0x8\s*$/im.test(s)
    &&/android:exported\(0x[\da-f]+\)=\(type 0x12\)0x0\s*$/im.test(s)),'USLUGA')
  return {sha,sha256:suma,pakiet:m.pakiet,kod:m.kod,wersja:m.wersja,statycznie:'ZGODNE',instalacja:'WYMAGA ODBIORU I ZGODY'}
}

async function skrot(path){
  const h=createHash('sha256')
  for await(const b of createReadStream(path))h.update(b)
  return h.digest('hex')
}
export async function sprawdz(apk,opis,sha,cert,{jdk,bt}){
  const m=JSON.parse(readFileSync(opis,'utf8').replace(/^\uFEFF/,''))
  metadane(m,sha,cert)
  const plik=realpathSync(apk)
  wymagaj(statSync(plik).isFile()&&plik.endsWith('.apk'),'PLIK')
  const suma=await skrot(plik)
  wymagaj(m.sha256===suma,'SUMA')
  const run=(exe,args,blad)=>{
    try{return execFileSync(exe,args,{encoding:'utf8',timeout:60000,maxBuffer:4*1024*1024,
      windowsHide:true,stdio:['ignore','pipe','pipe']})}catch{throw Error(blad)}
  }
  const repo=fileURLToPath(new URL('../../',import.meta.url))
  const git=(...args)=>run('git',['-C',repo,...args],'GIT').trim()
  wymagaj(git('rev-parse','--verify',sha+'^{commit}')===sha&&
    git('ls-tree','-r','--name-only',sha,'native-run/android/app').includes('AndroidManifest.xml'),'ZRODLA')
  const podpis=run(join(jdk,'bin/java.exe'),['-Xmx96m','-XX:+UseSerialGC','-XX:ActiveProcessorCount=1',
    '-jar',join(bt,'lib/apksigner.jar'),'verify','--verbose','--print-certs',plik],'APKSIGNER')
  const dump=(...args)=>run(join(bt,'aapt.exe'),['dump',...args],'AAPT')
  const wynik=kontrola(m,sha,cert,suma,podpis,dump('badging',plik),dump('xmltree',plik,'AndroidManifest.xml'))
  wymagaj(suma===await skrot(plik),'ZMIANA_PLIKU')
  return wynik
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{
    const [apk,opis,sha,cert]=process.argv.slice(2)
    wymagaj(apk&&opis&&sha&&cert&&process.env.JAVA_HOME&&process.env.ANDROID_HOME,'ARGUMENTY')
    console.log(JSON.stringify(await sprawdz(apk,opis,sha,cert,{jdk:process.env.JAVA_HOME,
      bt:join(process.env.ANDROID_HOME,'build-tools','35.0.0')})))
  }catch(e){
    console.error('BLOKADA',/^[A-Z_]{2,30}$/.test(e.message)?e.message:'PLIK_LUB_FORMAT')
    process.exitCode=1
  }
}
