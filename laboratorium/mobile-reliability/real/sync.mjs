import test from 'node:test'
import assert from 'node:assert/strict'
import {kolejka} from './kolejka.mjs'
import {swiat} from './one/convergence/swiat-fit.mjs'
import {kluczSzkicu} from './one/alpha/mobile/klucz.mjs'
test('dwa urządzenia, godzina i tydzień',async t=>{
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',wieslaw:false}}),{s}=x
 const db={kopie:{}},czas=Date.now(),konto={konto:'ania',org:'bm',rola:'zawodnik',rewizja:1}
 const credentials=kluczSzkicu(konto,1)
 let active=true
 const load=()=>kolejka({...credentials,aktywny:()=>active,transakcjaKopii:async fn=>fn(db)})
 let a=await x.wejdz('ania'),b=await x.wejdz('ania')
 const get=u=>x.dziennik(u),save=(q,u=a)=>s.ok('zapiszReczny',q,u)
 const port={owner:credentials.owner,aktywny:()=>active,zapisz:q=>save(q),dziennik:()=>get(a)}
 const expected=new Map(),ids=new Set(),archive=[]
 let recovered=0
 for(let i=0;i<24;i++){
  const q={utc:czas-(30-i)*86400000,metry:7315+i,czas:2580,wersja:(await get(a)).wersja,potwierdzam:true}
  let queue=await load()
  const draft=await queue.szkic({km:String(q.metry/1000),min:'43',nagrody:false})
  const {op}=draft
  assert.ok(!ids.has(op));ids.add(op)
  await queue.zlec(op,draft.rev,q)
  assert.ok(!JSON.stringify(db).includes(op))
  if(i===0){
   const other=await kolejka({...kluczSzkicu({...konto,konto:'ela'},1),aktywny:()=>true,transakcjaKopii:async fn=>fn(db)})
   assert.deepEqual(await other.lista(),[])
   await assert.rejects(queue.wyslij(op,{...port,owner:'ela'}))
   active=false;await assert.rejects(queue.lista());active=true
  }
  const fails=[async()=>{throw Error('offline')},async z=>{await save(z);throw Error('lost')},async()=>({id:'brak'}),async()=>{throw Object.assign(Error(),{kod:401})}]
  const first=await queue.wyslij(op,{...port,zapisz:fails[i%4]})
  assert.equal(first.stan,i%4===3?'zaloguj':'niepewny')
  x.czas(Date.now()+3600000)
  if(i%8===0)await x.restart()
  a=await x.wejdz('ania');b=await x.wejdz('ania')
  queue=await load()
  assert.deepEqual((await queue.lista())[0].q,q);recovered++
  const [result,peer]=await Promise.all([queue.wyslij(op,port),save(q,b)])
  assert.equal(result.stan,'potwierdzony');assert.equal(result.id,peer.id)
  expected.set(peer.id,q.metry);archive.push(q)
  assert.equal((await queue.lista()).length,0)
 }
 const audit=async phase=>{
  const j=await get(a),runs=j.wpisy.filter(r=>r.aktywny!==false)
  const total=runs.reduce((n,r)=>n+r.metry,0)
  console.log('RUN',JSON.stringify({phase,started:ids.size,recovered,rows:runs.length,duplicates:runs.length-new Set(runs.map(r=>r.id)).size,total}))
  assert.equal(runs.length,expected.size);assert.deepEqual(new Map(runs.map(w=>[w.id,w.metry])),expected)
 }
 await audit('restart')
 const change=async(i,operacja,fields={})=>{
  const j=await get(b),id=[...expected.keys()][i]
  await s.ok('koryguj',{id,dostawca:'reczny',operacja,wersja:j.wersja,...fields},b)
  if(operacja==='dystans')expected.set(id,fields.metry);else expected.delete(id)
 }
 await change(0,'dystans',{metry:7400});await change(1,'wycofaj')
 x.czas(Date.now()+7*86400000);await x.restart();a=await x.wejdz('ania')
 const codes={}
 for(const q of archive)for(let k=0;k<3;k++){
  const r=await s.post('zapiszReczny',q,a);codes[r.s]=(codes[r.s]||0)+1
 }
 console.log('REPLAY',codes)
 await audit('week')
 assert.equal((await get(await x.wejdz('ela'))).wpisy.length,0)
})
