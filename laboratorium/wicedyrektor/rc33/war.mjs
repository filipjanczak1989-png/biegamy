import test from 'node:test'
import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {setup,plan,rest,own,pain,seed,data} from './helpers.mjs'
import {ids,trainers,coach} from './team.mjs'
const groups=['threeSessions','threePlusOwn','restAndOwn','painAndPlan','editAndRetry']
const types=['Interwały','Spokojny bieg','Rytmy']
const signature=list=>list.map(j=>[j.data,j.typ,j.metry].join('/')).sort()
test('RC XXXIII',async t=>{
 const x=await setup(t),{s,g}=x,{ok,post}=s
 seed(g)
 async function coaches(){
  const map={}
  for(const tr of trainers)map[tr]=await Promise.all([0,1,2].map(()=>x.wejdz(tr,'trener')))
  return map
 }
 let staff=await coaches()
 const rows=[]
 async function read(cel,a,tr){
  const week=await ok('tydzienPlanu',{},a)
  const roster=(await ok('historiaBiegow',{cel,kalendarz:true},tr)).biegi
  const p=week.jednostki
  const coachView=signature(roster.plan)
  assert.deepEqual(signature(p.filter(j=>j.autor==='trener')),coachView)
  return {coachView,athlete:signature(p),states:p.map(j=>j.stan).sort()}
 }
 for(const [i,cel] of ids.entries()){
  const group=groups[i%5],a=await x.wejdz(cel),sessions=staff[coach(i)]
  const assign=(q,n=0)=>post('zlecBieg',q,sessions[n])
  const p=j=>plan(cel,8000+j*1000,0,null,types[j])
  const personal=()=>post('wlasnyTrening',own,a)
  let r
  switch(i%5){
   case 0:r=await Promise.all(types.map((_,j)=>assign(p(j),j)));break
   case 1:
    r=[]
    for(let j=0;j<3;j++)r.push(await assign({...p(j),wersja:j},j))
    r.push(await personal());break
   case 2:r=await Promise.all([assign(rest(cel)),personal()]);break
   case 3:{
    const report=()=>post('zapiszBol',pain(i),a)
    r=i%2?[await report(),await assign(p(0))]:await Promise.all([report(),assign(p(0))])
    assert.equal((await ok('bol',{cel},sessions[0])).zgloszenia[0].opis,'RC33-'+i)
    break
   }
   case 4:{
    const entry=await ok('zlecBieg',p(0),sessions[0])
    const q=[6000,12000].map(m=>plan(cel,m,1,entry.id))
    r=await Promise.all(q.map((v,j)=>assign(v,j)))
    const winner=r.findIndex(o=>o.s===200)
    assert.ok(winner>=0)
    r.push(await assign(q[winner],2))
    break
   }
  }
  const view=await read(cel,a,sessions[0])
  if(i%5===0||i%5===4){
   assert.deepEqual(r.slice(0,i%5===0?3:2).map(o=>o.s).sort(),i%5===0?[200,409,409]:[200,409])
   assert.equal(view.athlete.length,1)
   const winner=r.findIndex(o=>o.s===200)
   assert.ok(view.athlete[0].endsWith('/'+(i%5===0?8000+winner*1000:[6000,12000][winner])))
  }
  rows.push({i,group,status:r.map(o=>o.s),repeat:r.at(-1).j?.ponowienie??null,...view})
  if(i%100===99)console.log(i+1)
 }
 await x.restart()
 staff=await coaches()
 for(const row of rows){
  const {i,coachView,athlete,states}=row,cel=ids[i],tr=staff[coach(i)][0]
  assert.deepEqual(await read(cel,await x.wejdz(cel),tr),{coachView,athlete,states})
  if(i%5===3)assert.equal((await ok('bol',{cel},tr)).zgloszenia[0].opis,'RC33-'+i)
 }
 assert.equal(s.nieprzewidziane.length,0)
 writeFileSync('war.csv',['id,coach,group,status,lastRepeat,athlete,coachPlan,states',...rows.map(r=>[r.i,coach(r.i),r.group,r.status.join('|'),r.repeat,r.athlete.join('|'),r.coachView.join('|'),r.states.join('|')].join(','))].join('\n')+'\n')
})
