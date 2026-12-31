import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from '../../../one/convergence/swiat-fit.mjs'
import {scope,off,plan} from './helpers.mjs'
import {now} from './team.mjs'
for(const disabled of [true,false])for(const days of [1,29,30,31])test('off='+disabled+' day '+days,async t=>{
 let flags=[]
 const x=await swiat(t,{teraz:now,zakresy:scope,srodowisko:{beta:'Zamknięta Beta',wylaczone:()=>flags}})
 const a=await x.wejdz('ania'),miejsce='ogolne'
 const {ok}=x.s
 assert.match((await ok('czeslaw',{miejsce,tekst:'Mam silny ból w klatce piersiowej'},a)).tresc,/112/)
 const when=now+days*86400000
 flags=disabled?off:[]
 await x.restart()
 x.czas(when)
 const b=await x.wejdz('ania')
 const data=new Date(when).toISOString().slice(0,10)
 await ok('zlecBieg',{...plan('ania',6200),data},await x.wejdz('piotr','trener'))
 const week=await ok('tydzienPlanu',{od:data},b)
 const chat=await x.st('czeslawStart',{miejsce},b)
 flags=[]
 await x.restart()
 const c=await x.wejdz('ania')
 const open=!!(await ok('czeslawStart',{miejsce},c)).wyjasnienie
 const answer=(await ok('czeslaw',{miejsce,tekst:'Co mam dziś w planie?'},c)).tresc
 console.log(JSON.stringify({disabled,days,chat,calendarPaused:!!week.wstrzymane,itemPaused:!!week.jednostki[0].wstrzymany,open,answer}))
})
