import test from 'node:test'
import {resolve} from 'node:path'
const {swiat,utc}=await import(resolve('one/convergence/swiat-fit.mjs'))
const {zlecenie}=await import(resolve('one/convergence/fit-probny.mjs'))
test('reconciliation',async t=>{
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),s=x.s
 const a=await x.wejdz('ania'),b=await x.wejdz('ela'),tr=await x.wejdz('piotr','trener')
 const get=(who=a)=>s.ok('treningi',{},who)
 const initial=await get()
 const q={utc:utc('2026-12-22T07:00:00Z'),metry:5723,czas:1500,rodzaj:'Tempo',wersja:0,potwierdzam:true}
 await s.ok('zlecBieg',zlecenie('ania','2026-12-24'),tr)
 const plan=(await s.ok('tydzienPlanu',{},a)).jednostki
 const ack=await s.ok('zapiszReczny',q,a)
 const first=(await get()).wpisy[0]
 if(first)await s.ok('ocenaTreningu',{dostawca:first.dostawca,id:first.id,feel:'great',comment:'Zielony most',wersja:0,dlaTrenera:true},a)
 const after=await get(),other=await get(b)
 const checks={initial:initial.wpisy.length===0,once:after.wpisy.length===1,kind:first?.rodzaj==='Tempo',meters:after.tydzien.grupy.bieg.metry===5723,note:JSON.stringify(after.wpisy).includes('Zielony most'),isolation:other.wpisy.length===0,plan:plan.length===1&&JSON.stringify(plan).includes('2026-12-24'),id:!!ack.id&&first?.id===ack.id}
 console.log(JSON.stringify({checks,ack,plan,after,other}))
})
