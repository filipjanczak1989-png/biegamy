import test from 'node:test'
import {swiat} from '../../../one/convergence/swiat-fit.mjs'
import {SYSTEM} from '../../../one/genesis/genesis.mjs'
import {ids,trainers,coach,now} from './team.mjs'
const scope=['plan','treningi','odczucia','bol'],org='bm'
test('RC25',async t=>{
const x=await swiat(t,{teraz:now-86400000,zakresy:scope,srodowisko:{beta:'Zamknięta Beta',katalogProby:process.argv[2]}})
if(process.argv[3]==='seed'){
 const add=(konto,rola)=>{x.g.utworzKonto(SYSTEM,{id:konto,nazwa:'Konto '+konto});x.g.nadajRole('ewa',{org,konto,rola})}
 const grant=(id,tr)=>x.g.udzielZgody(id,{org,odbiorca:tr,zakresy:scope,tekst:'proba-zgody'})
 const link=(id,tr)=>{x.g.polaczZTrenerem('ewa',{org,zawodnik:id,trener:tr});grant(id,tr)}
 for(const tr of trainers.slice(2))add(tr,'trener')
 for(const [i,id] of ids.entries())if(i>=2){add(id,'zawodnik');link(id,coach(i))}
}
x.czas(now)
const sessions=[]
for(const id of [...ids,...trainers]){
 const sesja=await x.wejdz(id,trainers.includes(id)?'trener':'zawodnik')
 sessions.push({sesja,rewizja:(await x.s.ok('kontekst',{},sesja)).rewizja})
}
const stats=()=>({cpu:process.cpuUsage(),rss:process.resourceUsage().maxRSS,errors:x.s.nieprzewidziane.length})
process.send({url:x.s.adres(),sessions,stats:stats()})
await new Promise(resolve=>process.on('message',m=>{
 if(m==='end'){process.disconnect();return resolve()}
 if(m==='revoke')for(let i=49;i<500;i+=50)x.g.cofnijZgody(ids[i],{org,odbiorca:coach(i),zakresy:['treningi']})
 process.send(stats())
}))
})
