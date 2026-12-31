import {readFileSync,writeFileSync} from 'node:fs'
import test from 'node:test'
import {swiat} from '../../../one/convergence/swiat-fit.mjs'
import {SYSTEM} from '../../../one/genesis/genesis.mjs'
import {ids,trainers,coach,now} from './team.mjs'
const scope=['plan','treningi','odczucia','bol'],org='bm'
import {intervalsProbny} from '../../../one/convergence/intervals-probny.mjs'
import {UJAWNIENIE} from '../../../one/convergence/intervals.mjs'
import {randomBytes} from 'node:crypto'
import {field} from './field.mjs'
test('RC27',async t=>{
const icu=intervalsProbny()
await icu.start()
t.after(()=>icu.zamknij())
const file=process.argv[2]+'/local.key'
if(process.argv[3]==='seed')writeFileSync(file,randomBytes(32))
const zegarek={ustawienia:{klient:icu.klient,sekret:icu.sekret,powrot:'http://127.0.0.1:1/zegarek',klucz:readFileSync(file),adresy:icu.adresy()},zegar:()=>Date.now()}

const x=await swiat(t,{teraz:Date.UTC(2025,11,30),zakresy:scope,srodowisko:{telefonBiegu:{},zegarek,beta:'Zamknięta Beta',katalogProby:process.argv[2]}})
if(process.argv[3]==='seed'){
 const add=(konto,rola)=>{x.g.utworzKonto(SYSTEM,{id:konto,nazwa:'Konto '+konto});x.g.nadajRole('ewa',{org,konto,rola})}
 const grant=(id,tr)=>x.g.udzielZgody(id,{org,odbiorca:tr,zakresy:scope,tekst:'proba-zgody'})
 const link=(id,tr)=>{x.g.polaczZTrenerem('ewa',{org,zawodnik:id,trener:tr});grant(id,tr)}
 for(const tr of trainers.slice(2))add(tr,'trener')
 for(const [i,id] of ids.entries())if(i>=2){add(id,'zawodnik');link(id,coach(i))}
}
x.czas(now+Number(process.argv[4])*60000)
const sessions=[]
async function login(){
sessions.length=0
for(const id of [...ids,...trainers]){
 const sesja=await x.wejdz(id,trainers.includes(id)?'trener':'zawodnik')
 sessions.push({sesja,rewizja:(await x.s.ok('kontekst',{},sesja)).rewizja})
}
}
await login()
async function pair(watches){
 for(const i of watches){
  const s=sessions[i].sesja
  icu.dodaj('i'+(100+i),new Date(now).toISOString(),42195,field[i].t.czas)

  const {adres}=await x.s.ok('zegarek',{typ:'polacz',ujawnienie:UJAWNIENIE.wersja},s)
  await x.s.ok('zegarek',{typ:'powrot',kod:icu.wydaj('i'+(100+i)),stan:new URL(adres).searchParams.get('state')},s)
 }
 await x.s.zegarek().gotowe()

}
const stats=()=>({cpu:process.cpuUsage(),rss:process.resourceUsage().maxRSS,errors:x.s.nieprzewidziane.length})
process.send({url:x.s.adres(),sessions,stats:stats()})
await new Promise(resolve=>process.on('message',async m=>{
 if(m==='end'){process.disconnect();return resolve()}
 if(m==='renew'){await login();return process.send(sessions)}
 if(Array.isArray(m))await pair(m)
 if(typeof m==='number')x.czas(now+m*60000)
 if(m==='wait')await x.s.zegarek().gotowe()
 process.send(stats())
}))
})
