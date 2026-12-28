import test from 'node:test'
import assert from 'node:assert/strict'
import {zgodnyDns,kodyDomowe,originDom,bezpieczneWejscie} from './dom.mjs'

test('DNS wyłącznie dla jednego adresu bieżącego Wi-Fi',()=>{
 const ip='192.168.1.55'
 assert.ok(zgodnyDns([{address:ip}],[ip]))
 for(const adres of ['127.0.0.1','169.254.5.1','8.8.8.8','172.32.0.1','::1'])assert.equal(zgodnyDns([{address:adres}],[adres]),false)
 for(const x of [[],[{address:'192.168.1.56'}],[{address:ip},{address:ip}]])assert.equal(zgodnyDns(x,[ip]),false)
})
test('profil próbny ani przekazane hasło nie kwalifikują bramy',()=>{
 for(const wejscie of [null,{}, {osobyProbne:[]},{dostawcy:[{publiczne:{bramaParowania:true}}],osobyProbne:[{haslo:'x'}]}])assert.equal(bezpieczneWejscie(wejscie),false)
})
test('brak kodów dla niewłaściwego wydania i gdy brama nie potwierdzi gotowości',()=>{
 const sha='a'.repeat(40)
 const ok={origin:originDom,sha,wersja:sha,gotowa:true,kontoBezHasla:true}
 for(const zmiana of [{origin:'https://example.org'},{sha:'b'.repeat(40)},{gotowa:false},{kontoBezHasla:false},{wersja:null}])assert.deepEqual(kodyDomowe({...ok,...zmiana},sha),[])
 const [f,k]=kodyDomowe(ok,sha)
 assert.deepEqual([f.id,k.id],['filip','kasia'])
 assert.notDeepEqual(f.pola,k.pola)
})