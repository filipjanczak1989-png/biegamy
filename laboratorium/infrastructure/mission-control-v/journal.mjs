// Model laboratoryjny. Świadek to osobny plik testowy, nie niezależny serwer.
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {createHash} from 'node:crypto'
import {writeFileSync,readFileSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
const digest=(n,prev,data)=>createHash('sha256').update(JSON.stringify([n,prev,data])).digest('hex')
const initial={n:0,hash:'genesis'}
const last=db=>db.prepare('SELECT n,hash FROM changes ORDER BY n DESC LIMIT 1').get()??initial
export function record(dir,data){
 const db=new DatabaseSync(dir+'/journal')
 try{
   db.exec('PRAGMA synchronous=FULL;CREATE TABLE IF NOT EXISTS changes(n INTEGER PRIMARY KEY,hash TEXT NOT NULL,data TEXT NOT NULL);BEGIN IMMEDIATE')
   const previous=last(db),n=previous.n+1,text=JSON.stringify(data),hash=digest(n,previous.hash,text)
   db.prepare('INSERT INTO changes VALUES(?,?,?)').run(n,hash,text)
   db.exec('COMMIT')
   // Brak potwierdzenia po COMMIT musi blokować odtworzenie.
   writeFileSync(dir+'/head',JSON.stringify({n,hash}),{flush:true,mode:0o600})
 }finally{db.close()}
}
export function verified(dir){
 const head=JSON.parse(readFileSync(dir+'/head'))
 const db=new DatabaseSync(dir+'/journal',{readOnly:true})
 try{
   const events=[]
   let prev=initial
   for(const r of db.prepare('SELECT n,hash,data FROM changes ORDER BY n').all()){
     assert.equal(r.n,prev.n+1)
     assert.equal(digest(r.n,prev.hash,r.data),r.hash)
     events.push(JSON.parse(r.data))
     prev=r
   }
   assert.deepEqual(head,{n:prev.n,hash:prev.hash})
   return events
 }finally{db.close()}
}
if(import.meta.main){
 const d=mkdtempSync(tmpdir()+'/journal-')
 assert.throws(()=>verified(d))
 record(d,{type:'revoke'})
 const old=readFileSync(d+'/head')
 record(d,{type:'block'})
 const now=readFileSync(d+'/head')
 assert.equal(verified(d).length,2)
 writeFileSync(d+'/head',old);assert.throws(()=>verified(d))
 writeFileSync(d+'/head',now)
 const db=new DatabaseSync(d+'/journal')
 db.exec("UPDATE changes SET data='{}' WHERE n=1");assert.throws(()=>verified(d))
 db.exec('DELETE FROM changes WHERE n=1');assert.throws(()=>verified(d))
 db.close()
 console.log('PASS missing, stale, changed, gap')
}
