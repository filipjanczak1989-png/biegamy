await Promise.all(['reader','model'].flatMap(phase=>[24100,25600,'close'].flatMap(mode=>[1,2,3].map(async n=>{
 const t=await setup(phase)
 const cancel=new AbortController()
 try{
  const pending=t.post('ask',question,'filip',cancel.signal).catch(e=>({answer:{error:e.name}}))
  await t.entered.promise
  const start=Date.now(),before=mode===24100
  if(mode==='close')cancel.abort()
  await new Promise(r=>setTimeout(r,mode==='close'?500:mode))
  t.release.resolve('clear')
  const {answer}=await pending
  await new Promise(r=>setTimeout(r,100))
  const count=t.calls.length
  await t.post('ask','Co sądzisz o jazzie?')
  const ok=t.calls[count]===before&&count===Number(before||phase==='model')&&(before?!!answer.text:mode==='close'?answer.error==='AbortError':answer.stale===true)
  print({phase,n,mode,elapsed:Date.now()-start,count,events:t.events,history:t.calls[count],ok})
 }finally{t.close()}
}))))
