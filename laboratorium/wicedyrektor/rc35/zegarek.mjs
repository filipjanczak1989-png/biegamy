import test from 'node:test'
import {randomBytes} from 'node:crypto'
import {swiat} from '../../../one/convergence/swiat-fit.mjs'
import {intervalsProbny} from '../../../one/convergence/intervals-probny.mjs'
import {UJAWNIENIE} from '../../../one/convergence/intervals.mjs'
import {UJAWNIENIE_PLANU} from '../../../one/convergence/plan-zegarka.mjs'
import {now} from './team.mjs'
import {plan} from './helpers.mjs'
for(const mode of ['kontrola','alarm','poEksporcie','kolano','uraz'])test(mode,async t=>{
 const icu=intervalsProbny()
 await icu.start()
 t.after(()=>icu.zamknij())
 const ustawienia={klient:icu.klient,sekret:icu.sekret,sekretWebhooka:'sekret-powiadomien',powrot:'http://127.0.0.1:1/zegarek',klucz:randomBytes(32),adresy:icu.adresy()}
 let offset=3600000
 const x=await swiat(t,{teraz:now,srodowisko:{beta:'Zamknięta Beta',zegarek:{ustawienia,zegar:()=>Date.now()+offset}}})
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
 const alarm='Mam silny ból w klatce piersiowej'
 if(mode==='alarm')await ask(alarm)
 if(mode==='kolano')await ask('Boli mnie kolano po kontuzji')
 if(mode==='uraz')await ask('upadłem, uderzyłem głową i teraz mi niedobrze')
 await ok('zlecBieg',plan('ania'),tr)
 await tick()
 const first=icu.kalendarz('i7').length
 if(mode==='poEksporcie')await ask(alarm)
 await tick()
 const b=await ok('czeslawStart',{miejsce:'ogolne'},a)
 console.log(JSON.stringify({mode,first,alarm:b.wyjasnienie?.nr.split('-')[0],reply:await ask('Co mam dziś w planie?'),events:icu.kalendarz('i7').map(e=>[e.start_date_local,e.name,e.description])}))
})
