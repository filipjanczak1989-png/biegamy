import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from '../../../one/convergence/swiat-zegarka.mjs'
import {UJAWNIENIE_PLANU} from '../../../one/convergence/plan-zegarka.mjs'

const min=60000,day=1440*min,step=(rodzaj,params)=>({rodzaj,tempo:null,przerwa:0,powtorzenia:1,...params})
async function lab(t){
 const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
 t.mock.timers.enable({apis:['Date'],now:Date.parse(today+'T11:00:00Z')})
 const x=await swiat(t),{s,icu}=x
 x.czas.skok=60*min
 await x.zgoda()
 icu.osoba('i7')
 const athlete=()=>x.wejdz('ola')
 await x.polacz(await athlete(),'i7')
 const api=async q=>x.zeg(await athlete(),q)
 const enable=async()=>{
  const a=await api({typ:'planWlacz',ujawnienie:UJAWNIENIE_PLANU.wersja})
  const q=new URL(a.adres).searchParams
  assert.ok(q.get('scope').includes('CALENDAR:WRITE'))
  await api({typ:'powrot',kod:icu.wydaj('i7','ACTIVITY:READ,CALENDAR:WRITE'),stan:q.get('state')})
  await s.zegarek().gotowe()
 }
 let version=0
 const coach=async (op,q)=>{
  const w=await s.ok(op,{cel:'ola',wersja:version,...q},await x.wejdz('tom','trener'))
  version=w.wersja
  return w.id
 }
 const date=n=>new Date(Date.now()+n*day).toISOString().slice(0,10)
 const plan=(n,metry,o={})=>coach('zlecBieg',{data:date(n),typ:'Spokojny bieg',metry,id:null,...o})
 const cancel=id=>coach('decyzjaBiegu',{id,decyzja:'odwołano'})
 const tick=async(m=2)=>{x.czas.skok+=m*min;await s.zegarek().tura();await s.zegarek().gotowe()}
 const state=async()=> (await api({typ:'stan'})).plan
 const calendar=()=>icu.kalendarz('i7')
 const history=async()=> (await s.ok('historiaSerii',{},await athlete())).realizacja
 return {x,s,icu,athlete,api,enable,plan,cancel,date,tick,state,calendar,history}
}
import {setTimeout as wait} from 'node:timers/promises'
import {channel} from 'node:diagnostics_channel'
const record=(id,data)=>console.log('OBS',JSON.stringify({id,...data}))
const journal=z=>z.icu.dziennik.filter(x=>x.sciezka.includes('/events')).map(x=>x.metoda)
const extra=(z,e,client,external=e.external_id)=>z.icu.zaplanuj('i7',{external_id:external,oauth_client_id:client,start_date_local:e.start_date_local,name:'other',description:'- Bieg 5km'})
for(const [id,mode,client,collide] of [
 ['S01','cancel','other',false],['S02','cancel','other',true],['S03','revoke','other',true],
 ['S04','revoke',null,true],['S05','end','other',true],['S06','retry','other',true]
])test(id+' scope '+mode,async t=>{
 const z=await lab(t)
 const key=await z.plan(3,5000)
 await z.enable()
 const [e]=z.calendar()
 const f=extra(z,e,client,collide?e.external_id:'separate')
 const snapshot=structuredClone(z.calendar().find(x=>x.id===f))
 if(mode==='retry')z.icu.awaria({kod:200,tresc:{eventsDeleted:0}})
 if(mode==='end')await z.s.cmd(z.x.zetony.ola,'studio','zawodnik',{typ:'rozlacz',zawodnik:'ola',trener:'tom',klucz:'end'})
 else if(mode==='revoke')await z.api({typ:'planWylacz'})
 else await z.cancel(key)
 await z.tick(61)
 const first=z.calendar().map(x=>x.id)
 await z.x.restart();await z.tick(61)
 record(id,{own:e.id,foreign:f,first,final:z.calendar().map(x=>x.id),http:journal(z)})
 assert.deepEqual(first,[f])
 assert.deepEqual(z.calendar(),[snapshot])
})
for(const [id,kind] of [['S07','duplicate'],['S08','foreign'],['S09','bad-date'],['S10','client'],['S11','zero']]){
 test(id+' ACK '+kind,async t=>{
  const z=await lab(t);await z.enable()
  await z.plan(2,4100);await z.plan(3,4200)
  z.icu.awaria({kod:503});await z.tick()
  const list=await z.x.baza(db=>db.prepare('SELECT numer,dzien FROM intervals_plan ORDER BY dzien').all().map((w,i)=>({id:42+i,external_id:w.numer,start_date_local:w.dzien+'T00:00:00'})))
  assert.equal(list.length,2)
  if(kind==='duplicate')list[1].id=list[0].id
  if(kind==='foreign')list[1].external_id='other'
  if(kind==='bad-date')list[0].start_date_local=z.date(8)+'T00:00:00'
  if(kind==='client')for(const e of list)e.oauth_client_id='other'
  if(kind==='zero')list[1].id=0
  z.icu.awaria({kod:200,tresc:list});await z.tick(17)
  const s=await z.state(),before=[s.ile,!!s.blad,z.calendar().length]
  await z.x.restart();await z.tick(61)
  const after=[(await z.state()).ile,new Set(z.calendar().map(e=>e.id)).size,z.calendar().length]
  record(id,{before,after})
  assert.deepEqual(before,[0,true,0]);assert.deepEqual(after,[2,2,2])
 })
}
test('S12 same day and cancellation',async t=>{
 const z=await lab(t)
 const a=await z.plan(2,5000,{pora:'rano'})
 await z.plan(2,5000,{pora:'wieczorem'})
 await z.enable()
 const events=z.calendar(),keys=new Set(events.map(e=>e.external_id))
 assert.equal(keys.size,2)
 await z.cancel(a);await z.tick();await z.x.restart();await z.tick(61)
 record('S12',{keys:keys.size,remaining:z.calendar().map(e=>e.id)})
 assert.equal(z.calendar().length,1)
 assert.equal(z.calendar()[0].id,events[1].id)
})
test('S13 same day labels',async t=>{
 const z=await lab(t)
 for(const pora of ['rano','wieczorem'])await z.plan(2,5000,{pora})
 await z.enable()
 const labels=z.calendar().map(e=>[e.start_date_local,e.name,e.description])
 record('S13',{labels})
 assert.equal(labels.length,2);assert.notDeepEqual(...labels)
})
test('S14 exact local hour',async t=>{
 const z=await lab(t)
 const r=await z.s.post('zlecBieg',{cel:'ola',wersja:0,id:null,data:z.date(2),typ:'Spokojny bieg',metry:5000,godzina:'06:15'},await z.x.wejdz('tom','trener'))
 await z.enable()
 const starts=z.calendar().map(e=>e.start_date_local)
 record('S14',{http:r.s,starts})
 assert.equal(r.s,200);assert.equal(starts[0]?.slice(11,16),'06:15')
})
test('S15 cadence',async t=>{
 const z=await lab(t)
 await z.plan(2,3000,{odcinki:[step('Bieg',{metry:3000,kadencja:174,tempo:300,strefa:3})]})
 await z.enable()
 const [e]=z.calendar()
 record('S15',{target:e.target,description:e.description})
 assert.match(JSON.stringify([e.target,e.name,e.description,e.workout_doc,e.cadence]),/\b174\b/)
})
test('S16 lost response x3',async t=>{
 const z=await lab(t);await z.enable();await z.plan(2,6100)
 const ids=[]
 for(let i=0;i<3;i++){
  z.icu.awaria('urwana');await z.tick(17)
  assert.equal(z.calendar().length,1);ids.push(z.calendar()[0].id)
  assert.equal((await z.state()).ile,0)
 }
 await z.x.restart();await z.tick(61);ids.push(z.calendar()[0].id)
 record('S16',{ids,count:z.calendar().length})
 assert.equal(new Set(ids).size,1);assert.equal(z.calendar().length,1);assert.equal((await z.state()).ile,1)
})
// Hold only the synthetic intermediary's response, after it has written its calendar.
for(const [id,mode] of [['S17','revoke'],['S18','cancel'],['S19','repeat']])test(id+' delayed reply '+mode,async t=>{
 const z=await lab(t);await z.enable()
 const key=await z.plan(2,5900)
 const gate=Promise.withResolvers(),seen=Promise.withResolvers()
 const ch=channel('http.server.request.start')
 function hold({request:req,response:res}){
  if(req.method!=='POST'||!req.url.startsWith('/api/v1/athlete/0/events/bulk?')||req.headers.host!==new URL(z.icu.adresy().api).host)return
  ch.unsubscribe(hold)
  const end=res.end
  res.end=function(...args){seen.resolve();gate.promise.then(()=>end.apply(res,args));return res}
 }
 ch.subscribe(hold)
 const syncing=z.tick()
 let op,settled=false,early=false
 const timer=setTimeout(()=>seen.reject(Error('no simulated response')),6000)
 try{
  await seen.promise
  assert.equal(z.calendar().length,1)
  op=mode==='revoke'?z.api({typ:'planWylacz'}):mode==='cancel'?z.cancel(key):z.tick()
  op.then(()=>{settled=true},()=>{})
  await wait(250);early=settled
 }finally{clearTimeout(timer);ch.unsubscribe(hold);gate.resolve()}
 const [result]=await Promise.all([op,syncing])
 const first=z.calendar().length
 await z.x.restart();await z.tick(61)
 if(mode==='revoke'){await z.plan(4,6200);await z.tick(61)}
 const state=await z.state()
 record(id,{responseHeld:true,early,first,after:z.calendar().length,one:state.ile,enabled:state.wlaczony,http:journal(z)})
 if(mode==='revoke'){assert.equal(result.planWlaczony,false);assert.equal(state.wlaczony,false);assert.equal(first,0)}
 assert.deepEqual([state.ile,z.calendar().length],mode==='repeat'?[1,1]:[0,0])
})
for(const [id,mode] of [['S20','revoke'],['S21','cancel'],['S22','end']])test(id+' double zero then restart',async t=>{
 const z=await lab(t),key=await z.plan(3,4100)
 await z.enable()
 const zero={kod:200,tresc:{eventsDeleted:0}}
 z.icu.awaria(zero,null,zero)
 let acknowledged
 if(mode==='revoke'){
  const r=await z.api({typ:'planWylacz'})
  acknowledged=r.usuniete
  assert.equal(r.planWlaczony,false)
 }else{
  if(mode==='cancel')await z.cancel(key)
  else await z.s.cmd(z.x.zetony.ola,'studio','zawodnik',{typ:'rozlacz',zawodnik:'ola',trener:'tom',klucz:'end'})
  await z.tick(61)
 }
 const s=await z.state(),before=[s.ile,!!s.blad,z.calendar().length]
 await z.x.restart();await z.tick(17)
 const after=[(await z.state()).ile,z.calendar().length]
 record(id,{acknowledged,before,after})
 if(mode==='revoke')assert.equal(acknowledged,false)
 assert.deepEqual(before,[1,true,1]);assert.deepEqual(after,[0,0])
})
test('S23 revoke while accepted request waits for calendar write',async t=>{
 const z=await lab(t);await z.enable();await z.plan(2,4200)
 const release=z.icu.wstrzymaj(),job=z.tick()
 let op
 try{
  for(let i=0;i<200&&!journal(z).includes('POST');i++)await wait(20)
  assert.ok(journal(z).includes('POST'))
  assert.equal(z.calendar().length,0)
  op=z.api({typ:'planWylacz'})
  await wait(300)
 }finally{release()}
 const [r]=await Promise.all([op,job])
 await z.x.restart();await z.tick(61)
 const s=await z.state()
 record('S23',{enabled:r.planWlaczony,after:z.calendar().length,one:s.ile,http:journal(z)})
 assert.deepEqual([s.wlaczony,s.ile,z.calendar().length],[false,0,0])
})
test('S24 foreign calendar event cannot substitute for missing own ACK',async t=>{
 const z=await lab(t);await z.enable();await z.plan(2,4200)
 z.icu.awaria({kod:503});await z.tick()
 const row=await z.x.baza(db=>db.prepare('SELECT numer,dzien FROM intervals_plan').get())
 const foreign=z.icu.zaplanuj('i7',{external_id:row.numer,oauth_client_id:'other',start_date_local:row.dzien+'T00:00:00'})
 z.icu.awaria({kod:200,tresc:[{id:77,external_id:'unrelated'}]});await z.tick(17)
 const s=await z.state()
 await z.x.restart();await z.tick(61)
 const own=z.calendar().filter(e=>e.oauth_client_id===z.icu.klient)
 record('S24',{before:s.ile,after:(await z.state()).ile,foreign:z.calendar().some(e=>e.id===foreign),own:own.length})
 assert.deepEqual([s.ile,!!s.blad,own.length,z.calendar().length],[0,true,1,2])
})
