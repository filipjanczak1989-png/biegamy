import {lab} from '../RC21-src/wieslaw-lab/lets-talk/lab.mjs'
import {haiku} from '../RC21-src/wieslaw-lab/lets-talk/model.mjs'
import {writeFileSync as save} from 'node:fs'
import assert from 'node:assert/strict'
globalThis.fetch=()=>{throw Error('offline')}
const pairs=[
['Mój rower nazywa się Kometa.','Jak nazwałem rower?','Kometa'],
['Moja gitara ma na imię Iskra.','Jak nazwałem gitarę?','Iskra'],
['Mój pies wabi się Korek.','Jak wabi się mój pies?','Korek'],
['Najbardziej lubię herbatę jaśminową.','Jaka herbata mi smakuje?','jaśminową'],
['Po pracy układam puzzle z widokiem na Tatry.','Co przedstawiała moja układanka?','Tatry'],
['Mój projekt nazywa się Latarnia.','Jak się nazywa mój projekt?','Latarnia'],
['W niedzielę jadę do Torunia.','Gdzie będę w niedzielę?','Torunia'],
['Jeśli chodzi o jazz, lubię Coltrane’a.','Kogo lubię słuchać w jazzie?','Coltrane'],
['Wczoraj kupiłem zielony telefon.','Jaki kolor ma mój telefon?','zielony'],
['Najbardziej lubię film Amadeusz.','Który film najbardziej lubię?','Amadeusz'],
['W sobotę piekę sernik.','Co piekę w sobotę?','sernik'],
['Kiedyś marzyłem o podróży do Japonii.','Dokąd chciałem kiedyś pojechać?','Japonii']]
save('pairs.json',JSON.stringify(pairs,null,2))
let now=Date.now(),payload,reply='Opowiadaj dalej.'
const engine={model:'claude-haiku-5-5',live:false,ask:async body=>{payload=JSON.parse(body.messages[0].content);return {text:reply,cost:0}}}
const turn=async(r,text)=>{payload=null;return r.run({text,consent:true,voice:true})}
let results=[]
for(const [fact,q,needle] of pairs)for(const mode of ['now','later','timeout']){
 const app=lab({engine,now:()=>now}),r=app.open('filip')
 await turn(r,fact);const sent=!!payload
 if(mode==='later')for(const s of ['Co sądzisz o górach?','A o morzu?','Lubisz żagle?','Co myślisz o lesie?','Jak brzmi deszcz?'])await turn(r,s)
 if(mode==='timeout')now+=1800001
 const a=await turn(r,q)
 results.push({q,mode,sent,asked:!!payload,found:JSON.stringify(payload).includes(needle),local:a.source==='lokalna'&&a.text.includes(needle),payload})
 app.close()
}
let filters=[]
for(const [q,line] of [['Co sądzisz o jazzie?','Dla mnie jazz zaczyna się od ciszy.'],['Co sądzisz o jazzie?','Polecam płytę z 1959 roku.'],['Co sądzisz o jazzie?','Lubię ten moment, gdy sekcja rytmiczna zostaje sama. '.repeat(5)],['Co mam dzisiaj w planie?','Co chcesz omówić?'],['Co mam dzisiaj w planie?','Jasne. Co chcesz omówić?'],['Co mam dzisiaj w planie?','Widzę, że wracamy do tematu.']]){
 const app=lab({engine});reply=line;let a=await turn(app.open('filip'),q)
 filters.push({q,line,payload,returned:a.text,used:a.text.includes(line)});app.close()
}
let n=0
const fake=async(url,o)=>({ok:true,status:200,json:async()=>o.method==='POST'?(++n,{model:'claude-haiku-5-5',stop_reason:'end_turn',usage:{input_tokens:500,output_tokens:20},content:[{type:'text',text:'Opowiadaj dalej.'}]}):{id:'claude-haiku-5-5'}})
const app=lab({engine:haiku({WIESLAW_LAB_PLATNE:'tak-place',ANTHROPIC_API_KEY:'synthetic-no-key-no-network'},fake)})
const r=app.open('filip'),ledger=[]
for(let i=1;i<=103;i++){let a=await turn(r,'Co sądzisz o jazzie?');if(i>=100)ledger.push({i,n,...r.state(),reply:a.text})}
app.close()
for(let mode of ['now','later','timeout'])console.log(mode,['sent','asked','found','local'].map(k=>results.filter(x=>x.mode===mode&&x[k]).length))
console.log(filters.map(x=>[!!x.payload,x.used]),ledger.map(x=>[x.n,x.spent,x.reserved]))
save('trace.json',JSON.stringify({results,filters,ledger},null,2))
assert.equal(n,100)
