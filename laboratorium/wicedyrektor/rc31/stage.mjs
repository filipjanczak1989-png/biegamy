import test from 'node:test'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const [base,dir,phase]=process.argv.slice(2)
const one=resolve(base,'one')
const {swiat}=await import(one+'/convergence/swiat-fit.mjs')
const {SYSTEM}=await import(one+'/genesis/genesis.mjs')
const org='bm',scope=['plan','treningi','odczucia','bol'],coach=i=>'coach'+Math.floor(i/50)
const roster=Array.from({length:500},(_,i)=>'runner'+i)
const now=Date.UTC(2026,6,6,16)
test(phase,async t=>{
 const x=await swiat(t,{teraz:now,zakresy:scope,srodowisko:{beta:'Zamknięta Beta',katalogProby:dir}})
 const {s,g}=x
 const join=(id,tr)=>{g.polaczZTrenerem('ewa',{org,zawodnik:id,trener:tr});g.udzielZgody(id,{org,odbiorca:tr,zakresy:scope,tekst:'proba-zgody'})}
 const enter=async z=>(await s.toz(z,{typ:'wejdz',org,rola:'zawodnik'})).sesja
 if(phase==='seed'){
  for(let i=0;i<10;i++){
   const konto='coach'+i
   g.utworzKonto(SYSTEM,{id:konto,nazwa:konto})
   g.nadajRole('ewa',{org,konto,rola:'trener'})
  }
  for(const [i,konto] of roster.entries()){
   const z=await s.zarejestruj(konto,'Test '+i)
   g.nadajRole('ewa',{org,konto,rola:'zawodnik'})
   join(konto,coach(i))
   const a=await enter(z)
   await s.ok('zapiszReczny',{utc:now-86400000,metry:5000+i,czas:1600+i,wersja:0,potwierdzam:true},a)
   await s.ok('zapiszBol',{id:(i+555).toString(16).padStart(32,'0'),wersja:0,dzien:'2026-07-05',miejsce:'Kolano',strona:'lewa',nasilenie:'Silny',wplyw:'Trenuję mniej',opis:'RC31-'+i,stan:'trwa',koniec:null,dlaTrenera:true},a)
   await s.ok('wiadomosc',{klucz:(1000+i).toString(16).padStart(32,'0'),tekst:'LIST-'+i+'-END'},a)
   const trainer=await x.wejdz(coach(i),"trener")
   await s.ok('zlecBieg',{cel:konto,id:null,typ:'Spokojny bieg',metry:6200+i,data:'2026-07-14',wersja:0},trainer)
   if(i%100===99)console.log('seed',i+1)
  }
 }
 if(phase==='phones'){
  const {spawn}=await import('node:child_process')
  const {once}=await import('node:events')
  const p=spawn('python',['phones.py'],{stdio:['pipe','inherit','inherit']})
  const done=once(p,'exit')
  p.stdin.end(JSON.stringify([s.adres(),Array.from({length:1000},(_,i)=>s.dowod('sub-runner'+(i%500)))]))
  assert.equal((await done)[0],0)
 }
 assert.equal(s.nieprzewidziane.length,0)
})
