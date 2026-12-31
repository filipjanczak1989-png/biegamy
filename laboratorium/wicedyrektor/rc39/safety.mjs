import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,cpSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {swiat} from '../../../one/convergence/swiat-fit.mjs'
test('5 restores, helper off',async t=>{
 const root=mkdtempSync(tmpdir()+'/rc39safe-'),dir=root+'/live',old=root+'/old'
 mkdirSync(dir)
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 const time=Date.parse('2026-10-24T11:00:00Z')
 const x=await swiat(t,{teraz:time,srodowisko:{beta:'Zamknięta Beta',wieslaw:false,katalogProby:dir}})
 const {ok}=x.s
 const alert=async id=>ok('ochronaZglos',{poziom:'112'},await x.wejdz(id))
 const e=await alert('ela')
 await x.s.stop()
 cpSync(dir,old,{recursive:true})
 x.g=await x.s.start(x.zasiej)
 x.czas(time+10000)
 await alert('ania')
 await ok('ochronaWyjasnij',{nr:e.wyjasnienie.nr,powod:e.wyjasnienie.opcje[0].powod,potwierdzam:true},await x.wejdz('ela'))
 for(const d of [1,10,20,29,30]){
  await x.s.stop()
  rmSync(dir,{recursive:true})
  cpSync(old,dir,{recursive:true})
  x.czas(time+10000+d*86400000)
  x.g=await x.s.start(x.zasiej)
  const status=async id=>(await ok('ochrona',{},await x.wejdz(id))).wstrzymane
  const active=await status('ania'),closed=await status('ela')
  console.log(JSON.stringify({d,active,closed}))
  assert.equal(closed,false)
  if(d<30)assert.equal(active,true)
 }
})
