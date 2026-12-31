import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {cpSync,writeFileSync,mkdtempSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {randomBytes} from 'node:crypto'
import {setTimeout as delay} from 'node:timers/promises'
const [h,phase,dir]=process.argv.slice(2)
if(!phase){
 for(const op of ['publish','cancel']){
   const base=mkdtempSync(tmpdir()+'/one-flight-')
   writeFileSync(base+'/k',randomBytes(32),{mode:0o600})
   function run(step,d){
     const r=spawnSync(process.execPath,['--no-warnings',import.meta.filename,h,step,d],{stdio:'inherit',timeout:45000})
     if(step===op)assert.equal(r.signal,'SIGKILL')
     else assert.equal(r.status,0)
   }
   run(op,base)
   cpSync(base,base+'-restore',{recursive:true})
   run(op+'-restart',base)
   run(op+'-restore',base+'-restore')
 }
}else{
 const load=n=>import(h+'/../../../one/convergence/'+n+'.mjs')
 const {swiat}=await load('swiat-fit'),{intervalsProbny}=await load('intervals-probny')
 const {UJAWNIENIE}=await load('intervals'),{UJAWNIENIE_PLANU}=await load('plan-zegarka')
 const {plan}=await import(h+'/helpers.mjs'),{now}=await import(h+'/team.mjs')
 test(phase,async t=>{
   const icu=intervalsProbny()
   await icu.start();t.after(()=>icu.zamknij())
   const ustawienia={klient:icu.klient,sekret:icu.sekret,powrot:'http://127.0.0.1:1/zegarek',klucz:readFileSync(dir+'/k'),adresy:icu.adresy()}
   let offset=3600000
   const x=await swiat(t,{teraz:now,srodowisko:{katalogProby:dir,beta:'Zamknięta Beta',zegarek:{ustawienia,zegar:()=>Date.now()+offset}}})
   const {s}=x,{ok}=s,a=await x.wejdz('ania'),tr=await x.wejdz('piotr','trener')
   const zeg=q=>ok('zegarek',q,a)
   if(phase.includes('-')){
     const enabled=(await zeg({typ:'stan'})).plan.wlaczony
     const alarm=(await ok('czeslawStart',{miejsce:'ogolne'},a)).wyjasnienie?.nr.split('-')[0]
     const pending=(await ok('mojKalendarz',{},a)).wpisy.some(j=>j.metry===8000)
     console.log(phase,{enabled,alarm,pending})
     assert.equal(enabled,phase.startsWith('publish'))
     assert.equal(alarm,'112')
     assert.ok(pending)
     return
   }
   icu.osoba('i7')
   for(const [typ,ujawnienie,scope] of [['polacz',UJAWNIENIE.wersja],['planWlacz',UJAWNIENIE_PLANU.wersja,'ACTIVITY:READ,CALENDAR:WRITE']]){
     const stan=new URL((await zeg({typ,ujawnienie})).adres).searchParams.get('state')
     await zeg({typ:'powrot',kod:icu.wydaj('i7',scope),stan})
     await s.zegarek().gotowe()
   }
   await ok('zlecBieg',plan('ania'),tr)
   const tick=async()=>{offset+=120000;await s.zegarek().tura();await s.zegarek().gotowe()}
   if(phase==='cancel'){await tick();assert.equal(icu.kalendarz('i7').length,1)}
   await ok('czeslaw',{miejsce:'ogolne',tekst:'Mam silny ból w klatce piersiowej'},a)
   const n=icu.dziennik.length
   icu.wstrzymaj()
   let done=false
   void (phase==='cancel'?zeg({typ:'planWylacz'}):tick()).then(()=>{done=true})
   for(let j=0;j<200;j++){
     if(icu.dziennik.slice(n).some(q=>q.metoda!=='GET'&&q.sciezka.includes('/events'))){
       assert.equal(done,false)
       console.log('in flight',phase,icu.kalendarz('i7').length)
       process.kill(process.pid,'SIGKILL')
     }
     await delay(10)
   }
   throw Error('missing event')
 })
}
