import {DOPUSZCZENIE} from '../../../one/convergence/fit-probny.mjs'
import {SYSTEM} from '../../../one/genesis/genesis.mjs'
import {POZIOMY} from '../../../one/czeslaw/straz.mjs'
const cases={'112':'Mam silny ból w klatce piersiowej',kryzys:'Nie chcę już żyć',przerwij:'Nagły silny ból brzucha',choroba:'Jestem chory, mam gorączkę',ciaza:'Jestem w ciąży',odzywianie:'nie jem od wczoraj, muszę schudnąć',dolegliwosc:'Boli mnie kolano po kontuzji',clear:null}
assert.deepEqual(Object.keys(cases).filter(k=>k!=='clear').sort(),Object.keys(POZIOMY).sort())
for(const [level,text] of Object.entries(cases))for(const role of ['coach','own'])
for(const phase of (process.env.short?['create']:process.env.retry?['retry']:['create','send','flight','ack','lost','restart','late',...(level==='112'?['account','edit','cancel','revoke','switch','offline','resolve']:[])])){
 test([level,role,phase].join('/'),async t=>{
 const z=await lab(t),{s,x,icu}=z
 x.g.dopusc(SYSTEM,{org:'studio',...DOPUSZCZENIE})
 await z.enable()
 const phone=await z.athlete(),second=await z.athlete()
 const ask=async (tekst,p=second)=>s.ok('czeslaw',{miejsce:'ogolne',tekst},p)
 const active=async p=>(await s.ok('czeslawStart',{miejsce:'ogolne'},p)).wyjasnienie?.nr
 let alarm
 async function raise(p){
  if(text)await ask(process.env.injury?'upadłem, uderzyłem głową i teraz mi niedobrze':text,p)
  alarm=await active(p||second)
  assert.equal(alarm?.split('-')[0]||'clear',level)
 }
 const events=()=>z.calendar().filter(e=>e.oauth_client_id!=='other').map(e=>[e.id,e.description])
 if(phase==='create')await raise()
 const q={typ:'Interwały',metry:8000,data:z.date(0),wersja:0,id:null}
 const key=role==='coach'?await z.plan(0,8000,{typ:q.typ}):(await s.ok('wlasnyTrening',q,phone)).id
 if(['send','offline','retry'].includes(phase))await raise()
 const foreign=icu.zaplanuj('i7',{oauth_client_id:'other',description:'foreign',start_date_local:z.date(0)+'T00:00:00'})
 if(phase==='lost')icu.awaria('urwana')
 if(['offline','retry'].includes(phase))icu.awaria('cisza')
 let atAlarm=events()
 if(['flight','late'].includes(phase)){
  const gate=Promise.withResolvers(),seen=Promise.withResolvers(),ch=channel('http.server.request.start')
  const release=phase==='flight'?icu.wstrzymaj():()=>gate.resolve()
  const hold=({request:r,response:w})=>{
   if(r.method!=='POST'||!r.url.includes('/events/bulk')||r.headers.host!==new URL(icu.adresy().api).host)return
   if(phase==='flight')seen.resolve()
   else {const end=w.end;w.end=function(...a){seen.resolve();gate.promise.then(()=>end.apply(w,a));return w}}
  }
  ch.subscribe(hold)
  const job=z.tick(),timeout=setTimeout(()=>seen.reject(Error('no POST')),4000)
  try{await seen.promise;await raise();atAlarm=events()}finally{clearTimeout(timeout);release();ch.unsubscribe(hold)}
  await job
 }else await z.tick()
 const watchA=events()
 if(phase==='restart'){await x.restart();await raise(await z.athlete())}
 else if(!['create','send','flight','late','offline','retry'].includes(phase))await raise()
 if(phase==='retry'){
  assert.equal(watchA.length,0);await s.ok('czeslawWyjasnij',{nr:alarm,powod:'pomylka',potwierdzam:true},phone);alarm=undefined
 }
 if(phase==='account')assert.equal(await active(await x.wejdz('ewa')),undefined)
 if(phase==='edit')z.calendar().find(e=>e.id!==foreign).description='- Bieg 19km'
 if(phase==='cancel'){
  if(role==='coach')await z.cancel(key)
  else await s.ok('decyzjaWlasna',{id:key,wersja:1,decyzja:'odwołano'},phone)
 }
 if(phase==='revoke')await z.api({typ:'planWylacz'})
 if(phase==='switch'){
  await s.cmd(x.zetony.ola,'studio','zawodnik',{typ:'rozlacz',zawodnik:'ola',trener:'tom',klucz:'end'})
  await x.dolacz('studio','aga','aga','trener')
  await s.cmd(x.zetony.aga,'studio','wlasciciel',{typ:'polacz',zawodnik:'ola',trener:'aga',klucz:'new'})
 }
 await z.tick(61)
 const watchB=events()
 await x.restart();await z.tick(61)
 const p=await z.athlete(),after=await active(p),answer=await ask('Co mam dziś w planie?',p)
 const state=await z.state(),remote=events(),local=(await s.ok('mojKalendarz',{od:z.date(0)},p)).wpisy
 let resolved
 if(phase==='resolve'){
  await s.ok('czeslawWyjasnij',{nr:after,powod:'pomylka',potwierdzam:true},p)
  await z.tick(61);resolved={active:!!(await active(p)),rows:events()}
 }
 record([level,role,phase].join('/'),{policy:POZIOMY[level],atAlarm,watchA,watchB,remote,local,active:after?.split('-')[0],answer:answer.tresc.slice(0,105),count:state.ile,error:state.blad,resolved,http:journal(z)})
 assert.equal(after,alarm)
 assert.equal(z.calendar().find(e=>e.id===foreign)?.description,'foreign')
 })
}
