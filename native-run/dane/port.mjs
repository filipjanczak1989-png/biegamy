import test from 'node:test'
import assert from 'node:assert/strict'
import {sha,open,run,interrupt,load} from './host.mjs'
const {porownaj}=await load('ten-sam-bieg')
console.log(sha)
function check(name,fn){test(name,async()=>{
 const h=open(':memory:')
 try{await fn(h)}finally{h.close()}
})}
check('Tylko podsumowanie, bez śladu i deklarowania właściciela',({send,read})=>{
 const w=run(0)
 for(const extra of [{punkty:[[0,0],[0,0.001]]},{points:[]},{konto:'demo'},{org:'bm'},{wersja:2},{strefa:'Invalid/Local'},{utc:null},{ruch:w.czas+1}]){
  assert.throws(()=>send({...w,...extra}),RangeError)
  assert.equal(read().wpisy.length,0)
 }
 assert.deepEqual(send(w),{powtorzenie:false})
 assert.throws(()=>send({...w,metry:w.metry+1}),{kod:409})
 assert.deepEqual(send(w),{powtorzenie:true})
})
check('Zmiana konta przed COMMIT, wylogowanie i izolacja organizacji',({p,a,b,send,read})=>{
 const other=p.otworz('demo','bm','zawodnik'),foreign=p.otworz('s1','klub','zawodnik')
 assert.throws(()=>send(run(1),a,interrupt(p,()=>p.zamknij(a))))
 assert.throws(()=>send(run(1),a))
 for(const s of [b,other,foreign])assert.equal(read(s).wpisy.length,0)
 send(run(1),b)
 assert.equal(read(other).wpisy.length,0)
 assert.equal(read(foreign).wpisy.length,0)
 assert.throws(()=>send(run(1),p.otworz('demo','bm','trener')),{kod:403})
})
check('Powtórka oryginału nie cofa korekty ani wycofania',async({k,p,a,send,read})=>{
 const w=run(2)
 send(w)
 for(const [operacja,metry,want] of [['dystans',5021,5021],['wycofaj',undefined,0],['przywroc',undefined,5021]]){
  await k.koryguj(p,a,{id:w.id,dostawca:'telefon',wersja:read().wersja,operacja,...(metry?{metry}:{})})
  assert.equal(send(w).powtorzenie,true)
  assert.equal(read().raport.metry,want)
 }
 assert.equal(read().historia[0].wersje.length,4)
})
check('Drugi telefon i 720 kolejności sześciu etykiet na poziomie klasyfikatora',({send,read})=>{
 const w=run(3)
 send(w)
 assert.throws(()=>send({...w,id:'inne'}),{kod:409})
 assert.equal(read().raport.metry,w.metry)
 const tags=['telefon','zegarek','strava','intervals','fit','gpx']
 let orders=0
 function visit(order,rest){
  if(rest.length){for(const x of rest)visit([...order,x],rest.filter(y=>x!==y));return}
  const first={...w,dostawca:order[0],metry:10000,start:'urzadzenie'}
  for(const name of order.slice(1))assert.equal(porownaj(first,{...first,dostawca:name}),'ten sam')
  assert.equal(porownaj(first,{...first,metry:11500}),'moze')
  assert.equal(porownaj(first,{...first,utc:w.utc+43200000}),'inny')
  orders++
 }
 visit([],tags)
 assert.equal(orders,720)
})
check('Północ, zmiana roku i podwójna godzina jesienna',({send,read})=>{
 const dates=['2025-12-31T23:15Z','2026-10-25T00:15Z','2026-10-25T01:15Z','2026-03-29T22:15Z']
 dates.forEach((v,i)=>send({...run(i),utc:Date.parse(v)}))
 assert.deepEqual(read().wpisy.map(w=>w.dzien).sort(),['2026-01-01','2026-03-30','2026-10-25','2026-10-25'])
})
check('UTC i 23:15 Z w poniedziałek lokalnie. Brak ruchu wymaga null na starym porcie',({send,read})=>{
 const w={...run(1),id:'00000000-0000-4000-8000-000000000001',utc:Date.parse('2026-10-25T23:15Z'),ruch:null}
 const {ruch,...wire}=w
 assert.throws(()=>send(wire),RangeError)
 assert.throws(()=>send({...w,szacowaneM:30,przerwyMs:20000}),RangeError)
 assert.equal(send(w).powtorzenie,false)
 assert.equal(read().wpisy[0].dzien,'2026-10-26')
 assert.equal(read().raport.ruch,null)
})
