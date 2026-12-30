for(const k of ['empty','partial','delay','429','lost','cut','token','expired','edit','dual','midnight','zone','year','dualChange','dualCorrect','zoneShift','separate','changed','repeat'])test(k,async t=>{
 const z=await lab(t),{x,icu,athlete}=z
 const start=Date.parse('2025-12-31T22:55Z'),recent=Date.now()-day
 const a=k==='year'?start:k==='midnight'?Date.parse(z.date(-2)+'T22:55Z'):recent
 const add=(start,meters,sec,opts)=>icu.dodaj('i7',start,meters,sec,opts)
 const id=add(a,7315,2580,{device_name:'Garmin A'})
 const dual=['dual','midnight','zone','dualChange','dualCorrect'].includes(k)
 const other=dual&&add(a+35000,7271,2561,{device_name:'COROS B',timezone:k==='zone'?'America/New_York':'Europe/Warsaw'})
 if(k==='separate')add(a+4*3600000,7315,2580,{device_name:'COROS B'})
 if(k==='partial')add(a-day,3012,941,{})
 const snap=async()=>{
  const ses=await athlete(),m=await x.dziennik(ses),s=await x.zeg(ses,{typ:'stan'})
  return {rows:m.wpisy.map(w=>[w.id,w.metry,w.czas,w.ruch,w.utc,w.strefa,w.urzadzenie]),warn:s.uwagi.map(w=>w.uwaga),error:s.polaczenie.blad,count:s.liczby.wDzienniku}
 }
 const pull=async()=>{x.czas.skok+=17*min;await x.pobierz(await athlete())}
 if(k==='empty')icu.awaria({kod:200,tresc:[]})
 if(k==='partial')icu.awaria({kod:200,tresc:[icu.osoba('i7').aktywnosci.get(id)]})
 if(k==='429')icu.awaria({kod:429,naglowki:{'Retry-After':'60'}})
 if(k==='cut')icu.awaria('cisza')
 if(k==='token')icu.zetony.clear()
 let stale
 if(k==='expired'){const s=await athlete();t.mock.timers.tick(31*min);stale=await x.kod(s,{typ:'synchronizuj'})}
 if(k==='expired')for(const u of Object.keys(x.zetony))x.zetony[u]=await x.s.zetonDla('sub-'+u)
 if(k==='delay'){
  const release=icu.wstrzymaj(),job=pull()
  await wait(250);release();await job
 }else if(k==='lost'){
  const ch=channel('http.server.request.start')
  let dropped=false,num=0;const who=await athlete()
  const lose=({request:req,response:res})=>{if(req.url==='/v1'&&++num===2&&req.method==='POST'&&!dropped){res.end=()=>{dropped=true;res.destroy()}}}
  ch.subscribe(lose)
  try{await x.pobierz(who)}catch(e){if(!dropped)throw e}finally{ch.unsubscribe(lose)}
  await z.s.zegarek().gotowe();stale=dropped
 }else await pull()
 if(k==='year'&&!(await snap()).rows.length)await x.polacz(await athlete(),'i7')
 const before=await snap()
 if(['repeat','year','edit','dualCorrect'].includes(k)){
  const s=await athlete()
  const fix=async()=>z.s.ok('koryguj',{wersja:(await x.dziennik(s)).wersja,dostawca:'intervals',id,operacja:'dystans',metry:7411},s)
  icu.zmien('i7',id,{distance:8100,moving_time:2600,elapsed_time:2700})
  if(k==='edit'){const unlock=icu.wstrzymaj(),p=pull();await wait(250);try{await fix()}finally{unlock()}await p}
  else await fix()
 }
 if(k==='dualChange'||k==='dualCorrect')icu.zmien('i7',other,{distance:8100,moving_time:2450,elapsed_time:2550,start_date:new Date(a+420000).toISOString(),start_date_local:'2026-01-02T12:07:00'})
 if(k==='zoneShift')icu.zmien('i7',id,{timezone:'America/New_York',start_date_local:'2026-01-02T06:00:00'})
 if(k==='changed')icu.zmien('i7',id,{start_date:new Date(a+120000).toISOString(),start_date_local:'2026-01-02T12:02:00',moving_time:2530})
 await x.restart()
 if(k==='token'){await z.tick(61);await x.polacz(await athlete(),'i7')}
 await pull();await pull()
 const after=await snap()
 record(k,{stale,before,after})
 if(k==='lost')assert.equal(stale,true)
 if(k==='expired')assert.equal(stale,401)
 assert.equal(after.rows.length,['separate','partial'].includes(k)?2:1)
 if(['repeat','year','edit','dualCorrect'].includes(k))assert.equal(after.rows[0][1],7411)
 else assert.ok(after.rows[0][1]===7315||dual&&after.rows[0][1]===7271)
})
