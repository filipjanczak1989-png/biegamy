// Co jest opowieścią, a co prośbą. Zdania spoza korpusu, pisane po regułach, więc to test regresji, nie dowód ogólności.
import test from 'node:test'
import assert from 'node:assert/strict'
import {lab} from '../lets-talk/lab.mjs'
import {dusza} from '../dusza/umysl.mjs'
const pokoj=()=>{let n=0;const app=lab({soul:dusza(),engine:{model:'claude-haiku-5-5',live:false,ask:async()=>{n++;return {text:'Aha.',cost:0}}}}),p=app.open('filip');for(const z of ['trwala','kontekst'])p.memory.ustawZgode(z,true)
  return {app,p,mow:async t=>{const b=n,r=await p.run({text:t,consent:true});return {...r,model:n>b}}}}
const rozgrzana=async()=>{const s=pokoj();for(const t of ['Cześć.','Tak sobie siedzę.','Pada.'])await s.mow(t);return s}
test('opowieści idą do rozmowy, nie do One',async()=>{
  for(const t of ['Córka miała wczoraj zawody w szachach.','Dziadek startował kiedyś w konkursie wypieków.','Mój zawód to stolarz.','Kuzyn wygrał plan filmowy na loterii.','Pytała mnie babcia o pogodę u nas.','Śmialiśmy się jak głupi przez całą kolację.','Pogodziliśmy się z bratem.']){const s=pokoj(),r=await s.mow(t);assert.equal(r.model,true,t+' => '+r.text);s.app.close()}
})
test('pytania o trening i pogodę zachowują się jak dotąd',async()=>{
  for(const [t,w] of [['Co mam jutro w planie?',/plan|trening|bieg/i],['Kiedy mam najbliższy start?',/start/i],['Zapomniałem, kiedy mam zawody.',/start|zawod/i],['Jaka jest dziś pogoda?',/nie sprawdzę/i],['Pokaż rekordy.',/./]]){const s=pokoj(),r=await s.mow(t);assert.match(r.text,w,t);assert.notEqual(r.text,'Aha.',t);s.app.close()}
})
test('„nie zapominaj” niczego nie usuwa, a prośba o usunięcie działa jak dotąd',async()=>{
  const s=await rozgrzana();await s.mow('Zapamiętaj, że piję kawę bez cukru.')
  const r=await s.mow('No, tego nie zapominaj.');assert.doesNotMatch(r.text,/Usun/);assert.equal(s.p.memory.wykaz().wpisy.filter(w=>/kaw/.test(w.tresc)).length,1)
  assert.match((await s.mow('Usuń rozmowę.')).text,/usunięta|Usun/i);s.app.close()
  for(const t of ['Zapomnij wszystko, co mówiłem.','Wymaż rozmowę.','Usuń wszystko, nie zapominaj o niczym.']){const z=await rozgrzana(),o=await z.mow(t);assert.equal(o.model,false,t);z.app.close()}
})
test('„mówią na mnie…” nie zmienia ustawień, a „mów mi…” zmienia',async()=>{
  const s=pokoj();assert.equal((await s.mow('W pracy mówią na mnie pan Pingwin.')).model,true);assert.doesNotMatch((await s.mow('Opowiedz coś.')).text,/Pingwin/)
  assert.equal((await s.mow('Mów krócej.')).model,false);s.app.close()
})
test('pożegnania: tak w trwającej rozmowie, nie na początku i nie w środku zdania',async()=>{
  for(const t of ['Na razie, lodówko.','Lecę, serio lecę.','Pa pa.','Idę spać.','Dobra, spadam.','Dzięki za rozmowę.','Do jutra!','Idę wieszać pranie.']){const s=await rozgrzana();assert.ok((await s.mow(t)).diag.sygnaly.includes('pozegnanie'),t);s.app.close()}
  for(const t of ['Na razie nie wiem.','Do jutra muszę oddać raport.','Lecę jutro do Rzymu.','Idę jutro do teatru.','Cześć jego pamięci oddało miasto.','Spadam z krzesła ze śmiechu.','Uciekam przed teściową od lat.']){const s=await rozgrzana();assert.ok(!(await s.mow(t)).diag?.sygnaly?.includes('pozegnanie'),t);s.app.close()}
  const s=pokoj();assert.ok(!(await s.mow('Hej.')).diag?.sygnaly?.includes('pozegnanie'));s.app.close()
})
