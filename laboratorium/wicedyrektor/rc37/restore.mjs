import {recover,kop,projection,version,now as recoveryTime} from '../../infrastructure/mission-control-vi/one.mjs'
import {archive,witness,hash} from '../../infrastructure/mission-control-vi/fence.mjs'
import {ids,coach,now as july,trainers} from '../rc36/team.mjs'
import {org,scope} from '../rc36/helpers.mjs'
import {randomBytes} from 'node:crypto'
import {cpSync,writeFileSync,readFileSync,mkdtempSync} from 'node:fs'
import assert from 'node:assert/strict'
const now=process.env.JULY?july:recoveryTime
const dir=process.argv[3],root=mkdtempSync(dir+'/test-')
const key=()=>randomBytes(32).toString('hex'),secret=key()
const backup=kop.zrobKopie({pliki:kop.plikiW(dir+'/base'),cel:root+'/copies',commit:version,klucz:secret,zegar:()=>now-1000})
cpSync(backup.katalog,root+'/old',{recursive:true})
const anchor=hash(readFileSync(root+'/old/manifest.json'))
const reg=kop.zapiszRejestr(root+'/native',[],{klucz:secret,zegar:()=>recoveryTime})
const core=[],grant=[],close=[]
for(const [i,user] of ids.entries()){
 const e={org,user,coach:coach(i)},next=trainers[(Math.floor(i/50)+1)%10]
 switch(i%5){
 case 0:core.push({kind:'alarm',user,time:now,level:'112'});break
 case 1:core.push({...e,kind:'revoke',scopes:scope});break
 case 2:core.push({...e,kind:'coach',next});grant.push({kind:'grant',user,org,coach:next,scopes:scope});break
 case 3:close.push({kind:'close',user});break
 }
}
const full=projection(dir+'/full'),sub=projection(dir+'/sub')
const cases=[]
function probe(name,events,expected,variant=''){
 const ctx={key:key(),secret,anchor,release:version,revision:0,authority:witness(root+'/'+name,key())}
 ctx.authority.init(anchor)
 const a=archive(ctx,events,reg,expected)
 if(variant!=='pending')ctx.authority.confirm(a.head,0)
 writeFileSync(root+'/log',JSON.stringify(variant==='short'?a.rows.slice(0,-1):a.rows))
 let applied=0
 const result=recover(ctx,root,root,{at:n=>{if(n.startsWith('event-'))applied++;if(variant==='interrupt'&&applied===150)throw Error('interrupted')}})
 if(name==="supported")console.log(result.reason?.slice(0,350))
 const status=result.status,reason=result.reason?.slice(0,90)??'-'
 cases.push({name,events:events.length,applied,status,reason})
 console.log(cases.at(-1))
 if(result.stage&&name==='supported')cpSync(result.stage,dir+'/restored',{recursive:true,errorOnExist:true,force:false})
 if(status==='HOLD')assert.ok(!result.stage)
}
probe('supported',core,sub)
probe('fullGrantFirst',[...core,...grant,...close],full)
probe('fullCloseFirst',[...core,...close,...grant],full)
probe('missingChanges',core,full)
probe('short',core,sub,'short')
probe('pending',core,sub,'pending')
probe('interrupt',core,sub,'interrupt')
probe('retry',core,sub)
writeFileSync('cases.json',JSON.stringify(cases,null,2)+'\n')
