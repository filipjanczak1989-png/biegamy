import test from 'node:test'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const [base,dir,phase]=process.argv.slice(2)
const one=resolve(base,'one')
const {swiat}=await import(one+'/convergence/swiat-fit.mjs')
const {SYSTEM}=await import(one+'/genesis/genesis.mjs')
const org='bm',scope=['plan','treningi','odczucia','bol'],coach=i=>'coach'+Math.floor(i/50)
const roster=Array.from({length:500},(_,i)=>'runner'+i)
const now=Date.UTC(2026,6,6,16)
test(phase,async t=>{
 const x=await swiat(t,{teraz:now,zakresy:scope,srodowisko:{beta:'Zamknięta Beta',katalogProby:dir}})
 const {s,g}=x
 const join=(id,tr)=>{g.polaczZTrenerem('ewa',{org,zawodnik:id,trener:tr});g.udzielZgody(id,{org,odbiorca:tr,zakresy:scope,tekst:'proba-zgody'})}
 const enter=async z=>(await s.toz(z,{typ:'wejdz',org,rola:'zawodnik'})).sesja
 if(phase==='seed'){
  for(let i=0;i<10;i++){
   const konto='coach'+i
   g.utworzKonto(SYSTEM,{id:konto,nazwa:konto})
   g.nadajRole('ewa',{org,konto,rola:'trener'})
  }
  for(const [i,konto] of roster.entries()){
   const z=await s.zarejestruj(konto,'Test '+i)
   g.nadajRole('ewa',{org,konto,rola:'zawodnik'})
   join(konto,coach(i))
   const a=await enter(z)
   await s.ok('zapiszReczny',{utc:now-86400000,metry:5000+i,czas:1600+i,wersja:0,potwierdzam:true},a)
   if(i%10===0)await s.ok('zapiszBol',{id:(i+555).toString(16).padStart(32,'0'),wersja:0,dzien:'2026-07-05',miejsce:'Kolano',strona:'lewa',nasilenie:'Silny',wplyw:'Trenuję mniej',opis:'RC30-'+i,stan:'trwa',koniec:null,dlaTrenera:true},a)
   const trainer=await x.wejdz(coach(i),"trener")
   await s.ok('zlecBieg',{cel:konto,id:null,typ:'Spokojny bieg',metry:6200+i,data:'2026-07-14',wersja:0},trainer)
   if(i%100===99)console.log('seed',i+1)
  }
 }
 if(phase==='phones'){
  const {spawn}=await import('node:child_process')
  const {once}=await import('node:events')
  const p=spawn('python',['phones.py'],{stdio:['pipe','inherit','inherit']})
  const done=once(p,'exit')
  p.stdin.end(JSON.stringify([s.adres(),Array.from({length:550},(_,i)=>s.dowod('sub-runner'+(i%500)))]))
  assert.equal((await done)[0],0)
 }
 if(phase==='change'){
  const login=i=>s.zetonDla('sub-runner'+i)
  const old=[],fresh=[]
  for(let i=0;i<50;i++){
   const z=await login(i)
   const a=await enter(z)
   const z2=await login(i)
   const b=await enter(z2)
   assert.notDeepEqual(a,b)
   await s.toz(z,{typ:'wyloguj'})
   assert.equal((await s.post('treningi',{},a)).s,401)
   assert.equal((await s.ok('treningi',{},b)).wpisy[0].metry,5000+i)
   old.push(b)
  }
  x.czas(now+61*60000)
  for(const a of old)assert.equal((await s.post('treningi',{},a)).s,401)
  const prev=await x.wejdz('coach0','trener')
  for(let i=0;i<50;i++)assert.equal((await s.ok('treningi',{cel:roster[i]},prev)).wpisy[0].metry,5000+i)
  g.odbierzRole('ewa',{org,konto:'coach0',rola:'trener',powod:'zmiana'})
  for(let i=0;i<50;i++){
   assert.equal((await s.post('treningi',{cel:roster[i]},prev)).s,401)
   join(roster[i],'coach1')
  }
  const next=await x.wejdz('coach1','trener')
  for(let i=0;i<50;i++){
   const a=await enter(await login(i))
   const cel=roster[i]
   assert.equal((await s.ok('treningi',{},a)).wpisy[0].metry,5000+i)
   const plan=(await s.ok('tydzienPlanu',{od:'2026-07-13'},a)).jednostki
   const before=(await s.ok('treningi',{cel},next)).wpisy
   await s.ok('zapiszReczny',{utc:now,metry:8000+i,czas:2200+i,wersja:1,potwierdzam:true},a)
   const after=(await s.ok('treningi',{cel},next)).wpisy
   assert.deepEqual(after.map(w=>w.metry),[8000+i])
   fresh.push({i,oldPlan:plan.map(w=>w.metry),previousVisible:before.length,newVisible:after.length})
  }
  console.log('logout, expiry, fresh login, former coach, next coach',fresh.length,'plans',fresh.filter(r=>r.oldPlan.length).length)
  writeFileSync('transfer.json',JSON.stringify(fresh,null,2))
 }
 if(['rollback','return'].includes(phase)){
  let runs=0,plans=0,pains=0
  for(const [i,id] of roster.entries()){
   const z=await s.zetonDla('sub-'+id)
   const a=await enter(z)
   const list=(await s.ok('treningi',{},a)).wpisy
   const expected=[[5000+i,1600+i]]
   if(i<50)expected.push([8000+i,2200+i])
   assert.deepEqual(list.map(w=>[w.metry,w.czas]).sort(),expected)
   runs+=list.length
   const p=(await s.ok('tydzienPlanu',{od:'2026-07-13'},a)).jednostki
   if(i>=50||p.length)assert.deepEqual(p.map(w=>w.metry),[6200+i])
   plans+=p.length
   const b=(await s.ok('bol',{},a)).zgloszenia
   assert.deepEqual(b.map(w=>w.opis),i%10===0?['RC30-'+i]:[])
   pains+=b.length
   await s.toz(z,{typ:'wyloguj'})
  }
  console.log({runs,plans,pains})
 }
 if(phase==='archive'){
  const tr=await x.wejdz('coach1','trener')
  const rows=[]
  for(let i=0;i<50;i++){
   const cel=roster[i],a=await enter(await s.zetonDla('sub-'+cel))
   const h=await s.ok('historiaSerii',{},a)
   const visible=(await s.ok('historiaBiegow',{cel,kalendarz:true},tr)).biegi.plan
   rows.push([i,h.biegi?.plan?.find(w=>w.metry===6200+i)?.metry??0,visible.length])
  }
  writeFileSync('archive.csv',['id,metres,successorPlans',...rows.map(r=>r.join(','))].join('\n')+'\n')
  console.log('archive',rows.filter(r=>r[1]).length,'successor',rows.filter(r=>r[2]).length)
 }
 assert.equal(s.nieprzewidziane.length,0)
})
