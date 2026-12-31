import './offline.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,writeFileSync,rmSync,statSync,openSync,writeSync,closeSync,unlinkSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {make,inspect,context} from './fixture.mjs'
import {recover,version,load} from './one.mjs'
import {archive} from './fence.mjs'
const {swiat}=await load('convergence/swiat-fit')
const cases=new Set()
function pass(id,outcome='HOLD'){
 assert.ok(!cases.has(id))
 cases.add(id)
 console.log(['CASE',version,id,outcome].join(','))
}
function scratch(t){
 const path=mkdtempSync(tmpdir()+'/vi-')
 t.after(()=>rmSync(path,{recursive:true,force:true}))
 return path
}
function hold(id,r,why){
 assert.equal(r.status,'HOLD',id)
 assert.ok(!r.stage)
 if(why)assert.match(r.reason,why,id)
 pass(id)
}
test('KOP-01 silent restore',async t=>{
 const root=scratch(t),source=root+'/copy'
 const ctx=await make(t,root)
 const run=(c=ctx,at)=>recover(c,source,root,{at})
 const clean=()=>{
   const r=run()
   assert.equal(r.status,'VERIFIED_OFFLINE',r.reason)
   return r.stage
 }
 await inspect(t,clean())
 const log=source+'/log',rows=JSON.parse(readFileSync(log))
 const events=rows.map(r=>r.body.event)
 assert.equal(rows.length,13)
 const {registry,projection}=ctx.authority.current().head.body
 function mutate(file,value,fn){
   const old=readFileSync(file)
   try{
     if(value===null)unlinkSync(file)
     else writeFileSync(file,value)
     fn()
   }finally{writeFileSync(file,old)}
 }
 for(const [i,e] of events.entries()){
   const id=i+'-'+(e.scopes?.[0]??e.kind)
   const edits={
     omit:a=>a.splice(i,1),
     duplicate:a=>a.splice(i,0,a[i]),
     reorder:a=>{const j=(i+1)%a.length;[a[i],a[j]]=[a[j],a[i]]},
     subject:a=>a[i].body.event.user='kontrola',
     signature:a=>a[i].tag='0'.repeat(64),
     cut:a=>a.splice(i)
   }
   for(const [name,edit] of Object.entries(edits)){
     if(name==='cut'&&i===rows.length-1)continue
     const a=structuredClone(rows)
     edit(a)
     mutate(log,JSON.stringify(a),()=>hold(name+'-'+id,run(),/authentication|sequence|incomplete/))
   }
   // Even a well-formed shorter chain must match the independent post-state.
   if(!['health','erase'].includes(e.kind)){
     const alt=context(root,root+'/alt-'+i)
     alt.authority.init(ctx.anchor)
     const signed=archive(alt,events.filter((_,k)=>k!==i),registry,projection)
     alt.authority.confirm(signed.head,0)
     mutate(log,JSON.stringify(signed.rows),()=>hold('signed-gap-'+id,run(alt),/security projection/))
   }
 }
 for(const file of ['head','head.floor','copy/log','copy/native/usuniecia.json','copy/old/manifest.json',
   ...['genesis','klub','heritage','serie','proba'].map(n=>'copy/old/'+n+'.sqlite')]){
   for(const [kind,value] of [['loss',null],['broken','{']]){
     mutate(root+'/'+file,value,()=>hold(kind+'-'+file,run()))
   }
 }
 hold('wrong-ledger-key',run({...ctx,key:'wrong'}),/authentication/)
 hold('wrong-backup-key',run({...ctx,secret:'wrong'}))
 hold('rollback-revision',run({...ctx,revision:1}),/revision/)
 hold('rollback-reader',run({...ctx,release:'1.4.5'}),/reader version/)
 hold('other-lineage',run({...ctx,anchor:'wrong'}),/lineage/)
 const head=root+'/head'
 for(const point of ['checked','restored','alarm-uncommitted','verified']){
   mutate(head+'.floor',readFileSync(head+'.floor'),()=>mutate(head,readFileSync(head),()=>{
     hold('pending-'+point,run(ctx,n=>{if(n===point)ctx.authority.begin()}),/pending/)
     assert.throws(()=>context(root).authority.current(),/pending/)
   }))
   let code
   hold('disk-full-'+point,run(ctx,n=>{
     if(n!==point)return
     assert.ok(statSync('/dev/full').isCharacterDevice())
     const fd=openSync('/dev/full','w')
     try{writeSync(fd,'x')}catch(e){code=e.code;throw e}finally{closeSync(fd)}
   }),/ENOSPC/)
   assert.equal(code,'ENOSPC')
 }
 let sqlite
 hold('sqlite-full',run(ctx,(n,path)=>{
   if(n!=='restored')return
   const d=new DatabaseSync(path+'/klub.sqlite')
   try{
     d.exec('pragma max_page_count='+d.prepare('pragma page_count').get().page_count)
     d.exec('create table synthetic_full(b blob);insert into synthetic_full values(zeroblob(2097152))')
   }catch(e){sqlite=e.errcode;throw e}finally{d.close()}
 }),/full/)
 assert.equal(sqlite,13)
 hold('lost-durable-alarm',run(ctx,(n,path)=>{
   if(n!=='closed')return
   const d=new DatabaseSync(path+'/klub.sqlite')
   try{d.exec('DELETE FROM czeslaw_alarmy;DELETE FROM czeslaw_ostroznosc')}finally{d.close()}
 }),/security projection/)
 const stale=readFileSync(head)
 mutate(head+'.floor',readFileSync(head+'.floor'),()=>{
   ctx.authority.begin()
   writeFileSync(head,stale)
   hold('rollback-authenticated-head',run(context(root)),/rollback/)
 })
 const child=fileURLToPath(new URL('./crash.mjs',import.meta.url))
 if(process.argv[3]){
   const old=spawnSync(process.execPath,[child,process.argv[3],root,'restored'],{encoding:'utf8'})
   assert.match(old.stderr,/Error: HOLD release/)
   assert.equal(old.stdout,'')
   pass('rollback-binary-145')
 }
 for(const point of ['checked','restored',...events.map((_,i)=>'event-'+i),'alarm-uncommitted','closed','verified']){
   const childResult=spawnSync(process.execPath,['--no-warnings',child,process.argv[2],root,point],{encoding:'utf8',timeout:30000})
   assert.equal(childResult.stdout,point,childResult.stderr)
   assert.equal(childResult.signal,'SIGKILL')
   const stage=clean()
   if(point==='alarm-uncommitted')await inspect(t,stage)
   pass('crash-'+point,'SIGKILL_RETRY_VERIFIED_OFFLINE')
 }
 const short=scratch(t)
 const c2=await make(t,short,365,true)
 hold('year-trimmed',recover(c2,short+'/copy',short),/starsza niż rejestr/)
 await inspect(t,clean())
 assert.ok(cases.size>=100)
})
test('J17-02 lock on the live synthetic source',async t=>{
 const root=scratch(t),ctx=await make(t,root)
 const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta',zBledami:true,katalogProby:root+'/lost'}})
 const {s}=x
 await s.ok('zlecBieg',{cel:'kontrola',id:null,data:'2026-12-23',typ:'Interwały',metry:6200,wersja:0},await x.wejdz('piotr','trener'))
 const a=await x.wejdz('kontrola')
 const ask=async id=>(await s.ok('czeslaw',{miejsce:'ogolne',tekst:'Co mam dziś w planie?'},id)).tresc
 assert.match(await ask(a),/6[,. ]?2(?:00)? *(?:km|m)/i)
 ctx.authority.begin()
 const lock=new DatabaseSync(s.pliki.klub)
 let r
 try{
   lock.exec('BEGIN IMMEDIATE')
   r=await s.post('czeslaw',{miejsce:'ogolne',tekst:'Mam silny ból w klatce piersiowej'},a)
 }finally{lock.close()}
 await x.restart()
 const reply=await ask(await x.wejdz('kontrola'))
 assert.ok([200,500].includes(r.s))
 console.log('J17-02',r.s,'immediate112',/112/.test(r.j?.tresc),'afterRestartPlan',/6[,. ]?2(?:00)? *(?:km|m)/i.test(reply),'112',/112/.test(reply))
 hold('alarm-write-lock',recover(context(root),root+'/copy',root),/pending/)
 await s.stop()
 t.mock.timers.reset()
 console.log('CASES',cases.size)
})
