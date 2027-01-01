import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,cpSync,renameSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {swiat} from '../../../one/convergence/swiat-fit.mjs'
import {ids as all,coach,now} from '../rc39/team.mjs'
import {seed,plan,scope,data} from '../rc39/helpers.mjs'
const ids=all.slice(0,5)
test('500 kont bez Wiesława, stara kopia i kolejny restart',async t=>{
 const root=mkdtempSync(tmpdir()+'/xl-'),dir=root+'/live'
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 mkdirSync(dir)
 const x=await swiat(t,{teraz:now,zakresy:scope,srodowisko:{beta:'Zamknięta Beta',katalogProby:dir,wieslaw:false}})
 const {ok}=x.s
 seed(x.g)
 const batch=async f=>{
  const tr={}
  for(const [i,id] of ids.entries())await f(i,id,tr[coach(i)]??=await x.wejdz(coach(i),'trener'))
 }
 await batch((i,id,c)=>ok('zlecBieg',plan(id,6800),c))
 const reboot=async f=>{await x.s.stop();f();x.g=await x.s.start(x.zasiej)}
 await reboot(()=>cpSync(dir,root+'/old',{recursive:true}))
 console.log('base',ids.length)
 const expected=[]
 await batch(async(i,id,c)=>{
  const a=await x.wejdz(id)
  const p=await ok('tydzienPlanu',{cel:id,od:data},c),old=p.jednostki[0]
  assert.equal(old.metry,6800)
  const k=i%5
  if(k===1)await ok('decyzjaBiegu',{cel:id,id:old.id,wersja:old.wersja,decyzja:'odwołano'},c)
  else await ok('zlecBieg',{...plan(id,k===2?null:2300,old.wersja,old.id,['Interwały','','Dzień wolny','Spokojny bieg','Spokojny bieg'][k]),...(k===2?{minuty:null}:{})},c)
  if(k===4)await ok('ochronaZglos',{poziom:'112'},a)
  const p2=await ok('tydzienPlanu',{},a)
  expected.push(p2.jednostki.map(j=>[j.data,j.typ,j.metry,j.stan]))
  assert.ok(!expected[i].some(j=>j[2]===6800 && j[3]!=='odwołano'))
 })
 for(const phase of ['restore','restart']){
  await reboot(()=>{if(phase==='restore'){renameSync(dir,root+'/new');cpSync(root+'/old',dir,{recursive:true})}})
  const counts={phase,plans:0,protected:0,clear:0,chatOff:0}
  for(const [i,id] of ids.entries()){
   const a=await x.wejdz(id),p=await ok('tydzienPlanu',{},a),w=await ok('ochrona',{},a)
   assert.deepEqual(p.jednostki.map(j=>[j.data,j.typ,j.metry,j.stan]),expected[i])
   counts.plans++
   assert.equal(!!w.wstrzymane,i%5===4)
   assert.equal(!!p.wstrzymane,i%5===4)
   if(i%5===4){assert.match(w.wyjasnienie.nr,/^112-/);counts.protected++}else counts.clear++
   const status=await x.st('czeslawStart',{miejsce:'ogolne'},a)
   assert.ok([403,404].includes(status),String(status))
   counts.chatOff++
  }
  console.log(JSON.stringify(counts))
 }
})
