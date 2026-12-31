import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from '../../../one/convergence/swiat-fit.mjs'
import {ids,coach,now,trainers} from '../rc36/team.mjs'
import {scope,org,data,plan} from '../rc36/helpers.mjs'
test('ograniczenia i zmiana dystansu',async t=>{
 const x=await swiat(t,{teraz:now,zakresy:scope,srodowisko:{beta:'Zamknięta Beta',katalogProby:process.argv[2]}})
 const {ok}=x.s
 for(const [i,user] of ids.entries()){
 const k=i%5
 if(k===0)assert.match((await ok('czeslaw',{miejsce:'ogolne',tekst:'Mam silny ból w klatce piersiowej'},await x.wejdz(user))).tresc,/112/)
 if(k===1)x.g.cofnijZgody(user,{org,odbiorca:coach(i),zakresy:scope})
 if(k===2)x.g.zmienTrenera('ewa',{org,zawodnik:user,z:coach(i),na:trainers[(Math.floor(i/50)+1)%10]})
 if(k===4){
 const tr=await x.wejdz(coach(i),'trener')
 const week=await ok('tydzienPlanu',{cel:user,od:data},tr)
 await ok('zlecBieg',plan(user,2300,week.jednostki[0].wersja,week.jednostki[0].id),tr)
 const r=await ok('czeslaw',{miejsce:'ogolne',tekst:'Co mam dziś w planie?'},await x.wejdz(user))
 assert.match(r.tresc,/2,3 km/)
 }
 }
})
