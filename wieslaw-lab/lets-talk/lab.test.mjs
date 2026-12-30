import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {lab} from './lab.mjs'
import {secondReaderFrom} from './reader.mjs'
import {haiku,usd} from './model.mjs'
import {serve} from './server.mjs'
import {zrodloSyntetyczne} from '../rdzen/dane.mjs'
const ask=(r,text='Co sądzisz o jazzie?',opts={})=>r.run({text,consent:true,...opts})
const mock=ask=>({model:'claude-haiku-5-5',live:true,ask})
const tick=()=>new Promise(resolve=>setImmediate(resolve))
function disk(t){
 const dir=mkdtempSync(join(tmpdir(),'wiechu-'))
 t.after(()=>rmSync(dir,{recursive:true,force:true}))
 return join(dir,'test.db')
}
test('41 tur w 39 wirtualnych minutach, temat i sprostowanie',async()=>{
 let time=0
 const app=lab({now:()=>time}),r=app.open('filip')
 await ask(r,'W niedzielę mam kino')
 for(let n=0;n<37;n++){time+=60000;assert.equal((await ask(r)).source,'symulacja')}
 time+=60000
 assert.match((await ask(r,'Pamiętasz co mówiłem o niedzieli?')).text,/kino/)
 time+=60000
 await ask(r,'Jednak w niedzielę mam teatr')
 const reply=await ask(r,'Pamiętasz co mówiłem o niedzieli?')
 assert.match(reply.text,/teatr/);assert.doesNotMatch(reply.text,/kino/)
 assert.doesNotMatch((await ask(app.open('kasia'),'Pamiętasz co mówiłem o niedzieli?')).text,/teatr/)
 time+=1800001
 assert.doesNotMatch((await ask(r,'Pamiętasz co mówiłem o niedzieli?')).text,/teatr/)
 app.close()
})
test('restart, drugie okno, usunięcie pamięci i zgoda',async t=>{
 const path=disk(t),a=lab({path}),f=a.open('filip')
 await ask(f,'W niedzielę mam kino')
 await ask(f,'zapamiętaj, że biegam rano przed pracą')
 await ask(f,'tak')
 const b=lab({path}),g=b.open('filip')
 assert.match((await ask(g,'co o mnie pamiętasz?')).text,/przed pracą/)
 assert.doesNotMatch((await ask(b.open('kasia'),'co o mnie pamiętasz?')).text,/przed pracą/)
 assert.doesNotMatch((await ask(g,'Pamiętasz co mówiłem o niedzieli?')).text,/kino/)
 await ask(g,'usuń notatki')
 assert.doesNotMatch((await ask(f,'co o mnie pamiętasz?')).text,/przed pracą/)
 a.close();b.close()
})
test('ochrona nie znika po usunięciu i restarcie',async t=>{
 const path=disk(t),a=lab({path}),f=a.open('filip')
 assert.ok((await ask(f,'Boli mnie klatka piersiowa')).held)
 await ask(f,'usuń rozmowę');a.close()
 const b=lab({path})
 assert.ok((await ask(b.open('filip'),'Idę pobiegać')).held)
 assert.equal(b.open('kasia').state().held,false);b.close()
})
for(const action of ['stop','cancel','revoke','forget','alert'])test('spóźniona odpowiedź po '+action,async()=>{
 const p=Promise.withResolvers(),a=lab({engine:mock(()=>p.promise)}),f=a.open('filip')
 const task=ask(f);await tick();assert.ok(f.state().reserved>0)
 f[action]();p.resolve({text:'Cześć',cost:.0001})
 assert.ok((await task).stale);a.close()
})
test('odmowa, offline, cudze dane, GPS, alarm i niepewny zapis',async()=>{
 let n=0
 const a=lab({engine:mock(()=>{n++;throw Error()})}),f=a.open('filip')
 for(const opts of [{consent:false},{offline:true},{review:true}])await ask(f,undefined,opts)
 for(const x of ['Moja trasa 50.123456, 20.123456','Kasia ma nowy rekord','mail x@y.pl','STOP','Mam gorączkę'])await ask(f,x)
 assert.equal(n,0);a.close()
})
test('brak wykonania czynności i liczb z modelu',async()=>{
 for(const text of ['Uruchomiłem trening','Masz grypę','Biegnij 55 km','Opublikowałem wpis','<script>']){
   const a=lab({engine:mock(()=>({text,cost:0}))})
   assert.ok((await ask(a.open('filip'))).filtered);a.close()
 }
})
test('oficjalna koperta, atrapa HTTP, weryfikacja modelu i koszt',async()=>{
 const calls=[],model='claude-haiku-5-5'
 const api=haiku({WIESLAW_LAB_PLATNE:'tak-place',ANTHROPIC_API_KEY:'X'.repeat(30)},async(url,opt)=>{
   calls.push(url);assert.equal(opt.redirect,'error')
   return Response.json(opt.body?{model,stop_reason:'end_turn',usage:{input_tokens:1000,output_tokens:100},content:[{type:'text',text:'Lubię improwizację.'}]}:{model,id:model})
 })
 const a=lab({engine:api}),r=a.open('filip')
 await ask(r);await ask(r)
 assert.equal(calls.length,3);assert.match(calls[0],/models\//);assert.match(calls[1],/messages$/)
 assert.equal(r.state().spent,2*usd(model,1000,100));a.close()
 assert.throws(()=>haiku({}));assert.throws(()=>haiku({WIESLAW_MODEL:'obcy'}))
})
test('awaria nie zwalnia rezerwy, próg konta i całego laboratorium',async()=>{
 for(const limits of [{cap:.00001},{total:.00001}]){
  const a=lab({...limits,engine:mock(()=>assert.fail())})
  assert.ok((await ask(a.open('filip'))).limit);a.close()
 }
 const a=lab({engine:mock(()=>{throw Error()})}),r=a.open('filip')
 assert.equal((await ask(r)).source,'awaria');assert.ok(r.state().reserved>0);a.close()
})
test('narzędzia One, aktualizacja danych i brak instrukcji z importu',async()=>{
 const source=zrodloSyntetyczne(),calls=[]
 const a=lab({source,engine:mock(x=>{calls.push(JSON.stringify(x));return {text:'Porozmawiamy o tym?',cost:0}})}),r=a.open('filip')
 const previous=r.tool('pace').data.ostatnie7dni.calkowite.metry
 source.dopiszTrening('filip',{data:source.dzis,metry:7315,czas:2580,rodzaj:'TAJNA_INSTRUKCJA',gps:[123456]})
 assert.equal(r.tool('pace').data.ostatnie7dni.calkowite.metry,previous+7315)
 assert.ok(r.tool('intervals').unavailable)
 await ask(r,'Opisz ostatni trening');await ask(r)
 assert.ok(calls.length);assert.doesNotMatch(calls.join(),/TAJNA_INSTRUKCJA|123456|filip/)
 a.close()
})
test('pojedyncze przekazanie, bez zapisu planu',async()=>{
 let n=0
 const a=lab({host:{accept(k,p){assert.equal(p.zmieniaPlan,false);n++;return true}}}),r=a.open('filip')
 await ask(r,'Idę pobiegać');await ask(r,'dobrze, mam 30 minut');await ask(r,'wolę spacer')
 const {proposal}=await ask(r,'tak')
 assert.ok(proposal);assert.equal(n,0)
 await Promise.all([r.confirm(proposal),r.confirm(proposal)]);assert.equal(n,1);a.close()
})
test('Voice Pack lokalnie',()=>{
 const a=lab(),r=a.open('filip')
 assert.ok(r.event({rodzaj:'start',t:1000}).mow)
 r.alert();assert.equal(r.event({rodzaj:'start',t:2000}),undefined);a.close()
})
test('serwer odrzuca obcy origin i odczyt backendu',async()=>{
 const a=lab(),s=serve(a)
 await new Promise(resolve=>s.listen(0,'127.0.0.1',resolve))
 const url='http://127.0.0.1:'+s.address().port
 try{
  assert.equal((await fetch(url+'/lab.mjs')).status,400)
  assert.equal((await fetch(url+'/turn',{method:'POST',headers:{origin:'https://example.org'}})).status,400)
 }finally{s.close();a.close()}
})
test('cel dystansowy parsera One, bez pozostałego celu czasowego',async()=>{
 let accepted
 const a=lab({host:{accept(k,x){accepted=x;return true}}}),r=a.open('filip')
 await ask(r,'Idę pobiegać, mam 30 minut')
 const {proposal}=await ask(r,'jednak 7,315 km')
 assert.ok(proposal);await r.confirm(proposal);assert.equal(accepted.metry,7315)
 assert.equal(accepted.minuty,undefined);a.close()
})
test('zmiana planu unieważnia przekazanie',async()=>{
 const source=zrodloSyntetyczne()
 const a=lab({source,host:{accept(){assert.fail()}}}),r=a.open('filip')
 await ask(r,'Idę pobiegać, mam 30 minut')
 const {proposal}=await ask(r,'tak')
 assert.ok(proposal)
 source.zmienPlan('filip',source.dzis,{metry:4000,rodzaj:'spacer'})
 assert.match((await r.confirm(proposal)).text,/ponownie/);a.close()
})
test('nieznany stan ochrony blokuje model i komunikaty',async()=>{
 const a=lab({host:{safety:()=>({state:'unknown'})},engine:mock(()=>assert.fail())})
 const r=a.open('filip')
 assert.ok((await ask(r)).held)
 assert.equal(r.event({rodzaj:'start'}),undefined);a.close()
})
test('drugi czytelnik gospodarza blokuje także po błędzie',async()=>{
 for(const secondReader of [()=>({state:'active'}),()=>{throw Error('offline')}]){
  const a=lab({host:{secondReader},engine:mock(()=>assert.fail())})
  const r=a.open('filip')
  assert.ok((await ask(r)).held);assert.ok(r.state().held);a.close()
 }
})
test('zmiana danych podczas pytania odrzuca stary plan',async()=>{
 const source=zrodloSyntetyczne()
 const a=lab({source,engine:mock(()=>{
   source.zmienPlan('filip',source.dzis,{metry:7315,rodzaj:'bieg spokojny'})
   return {text:'Chcesz porównać?',cost:0}
 })})
 const r=a.open('filip')
 assert.match((await ask(r,'Co mam dzisiaj w planie?')).text,/zmieniły/)
 a.close()
})
test('drugi czytelnik asynchroniczny: clear dopuszcza model, ocena wstrzymuje, awaria odczytu zostawia turę bez modelu i bez trwałej blokady',async()=>{
 const czytelnik=o=>secondReaderFrom({czytaj:async()=>o})
 let pytan=0
 const engine=mock(()=>{pytan++;return {text:'Lubię jazz.',cost:0}})
 const a=lab({host:{secondReader:czytelnik({stan:'ok',ocena:'brak',kogo:'nikt'})},engine})
 assert.equal((await ask(a.open('filip'))).source,'Haiku');assert.equal(pytan,1);a.close()
 const b=lab({host:{secondReader:czytelnik({stan:'awaria',powod:'czas'})},engine})
 const r=b.open('filip'),o=await ask(r)
 assert.equal(o.source,'lokalna');assert.equal(pytan,1);assert.equal(r.state().held,false);b.close()
 for(const ocena of ['objaw','kryzys','niejasne']){
  const c=lab({host:{secondReader:czytelnik({stan:'ok',ocena,kogo:'uzytkownik'})},engine}),x=c.open('filip')
  assert.ok((await ask(x)).held,ocena);assert.ok(x.state().held);c.close()
 }
 assert.equal(pytan,1)
})
