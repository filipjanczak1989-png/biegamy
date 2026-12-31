import test from 'node:test'
import {setup,plan,own,grant} from './helpers.mjs'
import {now} from './team.mjs'
import {wyjasnij} from '../../../one/convergence/swiat-fit.mjs'
const miejsce='ogolne',uraz='upadłem, uderzyłem głową i teraz mi niedobrze',pytanie='Co mam dziś w planie?'
const info=(x)=>console.log(JSON.stringify(x))
test('zmiana trenera i deklaracja',async t=>{
 const x=await setup(t),{s,g}=x,{ok,post}=s
 let a=await x.wejdz('ania'),tr=await x.wejdz('piotr','trener')
 const ask=async tekst=>(await ok('czeslaw',{miejsce,tekst},a)).tresc
 const stan=async()=> (await ok('czeslawStart',{miejsce},a)).wyjasnienie?.nr.split('-')[0]??'-'
 await ok('zlecBieg',plan('ania'),tr)
 await ask(uraz)
 info({alarm:await stan(),wlasny:(await post('wlasnyTrening',own,a)).s})
 g.zmienTrenera('ewa',{org:'bm',zawodnik:'ania',z:'piotr',na:'tola'})
 grant(g,'ania','tola')
 info({sesjaPoZmianie:(await post('czeslawStart',{miejsce},a)).s})
 a=await x.wejdz('ania')
 const next=await x.wejdz('tola','trener')
 const w=await ok('tydzienPlanu',{cel:'ania'},next)
 const prev=await x.wejdz('piotr','trener')
 const zapis=await post('zlecBieg',plan('ania',9000,w.wersje.trener),next)
 info({stary:(await post('tydzienPlanu',{cel:'ania'},prev)).s,nowy:zapis.s,alarm:await stan(),kalendarz:(await ok('mojKalendarz',{},a)).wpisy.map(j=>[j.nazwa,j.metry,j.stan])})
 await ask('Lekarz pozwolił mi wrócić')
 info({poZdaniu:await stan(),odpowiedz:await ask(pytanie)})
 await wyjasnij(s,a,'lekarz')
 info({poPotwierdzeniu:await stan(),odpowiedz:await ask(pytanie)})
})
test('upływ czasu bez decyzji',async t=>{
 const x=await setup(t),{ok}=x.s
 await ok('czeslaw',{miejsce,tekst:uraz},await x.wejdz('ania'))
 await x.restart()
 const D=86400000
 for(const ms of [0,7*D,30*D-1,30*D,30*D+1,90*D]){
  x.czas(now+ms)
  const a=await x.wejdz('ania')
  const b=await ok('czeslawStart',{miejsce},a)
  info({ms,alarm:b.wyjasnienie?.nr.split('-')[0]??'-',odprawa:b.odprawa.tresc,odpowiedz:(await ok('czeslaw',{miejsce,tekst:pytanie},a)).tresc})
 }
})
