import {open,run,sha} from './host.mjs'
import test from 'node:test'
import {DatabaseSync,backup} from 'node:sqlite'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {createInterface} from 'node:readline'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
console.log(sha)
test('Dwa procesy One, ten sam klucz, kopia SQLite i ponowienie po odtworzeniu',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'nr02-concurrency-'))
 const file=join(dir,'club.db'),copy=join(dir,'restored.db')
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 open(file).close()
 const tasks=[]
 try{
  for(let i=0;i<2;i++){
   const script=`
    import {open,run} from '${new URL('./host.mjs',import.meta.url).href}'
    const x=open(process.argv[3])
    process.stdin.once('data',()=>{
     try{console.log(x.send(run(10)).powtorzenie?'retry':'first')}finally{x.close()}
    })
    console.log('ready')
   `
   const proc=spawn(process.execPath,['--no-warnings','--input-type=module','-e',script,'nr',sha,file])
   const lines=createInterface({input:proc.stdout})[Symbol.asyncIterator]()
   const end=once(proc,'exit')
   tasks.push({proc,lines,end})
   assert.equal((await lines.next()).value,'ready')
  }
  for(const {proc} of tasks)proc.stdin.end('go')
  const results=await Promise.all(tasks.map(async({lines,end})=>{
   const r=(await lines.next()).value
   assert.equal((await end)[0],0)
   return r
  }))
  assert.deepEqual(results.sort(),['first','retry'])
 }finally{for(const t of tasks)if(t.proc.exitCode===null)t.proc.kill()}
 const db=new DatabaseSync(file,{readOnly:true})
 try{await backup(db,copy)}finally{db.close()}
 const restored=open(copy)
 try{
  assert.equal(restored.send(run(10)).powtorzenie,true)
  assert.equal(restored.read().wpisy.length,1)
  assert.equal(restored.read().raport.metry,4010)
 }finally{restored.close()}
})
