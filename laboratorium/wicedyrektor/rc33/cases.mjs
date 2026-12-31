import test from 'node:test'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {setup,plan,rest,own,pain,grant,org} from './helpers.mjs'
const cel='ania', tr='piotr', sub='tola', results={}
test('Kolizje, przekazanie i cofnięcie zgody',async t=>{
 for(const mode of ['restFirst','runFirst','coachOnly','athleteOnly','sameRun','repeat','painFirst','painAfter']){
  await t.test(mode,async u=>{
   const x=await setup(u),{s}=x
   const a=await x.wejdz(cel),p=await x.wejdz(tr,'trener')
   const assign=(q=rest(cel))=>s.post('zlecBieg',q,p)
   const mine=(q=own)=>s.post('wlasnyTrening',q,a)
   const hard=()=>assign(plan(cel))
   const alert=()=>s.post('zapiszBol',pain(1),a)
   let r
   switch(mode){
    case 'restFirst':r=[await assign(),await mine()];break
    case 'runFirst':r=[await mine(),await assign()];break
    case 'coachOnly':r=[await assign(),await assign(plan(cel,8000,1))];break
    case 'athleteOnly':{const {cel:_,...q}=rest(cel);r=[await mine(q),await mine({...own,wersja:1})];break}
    case 'sameRun':r=[await assign({...own,cel}),await mine()];break
    case 'repeat':r=[await hard(),await hard()];break
    case 'painFirst':r=[await alert(),await hard()];break
    case 'painAfter':r=[await hard(),await alert()];break
   }
   const week=async session=>(await s.ok('tydzienPlanu',{},session)).jednostki.map(j=>[j.typ,j.metry,j.stan,j.autor])
   const before=await week(a)
   const trainerWeek=await s.post('tydzienPlanu',{cel},p)
   const cal=await s.ok('mojKalendarz',{},a)
   const state={status:r.map(o=>o.s),last:r.at(-1).j,week:before,coach:trainerWeek.j.jednostki?.map(j=>j.typ)??trainerWeek.s,conflicts:cal.kolizje,calendar:cal.wpisy.map(w=>[w.co,w.stan])}
   await x.restart()
   assert.deepEqual(await week(await x.wejdz(cel)),before)
   results[mode]=state
   console.log(mode,state.status,state.coach,state.conflicts.length)
  })
 }
 await t.test('Zastępstwo i powrót',async u=>{
  const x=await setup(u),{g,s}=x
  const login=who=>x.wejdz(who,'trener')
  const p=await login(tr),b=await login(sub)
  assert.throws(()=>g.polaczZTrenerem('ewa',{org,zawodnik:cel,trener:sub}),{kod:409})
  const request=(m,session)=>x.st('zlecBieg',plan(cel,m),session)
  const r={other:await request(9000,b),first:await request(8000,p)}
  const change=(z,na)=>g.zmienTrenera('ewa',{org,zawodnik:cel,z,na})
  change(tr,sub)
  r.stale=await request(7000,p)
  r.noConsent=await request(9000,await login(sub))
  grant(g,cel,sub)
  const b2=await login(sub)
  r.sub=await request(9000,b2)
  change(sub,tr)
  r.staleSub=await request(6000,b2)
  r.returnNoConsent=await request(6000,await login(tr))
  grant(g,cel,tr)
  const back=await login(tr)
  const wk=async()=>{
   const w=await s.ok('tydzienPlanu',{},await x.wejdz(cel))
   return {active:w.jednostki.map(j=>j.metry),past:w.dawne.map(j=>j.metry)}
  }
  r.back=await wk()
  const draft=plan(cel,6000,1,1)
  g.cofnijZgody(cel,{org,odbiorca:tr,zakresy:['plan']})
  r.revoked=await x.st('zlecBieg',draft,back)
  r.relogin=await x.st('zlecBieg',draft,await login(tr))
  await x.restart()
  r.end=await wk()
  results.transfer=r
  console.log(r)
 })
 writeFileSync('cases.json',JSON.stringify(results,null,2))
})
