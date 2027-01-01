// Serwer do prób trybu prywatnego: katalog z argumentu, polecenia wierszami JSON na wejściu. Zegar da się przesunąć, więc 90 dni mija w kilka minut.
import {createInterface} from 'node:readline'
import {totp} from '../convergence/wydawca-probny.mjs'
import {uruchom} from './start.mjs'
const [dom,ms='0',opcje='{}']=process.argv.slice(2)
let przesuniecie=Number(ms),s=null
// Dziennik i plan pytają o czas wprost, więc przesuwamy cały zegar tego procesu, a nie tylko port zegara.
const prawdziwy=Date.now,zegar=()=>prawdziwy.call(Date)+przesuniecie
Date.now=zegar
const pisz=x=>console.log(JSON.stringify(x)),ust=JSON.parse(opcje)
const start=async()=>{s=await uruchom(dom,{port:0,portLogowania:0,zegar,commit:'proba',...ust});return {adres:s.adres}}
const robi={start,async stop(){await s.stop();s=null;return {}},dodaj:({ms})=>{przesuniecie+=ms;return {przesuniecie}},kod:({sekret})=>({kod:totp(sekret,zegar())}),kopia:()=>({nazwa:s.kopia('proba')?.nazwa??null}),czas:()=>({teraz:zegar()}),
  pamiec:()=>({...process.memoryUsage(),uchwyty:process.getActiveResourcesInfo().length}),dziennik:()=>({nr:s.g.stan().nr,ok:s.g.sprawdz().ok})}
for await(const l of createInterface({input:process.stdin})){
  const q=JSON.parse(l)
  try{pisz({nr:q.nr,...await robi[q.co](q)})}catch(e){pisz({nr:q.nr,blad:e.message})}
}
await s?.stop()
process.exit(0)
