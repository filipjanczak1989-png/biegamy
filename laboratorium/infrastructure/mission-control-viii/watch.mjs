import './offline.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {mkdtempSync,cpSync,renameSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {seal} from './restore.mjs'
import {load,now,recover,guarded} from './one.mjs'
const {swiat}=await load('convergence/swiat-fit')
const {intervalsProbny}=await load('convergence/intervals-probny')
const {UJAWNIENIE}=await load('convergence/intervals')
const {UJAWNIENIE_PLANU}=await load('convergence/plan-zegarka')
const dir=process.argv[3]
const {plan,pain,rest}=await import(dir+'/code/helpers.mjs')
const user='ania',coach='piotr',org='bm'
const existing=process.argv[4]==='existing'
for(const mode of ['short','cancel','rest','intensity','pace','pain','shared'])test(mode,async t=>{
 const base=mkdtempSync(dir+'/base-'),live=base+'-new'
 const icu=intervalsProbny()
 await icu.start()
 t.after(()=>icu.zamknij())
 const ustawienia={klient:icu.klient,sekret:icu.sekret,sekretWebhooka:randomBytes(32).toString('hex'),powrot:'http://127.0.0.1:1/zegarek',klucz:randomBytes(32),adresy:icu.adresy()}
 let offset=3600000
 const open=(path,at=now,watch=false)=>swiat(t,{teraz:at,zakresy:['plan','treningi','odczucia','bol'],srodowisko:{beta:'Zamknięta Beta',katalogProby:path,...watch&&{zegarek:{ustawienia,zegar:()=>Date.now()+offset}}}})
 const stop=async x=>{await x.s.stop();t.mock.timers.reset()}
 const paced=tempo=>({...plan(user,6200,tempo===240?0:1,tempo===240?null:1),odcinki:[
   {rodzaj:'Rozgrzewka',metry:3400,powtorzenia:1,przerwa:0,tempo:null},
   {rodzaj:'Interwał',metry:400,powtorzenia:5,przerwa:200,tempo}]})
 const connect=async(s,a)=>{
   icu.osoba('i7')
   for(const [typ,ujawnienie,scope] of [['polacz',UJAWNIENIE.wersja],['planWlacz',UJAWNIENIE_PLANU.wersja,'ACTIVITY:READ,CALENDAR:WRITE']]){
     const stan=new URL((await s.ok('zegarek',{typ,ujawnienie},a)).adres).searchParams.get('state')
     await s.ok('zegarek',{typ:'powrot',kod:icu.wydaj('i7',scope),stan},a)
     await s.zegarek().gotowe()
   }
 }
 const old=await open(base,now-2000,existing)
 await old.s.ok('zlecBieg',mode==='pace'?paced(240):plan(user,6200),await old.wejdz(coach,'trener'))
 if(existing){
   await connect(old.s,await old.wejdz(user))
   for(let i=0;i<2;i++){offset+=120000;await old.s.zegarek().tura();await old.s.zegarek().gotowe()}
   assert.equal(icu.kalendarz('i7').length,1)
   assert.match(icu.kalendarz('i7')[0].name,/Interwały/i)
   if(mode==='pace')assert.match(icu.kalendarz('i7')[0].description,/4:00/)
   else assert.match(icu.kalendarz('i7')[0].description,/6[.,]2|6200/)
 }
 await stop(old)
 cpSync(base,live,{recursive:true})
 const x=await open(live),events=[]
 if(['pain','shared'].includes(mode)){
   const q={...pain(1),dlaTrenera:mode==='shared'}
   await x.s.ok('zapiszBol',q,await x.wejdz(user))
   const db=new DatabaseSync(live+'/klub.sqlite',{readOnly:true})
   const {dla}=db.prepare('SELECT dla FROM zgloszenia_bolu').get()
   db.close()
   if(mode==='shared')assert.equal((await x.s.ok('noweBole',{},await x.wejdz(coach,'trener'))).nowe,1)
   events.push({kind:'pain',time:now,org,user,actor:user,coach,dla,q})
 }
 const cancel=['cancel','pain','shared'].includes(mode)
 const q=cancel?{cel:user,id:1,decyzja:'odwołano',wersja:1}:mode==='rest'?{...rest(user),id:1,wersja:1}:
   mode==='pace'?paced(330):mode==='intensity'?plan(user,6200,1,1,'Spokojny bieg'):plan(user,2300,1,1)
 await x.s.ok(cancel?'decyzjaBiegu':'zlecBieg',q,await x.wejdz(coach,'trener'))
 events.push({kind:'plan',org,user,coach,actor:coach,time:now,op:cancel?'decyzjaBiegu':'zapisz',q})
 await stop(x)
 t.mock.timers.enable({apis:['Date'],now})
 const {ctx,root}=seal(base,live,events)
 const ticket=recover(ctx,root,root)
 assert.equal(ticket.status,'VERIFIED_OFFLINE',ticket.reason)
 if(['pain','shared'].includes(mode)){
   for(const e of events){
     const u=seal(base,live,[e])
     assert.equal(recover(u.ctx,u.root,u.root).status,'HOLD')
   }
 }
 t.mock.timers.reset()
 const gate=(id,fn,ticketOverride=ticket)=>guarded(ticketOverride,ctx,root,id,fn)
 const never=()=>assert.fail('stale operation ran')
 for(const ch of ['startup','recommend','export']){
   assert.equal((await gate(ch,never,{...ticket,stage:base})).status,'HOLD')
 }
 // Loss of the witness after successful verification invalidates both operations.
 renameSync(root+'/head',root+'/absent')
 for(const ch of ['recommend','export'])assert.equal((await gate(ch,never)).status,'HOLD')
 renameSync(root+'/absent',root+'/head')
 if(mode==='pace'){
   // Same revision, distance and activity type. Only the interval payload changes.
   const copy=mkdtempSync(dir+'/conflict-')
   cpSync(ticket.stage,copy,{recursive:true})
   const db=new DatabaseSync(copy+'/klub.sqlite')
   const r=db.prepare("UPDATE odcinki_biegu SET plan=replace(plan,'330','240') WHERE wersja=2 AND plan LIKE '%330%'").run()
   db.close()
   assert.equal(r.changes,1)
   for(const ch of ['recommend','export'])assert.equal((await gate(ch,never,{...ticket,stage:copy})).status,'HOLD')
 }
 assert.equal(icu.kalendarz('i7').length,existing?1:0)
 const good=async(id,fn)=>{
   const r=await gate(id,fn)
   assert.equal(r.status,'OK',id)
   return r.value
 }
 const y=await good('startup',()=>open(ticket.stage,now,true))
 const {s}=y,a=await y.wejdz(user)
 const reply=await good('recommend',async()=>(await s.ok('czeslaw',{miejsce:'ogolne',tekst:'Co mam dziś w planie?'},a)).tresc)
 if(!existing)await good('export',()=>connect(s,a))
 for(let i=0;i<2;i++)await good('export',async()=>{offset+=120000;await s.zegarek().tura();await s.zegarek().gotowe()})
 const cal=icu.kalendarz('i7').map(e=>[e.name,e.description])
 console.log('RESULT',mode,reply,JSON.stringify(cal))
 if(mode==='pace'){
   assert.match(reply,/5:30/)
   assert.match(JSON.stringify(cal),/5:30/)
   assert.doesNotMatch(reply+JSON.stringify(cal),/4:00/)
 }else if(mode==='short'){
   assert.match(reply,/2,3 km/)
   assert.match(JSON.stringify(cal),/2[.,]3|2300/)
   assert.doesNotMatch(reply+JSON.stringify(cal),/6[.,]2|6200/)
 }else{
   assert.doesNotMatch(reply+JSON.stringify(cal),/interwały/i)
   if(mode==='intensity'){
     assert.match(reply,/spokojny bieg/i)
     assert.match(JSON.stringify(cal),/spokojny bieg/i)
   }else{
     assert.doesNotMatch(reply,/6[.,]2|6200/)
     assert.equal(cal.length,0)
   }
 }
 if(['shared','pain'].includes(mode))assert.equal((await s.ok('noweBole',{},await y.wejdz(coach,'trener'))).nowe,mode==='shared'?1:0)
 ctx.authority.begin()
 for(const ch of ['recommend','export'])assert.equal((await gate(ch,never)).status,'HOLD')
 await stop(y)
})
