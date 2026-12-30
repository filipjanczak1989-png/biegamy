import test from 'node:test'
import assert from 'node:assert/strict'
const dir=process.env.d
const {swiat}=await import(dir+'/old/one/convergence/swiat-zegarka.mjs')
test('one athlete, two devices, 365 days',async t=>{
 const start=Date.UTC(2026,0,1,16),day=86400000
 t.mock.timers.enable({apis:['Date'],now:start})
 const x=await swiat(t),expected=new Map()
 let s=x.s,ver='old'
 const login=async()=> (await s.toz(await s.zetonDla('sub-ola'),{typ:'wejdz',org:'studio',rola:'zawodnik'})).sesja
 await x.polacz(await login(),'i7')
 const read=async()=>s.ok('porownaj',{},await login())
 async function change(to){
   await s.stop()
   const {srodowisko}=await import(dir+'/'+to+'/one/convergence/srodowisko.mjs')
   s=srodowisko(t,{docelowy:true,katalogProby:x.s.katalog,zegarek:x.zegarek})
   await s.start();ver=to
 }
 let bad=0
 async function audit(i){
  const m=await read(),rows=m.wpisy
  const wrong=rows.filter(w=>expected.get(w.id)!==w.metry||w.ruch!==1800)
  const missing=[...expected.keys()].filter(id=>!rows.some(r=>r.id===id))
  console.log(JSON.stringify({i,ver,expected:expected.size,actual:rows.length,missing:missing.length,wrong:wrong.length,duplicate:rows.length-new Set(rows.map(w=>w.utc)).size,meters:rows.reduce((n,r)=>n+r.metry,0)}))
  if(wrong.length||missing.length||rows.length!==expected.size)bad++
 }
 for(let i=1;i<=365;i++){
   t.mock.timers.setTime(start+(i-1)*day)
   const m=5000+i,utc=Date.now()-3*3600000
   const id=x.icu.dodaj('i7',utc,m,1800,{device_name:i<=182?'Garmin A':'Garmin C'})
   expected.set(id,m)
   x.icu.dodaj('i7',utc+35000,m-30,1790,{device_name:'COROS B'})
   if(i%7!==0&&i!==365)continue
   const pull=async()=>{await s.ok('zegarek',{typ:'synchronizuj'},await login());await s.zegarek().gotowe()}
   if([63,210,315].includes(i)){x.icu.awaria('cisza');await pull();continue}
   await pull()
   if(i%35===0){
    const j=await read()
    await s.ok('koryguj',{wersja:j.wersja,dostawca:'intervals',id,operacja:'dystans',metry:m+70},await login())
    expected.set(id,m+70);x.icu.zmien('i7',id,{distance:m+100})
   }
   await audit(i)
   if([91,182,273,365].includes(i)){await change(i===182?'old':'qa');await audit(i)}
 }
 assert.equal(bad,0)
})
