import test from 'node:test'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const {srodowisko}=await import(pathToFileURL(process.cwd()+'/one/convergence/srodowisko.mjs'))

test('B14 • świeże studio bez przykładowego grafiku i nienadanych wejść',async t=>{
  const s=srodowisko(t,{docelowy:true}),org='studioqa',rola='zawodnik'
  await s.start()
  const z=await s.zarejestruj('aga','QA Aga'),a=await s.zarejestruj('ola','QA Ola')
  await s.toz(z,{typ:'zaloz',id:org,nazwa:'QA Studio',rodzaj:'studio',klucz:'org'})
  await s.cmd(z,org,'wlasciciel',{typ:'zapros',konto:'ola',rola,klucz:'zap'})
  await s.toz(a,{typ:'odpowiedz',org,rola,tak:true,klucz:'tak'})
  const x=(await s.toz(z,{typ:'wejdz',org,rola:'wlasciciel'})).sesja
  const {zajecia,klienci}=await s.ok('studio',{},x)
  assert.deepEqual(klienci.map(k=>k.id),['ola'])
  assert.deepEqual({zajecia:zajecia.length,wejscia:klienci[0].wejscia},{zajecia:0,wejscia:0})
})
