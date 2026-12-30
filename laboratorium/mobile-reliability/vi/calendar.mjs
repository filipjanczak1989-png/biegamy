for(const k of ['control','distance','hour','zone','move','both','remove','cancel','lostCancel','fakeCancel','bothDelete'])test(k,async t=>{
 const z=await lab(t),{x,icu}=z
 await z.enable()
 const id=await z.plan(3,5000,{pora:'rano'})
 const map=icu.osoba('i7').kalendarz
 const snapshot=async()=>{
  const plan=await z.s.ok('mojKalendarz',{od:z.date(3)},await z.athlete())
  const s=await z.state()
  return {local:plan.wpisy,remote:z.calendar().map(e=>[e.id,e.start_date_local,e.timezone,e.description]),count:s.ile,error:s.blad,requests:journal(z)}
 }
 const ch=channel('http.server.request.start')
 let hit=false
 function intercept({request:r,response:s}){
  if(r.headers.host!==new URL(icu.adresy().api).host||!r.url.includes('/events')||r.method!=='POST')return
  const end=s.end
  s.end=function(data,...args){
   if(!hit){
    const row=map.get(JSON.parse(data)[0].id)
    if(k==='distance')row.description='- Bieg 19km'
    if(k==='hour')row.start_date_local=z.date(3)+'T19:00:00'
    if(k==='zone')row.timezone='America/New_York'
    if(k==='move')row.start_date_local=z.date(4)+'T00:00:00'
    hit=true
   }
   return end.call(this,data,...args)
  }
 }
 ch.subscribe(intercept);try{await z.tick()}finally{ch.unsubscribe(intercept)}
 assert.ok(hit)
 const initial=await snapshot(),e=z.calendar()[0]
 if(k==='both'){await z.plan(3,6000,{id,pora:'wieczorem'});e.description='- Bieg 19km'}
 if(k==='remove'||k==='bothDelete')map.delete(e.id)
 if(k==='bothDelete')await z.plan(3,6000,{id})
 if(k.toLowerCase().includes('cancel'))await z.cancel(id)
 if(k==='lostCancel')icu.awaria('urwana')
 if(k==='fakeCancel')icu.awaria({kod:200,tresc:{eventsDeleted:0}})
 await z.tick()
 const pending=await snapshot()
 await x.restart();await z.tick(61);const restart=await snapshot()
 await z.tick(1441);await z.tick(17)
 record(k,{initial,pending,restart,end:await snapshot()})
})
