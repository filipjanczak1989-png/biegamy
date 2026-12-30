import {DatabaseSync} from 'node:sqlite'
for(const [id,client,collision,known=true] of [['H0','other',false],['H1','other',true],['H2',null,true],['H3','other',true,false],['H4',null,true,false],['H5','other',false,false]]){
 test(id+' legacy ownership',async t=>{
  const z=await lab(t,known?{klientDawny:"biegamy-run"}:{}),{s,x,icu}=z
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
  const first=ids(),warning=async()=>(await z.state()).niepewne??0
  const warnings=[await warning()]
  await x.restart();warnings.push(await warning());await z.tick(61);warnings.push(await warning())
  record(id,{known,warnings,client,collision,old,foreign,first,after:ids(),http:journal(z)})
  assert.deepEqual(z.calendar().find(e=>e.id===foreign),snapshot)
  assert.deepEqual(ids(),first)
  assert.equal(first.includes(old),!known)
  assert.equal(first.length,known?2:3)
  const expected=Number(!known)+Number(collision)
  assert.equal(warnings[0],expected)
  assert.equal(warnings[2],expected)
 })
}
