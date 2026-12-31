import './offline.mjs'
import test from 'node:test'
import {recover,kop,projection,version,now} from './one.mjs'
import {archive,witness,hash} from './fence.mjs'
import {randomBytes} from 'node:crypto'
import {cpSync,writeFileSync,readFileSync,mkdtempSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
const dir=process.argv[3]
const {ids,coach,trainers}=await import(dir+'/code/team.mjs')
const {org,scope,plan}=await import(dir+'/code/helpers.mjs')
const key=()=>randomBytes(32).toString('hex')
export function seal(base,live,events){
 const root=mkdtempSync(dir+'/test-'),secret=key()
 const backup=kop.zrobKopie({pliki:kop.plikiW(base),cel:root+'/copies',commit:version,klucz:secret,zegar:()=>now-1000})
 cpSync(backup.katalog,root+'/old',{recursive:true})
 const anchor=hash(readFileSync(root+'/old/manifest.json'))
 const reg=kop.zapiszRejestr(root+'/native',[],{klucz:secret,zegar:()=>now})
 const ctx={key:key(),secret,anchor,release:version,revision:0,authority:witness(root+'/head',key())}
 ctx.authority.init(anchor)
 const a=archive(ctx,events,reg,projection(live))
 writeFileSync(root+'/log',JSON.stringify(a.rows))
 ctx.authority.confirm(a.head,0)
 return {ctx,root}
}
if(process.argv[4]==='batch')test('RC37',t=>{
 t.mock.timers.enable({apis:['Date'],now})
 const core=[],grant=[],close=[],plans=[]
 const db=new DatabaseSync(dir+'/base/klub.sqlite',{readOnly:true})
 for(const [i,user] of ids.entries()){
   const e={org,user,coach:coach(i)},next=trainers[(Math.floor(i/50)+1)%10]
   switch(i%5){
   case 0:core.push({kind:'alarm',user,time:now,level:'112'});break
   case 1:core.push({...e,kind:'revoke',scopes:scope});break
   case 2:core.push({...e,kind:'coach',next});grant.push({kind:'grant',user,org,coach:next,scopes:scope,actor:user,confirmed:true,text:'proba-zgody'});break
   case 3:{
     const a=db.prepare('select rodzaj,od from czeslaw_alarmy where konto=?').get(user)
     close.push({kind:'close',user,actor:user,confirmed:true,nr:a.rodzaj+'-'+a.od,time:now,reason:'pomylka'})
     break
   }
   case 4:plans.push({...e,kind:'plan',time:now,actor:e.coach,op:'zapisz',q:plan(user,2300,1,1)})
   }
 }
 db.close()
 const probe=(name,events,src,ok=false,hook)=>{
   const {ctx,root}=seal(dir+'/base',dir+'/'+src,events)
   const r=recover(ctx,root,root,{at:hook})
   console.log(name,r.status,r.reason?.slice(0,95)??'')
   assert.equal(r.status,ok?'VERIFIED_OFFLINE':'HOLD')
   if(ok)cpSync(r.stage,dir+'/'+name,{recursive:true,errorOnExist:true,force:false})
   else assert.ok(!r.stage)
 }
 probe('shortened',[...core,...plans],'sub',true)
 probe('grantFirst',[...core,...grant,...close],'full',true)
 probe('closeFirst',[...core,...close,...grant],'full',true)
 probe('missingPlans',core,'sub')
 probe('missingOne',[...core,...plans.slice(1)],'sub')
 probe('missingGrant',[...core,...close],'full')
 probe('missingClose',[...core,...grant],'full')
 probe('wrongAlarm',[{...close[0],nr:'112-0'}],'full')
 probe('unconfirmed',[{...close[0],confirmed:false}],'full')
 probe('wrongActor',[core[2],{...grant[0],actor:'piotr'}],'full')
 probe('stalePlan',[{...plans[0],q:{...plans[0].q,wersja:0}}],'sub')
 probe('interrupt',[...core,...plans],'sub',false,n=>{if(n==='event-350')throw Error('interrupt')})
})
