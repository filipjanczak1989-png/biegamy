import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,mkdirSync,cpSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {swiat} from '../../../one/convergence/swiat-fit.mjs'
import {zlecenie,plik,okrazenia,zatwierdzenie} from '../../../one/convergence/fit-probny.mjs'
import {seed,grant,org,scope,plan} from './helpers.mjs'
import {ids,coach,trainers} from './team.mjs'
const people=ids.slice(0,process.env.SMALL?5:500)
const day=86400000,start=Date.parse('2026-10-25T00:10:00Z'),date='2026-11-20'
const distance=(i,k)=>5000+i+1000*k
test('RC39',async t=>{
 const root=mkdtempSync(tmpdir()+'/rc39-'),dir=root+'/live'
 mkdirSync(dir)
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 const x=await swiat(t,{teraz:start-2*day,zakresy:scope,srodowisko:{beta:'Zamknięta Beta',katalogProby:dir}})
 const {ok,post}=x.s
 if(people.length>2)seed(x.g)
 const fit=[],expected=[],records=[],issues={}
 const count=(key,val)=>issues[key]=(issues[key]||0)+Number(!val)
 const batch=async(fn)=>{
  const sessions={}
  for(const [i,cel] of people.entries()){
   const old=coach(i),next=trainers[(Math.floor(i/50)+1)%10]
   const tr=async id=>sessions[id]??=await x.wejdz(id,'trener')
   await fn(i,cel,await x.wejdz(cel),await tr(old),next,tr)
  }
 }
 const snapshot=async(index,restore=false)=>{
  await x.s.stop()
  const path=root+'/snap'+index
  if(restore){rmSync(dir,{recursive:true});cpSync(path,dir,{recursive:true})}
  else cpSync(dir,path,{recursive:true})
  x.g=await x.s.start(x.zasiej)
 }
 const add=async(i,a,k)=>ok('zapiszReczny',{utc:start+(k?20:7)*day,metry:distance(i,k),czas:1800,wersja:1+k,potwierdzam:true},a)
 const medals=z=>z.historia.map(h=>h.id).sort()
 const check=async(i,a,out)=>{
  const z=await ok('treningi',{},a),s=await x.sport(a)
  const target=[[start,12000],[start+7*day,distance(i,0)],[start+20*day,distance(i,1)]]
  const actual=z.wpisy.map(w=>[w.utc,w.metry]).sort()
  out.runs+=actual.length
  out.metres+=actual.reduce((v,w)=>v+w[1],0)
  count('journal',JSON.stringify(actual)===JSON.stringify(target))
  count('sport',JSON.stringify(s.biegi.map(b=>b.metry).sort())===JSON.stringify(target.map(w=>w[1]).sort()))
  const m=medals(s)
  count('badge',m.includes('pierwsze_10km')&&new Set(m).size===m.length)
  expected[i]??=m
  count('badgeDrift',JSON.stringify(m)===JSON.stringify(expected[i]))
  out.badges+=m.length
 }
 await batch(async(i,cel,a,tr)=>{await ok('zlecBieg',zlecenie(cel,'2026-10-25'),tr)})
 x.czas(start+day)
 await batch(async(i,cel,a)=>{
  await ok('importFit',plik(okrazenia(start)),a)
  fit[i]=(await ok('rejestrFit',{},a)).wpisy[0]
  await x.s.her(a,zatwierdzenie(fit[i],'rc39'))
  await x.sport(a)
 })
 console.log('FIT',fit.length)
 for(let k=0;k<2;k++){
  await snapshot(k)
  x.czas(start+(k?21:8)*day)
  await batch(async(i,cel,a)=>{await add(i,a,k)})
  console.log('manual',k)
 }
 await snapshot(2)
 x.czas(start+22*day)
 const baseline={round:0,runs:0,metres:0,badges:0}
 await batch(async(i,cel,a,tr,next)=>{
  if(i%5===0)x.g.cofnijZgody(cel,{org,odbiorca:coach(i),zakresy:scope})
  else if(i%5===1){
   x.g.zmienTrenera('ewa',{org,zawodnik:cel,z:coach(i),na:next})
   grant(x.g,cel,next)
  }else await ok('zlecBieg',{...plan(cel,2300+i,1),data:date},await x.wejdz(coach(i),'trener'))
  await check(i,await x.wejdz(cel),baseline)
 })
 console.log(JSON.stringify({...baseline,issues}))
 for(const [r,index] of [2,1,0,1,0].entries()){
  x.czas(start+(23+r)*day)
  await snapshot(index,true)
  const out={round:r+1,index,before:0,refilled:0,fitHTTP:{},fitRepeat:0,confirmed:0,runs:0,metres:0,badges:0,oldDenied:0,newAllowed:0,plans:0}
  await batch(async(i,cel,a,tr,next,login)=>{
   const before=await ok('treningi',{},a)
   out.before+=before.ile
   count('snapshot',before.ile===1+index)
   const rep=await post('importFit',plik(okrazenia(start)),a)
   out.fitHTTP[rep.s]=(out.fitHTTP[rep.s]||0)+1
   out.fitRepeat+=Number(rep.j?.powtorzenie===true)
   const reply=await post('heritage',zatwierdzenie(fit[i],r%2?'rc39':'retry'+r),a)
   out.confirmed+=Number(reply.j?.stan==='zatwierdzona')
   for(let k=index;k<2;k++){await add(i,a,k);out.refilled++}
   await check(i,a,out)
   const q={cel,od:date}
   let status=await x.st('tydzienPlanu',q,tr)
   if(status===401)status=await x.st("tydzienPlanu",q,await x.wejdz(coach(i),"trener"))
   if(i%5<2){
    out.oldDenied+=Number(status===403)
    if(i%5===1)out.newAllowed+=Number(await x.st('tydzienPlanu',q,await login(next))===200)
   }else{
    count('coach',status===200)
    const p=await ok('tydzienPlanu',{od:date},a)
    out.plans+=Number(p.jednostki.some(j=>j.data===date&&j.metry===2300+i))
   }
  })
  console.log(JSON.stringify({...out,issues}))
  records.push(out)
 }
 for(const v of Object.values(issues))assert.equal(v,0)
 for(const o of records){
  assert.equal(o.oldDenied,people.length*0.4)
  assert.equal(o.newAllowed,people.length*0.2)
  assert.equal(o.plans,people.length*0.6)
 }
})
