import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {cpSync,writeFileSync,mkdtempSync,readFileSync,mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {randomBytes} from 'node:crypto'
const [h,phase,dir]=process.argv.slice(2)
if(!phase){
 const root=mkdtempSync(tmpdir()+'/one-crash-'),live=root+'/live'
 mkdirSync(live)
 writeFileSync(live+'/k',randomBytes(32),{mode:0o600})
 function run(p,d=live){
   const r=spawnSync(process.execPath,['--no-warnings',import.meta.filename,h,p,d],{stdio:'inherit',timeout:60000})
   if(p==='kill')assert.equal(r.signal,'SIGKILL')
   else assert.equal(r.status,0)
 }
 run('seed')
 cpSync(live,root+'/old',{recursive:true})
 run('kill')
 run('restart')
 cpSync(live,root+'/current',{recursive:true})
 run('current',root+'/current')
 cpSync(root+'/old',root+'/quarantine',{recursive:true})
 run('stale',root+'/quarantine')
 console.log('PASS regression • stale restore unsafe')
}else{
 const load=n=>import(h+'/../../../one/convergence/'+n+'.mjs')
 const {swiat}=await load('swiat-fit'),{intervalsProbny}=await load('intervals-probny')
 const {UJAWNIENIE}=await load('intervals'),{UJAWNIENIE_PLANU}=await load('plan-zegarka')
 const {plan}=await import(h+'/helpers.mjs'),{now}=await import(h+'/team.mjs')
 test(phase,async t=>{
   const icu=intervalsProbny()
   await icu.start();t.after(()=>icu.zamknij())
   const ustawienia={klient:icu.klient,sekret:icu.sekret,powrot:'http://127.0.0.1:1/zegarek',klucz:readFileSync(dir+'/k'),adresy:icu.adresy()}
   const x=await swiat(t,{teraz:now,zakresy:['plan','treningi','odczucia','bol'],srodowisko:{katalogProby:dir,beta:'Zamknięta Beta',zegarek:{ustawienia,zegar:()=>Date.now()+3600000}}})
   const {s,g}=x,{ok,post}=s
   const a=await x.wejdz('ania'),e=await x.wejdz('ela'),tr=await x.wejdz('piotr','trener')
   const zeg=(sess,q)=>ok('zegarek',q,sess)
   if(phase==='seed'){
     for(const [sess,id] of [[a,'i7'],[e,'i8']]){
       icu.osoba(id)
       for(const [typ,ujawnienie,scope] of [['polacz',UJAWNIENIE.wersja],['planWlacz',UJAWNIENIE_PLANU.wersja,'ACTIVITY:READ,CALENDAR:WRITE']]){
         const stan=new URL((await zeg(sess,{typ,ujawnienie})).adres).searchParams.get('state')
         await zeg(sess,{typ:'powrot',kod:icu.wydaj(id,scope),stan})
         await s.zegarek().gotowe()
       }
     }
     return
   }
   if(phase==='kill'){
     await ok('zlecBieg',plan('ania'),tr)
     await ok('czeslaw',{miejsce:'ogolne',tekst:'Mam silny ból w klatce piersiowej'},a)
     await zeg(e,{typ:'planWylacz'})
     g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['bol','treningi']})
     g.zmienTrenera('ewa',{org:'bm',zawodnik:'ela',z:'piotr',na:'tola'})
     process.kill(process.pid,'SIGKILL')
   }
   const result={
     alarm:(await ok('czeslawStart',{miejsce:'ogolne'},a)).wyjasnienie?.nr.split('-')[0]??'-',
     plan:(await ok('mojKalendarz',{},a)).wpisy.some(j=>j.metry===8000),
     sync:(await zeg(e,{typ:'stan'})).plan.wlaczony,
     consent:(await post('bol',{cel:'ania'},tr)).s,
     oldCoach:(await post('tydzienPlanu',{cel:'ela'},tr)).s}
   console.log(phase,JSON.stringify(result))
   assert.deepEqual(result,phase==='stale'?{alarm:'-',plan:false,sync:true,consent:200,oldCoach:200}:{alarm:'112',plan:true,sync:false,consent:403,oldCoach:403})
 })
}
