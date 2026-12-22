import test from 'node:test'
import assert from 'node:assert/strict'
import {diagnoza,filtr,transport,wersja} from './android/diagnoza-usb.mjs'
const lista='List of devices attached\nTAJNY device product:test transport_id:5'
test('USB • wymagana autoryzacja i jednoznaczny transport',()=>{
  assert.equal(transport('device','TAJNY',lista),'5')
  assert.equal(transport('unauthorized','TAJNY',lista),null)
  assert.equal(transport('device','TAJNY',lista+'\nTAJNY device transport_id:6'),null)
  assert.equal(transport('device','INNY',lista),null)
  assert.equal(transport('device','TAJNY',lista.replace('device product','offline product')),null)
})
test('USB • brak telefonu i inne urządzenie nie uruchamiają logcat',async()=>{
  for(const brak of [true,false]){
    let log=false
    const odczyt=(...a)=>{
      if(a.includes('logcat'))log=true
      return brak?null:({'-d get-state':'device','-d get-serialno':'TAJNY','devices -l':lista}[a.join(' ')]??'inne')
    }
    await assert.rejects(diagnoza(()=>{},odczyt,()=>{log=true},async()=>{}),brak?/Brak jednego/:/Samsung/)
    assert.equal(log,false)
  }
})
test('USB • tylko odczyt, osobny stan pakietu po próbie, bez prywatnych danych',async()=>{
  const raport=[]
  let nr=10
  const mapa={'-t 5 logcat -b main -b system -v threadtime -d -s Finsky':'12-22 01:42:00.010  17  19 I Finsky : VerifyApps: Install-time verification requested for package run.biegamy.one.lab, PackageManager id = 163\n12-22 01:42:20.474  17  21 I Finsky : VerifyApps: Returning package verification result id=163, result=REJECT','-d get-state':'device','-d get-serialno':'TAJNY','devices -l':lista,
    '-t 5 shell getprop ro.product.manufacturer':'samsung','-t 5 shell getprop ro.build.version.sdk':'33',
    '-t 5 shell df -k /data':'/data 1234 100 1024 10% /data',
    '-t 5 logcat -b main -b system -v threadtime -d -t 2000':'TAJNY run.biegamy.one.lab INSTALL_FAILED_ABORTED',
    '-t 5 get-state':'device'}
  const odczyt=(...a)=>{
    const polecenie=a.join(' ')
    if(polecenie==='-t 5 shell dumpsys package run.biegamy.one.lab')return 'TAJNY versionCode='+nr++
    assert.ok(Object.hasOwn(mapa,polecenie),polecenie)
    return mapa[polecenie]
  }
  await diagnoza(s=>raport.push(s),odczyt,async(id,pisz)=>{
    assert.equal(id,'5')
    const przyjmij=filtr(pisz)
    for(let i=0;i<5;i++)przyjmij('TAJNY INSTALL_FAILED_TIMEOUT')
    return true
  })
  assert.doesNotMatch(raport.join(' '),/TAJNY/)
  assert.match(raport.join(' '),/kod 10.*ONE - INSTALL_FAILED_ABORTED.*kod 11/)
  assert.ok(raport.some(x=>x.includes('VerifyApps 163 · wynik REJECT')))
  assert.equal(raport.filter(x=>x.includes('INSTALL_FAILED_TIMEOUT')).length,1)
  assert.doesNotMatch(wersja('dane prywatne'),/prywatne/)
})
