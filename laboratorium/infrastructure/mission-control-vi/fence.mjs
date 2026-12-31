// Single-writer laboratory model. Authority is outside the restore set.
// No server, listener or switch to live data. All exceptions mean HOLD.
import {createHash,createHmac} from 'node:crypto'
import {readFileSync,openSync,closeSync,fsyncSync,renameSync,writeFileSync} from 'node:fs'
import {dirname} from 'node:path'
import assert from 'node:assert/strict'
export const hash=b=>createHash('sha256').update(b).digest('hex')
const mac=(key,kind,x)=>createHmac('sha256',key).update(JSON.stringify([kind,x])).digest('hex')
const signed=(k,t,x)=>({body:x,tag:mac(k,t,x)})
const verify=(k,t,row)=>{
 assert.equal(row.tag,mac(k,t,row.body),'authentication')
 return row.body
}
function replace(path,value){
 const part=path+'.new'
 writeFileSync(part,JSON.stringify(value),{mode:0o600,flush:true})
 renameSync(part,path)
 const fd=openSync(dirname(path),'r')
 try{fsyncSync(fd)}finally{closeSync(fd)}
}
export function archive(ctx,events,registry,projection){
 const {key,anchor}=ctx
 assert.ok(events.length)
 let prev=anchor
 const rows=events.map((event,i)=>{
   const row=signed(key,'event',{i:i+1,prev,event})
   prev=row.tag
   return row
 })
 const head=signed(key,'checkpoint',{anchor,count:rows.length,last:prev,registry,projection})
 return {rows,head}
}
// Fixture for an online sequencer. Real deployment requires an independently
// administered authority with durable monotonic revision and a write lock.
export function witness(file,key){
 const floor=file+'.floor'
 const advance=(anchor,revision)=>replace(floor,signed(key,'floor',{anchor,revision}))
 const read=()=>{
   const state=verify(key,'authority',JSON.parse(readFileSync(file)))
   const epoch=verify(key,'floor',JSON.parse(readFileSync(floor)))
   assert.deepEqual(epoch,{anchor:state.anchor,revision:state.revision},'rollback')
   return state
 }
 const save=x=>replace(file,signed(key,'authority',x))
 return {
   init(anchor){
     const fd=openSync(file,'wx',0o600);closeSync(fd)
     const f=openSync(floor,'wx',0o600);closeSync(f)
     advance(anchor,0)
     save({anchor,revision:0,pending:true})
   },
   begin(){
     const old=read()
     assert.ok(!old.pending)
     advance(old.anchor,old.revision+1)
     save({anchor:old.anchor,revision:old.revision+1,pending:true})
   },
   confirm(head,revision){
     const old=read()
     assert.ok(old.pending&&old.revision===revision&&old.anchor===head.body.anchor)
     save({...old,pending:false,head})
   },
   current(){
     const x=read()
     assert.equal(x.pending,false,'pending')
     return x
   }
 }
}
export function check(ctx,source){
 const {key,anchor,authority,revision,release}=ctx
 const ticket=authority.current()
 assert.equal(ticket.revision,revision,'revision')
 assert.equal(ticket.anchor,anchor,'lineage')
 const h=verify(key,'checkpoint',ticket.head)
 assert.equal(h.anchor,anchor)
 assert.equal(release,h.projection.release,'reader version')
 assert.equal(hash(readFileSync(source+'/old/manifest.json')),anchor,'manifest')
 const rows=JSON.parse(readFileSync(source+'/log'))
 assert.ok(Array.isArray(rows)&&rows.length>0&&rows.length===h.count,'incomplete')
 let prev=anchor
 const events=rows.map((row,i)=>{
   const b=verify(key,'event',row)
   assert.equal(b.i,i+1,'sequence')
   assert.equal(b.prev,prev,'chain')
   prev=row.tag
   return b.event
 })
 assert.equal(prev,h.last,'tail')
 return {ticket,h,events}
}
export function reconcile(ctx,source,work,hooks={}){
 // An interrupted attempt never gives a reusable authorization.
 try{
   const proof=check(ctx,source)
   hooks.at?.('checked')
   const state=work(proof,hooks)
   assert.deepEqual(state,proof.h.projection,'security projection')
   hooks.at?.('verified')
   assert.deepEqual(check(ctx,source),proof,'changed during replay')
   return {status:'VERIFIED_OFFLINE'}
 }catch(e){return {status:'HOLD',reason:e.message}}
}
