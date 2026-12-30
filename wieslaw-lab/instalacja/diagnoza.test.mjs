// Testy diagnozy instalacji. Paczki są sztuczne, złożone w teście: narzędzie NIE było sprawdzone na prawdziwym APK ani na telefonie.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {czytajApk,ocen} from './diagnoza.mjs'

const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32LE(n);return b},u16=n=>{const b=Buffer.alloc(2);b.writeUInt16LE(n);return b},u64=n=>{const b=Buffer.alloc(8);b.writeBigUInt64LE(BigInt(n));return b}
const pole=(...x)=>{const b=Buffer.concat(x);return Buffer.concat([u32(b.length),b])}
const CERT=Buffer.from('certyfikat próbny'),ODCISK=createHash('sha256').update(CERT).digest('hex')
function paczka(nazwy,{schematy=[0x7109871a]}={}){
  const lokalne=[],wpisy=[]
  let poz=0
  for(const n of nazwy){
    const nb=Buffer.from(n),l=Buffer.concat([u32(0x04034b50),Buffer.alloc(22),u16(nb.length),u16(0),nb])
    wpisy.push(Buffer.concat([u32(0x02014b50),Buffer.alloc(24),u16(nb.length),u16(0),u16(0),Buffer.alloc(8),u32(poz),nb]));lokalne.push(l);poz+=l.length
  }
  let blok=Buffer.alloc(0)
  if(schematy.length){
    const wartosc=pole(pole(pole(pole(),pole(pole(CERT))),pole(),pole())),pary=Buffer.concat(schematy.map(id=>Buffer.concat([u64(4+wartosc.length),u32(id),wartosc]))),rozmiar=pary.length+24
    blok=Buffer.concat([u64(rozmiar),pary,u64(rozmiar),Buffer.from('APK Sig Block 42','latin1')])
  }
  const katalog=Buffer.concat(wpisy),przed=Buffer.concat([...lokalne,blok])
  return Buffer.concat([przed,katalog,u32(0x06054b50),u16(0),u16(0),u16(nazwy.length),u16(nazwy.length),u32(katalog.length),u32(przed.length),u16(0)])
}
const CZYSTA=['AndroidManifest.xml','classes.dex','resources.arsc']
const stan=(u,kod)=>u.find(x=>x.kod===kod)?.stan

