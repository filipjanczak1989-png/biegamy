// Obserwacja oddzielna od pomiarów. Dekorator kolejki działa tylko w potomku.
import {registerHooks} from 'node:module'
registerHooks({load(url,ctx,next){
 const r=next(url,ctx)
 if(url.endsWith('/one/serwer.mjs')&&process.env.MC5_LOCAL_FAULT==='yes'){
   const src=Buffer.from(r.source).toString()
   const marker='zwolnij=await raporty.wejdz(()=>res.destroyed)??(()=>{})'
   if(!src.includes(marker))throw Error('wrong revision')
   return {...r,source:src.replace(marker,marker+"\n        if(q.labFail)throw Object.assign(Error('LAB synthetic failure'),{kod:500})")}
 }
 if(!url.endsWith('/one/kolejka-raportow.mjs'))return r
 const src=Buffer.from(r.source).toString()
 if(!src.includes('export function kolejkaRaportow('))throw Error('wrong revision')
 return {...r,source:src.replace('export function kolejkaRaportow(','function original(')+`
 export function kolejkaRaportow(...args){
   const q=original(...args),enter=q.wejdz
   let current=0,id=0
   q.wejdz=async(...a)=>{
     const job=++id,t=performance.now()
     console.log('TRACE',job,'in',q.stan().czekaja)
     const release=await enter(...a)
     if(!release){console.log('TRACE',job,'skip');return null}
     console.log('TRACE',job,'start',++current,Math.round(performance.now()-t))
     let done=false
     return ()=>{if(!done){done=true;console.log('TRACE',job,'end',--current)}release()}
   }
   return q
 }`}
}})
