import {DatabaseSync} from 'node:sqlite'
for(const [id,client,collision] of [['H0','other',false],['H1','other',true],['H2',null,true]]){
 test(id+' legacy ownership',async t=>{
  const z=await lab(t),{s,x,icu}=z
  await z.plan(2,8000)
  const key='00000000-0000-4000-8000-000000000001'
  await s.stop()
  const db=new DatabaseSync(s.pliki.klub)
  try{
   db.prepare("INSERT INTO dawne(org,konto,rodzaj,id,dzien,inny,stan,odcisk,dane) VALUES('studio','ola','plan',?,?,NULL,'kalendarz/1','x','{}')").run(key,z.date(2))
  }finally{db.close()}
  x.g=await s.start()
  for(const k of ['ola','tom'])x.zetony[k]=await s.zetonDla('sub-'+k)
  const entry={external_id:key,oauth_client_id:'biegamy-run',start_date_local:z.date(2)+'T00:00:00',name:'Spokojny · BiegaMy',description:'- Bieg 8km'}
  const old=icu.zaplanuj('i7',entry)
  const foreign=extra(z,entry,client,collision?key:'independent')
  const snapshot=structuredClone(z.calendar().find(e=>e.id===foreign))
  assert.ok(snapshot)
  await z.enable()
  const ids=()=>z.calendar().map(e=>e.id)
  const first=ids()
  await x.restart();await z.tick(61)
  record(id,{client,collision,old,foreign,first,after:ids(),http:journal(z)})
  assert.deepEqual(z.calendar().find(e=>e.id===foreign),snapshot)
  assert.ok(!ids().includes(old))
 })
}
