import {open,interrupt,run,verify,sha} from './host.mjs'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {DatabaseSync} from 'node:sqlite'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {audit} from './audit.mjs'
const base=mkdtempSync(join(tmpdir(),'nr02-'))
const now=performance.now()
const expected=[],actual=[],counts={before:0,rollback:0,lost:0,retryLost:0,confirmed:0,replays:0}
const failure=()=>{throw Error('nr02 interruption')}
console.log(sha)
try{
 for(let batch=0;batch<20;batch++){
  const path=join(base,batch+'.db')
  let host=open(path)
  try{
   for(let j=0;j<50;j++){
    const i=batch*50+j,w=run(i)
    expected.push({...w,dzien:new Date(w.utc).toISOString().slice(0,10)})
    const {p,a,b,send}=host
    switch(i%5){
     case 0:
      assert.throws(()=>send(w,a,{...p,kontekst:failure}),/nr02 interruption/)
      counts.before++;break
     case 1:
      assert.throws(()=>send(w,a,interrupt(p,failure)),/nr02 interruption/)
      counts.rollback++;break
     case 2:case 3:
      assert.equal(send(w).powtorzenie,false)
      counts.lost++
      if(i%5===3){
       assert.throws(()=>send(w,b,interrupt(p,failure)),/nr02 interruption/)
       counts.retryLost++
      }
    }
    const ack=send(w,b)
    assert.equal(ack.powtorzenie,[2,3].includes(i%5))
    counts.confirmed++
   }
   host.close()
   host=open(path)
   for(let j=0;j<50;j++){
    assert.equal(host.send(run(batch*50+j)).powtorzenie,true)
    counts.replays++
   }
   const rows=host.read().wpisy
   const db=new DatabaseSync(path,{readOnly:true})
   try{
    assert.equal(db.prepare('select count(*) n from przyjete_importy').get().n,50)
    assert.equal(db.prepare('pragma integrity_check').get().integrity_check,'ok')
   }finally{db.close()}
   assert.equal(rows.length,50)
   actual.push(...rows)
  }finally{host.close()}
 }
 const result=audit(expected,actual)
 console.log(JSON.stringify({counts,opens:40,elapsedMs:Math.round(performance.now()-now),result}))
 assert.ok(result.ok)
 for(const point of ['beforeCommit','afterCommit']){
  const path=join(base,point+'.db')
  const r=spawnSync(process.execPath,['--no-warnings',fileURLToPath(new URL('./crash.mjs',import.meta.url)),sha,path,point],{encoding:'utf8'})
  assert.equal(r.status,73,r.stderr)
  const h=open(path)
  try{
   const before=h.read().wpisy.length
   assert.equal(before,point==='beforeCommit'?0:1)
   assert.equal(h.send(run(0)).powtorzenie,before===1)
   assert.equal(h.read().wpisy.length,1)
   console.log({point,before,after:1})
  }finally{h.close()}
 }
 verify()
}finally{rmSync(base,{recursive:true,force:true})}
