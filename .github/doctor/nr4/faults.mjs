import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()
const sha=process.argv[2]
assert.equal(git('rev-parse','HEAD'),sha)
assert.equal(git('status','--porcelain'),'')
console.log('product',sha,process.version)
const one=p=>import(pathToFileURL(resolve('one',p+'.mjs')))
import {DatabaseSync,StatementSync} from 'node:sqlite'
const {scena,ath,TERAZ,MIN}=await one('migracja/swiat-probny')
const {wczytaj}=await one('migracja/wczytaj')
const {rozlicz}=await one('migracja/rozliczenie')
const {plikiW}=await one('hosting/kopie')
for(const mode of ['FULL','BUSY'])test(mode,async t=>{
 const s=scena()
 t.after(()=>s.zamknij())
 const {paczka}=s.eksportuj(),katalog=s.nowy(),options={katalog,paczka,wlasciciel:ath('trener'),zegar:()=>TERAZ+10*MIN}
 assert.equal(paczka.manifest.syntetyczna,true)
 const files=plikiW(katalog),seen=new Set(),prepare=DatabaseSync.prototype.prepare
 let lock,stage=0,error,limited=0
 const errors=[],restore=[]
 for(const [proto,key] of [[DatabaseSync.prototype,'exec'],[StatementSync.prototype,'run'],[StatementSync.prototype,'get'],[StatementSync.prototype,'all']]){
  const fn=proto[key]
  proto[key]=function(...args){
   try{return fn.apply(this,args)}catch(e){if(stage===2)errors.push([key,e.errcode,e.message]);throw e}
  }
  restore.push(()=>{proto[key]=fn})
 }
 try{
  // Observe only the temporary SQLite connections, without changing SQL or results.
  DatabaseSync.prototype.prepare=function(...args){seen.add(this);return prepare.apply(this,args)}
  await wczytaj({...options,zglos(){
   if(++stage!==2)return
   if(mode==='FULL'){
    for(const db of [...seen])if(db.isOpen&&db.location()===files.klub){
     const n=prepare.call(db,'PRAGMA page_count').get().page_count
     db.exec('PRAGMA max_page_count='+n)
     limited++
    }
   }else{
    lock=new DatabaseSync(files.klub)
    lock.exec('BEGIN IMMEDIATE; CREATE TABLE nr4(value INTEGER); INSERT INTO nr4 VALUES (4257)')
   }
  }})
 }catch(e){error=e}
 finally{restore.forEach(f=>f());DatabaseSync.prototype.prepare=prepare;if(lock){lock.exec('COMMIT');lock.close()}}
 console.log({mode,stage,limited,code:error?.errcode,message:error?.message})
 console.log({errors})
 assert.equal(errors[0]?.[1],mode==='FULL'?13:5)
 for(let i=0;i<2;i++){
  await wczytaj(options)
  const r=rozlicz({paczka,katalog})
  assert.equal(r.ok,true)
  assert.deepEqual(r.liczby.ksiega,{rekordow:469,rozliczonych:454,usunieteKonta:10,doDecyzji:5})
  const db=new DatabaseSync(files.klub,{readOnly:true})
  try{
   assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
   if(lock)assert.equal(db.prepare('SELECT value FROM nr4').get().value,4257)
  }finally{db.close()}
  console.log(mode,i,r.liczby.ksiega)
 }
 assert.equal(error?.errcode,mode==='FULL'?13:5)
})
