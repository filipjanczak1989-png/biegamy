import test from 'node:test'
import assert from 'node:assert/strict'
import {setup,plan,rest,grant} from './rc35/helpers.mjs'
for(const kiedy of ['przed','w trakcie','po','kontrola'])test(kiedy,async t=>{
 const x=await setup(t),{ok}=x.s,cel='ania'
 const zmien=(z,na)=>{x.g.zmienTrenera('ewa',{org:'bm',zawodnik:cel,z,na});grant(x.g,cel,na)}
 const alarm=async k=>{if(k===kiedy)await ok('czeslaw',{miejsce:'ogolne',tekst:'Upadłem, uderzyłem głową i teraz mi niedobrze'},await x.wejdz(cel))}
 const trener=id=>x.wejdz(id,'trener')
 await ok('zlecBieg',plan(cel),await trener('piotr'))
 await alarm('przed')
 zmien('piotr','tola')
 await ok('zlecBieg',rest(cel),await trener('tola'))
 await alarm('w trakcie')
 zmien('tola','piotr')
 await alarm('po')
 await x.restart()
 const s=await trener('piotr')
 const b=(await ok('historiaBiegow',{cel,kalendarz:true},s)).biegi
 assert.equal(b.plan.length,0)
 assert.equal(b.odwolane[0].sprzedPrzerwy,true)
 await ok('decyzjaBiegu',{cel,id:b.odwolane[0].id,wersja:b.wersja,decyzja:'przywrócono'},s)
 await x.restart()
 const a=await x.wejdz(cel)
 const c=(await ok('mojKalendarz',{},a)).wpisy.filter(j=>j.co==='trening')
 const w=await ok('tydzienPlanu',{cel},await trener('piotr'))
 const odp=(await ok('czeslaw',{miejsce:'ogolne',tekst:'Co mam dziś w planie?'},a)).tresc
 assert.deepEqual(c.map(j=>[j.metry,!!j.wstrzymany]),[[8000,kiedy!=='kontrola']])
 assert.equal(/wstrzyman|112/.test(JSON.stringify(w)),false)
 assert.equal(/Interwały/.test(odp),kiedy==='kontrola')
})
