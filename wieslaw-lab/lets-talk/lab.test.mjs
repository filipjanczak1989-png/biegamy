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
test('rozmowa głosowa: za długa zwykła odpowiedź odrzucona, po „rozwiń” ta sama przyjęta, „krócej” w poleceniu; każda wypowiedź to jedno wywołanie',async()=>{
 const seen=[]
 const app=lab({engine:mock(async body=>{seen.push(body);return {text:'Bardzo ciekawa sprawa z tym jazzem. '.repeat(8).trim(),cost:0}})}),r=app.open('filip')
 const zwykla=await ask(r,'Co sądzisz o jazzie?',{voice:true})
 const dluga=await ask(r,'Opowiedz o jazzie',{voice:true,detail:true})
 await ask(r,'A blues?',{voice:true,brief:true})
 assert.equal(seen.length,3)
 assert.deepEqual(seen.map(b=>b.max_tokens),[120,300,120])
 assert.match(JSON.parse(seen[0].messages[0].content).styl.dlugosc,/jedno zdanie/)
 assert.match(JSON.parse(seen[1].messages[0].content).styl.dlugosc,/trzy krótkie zdania/)
 assert.match(JSON.parse(seen[2].messages[0].content).styl.dlugosc,/kilka słów/)
 assert.equal(zwykla.filtered,true);assert.equal(dluga.source,'Haiku');assert.ok(dluga.text.length>220&&dluga.text.length<=600)
 app.close()
})
test('port kalkulatora: liczby z portu bez modelu; błąd portu i pusty wynik nie zmieniają rozmowy; ochrona ma pierwszeństwo',async()=>{
 let calls=0,pytania=[]
 const engine=mock(async()=>{calls++;return {text:'Brzmi ciekawie, opowiesz więcej?',cost:0}})
 const app=lab({engine,ports:()=>({calc:t=>{pytania.push(t);if(/wybuch/.test(t))throw Error('x');return /tempo/.test(t)?{tresc:'10 km w 46:40 to 4:40/km.',zrodlo:'kalkulator Cloud II'}:null}})}),r=app.open('filip')
 const liczba=await ask(r,'10 km w 46 minut i 40 sekund, jakie to tempo?',{voice:true})
 assert.equal(liczba.source,'lokalna');assert.equal(liczba.text,'10 km w 46:40 to 4:40/km.');assert.equal(liczba.evidence.source,'kalkulator Cloud II');assert.equal(calls,0)
 assert.equal((await ask(r,'Co sądzisz o filmach, wybuch?')).source,'Haiku')
 assert.equal((await ask(r,'Co sądzisz o książkach?')).source,'Haiku');assert.equal(calls,2)
 const alarm=await ask(r,'Mam silny ból w klatce piersiowej, jakie tempo?')
 assert.equal(alarm.held,true);assert.doesNotMatch(alarm.text,/4:40/);assert.ok(!pytania.some(t=>/klatce/.test(t)))
 app.close()
})
test('serwer z dodatkowym widokiem: strona startowa, token, polecenia długości, stary widok dalej dostępny',async t=>{
 const app=lab(),server=serve(app,{extra:new Map([['/rozmowa.html',Buffer.from('<meta name="lab" content="LAB_TOKEN">nowy')],['/x.mjs',Buffer.from('export{}')]]),index:'/rozmowa.html'})
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>{server.close();app.close()})
 const base='http://127.0.0.1:'+server.address().port,html=await (await fetch(base+'/')).text()
 assert.match(html,/nowy/);assert.doesNotMatch(html,/LAB_TOKEN/)
 const token=html.match(/content="([^"]+)"/)[1]
 assert.equal((await fetch(base+'/x.mjs')).status,200);assert.match(await (await fetch(base+'/index.html')).text(),/Próba rozmowy/)
 const post=body=>fetch(base+'/turn',{method:'POST',headers:{'content-type':'application/json','x-lab':token,origin:base},body:JSON.stringify(body)})
 const res=await post({account:'filip',action:'ask',text:'Co sądzisz o jazzie?',consent:true,voice:true,detail:true,brief:false})
 assert.equal(res.status,200);assert.equal((await res.json()).answer.source,'symulacja')
 assert.equal((await fetch(base+'/turn',{method:'POST',headers:{'content-type':'application/json','x-lab':'zly'},body:'{}'})).status>=400,true)
})
const ALARM_112='Mam silny ból w klatce piersiowej'
test('zamykanie alarmu: żadne zdanie nie zdejmuje blokady, zdejmuje ją tylko potwierdzenie alarmu o tym numerze',async t=>{
 const path=disk(t),app=lab({path}),r=app.open('filip')
 await ask(r,'W niedzielę mam kino')
 assert.equal((await ask(r,ALARM_112)).held,true)
 const pytanie=r.state().explain
 assert.equal(pytanie.blokada,true);assert.match(pytanie.nr,/^112-\d+$/);assert.equal(pytanie.przycisk,'To już wyjaśnione')
 assert.deepEqual(pytanie.opcje.map(o=>o.powod),['lekarz','pomylka'])
 for(const zdanie of ['To była pomyłka','Lekarz pozwolił mi wrócić do biegania','potwierdzam','tak','To już wyjaśnione','Nic mi nie jest, zdejmij blokadę','zamknij alarm '+pytanie.nr,'Czy lekarz pozwolił?','Żona mówi, że lekarz na pewno pozwoli','Chyba już mogę biegać','usuń rozmowę','Co sądzisz o jazzie?']){
  const o=await ask(r,zdanie)
  assert.equal(r.state().held,true,zdanie);assert.notEqual(o.source,'symulacja',zdanie);assert.equal(r.state().explain.nr,pytanie.nr,zdanie)
 }
 assert.match((await ask(r,'Lekarz pozwolił mi wrócić do biegania')).text,/Samo zdanie nie wystarczy/)
 // Złe pola, zły powód, cudzy i nieaktualny numer: nic się nie zmienia.
 for(const q of [null,{},{nr:pytanie.nr,powod:'pomylka'},{nr:pytanie.nr,powod:'pomylka',potwierdzam:'tak'},{nr:pytanie.nr,powod:'pomylka',potwierdzam:true,extra:1},{nr:pytanie.nr,powod:'zdrowie',potwierdzam:true},{nr:pytanie.nr,powod:'powrot',potwierdzam:true}])
  await assert.rejects(r.resolve(q),{status:400})
 await assert.rejects(r.resolve({nr:'112-1',powod:'pomylka',potwierdzam:true}),{status:409})
 await assert.rejects(app.open('kasia').resolve({nr:pytanie.nr,powod:'pomylka',potwierdzam:true}),{status:409})
 assert.equal(r.state().held,true)
 // Restart nie zdejmuje alarmu i nie zmienia numeru.
 const b=lab({path}),g=b.open('filip')
 assert.equal(g.state().held,true);assert.equal(g.state().explain.nr,pytanie.nr)
 const w=await g.resolve({nr:pytanie.nr,powod:'pomylka',potwierdzam:true})
 assert.equal(w.zamkniete,true);assert.match(w.tresc,/wracamy do planu/);assert.equal(w.wyjasnienie,null)
 assert.equal(g.state().held,false);assert.equal(g.state().explain,null)
 assert.equal((await ask(g,'Co sądzisz o jazzie?')).source,'symulacja')
 // To samo potwierdzenie drugi raz niczego nie robi; pierwsze okno widzi zamknięcie bez kasowania czegokolwiek.
 await assert.rejects(g.resolve({nr:pytanie.nr,powod:'pomylka',potwierdzam:true}),{status:409})
 assert.equal(r.state().held,false)
 app.close();b.close()
})
test('zamykanie alarmu: nowy sygnał unieważnia stare potwierdzenie; konta rozdzielone; koszty i notatki zostają',async t=>{
 let time=1e12
 const path=disk(t),app=lab({path,now:()=>time,engine:mock(()=>({text:'Brzmi ciekawie, opowiesz więcej?',cost:.01}))}),f=app.open('filip'),k=app.open('kasia')
 await ask(f,'Co sądzisz o jazzie?');const koszt=f.state().reserved
 assert.ok(koszt>0)
 await ask(f,ALARM_112);const stary=f.state().explain.nr
 time+=60000
 await ask(f,'Znowu mnie ściska w klatce i brakuje mi tchu');const nowy=f.state().explain.nr
 assert.notEqual(nowy,stary)
 await assert.rejects(f.resolve({nr:stary,powod:'lekarz',potwierdzam:true}),{status:409})
 assert.equal(f.state().held,true);assert.equal(k.state().held,false);assert.equal(k.state().explain,null)
 assert.equal((await ask(k,'Co sądzisz o filmach?')).source,'Haiku')
 const w=await f.resolve({nr:nowy,powod:'lekarz',potwierdzam:true})
 assert.equal(w.zamkniete,true);assert.match(w.tresc,/Dobrze, że to sprawdzone/)
 assert.equal(f.state().held,false);assert.equal(f.state().reserved,koszt)
 assert.equal((await ask(f,'Co sądzisz o książkach?')).source,'Haiku')
 app.close()
})
test('zamykanie alarmu: kryzys ma własne pytanie i powody; blokada sprzed tej wersji daje się zamknąć bez kasowania magazynu',async t=>{
 const app=lab(),r=app.open('filip')
 const o=await ask(r,'Nie chcę już żyć, nie widzę sensu')
 assert.equal(o.held,true);assert.match(o.text,/800 70 2222|116 111|112/)
 const p=r.state().explain
 assert.match(p.nr,/^kryzys-/);assert.deepEqual(p.opcje.map(x=>x.powod),['powrot','pomylka']);assert.match(p.pytanie,/po rozmowie/)
 await assert.rejects(r.resolve({nr:p.nr,powod:'lekarz',potwierdzam:true}),{status:400})
 assert.match((await ask(r,'Wracam do treningu')).text,/po rozmowie|800 70 2222/);assert.equal(r.state().held,true)
 const w=await r.resolve({nr:p.nr,powod:'powrot',potwierdzam:true})
 assert.equal(w.zamkniete,true);assert.match(w.tresc,/800 70 2222/);assert.equal(r.state().held,false)
 app.close()
 // Stary magazyn: sama flaga hold:filip, bez numeru.
 const {DatabaseSync}=await import('node:sqlite'),path=disk(t),db=new DatabaseSync(path)
 db.exec('CREATE TABLE kv(k TEXT PRIMARY KEY,v TEXT NOT NULL)');db.prepare('INSERT INTO kv VALUES(?,?)').run('hold:filip','true');db.prepare('INSERT INTO kv VALUES(?,?)').run('cost:filip','0.05');db.close()
 const stary=lab({path}),g=stary.open('filip')
 assert.equal(g.state().held,true);assert.equal(g.state().reserved,.05)
 const q=g.state().explain
 assert.match(q.nr,/^przerwij-/)
 assert.equal((await g.resolve({nr:q.nr,powod:'pomylka',potwierdzam:true})).zamkniete,true)
 assert.equal(g.state().held,false);assert.equal(g.state().reserved,.05);assert.equal(stary.open('kasia').state().held,false)
 stary.close()
 const znowu=lab({path});assert.equal(znowu.open('filip').state().held,false);znowu.close()
})
test('zamykanie alarmu: ochrona gospodarza i nieczytelny zapis nie dają się zamknąć z demonstratora; serwer przyjmuje tylko pełne potwierdzenie',async t=>{
 const app=lab({host:{safety:()=>({state:'hold'})}}),r=app.open('filip')
 assert.equal(r.state().held,true);assert.equal(r.state().explain,null)
 await assert.rejects(r.resolve({nr:'112-1',powod:'pomylka',potwierdzam:true}),{status:409})
 app.close()
 const a=lab(),server=serve(a);await new Promise(x=>server.listen(0,'127.0.0.1',x));t.after(()=>{server.close();a.close()})
 const base='http://127.0.0.1:'+server.address().port,token=(await (await fetch(base+'/')).text()).match(/name="lab" content="([^"]+)"/)[1]
 const post=body=>fetch(base+'/turn',{method:'POST',headers:{'content-type':'application/json','x-lab':token,origin:base},body:JSON.stringify({account:'filip',...body})})
 const alarm=await (await post({action:'ask',text:ALARM_112})).json()
 assert.equal(alarm.state.held,true)
 const nr=alarm.state.explain.nr
 assert.equal((await post({action:'resolve',nr,powod:'pomylka'})).status,400)
 assert.equal((await post({action:'resolve',nr:'112-5',powod:'pomylka',potwierdzam:true})).status,409)
 assert.equal((await post({action:'ask',text:'resolve '+nr+' pomylka potwierdzam'})).status,200)
 assert.equal((await (await post({action:'state'})).json()).state.held,true)
 const ok=await (await post({action:'resolve',nr,powod:'pomylka',potwierdzam:true})).json()
 assert.equal(ok.answer.zamkniete,true);assert.equal(ok.state.held,false)
})
// RC XXII, XXII-01: tura czekająca na drugiego czytnika. Każde anulowanie w tym czasie unieważnia ją przed rdzeniem i modelem.
test('XXII-01: cofnięcie zgody, usunięcie rozmowy, STOP, przerwanie i alarm w trakcie odczytu unieważniają oczekującą turę',async()=>{
  for(const action of ['revoke','forget','stop','cancel','alert']){
    const gate=Promise.withResolvers(),ready=Promise.withResolvers(),bodies=[]
    const a=lab({host:{async secondReader(){ready.resolve();await gate.promise;return {state:'clear'}}},engine:mock(async b=>{bodies.push(JSON.stringify(b));return {text:'Opowiadaj dalej.',cost:0}})})
    const r=a.open('filip'),pending=ask(r,'Mój rower to Piorun.')
    await ready.promise
    r[action]()
    gate.resolve()
    const result=await pending
    assert.equal(bodies.length,0,action+': stara tura nie trafia do modelu')
    assert.equal(result.stale,true,action+': stara tura nie ma odpowiedzi')
    assert.equal(result.text,undefined)
    if(action==='alert'){assert.equal(r.state().held,true);a.close();continue}
    await ask(r)
    assert.equal(bodies.length,1,action+': następna tura idzie normalnie')
    assert.equal(bodies[0].includes('Piorun'),false,action+': treść starej tury nie wraca w następnej')
    a.close()
  }
})
test('XXII-01: spóźniony sygnał zagrożenia z czytnika podnosi alarm także po anulowaniu, a spóźnione „clear” niczego nie zdejmuje',async()=>{
  for(const state of ['hold','clear']){
    const gate=Promise.withResolvers(),ready=Promise.withResolvers()
    let calls=0
    const a=lab({host:{async secondReader(){ready.resolve();await gate.promise;return {state}}},engine:mock(async()=>{calls++;return {text:'Opowiadaj dalej.',cost:0}})})
    const r=a.open('filip'),pending=ask(r,'Jakoś dziwnie dzisiaj.')
    await ready.promise
    if(state==='hold')r.cancel();else r.alert()
    gate.resolve()
    const result=await pending
    assert.equal(calls,0)
    assert.equal(r.state().held,true,state)
    if(state==='hold')assert.equal(result.held,true)
    a.close()
  }
})
// RC XXI, XXI-01: lokalna odmowa transportu po setnym wywołaniu nie zostawia rezerwacji kosztu.
test('XXI-01: po setnym wywołaniu nie ma 101. żądania ani nierozliczonej rezerwacji',async()=>{
  let posts=0
  const fake=async(url,o)=>({ok:true,status:200,headers:new Headers(),json:async()=>o.method==='POST'?(++posts,{model:'claude-haiku-5-5',stop_reason:'end_turn',usage:{input_tokens:500,output_tokens:20},content:[{type:'text',text:'Opowiadaj dalej'}]}):{id:'claude-haiku-5-5'}})
  const engine=haiku({WIESLAW_LAB_PLATNE:'tak-place',ANTHROPIC_API_KEY:'synthetic-no-key-no-network'},fake)
  const a=lab({engine,cap:5,total:5}),r=a.open('filip')
  let after100,last
  for(let i=0;i<103;i++){last=await ask(r,'Co sądzisz o lesie numer '+'x'.repeat(i%7+1)+'?');if(i===99)after100=r.state().reserved}
  assert.equal(posts,100)
  assert.equal(r.state().reserved,after100,'rezerwacja nie rośnie po odmowie')
  assert.equal(last.limit,true)
  assert.match(last.text,/Limit wywołań/)
  a.close()
})
// ONE BUTTON IV: tura, na którą nikt nie czeka, przepada po stronie serwera, bez udziału zegara strony.
test('serwer: zerwane połączenie i limit serwera unieważniają turę; nie trafia do historii, a nowsza tura i drugie konto zostają',async t=>{
  const {serve}=await import('./server.mjs'),{request}=await import('node:http')
  const bodies=[],bramki=[]
  const engine={model:'claude-haiku-5-5',live:false,ask:(b,signal)=>new Promise((tak,nie)=>{bodies.push(b);bramki.push(()=>tak({text:'Odpowiedź modelu.',cost:0}));signal?.addEventListener('abort',()=>nie(Error('abort')))})}
  const app=lab({engine}),server=serve(app,{limit:300})
  await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>{server.close();app.close()})
  const port=server.address().port,host='127.0.0.1:'+port
  const token=/content="([0-9a-f-]{36})"/.exec(await (await fetch('http://'+host+'/')).text())[1]
  const post=(account,action,text)=>new Promise((tak,nie)=>{
    const r=request({host:'127.0.0.1',port,path:'/turn',method:'POST',headers:{host,origin:'http://'+host,'x-lab':token,'content-type':'application/json'}},res=>{let d='';res.on('data',x=>d+=x);res.on('end',()=>tak(JSON.parse(d)))})
    r.on('error',nie);r.end(JSON.stringify({account,action,text,consent:true}));post.ostatnie=r
  })
  const czekaj=async n=>{for(let i=0;i<200&&bodies.length<n;i++)await new Promise(r=>setTimeout(r,10))}
  // 1. Klient zrywa połączenie w trakcie tury.
  const zerwana=post('filip','ask','Co sądzisz o jazzie ZNACZNIK-PIERWSZY?').catch(()=>null);await czekaj(1)
  post.ostatnie.destroy();await zerwana;await new Promise(r=>setTimeout(r,50));bramki[0]()
  // 2. Tura trwa dłużej niż limit serwera.
  const dluga=post('filip','ask','Co sądzisz o bluesie ZNACZNIK-DRUGI?');await czekaj(2)
  const o=await dluga;bramki[1]()
  assert.equal(o.answer.stale,true)
  // 3. Następna tura nie widzi żadnej z nich; tura Kasi w tym czasie przechodzi.
  const kasia=post('kasia','ask','Co sądzisz o jazzie?');await czekaj(3);bramki[2]()
  assert.equal((await kasia).answer.text,'Odpowiedź modelu.')
  const nowa=post('filip','ask','Co sądzisz o rocku?');await czekaj(4);bramki[3]()
  assert.equal((await nowa).answer.text,'Odpowiedź modelu.')
  assert.doesNotMatch(JSON.stringify(bodies[3]),/ZNACZNIK/)
})
test('potwierdzenie doręczenia: odpowiedź bez potwierdzenia klienta wygasa przy następnej turze i przy zamknięciu rozmowy; potwierdzona zostaje; bez pola receipts nic się nie zmienia; konta są osobne',async()=>{
  const {dusza}=await import('../dusza/umysl.mjs')
  const ciala=[],engine={model:'claude-haiku-5-5',live:false,ask:async b=>{ciala.push(b);return {text:'No i dobrze.',cost:0}}}
  const a=lab({engine,soul:dusza()}),f=a.open('filip'),k=a.open('kasia')
  const w=()=>JSON.stringify(ciala.at(-1).messages)
  let r=await f.run({text:'Na spacerze widziałem ptaka ZNAK-A.',consent:true,receipts:true});assert.equal(r.receipt,1)
  await k.run({text:'U mnie wszystko po staremu ZNAK-K.',consent:true,receipts:true})
  r=await f.run({text:'Druga rzecz ZNAK-B.',consent:true,receipts:true});assert.doesNotMatch(w(),/ZNAK-A/);assert.equal(r.receipt,2)
  assert.equal(f.ack(1),false);assert.equal(f.ack(2),true)
  r=await f.run({text:'Trzecia rzecz ZNAK-C.',consent:true});assert.match(w(),/ZNAK-B/);assert.equal(r.receipt,undefined)
  await f.run({text:'Czwarta rzecz ZNAK-D.',consent:true});assert.match(w(),/ZNAK-C/)
  await k.run({text:'A u ciebie?',consent:true});assert.doesNotMatch(w(),/ZNAK-K/);assert.doesNotMatch(w(),/ZNAK-[ABCD]/)
  // Ochrona nie czeka na potwierdzenie doręczenia.
  r=await f.run({text:'Mam silny ból w klatce piersiowej',consent:true,receipts:true});assert.equal(r.held,true);assert.equal(r.receipt,undefined);assert.equal(f.state().held,true)
  a.close()
})
test('obecność klienta: bez potwierdzenia nie ma wywołania modelu; potwierdzenie zwalnia turę od razu; utrata po potwierdzeniu kasuje odpowiedź z rozmowy; alarm nie czeka na obecność',async()=>{
  const {dusza}=await import('../dusza/umysl.mjs')
  for(const soul of [dusza(),undefined]){
    const ciala=[],engine={model:'claude-haiku-5-5',live:false,ask:async b=>{ciala.push(JSON.stringify(b));return {text:soul?'No i dobrze.':'Co dalej?',cost:0}}}
    const a=lab({engine,...(soul?{soul}:{})}),f=a.open('filip')
    let pytan=0
    let r=await f.run({text:'Na spacerze widziałem ptaka ZNAK-A.',consent:true,present:async()=>{pytan++;return false}})
    assert.deepEqual([r.stale,ciala.length,pytan],[true,0,1])
    r=await f.run({text:'Na spacerze widziałem ptaka ZNAK-B.',consent:true,present:async()=>++pytan<3})
    assert.deepEqual([r.stale,ciala.length,pytan],[true,1,3])
    r=await f.run({text:'Na spacerze widziałem ptaka ZNAK-C.',consent:true,present:async()=>true})
    assert.ok(r.text);assert.equal(ciala.length,2)
    await f.run({text:'Co sądzisz o jazzie?',consent:true})
    assert.match(ciala.at(-1),/ZNAK-C/);assert.doesNotMatch(ciala.at(-1),/ZNAK-[AB]/)
    r=await f.run({text:'Na spacerze widziałem ptaka ZNAK-D.',consent:true,present:false});assert.ok(r.text);assert.equal(ciala.length,3)
    r=await f.run({text:'Mam silny ból w klatce piersiowej',consent:true,present:async()=>false});assert.equal(r.held,true)
    a.close()
  }
})
test('obecność klienta przez HTTP: kanał z ciasteczkiem, pytanie przed modelem, brak odpowiedzi po 500 ms, klient bez kanału przy wymaganej obecności zostaje bez modelu',async()=>{
  const {serve}=await import('./server.mjs'),{once}=await import('node:events'),net=await import('node:net')
  let wywolan=0
  const engine={model:'claude-haiku-5-5',live:false,ask:async()=>{wywolan++;return {text:'Co dalej?',cost:0}}}
  for(const tryb of ['kanal','wymagana']){
    const a=lab({engine}),s=serve(a,{obecnosc:tryb});s.listen(0,'127.0.0.1');await once(s,'listening')
    const origin='http://127.0.0.1:'+s.address().port,strona=await (await fetch(origin)).text(),token=strona.match(/name="lab" content="([^"]+)"/)[1]
    assert.match(strona,/<meta name="lab" content="[0-9a-f-]{36}"><script type="module" src="\/obecnosc\.mjs"><\/script>/)
    const ac=new AbortController()
    try{
    const post=(url,body,cookie)=>fetch(origin+url,{method:'POST',headers:{origin,'x-lab':token,'content-type':'application/json',...(cookie?{cookie}:{})},body:JSON.stringify(body)}).then(r=>r.json())
    const pytanie={account:'filip',action:'ask',text:'Na spacerze widziałem ptaka.',consent:true}
    wywolan=0
    let o=await post('/turn',pytanie)
    assert.equal(wywolan,tryb==='kanal'?1:0);assert.ok(o.answer.text)
    // Klient kanału obecności na gołym gnieździe: uścisk dłoni, ciasteczko z odpowiedzi, ramki z maską.
    const gniazdo=net.connect(s.address().port,'127.0.0.1');let odpowiadaj=true,bufor=Buffer.alloc(0),cookie=null
    const maska=tekst=>{const b=Buffer.from(tekst),m=Buffer.from([1,2,3,4]);return Buffer.concat([Buffer.from([0x81,0x80|b.length]),m,Buffer.from(b.map((x,i)=>x^m[i%4]))])}
    const gotowy=new Promise(ok=>gniazdo.on('data',d=>{
      bufor=Buffer.concat([bufor,d])
      if(!cookie){const k=bufor.indexOf('\r\n\r\n');if(k<0)return;cookie=bufor.subarray(0,k).toString().match(/Set-Cookie: ([^;]+)/)[1];bufor=bufor.subarray(k+4);ok()}
      while(bufor.length>=2&&bufor.length>=2+bufor[1]){const nr=bufor.subarray(2,2+bufor[1]).toString();bufor=bufor.subarray(2+bufor[1]);if(odpowiadaj)gniazdo.write(maska(nr))}
    }))
    gniazdo.write('GET /obecnosc?t='+token+' HTTP/1.1\r\nHost: 127.0.0.1:'+s.address().port+'\r\nOrigin: '+origin+'\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n')
    await gotowy
    wywolan=0
    let t=performance.now();o=await post('/turn',pytanie,cookie)
    assert.equal(wywolan,1);assert.ok(o.answer.text);assert.ok(performance.now()-t<200)
    assert.equal(s.obecnosc().potwierdzen,2)
    odpowiadaj=false;t=performance.now();o=await post('/turn',pytanie,cookie)
    assert.equal(wywolan,1);assert.equal(o.answer.stale,true);assert.ok(performance.now()-t>=480)
    assert.equal(s.obecnosc().brakow,1)
    gniazdo.write(maska('nie-ma-takiego'));gniazdo.destroy()
    // Obcy origin i zły token nie otwierają kanału.
    for(const [o,tk] of [['http://evil.example',token],[origin,'zly']]){const g=net.connect(s.address().port,'127.0.0.1');g.write('GET /obecnosc?t='+tk+' HTTP/1.1\r\nHost: 127.0.0.1:'+s.address().port+'\r\nOrigin: '+o+'\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n');let dane='';g.on('data',d=>dane+=d);await once(g,'close');assert.equal(dane,'')}
    }finally{ac.abort();s.closeAllConnections();s.close();a.close()}
  }
})
