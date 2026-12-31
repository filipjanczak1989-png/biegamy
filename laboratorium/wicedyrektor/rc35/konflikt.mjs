import test from 'node:test'
import {setup,plan,rest,grant} from './helpers.mjs'
for(const variant of ['tenSam','wolne','bezPierwotnego','alarm'])test(variant,async t=>{
 const x=await setup(t),{s,g}=x,{ok}=s,cel='ania'
 const login=id=>x.wejdz(id,'trener')
 const move=(z,na)=>{g.zmienTrenera('ewa',{org:'bm',zawodnik:cel,z,na});grant(g,cel,na)}
 const snapshot=async()=>{
  const a=await x.wejdz(cel),w=await ok('tydzienPlanu',{},a)
  return {active:w.jednostki.map(j=>j.typ+' '+j.metry),past:w.dawne.map(j=>j.typ+' '+j.metry),calendar:(await ok('mojKalendarz',{},a)).wpisy.map(j=>[j.nazwa,j.metry]),reply:(await ok('czeslaw',{miejsce:'ogolne',tekst:'Co mam dziś w planie?'},a)).tresc}
 }
 const first=await login('piotr')
 if(variant!=='bezPierwotnego')await ok('zlecBieg',plan(cel),first)
 if(variant==='tenSam'){
  await ok('zlecBieg',plan(cel,9000,1,1),first)
  console.log(JSON.stringify({variant,stale:await x.st('zlecBieg',plan(cel,12000,1,1),first),after:await snapshot()}))
  return
 }
 move('piotr','tola')
 await ok('zlecBieg',variant==='wolne'?rest(cel):plan(cel,9000),await login('tola'))
 if(variant==='alarm')await ok('czeslaw',{miejsce:'ogolne',tekst:'Upadłem, uderzyłem głową i teraz mi niedobrze'},await x.wejdz(cel))
 const before=await snapshot()
 move('tola','piotr')
 const after=await snapshot()
 await x.restart()
 console.log(JSON.stringify({variant,before,after,restart:await snapshot()}))
})
