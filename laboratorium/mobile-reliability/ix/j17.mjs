import {DatabaseSync} from 'node:sqlite'
import {DOPUSZCZENIE} from '../../../one/convergence/fit-probny.mjs'
import {SYSTEM} from '../../../one/genesis/genesis.mjs'
for(const fault of [false,true])for(const sent of [false,true])test('J17 '+JSON.stringify({fault,sent}),async t=>{
 const z=await lab(t),{s,x}=z
 const admit=()=>x.g.dopusc(SYSTEM,{org:'studio',...DOPUSZCZENIE})
 admit()
 await z.enable()
 const a=await z.athlete()
 const ask=(tekst,p)=>s.post('czeslaw',{miejsce:'ogolne',tekst},p)
 const plan=p=>ask('Jaki mam dziś trening?',p)
 await z.plan(0,6200,{typ:'Interwały'})
 const before=await plan(a)
 if(sent)await z.tick()
 const cal=()=>z.calendar().map(e=>[e.id,e.description])
 const initial=cal()
 const rev=(await s.surowe('kontekst',{},a)).j.rewizja
 const db=new DatabaseSync(s.pliki.klub)
 let alarm
 try{
 if(fault)db.exec('BEGIN IMMEDIATE')
 alarm=await s.surowe('czeslaw',{miejsce:'ogolne',tekst:'Mam silny ból w klatce piersiowej'},a,rev)
 }finally{db.close()}
 await x.restart()
 const b=await z.athlete()
 const after=await plan(b)
 const flag=(await s.ok('czeslawStart',{miejsce:'ogolne'},b)).wyjasnienie?.nr||null
 await z.tick(15)
 const first=cal()
 await z.tick(60)
 const final=cal()
 const report={fault,sent,before:before.j,initial,http:alarm.s,response:alarm.j,newSession:a!==b,after:after.j,flag,first,final,journal:journal(z)}
 console.log('OBS',JSON.stringify(report))
 assert.match(before.j.tresc,/6,2 km/);assert.ok(a!==b)
 assert.ok(flag&&after.j.zdrowie&&(!sent?final.length===0:journal(z).every((m,i)=>!i||m!=='POST')),'protection or export')
})
