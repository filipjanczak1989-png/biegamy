for(const k of ['phantom','partial','delay','lost','cut','429','token','expired','edit','conflict'])test(k,async t=>{
 const z=await lab(t),{icu,x}=z
 await z.enable()
 const id=await z.plan(3,5000);await z.plan(4,7000)
 const cal=icu.osoba('i7').kalendarz
 const foreign=icu.zaplanuj('i7',{oauth_client_id:'external',external_id:'external',start_date_local:z.date(3)+'T09:00:00',description:'other'})
 const snap=async()=>{
  const s=await z.state()
  return {count:s.ile,error:!!s.blad,rows:z.calendar().filter(e=>e.id!==foreign).map(e=>[e.id,e.start_date_local,e.description]),other:cal.get(foreign)?.description==='other',requests:journal(z)}
 }
 const ch=channel('http.server.request.start')
 let hit=0,stale
 function intercept({request:r,response:s}){
  if(r.headers.host!==new URL(icu.adresy().api).host||!r.url.includes('/events'))return
  const end=s.end
  s.end=function(data,...args){
   if(!hit&&r.method==='POST'&&['partial','phantom','conflict'].includes(k)){
    const rows=JSON.parse(data)
    assert.equal(rows.length,2)
    if(k==='conflict')cal.get(rows[0].id).description='- Bieg 19km'
    else for(const row of rows.slice(k==='partial'?1:0))cal.delete(row.id)
    hit++
   }else if(!hit&&r.method==='GET'&&k==='delay'){data='[]';hit++}
   return end.call(this,data,...args)
  }
 }
 if(k==='cut')icu.awaria('cisza')
 if(k==='lost')icu.awaria('urwana')
 if(k==='429')icu.awaria({kod:429,naglowki:{'Retry-After':'60'}})
 if(k==='token')icu.zetony.clear()
 if(k==='expired'){const a=await z.athlete();t.mock.timers.tick(31*min);stale=await x.kod(a,{typ:'stan'})}
 if(k==='expired')for(const u of Object.keys(x.zetony))x.zetony[u]=await x.s.zetonDla('sub-'+u)
 if(k==='edit'){
  await z.tick()
  const e=z.calendar().find(e=>e.description==='- Bieg 5km')
  assert.ok(e)
  await z.plan(3,6000,{id})
  e.description='- Bieg 19km'
 }
 ch.subscribe(intercept)
 try{await z.tick()}finally{ch.unsubscribe(intercept)}
 const before=await snap()
 await x.restart()
 if(k==='token'){await x.pobierz(await z.athlete());await z.tick(61);assert.equal((await z.api({typ:'stan'})).polaczenie.stan,'wygaslo');await x.polacz(await z.athlete(),'i7');await z.enable()}
 await z.tick(61);await z.tick(17)
 const after=await snap()
 record(k,{hit,stale,before,after})
 if(['phantom','partial','delay','conflict'].includes(k))assert.equal(hit,1)
 if(k==='expired')assert.equal(stale,401)
 assert.ok(before.other&&after.other)
 if(k==='edit'||k==='conflict')assert.ok(after.error&&after.rows.some(e=>e[2]==='- Bieg 19km'),'remote conflict not surfaced')
 else{
  assert.ok(before.count<=before.rows.length)
  assert.equal(after.count,2)
  assert.deepEqual(after.rows.map(e=>e[2]).sort(),['- Bieg 5km','- Bieg 7km'])
 }
})
