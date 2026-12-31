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
for(const mode of ['short','cancel','rest','pain','control'])test(mode,async t=>{
 const root=mkdtempSync(tmpdir()+'/watch36-'),dir=root+'/live'
 t.after(()=>rmSync(root,{recursive:true,force:true}))
 const icu=intervalsProbny()
 await icu.start()
 t.after(()=>icu.zamknij())
 const ustawienia={klient:icu.klient,sekret:icu.sekret,sekretWebhooka:'sekret-powiadomien',powrot:'http://127.0.0.1:1/zegarek',klucz:randomBytes(32),adresy:icu.adresy()}
 let offset=3600000
 ;(await import('node:fs')).mkdirSync(dir)
 const x=await swiat(t,{teraz:now,zakresy:scope,srodowisko:{wylaczone:off,katalogProby:dir,beta:'Zamknięta Beta',zegarek:{ustawienia,zegar:()=>Date.now()+offset}}})
 const {s}=x,{ok}=s,a=await x.wejdz('ania'),tr=await x.wejdz('piotr','trener')
 icu.osoba('i7')
 const zeg=q=>ok('zegarek',q,a)
 for(const [typ,ujawnienie,scope] of [['polacz',UJAWNIENIE.wersja],['planWlacz',UJAWNIENIE_PLANU.wersja,'ACTIVITY:READ,CALENDAR:WRITE']]){
  const stan=new URL((await zeg({typ,ujawnienie})).adres).searchParams.get('state')
  await zeg({typ:'powrot',kod:icu.wydaj('i7',scope),stan})
  await s.zegarek().gotowe()
 }
 const tick=async()=>{offset+=120000;await s.zegarek().tura();await s.zegarek().gotowe()}

 const init=await ok('zlecBieg',plan('ania',6200),tr)
 const events=()=>icu.kalendarz('i7').map(e=>e.description)
 await tick();await tick()
 const first=events()
 assert.equal(first.length,1)
 await s.stop();cpSync(dir,root+'/old',{recursive:true});x.g=await s.start(x.zasiej)
 x.czas(now+60000)
 const coach=await x.wejdz('piotr','trener'),cel='ania'
 const {id,wersja}=init
 if(mode==='pain')await ok('zapiszBol',{...(await import('./helpers.mjs')).pain(0),nasilenie:'Silny'},await x.wejdz(cel))
 if(mode==='short')await ok('zlecBieg',plan(cel,2300,wersja,id),coach)
 if(mode==='cancel')await ok('decyzjaBiegu',{cel,id,wersja,decyzja:'odwołano'},coach)
 if(mode==='rest'||mode==='pain')await ok('zlecBieg',{...plan(cel,null,wersja,id,'Dzień wolny'),minuty:null},coach)
 const atStop=events()
 await s.stop();rmSync(dir,{recursive:true});cpSync(root+'/old',dir,{recursive:true});x.g=await s.start(x.zasiej)
 await tick();await tick()
 const who=await x.wejdz(cel)
 const answer=(await s.post('czeslaw',{miejsce:'ogolne',tekst:'Co mam dziś w planie?'},who)).s
 assert.equal(answer,503)
 assert.deepEqual(first,['- Bieg 6.2km'])
 assert.deepEqual(events(),mode==='short'?['- Bieg 2.3km']:mode==='control'?first:[])
 console.log(JSON.stringify({mode,first,atStop,after:events(),answer}))
})
