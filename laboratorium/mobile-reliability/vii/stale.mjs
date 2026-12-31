for(const k of ['steady','reboot','localEdit'])test(k,async t=>{
 const z=await lab(t)
 await z.enable()
 const id=await z.plan(3,5000)
 await z.tick()
 const row=z.calendar()[0]
 assert.ok(row)
 z.icu.osoba('i7').kalendarz.delete(row.id)
 if(k==='localEdit')await z.plan(3,6000,{id})
 const timeline=[]
 for(let i=0;i<14;i++){
  if(k!=='steady')await z.x.restart()
  await z.tick(61)
  const s=await z.state()
  timeline.push({minutes:(i+1)*61,confirmed:s.ile,warn:s.blad,remote:z.calendar().length,requests:journal(z).length})
 }
 await z.tick(61)
 record(k,{timeline,stable:(await z.state()).ile})
})