test('paczka bez kodu maszynowego: brak architektur, schemat v2, odcisk certyfikatu',()=>{
  const a=czytajApk(paczka(CZYSTA))
  assert.deepEqual(a.abi,[]);assert.deepEqual(a.podpisy,['v2']);assert.equal(a.odcisk,ODCISK);assert.equal(a.dex,1);assert.equal(a.manifest,true)
})
test('paczka z kodem maszynowym i dwoma schematami',()=>{
  const a=czytajApk(paczka([...CZYSTA,'lib/arm64-v8a/libx.so','lib/x86_64/libx.so','META-INF/CERT.RSA'],{schematy:[0x7109871a,0xf05368c0]}))
  assert.deepEqual(a.abi,['arm64-v8a','x86_64']);assert.deepEqual(a.podpisy,['v1','v2','v3'])
})
test('plik, który nie jest paczką, i paczka bez podpisu',()=>{
  assert.ok(czytajApk(Buffer.from('to nie jest zip')).blad)
  assert.equal(stan(ocen({apk:czytajApk(Buffer.from('x'.repeat(100)))}),'plik'),'potwierdzone')
  const a=czytajApk(paczka(CZYSTA,{schematy:[]}))
  assert.deepEqual(a.podpisy,[]);assert.equal(stan(ocen({apk:a}),'podpis-format'),'potwierdzone')
})
test('uszkodzony blok podpisu nie wywraca odczytu',()=>{
  const b=paczka(CZYSTA),i=b.indexOf('APK Sig Block 42','latin1')
  b.writeBigUInt64LE(999999n,i-8)
  assert.equal(czytajApk(b).odcisk,null)
})
test('bez dowodów ustalenia są „nieznane”, nie zgadnięte',()=>{
  const u=ocen({apk:czytajApk(paczka(CZYSTA))})
  assert.equal(stan(u,'android'),'nieznane');assert.equal(stan(u,'podpis-zgodnosc'),'nieznane');assert.equal(stan(u,'architektura'),'wykluczone')
  assert.equal(u.some(x=>x.kod==='instalacja'),false)
  assert.equal(stan(ocen({apk:czytajApk(paczka([...CZYSTA,'lib/x86/liba.so']))}),'architektura'),'nieznane')
})
test('telefon z Androidem 11 i paczka dla API 28: wymagania spełnione; API 26: nie',()=>{
  const apk={...czytajApk(paczka(CZYSTA)),minSdk:28}
  assert.equal(stan(ocen({apk,telefon:{sdk:30,abi:['arm64-v8a']}}),'android'),'wykluczone')
  assert.equal(stan(ocen({apk,telefon:{sdk:26,abi:['arm64-v8a']}}),'android'),'potwierdzone')
})
test('kod maszynowy tylko dla innej architektury jest przyczyną potwierdzoną',()=>{
  const apk=czytajApk(paczka([...CZYSTA,'lib/x86_64/liba.so']))
  assert.equal(stan(ocen({apk,telefon:{sdk:33,abi:['armeabi-v7a']}}),'architektura'),'potwierdzone')
  assert.equal(stan(ocen({apk,telefon:{sdk:33,abi:['x86_64','x86']}}),'architektura'),'wykluczone')
})
test('inny podpis wcześniejszej wersji w telefonie: potwierdzone; ten sam albo brak aplikacji: wykluczone',()=>{
  const apk=czytajApk(paczka(CZYSTA))
  assert.equal(stan(ocen({apk,zainstalowana:{odcisk:'a'.repeat(64)}}),'podpis-zgodnosc'),'potwierdzone')
  assert.equal(stan(ocen({apk,zainstalowana:{odcisk:ODCISK}}),'podpis-zgodnosc'),'wykluczone')
  assert.equal(stan(ocen({apk,zainstalowana:null}),'podpis-zgodnosc'),'wykluczone')
  assert.equal(stan(ocen({apk,zainstalowana:{}}),'podpis-zgodnosc'),'nieznane')
})
test('wynik próby: przerwana po czasie, odrzucona z kodem, udana',()=>{
  const apk=czytajApk(paczka(CZYSTA))
  const wisi=ocen({apk,proba:{przerwana:true,ms:180000,wyjscie:'Performing Streamed Install'}}).find(x=>x.kod==='instalacja')
  assert.equal(wisi.stan,'potwierdzone');assert.match(wisi.dalej,/pytanie/)
  const kod=ocen({apk,proba:{ms:3000,wyjscie:'adb: failed to install x.apk: Failure [INSTALL_FAILED_UPDATE_INCOMPATIBLE: Existing package signatures do not match]'}}).find(x=>x.kod==='instalacja')
  assert.match(kod.dowod,/INSTALL_FAILED_UPDATE_INCOMPATIBLE.*innym podpisem/)
  assert.equal(stan(ocen({apk,proba:{ms:4000,wyjscie:'Performing Streamed Install\nSuccess',widocznaPo:true}}),'instalacja'),'wykluczone')
  assert.match(ocen({apk,proba:{ms:1,wyjscie:'coś dziwnego'}}).find(x=>x.kod==='instalacja').dowod,/bez kodu/)
})
test('suma, miejsce i połączenie',()=>{
  const apk=czytajApk(paczka(CZYSTA))
  assert.equal(stan(ocen({apk:{...apk,oczekiwanaSuma:apk.sha256}}),'suma'),'wykluczone')
  assert.equal(stan(ocen({apk:{...apk,oczekiwanaSuma:'0'.repeat(64)}}),'suma'),'potwierdzone')
  assert.equal(stan(ocen({apk,telefon:{wolneMB:50}}),'miejsce'),'potwierdzone')
  assert.match(ocen({apk,telefon:{stanAdb:'unauthorized'}}).find(x=>x.kod==='polaczenie').dalej,/zgod/)
})
