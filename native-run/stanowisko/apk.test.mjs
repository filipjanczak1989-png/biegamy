import test from 'node:test'
import assert from 'node:assert/strict'
import {kontrola} from './apk.mjs'
const sha='a'.repeat(40),cert='b'.repeat(64),suma='c'.repeat(64)
const m={sha,sha256:suma,kod:1,wersja:'0.1-test',pakiet:'test.nr06',kontrakt:'native-run-v1',etap:'A'}
const podpis='Verified using v2 scheme (APK Signature Scheme v2): true\nNumber of signers: 1\nSigner #1 certificate SHA-256 digest: '+cert
const info="package: name='test.nr06' versionCode='1' versionName='0.1-test'"
const p=n=>'    E: uses-permission (line=1)\n      A: android:name(0x01010003)="android.permission.'+n+'"\n'
const xml=['ACCESS_FINE_LOCATION','ACCESS_COARSE_LOCATION','FOREGROUND_SERVICE','FOREGROUND_SERVICE_LOCATION','WAKE_LOCK','POST_NOTIFICATIONS','INTERNET','ACCESS_NETWORK_STATE'].map(p).join('')+
`    E: application
      A: android:allowBackup(0x01010280)=(type 0x12)0x0
      E: service
        A: android:exported(0x01010010)=(type 0x12)0x0
        A: android:foregroundServiceType(0x01010599)=(type 0x11)0x8
`
const dane=[m,sha,cert,suma,podpis,info,xml]
test('zgodność statyczna nie dopuszcza do instalacji',()=>{
  assert.match(kontrola(...dane).instalacja,/ZGODY/)
  assert.equal(kontrola(...dane.slice(0,6),xml.replaceAll('\n','\r\n')).sha,sha)
})
for(const [n,[kod,i,v]] of [
  ['SHA',1,'a'.repeat(8)],['SHA',1,'f'.repeat(40)],['SUMA',3,cert],['PODPISUJACY',2,suma],
  ['PODPISUJACY',4,podpis.replace('signers: 1','signers: 2')],['PODPIS',4,podpis.replace('true','false')],
  ['PAKIET',0,{...m,pakiet:'run.biegamy.one.lab'}],['IDENTYFIKACJA',5,info.replace("'1'","'11'")],
  ['PAKIET',0,{...m,pakiet:'run.biegamy.app'}],['KONTRAKT',0,{...m,etap:'B'}],['BACKUP',6,xml.replace('0x0\n','0xffffffff\n')],
  ['USLUGA',6,xml.replace('0x8','0x4')],['USLUGA',6,xml.replace('exported','x')],
  ['UPRAWNIENIA',6,xml.replace('FINE','BACKGROUND')],['UPRAWNIENIA',6,p('RECORD_AUDIO')+xml],
  ['UPRAWNIENIA',6,p('RECORD_AUDIO').replace('permission (','permission-sdk-23 (')+xml]
].entries())test('odrzuć '+kod+' '+n,()=>{
  const wejscie=[...dane];wejscie[i]=v
  assert.throws(()=>kontrola(...wejscie),new RegExp(kod))
})
