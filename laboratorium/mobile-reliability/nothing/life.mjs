test('L42 rolling calendar',async t=>{
 const z=await lab(t),expected=[],snapshots=[]
 await z.enable()
 for(let n=0;n<42;n++){
   const km=4+n%6, date=z.date(n+2)
   z.x.czas.skok=n*day+60*min
   const key=await z.plan(n+2,km*1000)
   if(n%9===2)z.icu.awaria('urwana')
   if(n%9===4)z.icu.awaria({kod:503})
   await z.tick(2)
   if(n%7===5)await z.x.restart()
   if(n===21)await z.x.pobierz(await z.athlete())
   await z.tick(61)
   if(n%10===6){await z.cancel(key);await z.tick(61)}
   else expected.push(date+' - Bieg '+km+'km')
   const actual=z.calendar().map(e=>e.start_date_local.slice(0,10)+' '+e.description).sort()
   snapshots.push([n,expected.length,actual.length])
   if(actual.join()!=expected.join())record('diff',{n,missing:expected.filter(x=>!actual.includes(x)),extra:actual.filter(x=>!expected.includes(x))})
 }
 await z.x.restart();await z.tick(61)
 const actual=z.calendar().map(e=>e.start_date_local.slice(0,10)+' '+e.description).sort()
 record('L42',{expected,actual,snapshots,unique:new Set(z.calendar().map(x=>x.external_id)).size})
 assert.deepEqual(actual,expected)
 assert.equal(new Set(z.calendar().map(x=>x.external_id)).size,expected.length)
})
for(const [id,kind] of [['N1','partial'],['N2','swapped'],['N3','malformed'],['N4','replay'],['N7','phantom']]){
 test(id+' '+kind,async t=>{
  const z=await lab(t);await z.enable();await z.plan(3,5000);await z.plan(4,7000)
  z.icu.awaria({kod:503});await z.tick()
  const list=z.x.baza(db=>db.prepare('SELECT numer,dzien FROM intervals_plan ORDER BY dzien').all().map((w,i)=>({id:900+i,external_id:w.numer,start_date_local:w.dzien+'T00:00:00'})))
  assert.equal(list.length,2)
  if(kind==='partial')list.pop()
  if(kind==='swapped')list.reverse()
  if(kind==='malformed')list[1].id='1.5'
  if(kind==='replay')list.push({...list[0]})
  z.icu.awaria({kod:200,tresc:list});await z.tick(17)
  const s=await z.state(),before=[s.ile,!!s.blad,z.calendar().length]
  await z.x.restart();await z.tick(61)
  record(id,{kind,before,after:[(await z.state()).ile,z.calendar().length]})
  if(['swapped','phantom'].includes(kind))assert.equal(s.ile,before[2],'phantom acceptance without calendar writes');else{assert.deepEqual(before,[0,true,0]);assert.equal(z.calendar().length,2)}
 })
}
test('N5 delayed ACK',async t=>{
 const z=await lab(t);await z.enable();await z.plan(3,6000)
 const release=z.icu.wstrzymaj(),job=z.tick()
 await wait(1600)
 const pending=z.calendar().length
 release();await job
 const after=[(await z.state()).ile,z.calendar().length]
 record('N5',{pending,after})
 assert.equal(pending,0);assert.deepEqual(after,[1,1])
})
test('N6 reverse a real batch after calendar commit',async t=>{
 const z=await lab(t);await z.enable();await z.plan(3,5000);await z.plan(4,7000)
 const ch=channel('http.server.request.start')
 let reversed=false
 function hold({request:req,response:res}){
  if(req.method!=='POST'||!req.url.includes('/events/bulk?')||req.headers.host!==new URL(z.icu.adresy().api).host)return
  const end=res.end
  res.end=function(data,...args){
    const rows=JSON.parse(data)
    if(Array.isArray(rows)&&rows.length===2){reversed=true;rows.reverse()}
    return end.call(this,JSON.stringify(rows),...args)
  }
 }
 ch.subscribe(hold)
 try{await z.tick(2)}finally{ch.unsubscribe(hold)}
 await z.x.restart();await z.tick(61)
 const s=await z.state()
 record('N6',{reversed,count:s.ile,dates:z.calendar().map(e=>[e.start_date_local,e.description])})
 assert.ok(reversed);assert.equal(s.ile,2);assert.equal(z.calendar().length,2)
})
