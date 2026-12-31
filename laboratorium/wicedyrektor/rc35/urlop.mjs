import test from 'node:test'
import {writeFileSync} from 'node:fs'
import {swiat} from '../../../one/convergence/swiat-fit.mjs'
import {SYSTEM} from '../../../one/genesis/genesis.mjs'
const now=Date.parse('2026-07-06T16:00Z'),org='bm',zakresy=['plan','treningi','odczucia','bol']
const date=d=>new Date(now+d*86400000).toISOString().slice(0,10)
const N=Number(process.env.N||500), rows=Array.from({length:N},(_,i)=>({i,cel:['ania','ela'][i]??'zaw'+i}))
const plan=(cel,d,metry,wersja,id=null)=>({cel,data:date(d),metry,wersja,id,typ:'Interwały'})
test('RC35',async t=>{
 const x=await swiat(t,{teraz:now,zakresy,srodowisko:{beta:'Zamknięta Beta'}}),{ok,post}=x.s
 const grant=(cel,odbiorca)=>x.g.udzielZgody(cel,{org,odbiorca,zakresy,tekst:'syntetyczna'})
 const move=(zawodnik,z,na)=>x.g.zmienTrenera('ewa',{org,zawodnik,z,na})
 const login=id=>x.wejdz(id,'trener')
 const week=(cel,tr,d=21)=>ok('tydzienPlanu',{cel,od:date(d)},tr)
 const read=(cel,tr)=>x.st('tydzienPlanu',{cel,od:date(21)},tr)
 const step=async(d,restart=false)=>{
  x.czas(now+d*86400000)
  if(restart)await x.restart()
  console.log('day',d)
 }
 for(const {cel,i} of rows.slice(2)){
  x.g.utworzKonto(SYSTEM,{id:cel,nazwa:'Test '+i})
  x.g.nadajRole('ewa',{org,konto:cel,rola:'zawodnik'})
  x.g.polaczZTrenerem('ewa',{org,zawodnik:cel,trener:'piotr'})
  grant(cel,'piotr')
 }
 const chief=await login('piotr')
 for(const r of rows){
  const w=await ok('zlecBieg',plan(r.cel,21,8000,0),chief)
  r.id=w.id;r.v=w.wersja
 }
 await step(0)
 for(const r of rows)move(r.cel,'piotr','tola')
 let p=await login('piotr'),q=await login('tola')
 for(const r of rows){
  r.old=await read(r.cel,p)
  r.before=await read(r.cel,q)
 }
 for(const r of rows){
  grant(r.cel,'tola')
 }
 for(const d of [0,7,14,20]){
  await step(d,d===14)
  if(d===7)for(const r of rows.filter(r=>r.i%10===0))x.g.cofnijZgody(r.cel,{org,odbiorca:'tola',zakresy:['plan']})
  q=await login('tola')
  for(const r of rows){
   const {cel,i}=r
   const w=await post('tydzienPlanu',{cel,od:date(d===20?21:d)},q)
   if(d===0)r.inherited=(await week(cel,q)).jednostki.length
   r['read'+d]=w.s
   r['write'+d]=await x.st('zlecBieg',plan(cel,d===20?21:d,d===20?9000:5000+d*100,w.j.wersje?.trener??1),q)
   if(d===14&&i%10===1)await ok('czeslaw',{miejsce:'ogolne',tekst:'Upadłem, uderzyłem głową i teraz mi niedobrze'},await x.wejdz(cel))
  }
 }
 await step(21,true)
 q=await login('tola')
 for(const r of rows){
  const a=await x.wejdz(r.cel)
  const w=await ok('tydzienPlanu',{},a)
  r.sun=w.jednostki.map(j=>j.metry).join('+')||'-'
  r.sunPast=w.dawne.length
  if(r.i<2)console.log('sub',JSON.stringify(w).slice(0,850))
 }
 for(const r of rows)move(r.cel,'tola','piotr')
 p=await login('piotr');q=await login('tola')
 for(const r of rows){
  r.sub=await read(r.cel,q)
  r.back=await read(r.cel,p)
 }
 for(const r of rows){
  grant(r.cel,'piotr')
 }
 p=await login('piotr')
 for(const r of rows){
  const {cel,id,v}=r
  const w=await week(cel,p)
  r.active=w.jednostki.map(j=>j.metry).join('+')||'-'
  r.current=w.wersje.trener
  const before=await ok("tydzienPlanu",{},await x.wejdz(cel))
  r.past=before.dawne.map(j=>j.metry).join("+")||"-"
  r.stale=await x.st('zlecBieg',plan(cel,21,12000,v,id),p)
  const a=await x.wejdz(cel)
  const c=await ok('mojKalendarz',{},a)
  r.calendar=c.wpisy.filter(j=>j.co==='trening').map(j=>j.metry).join('+')||'-'
  r.alarm=(await ok('czeslawStart',{miejsce:'ogolne'},a)).wyjasnienie?.nr.split('-')[0]??'-'
  if(r.i<2)console.log('back',JSON.stringify(w).slice(0,850),r)
 }
 writeFileSync('pelne.csv',[Object.keys(rows[0]),...rows.map(Object.values)].map(v=>v.join(',')).join('\n')+'\n')
})
