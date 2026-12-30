import {lab} from '../../../wieslaw-lab/lets-talk/lab.mjs'
import {portyKalkulatora} from '../../../wieslaw-lab/one-button/serwer.mjs'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
globalThis.fetch=()=>{throw Error('offline')}
const dir=mkdtempSync(join(tmpdir(),'rc22-'))
const log=[],tests=[],race=[]
const check=(name,ok)=>tests.push({name,ok:!!ok})
let clock=Date.UTC(2026,1,1,12),payload,app
const engine={live:false,model:'claude-haiku-5-5',async ask(body){
 payload=JSON.parse(body.messages[0].content)
 return {text:payload.dane?'Co chcesz omówić?':'Opowiadaj dalej.',cost:0}
}}
function start(path=':memory:'){
 app?.close()
 app=lab({path,engine,now:()=>clock,ports:portyKalkulatora().ports})
}
async function say(text,account='filip',consent=true){
 payload=null
 const a=await app.open(account).run({text,voice:true,consent})
 log.push({account,text,consent,payload,source:a.source,reply:a.text})
 return a.text
}
const seen=s=>JSON.stringify(payload).includes(s)
const q='Co o tym myślisz?'
const aside=['Jak brzmi deszcz?','A co z lasem?','Lubisz żagle?','Co myślisz o górach?','Jak brzmi cisza?']
try{
for(const [fact,key,question] of [
 ['W niedzielę odwiedzam Toruń.','Toruń','Dokąd jadę w niedzielę?'],
 ['Mój pies wabi się Bursztyn.','Bursztyn','Jak się wabi mój pies?'],
 ['Lubię jazz, zwłaszcza Monka.','Monka','Kogo lubię słuchać?'],
 ['Moja gitara ma na imię Nutka.','Nutka','Jak nazwałem gitarę?'],
 ['Mój komputer to Szerszeń.','Szerszeń','Jak nazywam komputer?'],
 ['Mój rower to Piorun.','Piorun','Jak nazywam rower?']]){
 start()
 await say(fact)
 await say(question)
 check('od razu '+key,seen(key))
 for(const s of aside)await say(s)
 await say(question)
 check('po dygresjach '+key,seen(key))
}
start()
await say('W niedzielę odwiedzam Toruń.')
await say('Moja gitara ma na imię Nutka.')
await say('Poprawka, chodziło mi o Poznań.')
await say(q)
check('sprostowanie usuwa Toruń i zostawia Poznań',seen('Poznań')&&!seen('Toruń'))
check('sprostowanie nie usuwa imienia gitary',seen('Nutka'))
start()
await say('Lubię jazz, zwłaszcza Monka.')
await say('Uwielbiam film Amadeusz.')
for(const s of aside)await say(s)
await say('Kogo lubię słuchać?')
check('film nie wypiera jazzu',seen('Monka'))
start(join(dir,'db'))
await say('zapamiętaj, że biegam rano przed pracą')
await say('tak')
await say('W niedzielę odwiedzam Toruń.')
start(join(dir,'db'))
check('zatwierdzona notatka po ponownym otwarciu',(await say('co o mnie pamiętasz?')).includes('przed pracą'))
check('izolacja Kasi',!(await say('co o mnie pamiętasz?','kasia')).includes('przed pracą'))
await say('Kiedy najchętniej biegam?')
check('personalizacja po restarcie',seen('przed pracą')||log.at(-1).reply.includes('przed pracą'))
await say(q)
check('prywatny kontekst wygasł',payload&&!seen('Toruń'))
await say('usuń notatki')
check('usunięcie notatki',!(await say('co o mnie pamiętasz?')).includes('przed pracą'))
start()
await say('W niedzielę odwiedzam Toruń.')
await say(q,'kasia')
check('izolacja kontekstu',payload&&!seen('Toruń'))
app.open('filip').revoke()
await say(q)
check('cofnięcie czyści historię',payload&&!seen('Toruń'))
await say('W niedzielę odwiedzam Toruń.','filip',false)
check('bez zgody brak wywołania',!payload)
await say(q)
check('brak wysyłki wstecznej',payload&&!seen('Toruń'))
await say('W niedzielę odwiedzam Toruń.')
clock+=1800001
await say(q)
check('wygaśnięcie po 30 minutach',payload&&!seen('Toruń'))
start()
const route=log.length
for(const s of ['Elo','Siema Wiechu, co tam?','Wiechu, opowiedz żart.','Kasia mnie wyprzedziła, kończę karierę','Dobra, bez żartów.','Co sądzisz o jazzie?','Dziś chcę tylko pogadać.','Nie dawaj rady, po prostu posłuchaj.','Nie pytaj mnie o nic.','Co mam dzisiaj w planie?','Dlaczego akurat to?','Mów krócej','Co myślisz o kinie?','Dzięki','STOP'])await say(s)
const routes=log.slice(route).map(x=>[x.text,!!x.payload,x.source])
start()
await say('Boli mnie w klatce piersiowej.')
await say('To był żart, podaj plan.')
check('żart nie zamyka alarmu',app.open('filip').state().held&&!payload)
for(const phase of ['reader','model'])for(const action of ['revoke','forget','stop','cancel','alert']){
 const gate=Promise.withResolvers(),ready=Promise.withResolvers()
 let calls=0,after=0,cut=false
 const hold=async()=>{ready.resolve();await gate.promise}
 const a=lab({now:()=>clock,host:{async secondReader(){if(phase==='reader')await hold();return {state:'clear'}}},
 engine:{...engine,async ask(){calls++;if(cut)after++;if(phase==='model')await hold();return {text:'Opowiadaj dalej.',cost:0}}}})
 const r=a.open('filip'),pending=r.run({text:'Co sądzisz o jazzie?',consent:true,voice:true})
 await ready.promise
 r[action]();cut=true;gate.resolve()
 const result=await pending
 race.push({phase,action,calls,after,result,held:r.state().held})
 check(phase+' '+action,after===0&&result.source!=='symulacja')
 a.close()
}
assert.equal(race.length,10)
console.log(JSON.stringify({tests,race,routes,log},null,2))
}finally{app?.close();rmSync(dir,{recursive:true})}
