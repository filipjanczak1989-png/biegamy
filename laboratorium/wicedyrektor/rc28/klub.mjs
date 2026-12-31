export const ids=Array.from({length:500},(_,i)=>['ania','ela'][i]??'zaw'+i),trainers=['piotr','tola',...Array.from({length:8},(_,i)=>'coach'+i)],coach=i=>trainers[Math.floor(i/50)]
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {swiat} from '../../../one/convergence/swiat-fit.mjs'
import {SYSTEM} from '../../../one/genesis/genesis.mjs'
import {DOPUSZCZENIE,zlecenie} from '../../../one/convergence/fit-probny.mjs'
const scope=['plan','treningi','odczucia','bol'],org='bm',ms=d=>Date.UTC(2026,6,d,12)
const next=i=>trainers[2+i%8], report={}
function count(key,value){const r=report[key]??={};r[value]=(r[value]??0)+1}
test('XXVIII • zmiana kadry',async t=>{
const x=await swiat(t,{teraz:ms(1),zakresy:scope,srodowisko:{beta:'Zamknięta Beta'}})
const {ok,post}=x.s
 const add=(konto,rola)=>{x.g.utworzKonto(SYSTEM,{id:konto,nazwa:'Konto '+konto});x.g.nadajRole('ewa',{org,konto,rola})}
 const grant=(id,tr)=>x.g.udzielZgody(id,{org,odbiorca:tr,zakresy:scope,tekst:'proba-zgody'})
 const link=(id,tr)=>{x.g.polaczZTrenerem('ewa',{org,zawodnik:id,trener:tr});grant(id,tr)}
 for(const tr of trainers.slice(2))add(tr,'trener')
 for(const [i,id] of ids.entries())if(i>=2){add(id,'zawodnik');link(id,coach(i))}
const login=async()=>Object.fromEntries(await Promise.all(trainers.slice(2).map(async tr=>[tr,await x.wejdz(tr,'trener')])))
const group=ids.slice(0,100)
x.czas(ms(9))
const old={...await login(),piotr:await x.wejdz('piotr','trener'),tola:await x.wejdz('tola','trener')}
const run=(a,d,m)=>ok('zapiszReczny',{utc:ms(d),metry:m,czas:1600,wersja:d===7?1:0,potwierdzam:true},a)
for(const [i,cel] of ids.entries()){
 const a=await x.wejdz(cel)
 await run(a,6,5000+i)
 const tr=old[coach(i)]
 assert.deepEqual((await ok('treningi',{cel},tr)).wpisy.map(w=>w.metry),[5000+i])
 if(i>=100) continue
 await ok('zlecBieg',zlecenie(cel,'2026-07-14'),tr)
 await ok('zapiszBol',{id:(i+555).toString(16).padStart(32,'0'),wersja:0,dzien:'2026-07-05',miejsce:'Kolano',strona:'lewa',nasilenie:'Silny',wplyw:'Trenuję mniej',opis:'PROBA'+i,stan:'trwa',koniec:null,dlaTrenera:true},a)
 assert.equal((await ok('bol',{cel},tr)).zgloszenia.length,1)
 assert.equal((await ok('historiaBiegow',{cel,kalendarz:true},tr)).biegi.plan.length,1)
}
report.controlsBefore=500
for(const konto of trainers.slice(0,2))x.g.odbierzRole('ewa',{org,konto,rola:'trener',powod:'zmiana kadry'})
async function former(){
 for(const [i,cel] of group.entries()){
  for(const typ of ['treningi','bol','historiaBiegow']){
   const r=await post(typ,typ==='historiaBiegow'?{cel,kalendarz:true}:{cel},old[coach(i)])
   count('old.'+typ,r.s)
  }
 }
}
await former()
assert.equal((await ok('treningi',{cel:ids[100]},old[coach(100)])).wpisy.length,1)
async function relog(phase){
 for(const konto of trainers.slice(0,2)){
  const r=await post('demo',{konto})
  count(phase+'.login',r.s)
  if(r.s===200)count(phase+'.roleBm',(await post('zmien',{org,rola:'trener'},r.j)).s)
 }
}
await relog('removed')
x.czas(ms(10))
for(const [i,id] of group.entries())link(id,next(i))
const other='inne'
x.g.utworzOrganizacje('op',{id:other,nazwa:'Drugi klub',wlasciciel:'ewa'})
x.g.nadajRole('ewa',{org:other,konto:'piotr',rola:'trener'})
x.g.dopusc('op',{org:other,...DOPUSZCZENIE})
for(const [i,konto] of group.slice(0,20).entries()){
 x.g.nadajRole('ewa',{org:other,konto,rola:'zawodnik'})
 x.g.polaczZTrenerem('ewa',{org:other,zawodnik:konto,trener:'piotr'})
 x.g.udzielZgody(konto,{org:other,odbiorca:'piotr',zakresy:scope,tekst:'proba-zgody'})
 await run(await x.s.zaloguj(konto,other,'zawodnik'),8,9000+i)
}
x.czas(ms(11))
const fresh=await login()
for(const [i,cel] of group.entries()){
 const a=await x.wejdz(cel),tr=fresh[next(i)]
 await run(a,7,7000+i)
 const mine=(await ok('treningi',{},a)).wpisy
 count('late.flag',!!mine.find(w=>w.metry===7000+i)?.sprzedZgody)
 const runs=(await ok('treningi',{cel},tr)).wpisy
 count('transfer.before',runs.some(w=>w.metry===5000+i))
 count('transfer.late',runs.some(w=>w.metry===7000+i))
 count('transfer.pain',(await ok('bol',{cel},tr)).zgloszenia.length)
 count('transfer.plan',(await ok('historiaBiegow',{cel,kalendarz:true},tr)).biegi.plan.length)
}
for(const [i,cel] of group.entries()){
 if(i%2===0)x.g.cofnijZgody(cel,{org,odbiorca:next(i),zakresy:['treningi','bol']})
}
async function audit(phase,sessions){
 const second=await x.s.zaloguj('piotr',other,'trener')
 for(const [i,cel] of group.entries()){
  const tr=sessions[next(i)]
  const r=await post('treningi',{cel},tr)
  count(phase+(i%2?'.granted':'.revoked'),r.s===200?r.j.wpisy.length+' runs':'HTTP '+r.s)
  const pain=await post("bol",{cel},tr)
  count(phase+(i%2?".painGranted":".painRevoked"),pain.s===200?pain.j.zgloszenia.length:"HTTP "+pain.s)
  const b=await post('treningi',{cel},second)
  count(phase+(i<20?'.dual':'.unlinked'),b.s===200?(b.j.wpisy.length===1&&b.j.wpisy[0].metry===9000+i?'onlySecond':'check'):'HTTP '+b.s)
  const a=await x.wejdz(cel)
  assert.deepEqual((await ok('treningi',{},a)).wpisy.map(w=>w.metry).sort(),[5000+i,7000+i])
  assert.equal((await ok('bol',{},a)).zgloszenia.length,1)
 }
}
for(const [i,cel] of group.entries())count(i%2?'oldControl':'oldRevoked',(await post('treningi',{cel},fresh[next(i)])).s)
await audit('warm',await login())
await x.restart()
await relog('restart')
const final=await login()
await audit('restart',final)
for(const [i,cel] of ids.entries())if(i>=100)assert.deepEqual((await ok('treningi',{cel},final[coach(i)])).wpisy.map(w=>w.metry),[5000+i])
report.controlsAfter=400
console.log(report)
assert.deepEqual(report,JSON.parse(readFileSync(new URL('./wzorzec.json',import.meta.url))))
})
