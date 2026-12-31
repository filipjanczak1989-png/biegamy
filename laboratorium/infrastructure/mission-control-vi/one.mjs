import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {reconcile} from './fence.mjs'
import {execFileSync} from 'node:child_process'
const git=(...args)=>execFileSync('git',['-C',process.argv[2],...args],{encoding:'utf8'}).trim()
export const version=git('rev-parse','HEAD')
if(!['db5785954e252a2d7feb81374f271eba37c54613','1be6c32d59284d9fdf43d66a33899b4943c09a76'].includes(version))throw Error('HOLD release')
assert.equal(git('status','--porcelain','--','one'),'','dirty product')
export const load=p=>import(pathToFileURL(process.argv[2]+'/one/'+p+'.mjs'))
export const {genesis,SYSTEM}=await load('genesis/genesis')
export const {ZAKRESY}=await load('genesis/zdarzenia')
export const {straz}=await load('czeslaw/straz')
export const kop=await load('hosting/kopie')
export const {glowa}=await load('hosting/usuniecia')
const {sladyZdrowia}=await load('convergence/dane-osobowe')
export const day=86400000,now=Date.UTC(2026,11,23,17)
const clock=()=>now
function using(file,readOnly,fn){
 const d=new DatabaseSync(file,{readOnly})
 try{return fn(d)}finally{d.close()}
}
export function projection(path){
 const files=kop.plikiW(path)
 const read=(file,fields)=>using(file,true,d=>fields.map(sql=>d.prepare(sql).all().map(row=>Object.values(row))))
 // Compare effective roles, periods and scope versions, not just row counts.
 return {release:version,
  auth:read(files.genesis,[
   'SELECT id,stan FROM g_konta WHERE id NOT IN (SELECT konto FROM g_usuniecia) ORDER BY 1',
   'SELECT id,stan FROM g_organizacje ORDER BY 1',
   'SELECT org,konto,rola,stan,wersja FROM g_czlonkostwa ORDER BY 1,2,3',
   'SELECT org,zawodnik,trener,stan,wersja FROM g_relacje ORDER BY 1,2,3',
   'SELECT org,zawodnik,odbiorca,zakres,wersja,stan FROM g_zgody ORDER BY 1,2,3,4,5',
   'SELECT konto,kategoria,stan,wersja FROM g_zdrowie ORDER BY 1,2',
   'SELECT konto FROM g_usuniecia ORDER BY 1'
  ]),
  protection:read(files.klub,[
   'SELECT konto,rodzaj,od FROM czeslaw_alarmy ORDER BY 1,2',
   'SELECT konto,poziom,waga,od FROM czeslaw_ostroznosc ORDER BY 1'
  ])}
}
export function apply(g,e){
 const {org,user,coach}=e
 switch(e.kind){
   case 'revoke':
     assert.ok(e.scopes.length&&e.scopes.every(s=>ZAKRESY.includes(s)))
     return g.cofnijZgody(user,{org,odbiorca:coach,zakresy:e.scopes})
   case 'coach':
     return g.zmienTrenera(SYSTEM,{org,zawodnik:user,z:coach,na:e.next})
   case 'club':
     g.odbierzRole(e.owner,{org,konto:user,rola:'zawodnik',powod:'transfer'})
     g.nadajRole(e.owner,{org:e.next,konto:user,rola:'zawodnik'})
     return g.polaczZTrenerem(e.owner,{org:e.next,zawodnik:user,trener:e.target})
   default:throw Error('unsupported restriction')
 }
}
export function recover(ctx,source,lab,hooks={}){
 // Isolated scratch directory. Never merge partial output. Never start a listener.
 let stage
 const result=reconcile(ctx,source,({events,h},hooks)=>{
   const at=name=>hooks.at?.(name,stage)
   const rejestr=kop.czytajRejestr(source+'/native',{klucz:ctx.secret})
   assert.deepEqual(glowa(rejestr),h.registry)
   stage=mkdtempSync(lab+'/offline-')
   const info=kop.odtworz({kopia:source+'/old',cel:stage,rejestr,dowod:h.registry,klucz:ctx.secret,zegar:clock})
   assert.equal(info.commit,version)
   assert.equal(info.kwarantanna,false)
   at('restored')
   const files=kop.plikiW(stage)
   const g=genesis(files.genesis,{zegar:clock})
   try{
     for(const [i,e] of events.entries()){
       if(e.kind==='erase'){
         assert.ok(!g.spis(SYSTEM).konta.includes(e.user))
       }else if(e.kind==='health'){
         assert.equal(g.zdrowie(e.user)[e.scope].stan,'cofnieta')
         assert.deepEqual(sladyZdrowia(files,e.user,e.scope),[])
       }else if(e.kind==='alarm'){
         assert.ok(g.spis(SYSTEM).konta.includes(e.user))
         assert.ok(e.time>=info.czas&&e.time<=now&&e.level==='112')
         using(files.klub,false,db=>{
           const guard=straz({db,zegar:()=>e.time})
           db.exec('BEGIN IMMEDIATE')
           guard.zapisz(e.user,e.level)
           at('alarm-uncommitted')
           db.exec('COMMIT')
         })
         // Read from a different connection. In-memory fallback is insufficient.
         using(files.klub,false,db=>assert.equal(straz({db,zegar:clock}).stan(e.user)?.poziom,e.level))
       }else apply(g,e)
       at('event-'+i)
     }
     assert.ok(g.sprawdz().ok)
   }finally{g.zamknij()}
   at('closed')
   for(const file of Object.values(files)){
     using(file,true,db=>assert.equal(db.prepare('pragma integrity_check').get().integrity_check,'ok'))
   }
   return projection(stage)
 },hooks)
 return result.status==='VERIFIED_OFFLINE'?{...result,stage}:result
}
