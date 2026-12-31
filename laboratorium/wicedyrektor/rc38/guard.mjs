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
for(const mode of ['alarm','painOnly','control'])test(mode,async t=>{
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
 let nr
 if(mode==='alarm'){
  assert.match((await ok('czeslaw',q,a)).tresc,/112/)
  nr=(await ok('czeslawStart',{miejsce},a)).wyjasnienie.nr
 }
 disabled=off
 await x.restart()
 const b=await x.wejdz('ania'),c=await x.wejdz('piotr','trener')
 const chat=await x.st('czeslaw',q,b)
 assert.equal(chat,503)
 const clarify=nr?await x.st('czeslawWyjasnij',{nr,powod:'pomylka',potwierdzam:true},b):null
 if(mode==='painOnly'){
  await ok('zapiszBol',(await import('./helpers.mjs')).pain(0),b)
  assert.equal((await ok('bol',{cel:'ania'},c)).zgloszenia.length,1)
 }
 await ok('zlecBieg',plan('ania',6200),c)
 await tick();await tick()
 const calendar=icu.kalendarz('i7').map(e=>e.description)
 disabled=[]
 await x.restart()
 const after=(await ok('czeslawStart',{miejsce},await x.wejdz('ania'))).wyjasnienie
 console.log(JSON.stringify({mode,chat,clarify,calendar,alarmAfter:!!after}))
 assert.equal(!!after,mode==='alarm')
 assert.deepEqual(calendar,mode==='alarm'?[]:['- Bieg 6.2km'])
})
test('sport',async t=>{
 const x=await swiat(t,{teraz:now,zakresy:scope,srodowisko:{beta:'Zamknięta Beta',wylaczone:off}})
 const a=await x.wejdz('ania')
 await x.s.ok('zapiszReczny',{utc:now-3600000,metry:5000,czas:1800,wersja:0,potwierdzam:true},a)
 for(let i=0;i<2;i++){
  const z=await x.sport(i?await x.wejdz('ania'):a)
  console.log(JSON.stringify({i,metres:z.biegi.map(w=>w.metry),badges:z.historia.map(h=>h.id)}))
  assert.deepEqual(z.biegi.map(w=>w.metry),[5000])
  assert.equal(z.historia.filter(h=>h.id==='pierwsza_5tka').length,1)
  if(!i)await x.restart()
 }
})
