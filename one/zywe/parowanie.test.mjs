import test from 'node:test'
import assert from 'node:assert/strict'
import {parowanie} from './parowanie.mjs'
test('jednorazowy kod, upływ, inny profil i ponowne parowanie',()=>{
 let t=0
 const p=parowanie(()=>t)
 assert.throws(()=>p.zapros('admin'))
 const a=p.zapros('filip')
 assert.throws(()=>p.potwierdz(a,'kasia'))
 assert.throws(()=>p.potwierdz(a,'filip'))
 const b=p.zapros('kasia')
 t+=120000
 assert.throws(()=>p.potwierdz(b,'kasia'))
 const c=p.zapros('kasia'),s=p.potwierdz(c,'kasia')
 assert.throws(()=>p.potwierdz(c,'kasia'))
 const nowy=p.potwierdz(p.zapros('kasia'),'kasia')
 assert.throws(()=>p.wniosek(s,()=>{}))
 t+=3600000
 assert.throws(()=>p.wniosek(nowy,()=>{}))
})
test('przeplatane żądania, odwołanie w trakcie, domyślna odmowa',async()=>{
 const p=parowanie(),konta=['filip','kasia','admin'].map(konto=>({konto}))
 const [a,b]=konta.slice(0,2).map(({konto})=>p.potwierdz(p.zapros(konto),konto))
 assert.deepEqual(p.osoby(konta),[])
 await Promise.all([a,b].map((s,i)=>p.wniosek(s,async()=>{
  await Promise.resolve()
  assert.deepEqual(p.osoby(konta),[konta[i]])
  assert.equal(p.doOne(),s)
  p.wyloguj(konta[i].konto)
  assert.throws(()=>p.doOne())
  assert.deepEqual(p.osoby(konta),[])
 })))
})