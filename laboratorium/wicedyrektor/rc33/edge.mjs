import test from 'node:test'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {setup,plan,own,org} from './helpers.mjs'
import {now} from './team.mjs'
const cel='ania', tr='piotr'
test('Jedna aktywność i dwie jednostki po 5 km',async t=>{
 const x=await setup(t),{s}=x
 const a=await x.wejdz(cel),p=await x.wejdz(tr,'trener')
 await s.ok('zlecBieg',{...own,cel},p)
 await s.ok('wlasnyTrening',own,a)
 await s.ok('zapiszReczny',{utc:now-3600000,metry:5000,czas:1600,wersja:0,potwierdzam:true},a)
 const [w]=(await s.ok('treningi',{},a)).wpisy
 const list=async session=>(await s.ok('tydzienPlanu',{},session)).jednostki
 const states=async session=>(await list(session)).map(j=>j.stan)
 console.log('auto',await states(a))
 const send=j=>x.st('wykonanieTreningu',{id:j.id,wersja:j.wersja,nr:j.decyzja,stan:'wykonany',dostawca:w.dostawca,wpis:w.id},a)
 for(let i=0;i<2;i++)console.log('match',i,await send((await list(a))[i]),await states(a))
 await x.restart()
 const final=await states(await x.wejdz(cel))
 console.log('restart',final)
 assert.ok(final.filter(v=>v==='wykonany').length<=1)
})
test('Po utracie odpowiedzi ponowienie zapisu przez trenera',async t=>{
 const x=await setup(t),{s}=x
 const p=await x.wejdz(tr,'trener')
 const q=plan(cel)
 let status
 const proxy=createServer(async(req,res)=>{
  status=await x.st('zlecBieg',q,p)
  res.destroy()
 })
 await new Promise(resolve=>proxy.listen(0,'127.0.0.1',resolve))
 t.after(()=>proxy.close())
 await assert.rejects(fetch('http://127.0.0.1:'+proxy.address().port,{method:'POST'}))
 assert.equal(status,200)
 await x.restart()
 const replay=await s.ok('zlecBieg',q,await x.wejdz(tr,'trener'))
 assert.equal(replay.ponowienie,true)
 assert.deepEqual((await s.ok('tydzienPlanu',{},await x.wejdz(cel))).jednostki.map(j=>j.metry),[8000])
})
test('Zgoda cofnięta po pobraniu rewizji, przed publikacją',async t=>{
 const x=await setup(t),{s,g}=x
 const p=await x.wejdz(tr,'trener')
 const {rewizja}=await s.ok('kontekst',{},p)
 g.cofnijZgody(cel,{org,odbiorca:tr,zakresy:['plan']})
 const result=await s.surowe('zlecBieg',plan(cel),p,rewizja)
 assert.equal(result.s,401)
 await x.restart()
 assert.deepEqual((await s.ok('tydzienPlanu',{},await x.wejdz(cel))).jednostki,[])
})
