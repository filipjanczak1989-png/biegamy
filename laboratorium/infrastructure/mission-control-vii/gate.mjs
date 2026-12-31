// Offline decision only. Witness functions represent independent, live, fenced stores.
import {createHmac,randomUUID,createHash} from 'node:crypto'
import {readFileSync,mkdtempSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {isDeepStrictEqual as same} from 'node:util'
export const digest=p=>createHash('sha256').update(readFileSync(p)).digest('hex')
export const sign=(key,nonce,state)=>createHmac('sha256',key).update(JSON.stringify([nonce,state])).digest('hex')
function requireState(ok,code){if(!ok)throw Error(code)}
function evidence(c){
 const nonce=randomUUID()
 const answers=c.keys.map((key,i)=>{
   const r=c.readers[i]?.(nonce)
   requireState(r&&r.mac===sign(key,nonce,r.state),'no-proof')
   return r.state
 })
 requireState(answers.length===2&&same(answers[0],answers[1]),'conflict')
 const a=answers[0]
 requireState(a?.site===c.site&&a.release===c.release&&Number.isSafeInteger(a.rev)&&a.rev>0,'origin')
 // Separately pinned recovery checkpoint. A floor from the backup itself is forbidden.
 requireState(Number.isSafeInteger(c.floor)&&c.floor>0&&a.rev>=c.floor,'rollback')
 requireState(a.phase==='sealed','pending')
 requireState(Number.isSafeInteger(c.wall)&&Number.isSafeInteger(a.utc)&&Math.abs(c.wall-a.utc)<=60000,'clock')
 requireState(Number.isSafeInteger(a.epoch)&&a.epoch>0&&a.cut<=a.utc&&Number.isSafeInteger(a.cut),'cut')
 return a
}
export function epoch(path,names){
 return names.map(n=>{
   const d=new DatabaseSync(path+'/'+n+'.sqlite',{readOnly:true})
   try{return d.prepare('SELECT seq FROM mc7_barrier').get().seq}finally{d.close()}
 })
}
export function attempt(c){
 let step='proof'
 try{
   const a=evidence(c),{kop,secret}=c
   step='manifest'
   requireState(a.manifest===digest(c.copy+'/manifest.json'),'wrong-copy')
   const w=kop.sprawdzKopie(c.copy,{klucz:secret})
   requireState(w.ok&&w.manifest.commit===a.release&&w.manifest.czas===a.cut,'snapshot')
   step='epoch'
   requireState(epoch(c.copy,kop.BAZY).every(x=>x===a.epoch),'mixed')
   step='restrictions'
   const reg=kop.czytajRejestr(c.replica,{klucz:secret})
   requireState(same(c.glowa(reg),a.head),'ledger')
   step='restore'
   const dest=mkdtempSync(c.scratch+'/offline-')
   const info=kop.odtworz({kopia:c.copy,cel:dest,rejestr:reg,dowod:a.head,zegar:()=>a.utc,klucz:secret})
   requireState(info.kwarantanna===false,'quarantine')
   step='check'
   for(const p of Object.values(kop.plikiW(dest))){
     const d=new DatabaseSync(p,{readOnly:true})
     try{requireState(d.prepare('PRAGMA integrity_check').get().integrity_check==='ok','integrity')}finally{d.close()}
   }
   c.beforeFinal?.(dest)
   step='recheck'
   requireState(same(a,evidence(c)),'changed')
   return {status:'OFFLINE_ONLY',dest}
 }catch(e){return {status:'HOLD',step,reason:e.code??e.message}}
}
