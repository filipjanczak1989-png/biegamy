import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {syncBuiltinESMExports} from 'node:module'
import {randomUUID} from 'node:crypto'
import {join} from 'node:path'
import {domowy,miejsce,treningi,wpis} from '../../../one/prywatne/swiat-domu.mjs'
import {pelnaKopia,przywrocDom,sprawdzKopieDomu} from '../../../one/prywatne/kopie-domu.mjs'
test('brak miejsca na drugą kopię i uszkodzenie pierwszej',async t=>{
 const s=await domowy(t),pen=miejsce(t),o=await s.osoba().zaloz('Ala',randomUUID())
 await wpis(o,s.zegar()-3600000,7134,2500)
 const obraz=s.s.kopia('przycisk').nazwa
 const k=pelnaKopia(s.dom,pen,{obraz})
 const real=fs.statfsSync
 try{
  fs.statfsSync=p=>p===pen?{bavail:0,bsize:4096}:real(p);syncBuiltinESMExports()
  assert.throws(()=>pelnaKopia(s.dom,pen,{obraz}),e=>e.powod==='miejsce')
 }finally{fs.statfsSync=real;syncBuiltinESMExports()}
 assert.equal(sprawdzKopieDomu(k.katalog).osob,1)
 await s.stop()
 fs.appendFileSync(join(k.katalog,'konta.json'),' ')
 assert.throws(()=>przywrocDom(s.dom,k.katalog),e=>e.powod==='kopia')
 await s.wstan();s.minelo(61000);await o.wejdz()
 assert.deepEqual((await treningi(o)).map(x=>x.metry),[7134])
})
