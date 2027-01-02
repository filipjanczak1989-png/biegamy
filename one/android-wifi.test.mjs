import test from 'node:test'
import assert from 'node:assert/strict'
import {adres,paruj,usluga,znajdz} from './android/diagnoza-wifi.mjs'

const cel='192.168.3.8:32100',ip='192.168.3.8',guid='adb-test-abc'
const rekord='adb-test-abc _adb-tls-connect._tcp 192.168.3.8:37000'
const lista='inna device transport_id:1\nadb-test-abc._adb-tls-connect._tcp device transport_id:55'
const nic=async()=>{}
test('Wi-Fi • dokładny adres i port, brak poleceń powłoki i publicznych hostów',()=>{
  assert.deepEqual(adres(cel),{ip,port:'32100'})
  for(const s of ['127.0.0.1:32100','192.168.1.1:0','8.8.8.8:123','10.2.2.1:65536','abc',cel+' & echo',cel+':1']){
    assert.throws(()=>adres(s))
  }
})
test('Wi-Fi • jednorazowy kod przez stdin, bez powłoki i bez szczegółów w błędach',()=>{
  assert.equal(paruj(cel,'012345',(_,args,op)=>{
    assert.deepEqual(args,['pair',cel])
    assert.equal(op.input,'012345\n')
    assert.ok(!op.shell)
    return {status:0,stdout:'Enter pairing code: Successfully paired to '+cel+' [guid='+guid+']'}
  }),guid)
  assert.throws(()=>paruj(cel,'012345',()=>({status:1,stdout:'012345'})),e=>!e.message.includes('012345'))
  assert.throws(()=>paruj(cel,'123',()=>assert.fail()),/sześć/)
  assert.throws(()=>paruj(cel,'123456',()=>({status:0,stdout:'Successfully paired to '+cel+' [guid=]'})),/identyfikatora/)
})
test('Wi-Fi • autołączenie wskazuje tylko sparowany transport TLS',async()=>{
  assert.equal(await znajdz(cel,guid,(...a)=>{assert.deepEqual(a,['devices','-l']);return lista},assert.fail,nic),'55')
  assert.equal(usluga(rekord,ip,guid),'37000')
  for(const z of [rekord.replace('connect','pairing'),rekord.replace(ip,'192.168.3.80'),rekord.replace('abc','abc1'),rekord.replace('37000','70000')]){
    assert.equal(usluga(z,ip,guid),null)
  }
})
test('Wi-Fi • mDNS i ręczny port weryfikują tożsamość bez zgadywania portu',async()=>{
  for(const mdns of [true,false]){
    let podlacz=false,pytania=0
    const odczyt=(...a)=>{
      if(a[0]==='devices')return podlacz?ip+':37000 device transport_id:27':'inna device transport_id:1'
      if(a[0]==='mdns')return mdns?rekord:''
      if(a[0]==='connect'){
        assert.deepEqual(a,['connect',ip+':37000'])
        podlacz=true
        return ''
      }
      assert.deepEqual(a,['-t','27','shell','getprop','persist.adb.wifi.guid'])
      return guid
    }
    assert.equal(await znajdz(cel,guid,odczyt,async()=>{pytania++;return '37000'},nic),'27')
    assert.equal(pytania,mdns?0:1)
    await assert.rejects(znajdz(cel,guid,(...a)=>a[0]==='-t'?'inna':odczyt(...a),async()=>'37000',nic),/tożsamości/)
  }
  await assert.rejects(znajdz(cel,guid,()=>'',async()=>'32100',nic),/port/)
})
