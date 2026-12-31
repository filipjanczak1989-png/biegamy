import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {check,hash,reconcile} from './fence.mjs'
import {execFileSync} from 'node:child_process'
const git=(...args)=>execFileSync('git',['-C',process.argv[2],...args],{encoding:'utf8'}).trim()
export const version=git('rev-parse','HEAD')
if(!['db5785954e252a2d7feb81374f271eba37c54613'].includes(version))throw Error('HOLD release')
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
const {klub}=await load('klub')
const {dziennikBolu}=await load('bol')
function planProof(file){
 return using(file,true,d=>{
   const tables=['plan_biegow','odcinki_biegu','dopiski_planu','wykonania_planu','plany_wlasne','zgloszenia_bolu']
   const digest=tables.map(t=>[t,hash(JSON.stringify(d.prepare('SELECT * FROM '+t).all().map(row=>JSON.stringify(row)).sort()))])
   return hash(JSON.stringify(digest))
 })
}
function using(file,readOnly,fn){
 const d=new DatabaseSync(file,{readOnly})
 try{return fn(d)}finally{d.close()}
}
export function projection(path){
 const files=kop.plikiW(path)
 const read=(file,fields)=>using(file,true,d=>fields.map(sql=>d.prepare(sql).all().map(row=>Object.values(row))))
 // Compare effective roles, periods and scope versions, not just row counts.
 return {release:version,
  plans:planProof(files.klub),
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
   'SELECT konto,kiedy FROM czeslaw_wyczyszczono ORDER BY 1',
   'SELECT konto,rodzaj,od FROM czeslaw_alarmy ORDER BY 1,2',
   'SELECT konto,poziom,waga,od FROM czeslaw_ostroznosc ORDER BY 1'
  ])}
}
export function apply(g,e){
 const {org,user,coach}=e
 switch(e.kind){
   case 'grant':
     assert.ok(e.actor===user&&e.confirmed===true&&e.text&&e.scopes.length)
     assert.ok(g.trenerzy(SYSTEM,{org,zawodnik:user}).includes(coach))
     return g.udzielZgody(user,{org,odbiorca:coach,zakresy:e.scopes,tekst:e.text})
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
   let k
   try{
     for(const [i,e] of events.entries()){
       if(e.kind==='close'){
         assert.ok(e.confirmed===true&&e.actor===e.user&&e.time===now&&e.nr)
         assert.ok(g.spis(SYSTEM).konta.includes(e.user))
         using(files.klub,false,db=>{
           const guard=straz({db,zegar:clock})
           assert.equal(guard.wyjasnij(e.user,{nr:e.nr,powod:e.reason}),'zamkniete')
         })
       }else if(e.kind==='plan'){
         const {org,user,coach,q,op}=e
         assert.ok(e.actor===coach&&q.cel===user&&['zapisz','decyzjaBiegu'].includes(op))
         assert.ok(g.podopieczni(coach,org,'plan').includes(user))
         assert.equal(Date.now(),e.time)
         k??=klub(files.klub)
         const p={kontekst:()=>({org,konto:coach,rola:'trener'}),rozmowa:()=>coach}
         const r=k.terminy[op](p,coach,q)
         assert.equal(r.ponowienie,false)
         assert.equal(r.wersja,q.wersja+1)
       }else if(e.kind==='pain'){
         assert.ok(e.actor===e.user&&Date.now()===e.time)
         assert.ok(g.spis(SYSTEM).konta.includes(e.user))
         if(e.q.dlaTrenera){
           for(const z of ['bol','treningi'])assert.ok(g.podopieczni(e.coach,e.org,z).includes(e.user))
           assert.equal(JSON.parse(e.dla)[0],e.coach)
         }else assert.equal(e.dla,null)
         const p={kontekst:()=>({org:e.org,konto:e.user,rola:'zawodnik'}),
           zakresyRaportu:()=>({bol:true,treningi:true}),odbiorcaOceny:()=>e.dla}
         using(files.klub,false,d=>assert.equal(dziennikBolu(d).polecenia.zapiszBol(p,e.user,e.q).ponowienie,false))
       }else if(e.kind==='erase'){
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
   }finally{k?.zamknij();g.zamknij()}
   at('closed')
   for(const file of Object.values(files)){
     using(file,true,db=>assert.equal(db.prepare('pragma integrity_check').get().integrity_check,'ok'))
   }
   return projection(stage)
 },hooks)
 return result.status==='VERIFIED_OFFLINE'?{...result,stage}:result
}

// No durable permission bit. Each invocation must have current live evidence.
export async function guarded(ticket,ctx,source,channel,run){
 const denied={status:'HOLD'}
 if(ticket?.status!=='VERIFIED_OFFLINE'||!['startup','recommend','export'].includes(channel))return denied
 const current=()=>{
   try{
     const a=check(ctx,source)
     assert.deepEqual(projection(ticket.stage),a.h.projection)
     assert.deepEqual(check(ctx,source),a)
     return true
   }catch{return false}
 }
 if(!current())return denied
 const value=await run()
 return current()?{status:'OK',value}:denied
}
