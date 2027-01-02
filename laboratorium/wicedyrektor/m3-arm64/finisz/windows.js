const sleep=ms=>new Promise(r=>setTimeout(r,Math.max(0,ms)))
const signal='/state/signal'
let i=0
fs.writeFileSync('/state/ready','1')
for(;;){
 while(!fs.existsSync(signal))await sleep(50)
 const name=fs.readFileSync(signal,'utf8').trim()
 fs.unlinkSync(signal)
 if(name==='end')break
 const t0=Date.now(),times=[]
 const save=async(j,k)=>{
   const u=users[j],start=Date.now()
   await wpis(u,Date.now()-(k+4)*86400000,5000+j*300,1800,(await u.ok('porownaj')).wersja)
   times.push(Date.now()-start)
 }
 for(let k=0;k<6;k++){
   await sleep(t0+500+k*1350-Date.now())
   if(name.startsWith('pace')){
     await save(0,i)
     await sleep(t0+1175+k*1350-Date.now())
     await save(1,i)
   }else await Promise.all([save(0,i),save(1,i)])
   i++
 }
 console.log('ONE',name,'elapsed_ms',Date.now()-t0,'times_ms',times.join(','))
 fs.writeFileSync('/state/done','1')
}
