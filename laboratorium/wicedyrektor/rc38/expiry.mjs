import test from 'node:test'
import {randomBytes} from 'node:crypto'
import {swiat} from '../../../one/convergence/swiat-fit.mjs'
import {intervalsProbny} from '../../../one/convergence/intervals-probny.mjs'
import {UJAWNIENIE} from '../../../one/convergence/intervals.mjs'
import {UJAWNIENIE_PLANU} from '../../../one/convergence/plan-zegarka.mjs'
import {now} from './team.mjs'
import {plan,scope,off} from './helpers.mjs'
import {mkdtempSync,rmSync,cpSync} from 'node:fs'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
for(const mode of ['alarm','control'])for(const days of [29,30,31])test(mode+' watch '+days,async t=>{
 const root=mkdtempSync(tmpdir()+'/watch36-'),dir=root+'/live'
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 const icu=intervalsProbny()
 await icu.start()
 t.after(()=>icu.zamknij())
 const ustawienia={klient:icu.klient,sekret:icu.sekret,sekretWebhooka:'sekret-powiadomien',powrot:'http://127.0.0.1:1/zegarek',klucz:randomBytes(32),adresy:icu.adresy()}
 let offset=3600000
 ;(await import('node:fs')).mkdirSync(dir)
 let disabled=mode==='alarm'?[]:off
 const x=await swiat(t,{teraz:now,zakresy:scope,srodowisko:{wylaczone:()=>disabled,katalogProby:dir,beta:'Zamknięta Beta',zegarek:{ustawienia,zegar:()=>Date.now()+offset}}})
 const {s}=x,{ok}=s,a=await x.wejdz('ania'),tr=await x.wejdz('piotr','trener')
 icu.osoba('i7')
 const zeg=q=>ok('zegarek',q,a)
 for(const [typ,ujawnienie,scope] of [['polacz',UJAWNIENIE.wersja],['planWlacz',UJAWNIENIE_PLANU.wersja,'ACTIVITY:READ,CALENDAR:WRITE']]){
  const stan=new URL((await zeg({typ,ujawnienie})).adres).searchParams.get('state')
  await zeg({typ:'powrot',kod:icu.wydaj('i7',scope),stan})
  await s.zegarek().gotowe()
 }
 const tick=async()=>{offset+=120000;await s.zegarek().tura();await s.zegarek().gotowe()}

 const miejsce='ogolne'
 const q={miejsce,tekst:'Mam silny ból w klatce piersiowej'}
 if(mode==='alarm'){
  assert.match((await ok('czeslaw',q,a)).tresc,/112/)
  assert.ok((await ok('czeslawStart',{miejsce},a)).wyjasnienie)
 }
 disabled=off
 await x.restart()
 x.czas(now+days*86400000)
 const b=await x.wejdz('ania'),c=await x.wejdz('piotr','trener')
 const chat=await x.st('czeslaw',q,b)
 assert.equal(chat,503)
 await ok('zlecBieg',{...plan('ania',6200),data:new Date(Date.now()).toISOString().slice(0,10)},c)
 await tick();await tick()
 const calendar=icu.kalendarz('i7').map(e=>e.description)
 disabled=[]
 await x.restart()
 const after=(await ok('czeslawStart',{miejsce},await x.wejdz('ania'))).wyjasnienie
 console.log(JSON.stringify({mode,days,chat,calendar,alarmAfter:!!after}))
})
