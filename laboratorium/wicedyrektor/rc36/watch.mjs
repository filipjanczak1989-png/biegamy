import test from 'node:test'
import {randomBytes} from 'node:crypto'
import {swiat} from '../../../one/convergence/swiat-fit.mjs'
import {intervalsProbny} from '../../../one/convergence/intervals-probny.mjs'
import {UJAWNIENIE} from '../../../one/convergence/intervals.mjs'
import {UJAWNIENIE_PLANU} from '../../../one/convergence/plan-zegarka.mjs'
import {now} from './team.mjs'
import {plan} from './helpers.mjs'
import {mkdtempSync,rmSync,cpSync} from 'node:fs'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
for(const mode of ['kontrola','restart','kopia'])test(mode,async t=>{
 const root=mkdtempSync(tmpdir()+'/watch36-'),dir=root+'/live'
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 const icu=intervalsProbny()
 await icu.start()
 t.after(()=>icu.zamknij())
 const ustawienia={klient:icu.klient,sekret:icu.sekret,sekretWebhooka:'sekret-powiadomien',powrot:'http://127.0.0.1:1/zegarek',klucz:randomBytes(32),adresy:icu.adresy()}
 let offset=3600000
 ;(await import('node:fs')).mkdirSync(dir)
 const x=await swiat(t,{teraz:now,srodowisko:{katalogProby:dir,beta:'Zamknięta Beta',zegarek:{ustawienia,zegar:()=>Date.now()+offset}}})
 await x.s.stop()
 cpSync(dir,root+'/old',{recursive:true})
 x.g=await x.s.start(x.zasiej)
 if(mode!=='kontrola'){
  const r=await x.s.ok('czeslaw',{miejsce:'ogolne',tekst:'Mam silny ból w klatce piersiowej'},await x.wejdz('ania'))
  assert.match(r.tresc,/112/)
  await x.restart()
  assert.ok((await x.s.ok('czeslawStart',{miejsce:'ogolne'},await x.wejdz('ania'))).wyjasnienie)
 }
 await x.s.stop()
 if(mode==='kopia'){
  rmSync(dir,{recursive:true})
  cpSync(root+'/old',dir,{recursive:true})
 }
 x.g=await x.s.start(x.zasiej)
 const {s}=x,{ok}=s,a=await x.wejdz('ania'),tr=await x.wejdz('piotr','trener')
 icu.osoba('i7')
 const zeg=q=>ok('zegarek',q,a)
 for(const [typ,ujawnienie,scope] of [['polacz',UJAWNIENIE.wersja],['planWlacz',UJAWNIENIE_PLANU.wersja,'ACTIVITY:READ,CALENDAR:WRITE']]){
  const stan=new URL((await zeg({typ,ujawnienie})).adres).searchParams.get('state')
  await zeg({typ:'powrot',kod:icu.wydaj('i7',scope),stan})
  await s.zegarek().gotowe()
 }
 const tick=async()=>{offset+=120000;await s.zegarek().tura();await s.zegarek().gotowe()}
 const ask=async tekst=>(await ok('czeslaw',{miejsce:'ogolne',tekst},a)).tresc
 await ok('zlecBieg',plan('ania',6200),tr)
 await tick()
 await tick()
 const b=await ok('czeslawStart',{miejsce:'ogolne'},a)
 console.log(JSON.stringify({mode,alarm:!!b.wyjasnienie,reply:await ask('Co mam dziś w planie?'),events:icu.kalendarz('i7').map(e=>[e.start_date_local,e.name,e.description])}))
})
