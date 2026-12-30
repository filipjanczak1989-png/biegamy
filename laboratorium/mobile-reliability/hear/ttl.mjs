await Promise.all(['reader','model'].map(async phase=>{
 const t=await setup(phase)
 try{
 const pending=t.post('ask',question)
 await t.entered.promise
 const start=Date.now()
 await new Promise(r=>setTimeout(r,26200))
 t.release.resolve('clear')
 const {answer}=await pending,n=t.calls.length
 await t.post('ask','Co sądzisz o jazzie?')
 print({phase,elapsed:Date.now()-start,answer,n,events:t.events,history:t.calls[n],ok:!!answer.stale&&!answer.text&&n===Number(phase==='model')&&t.calls[n]===false})
 }finally{t.close()}
}))
