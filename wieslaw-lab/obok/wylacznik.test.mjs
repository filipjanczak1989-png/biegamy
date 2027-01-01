// ETAP II: wyłączenie w każdym momencie. Prawdziwe One 1.4.7, prawdziwy serwer rozmowy, model i czytnik próbne, zegar i urządzenia próbne.
import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {spawn} from 'node:child_process'
import {existsSync} from 'node:fs'
import {join} from 'node:path'
import {obok,modelProbny,az,czekaj,KATALOG,BEZ_ONE as skip} from './swiat.mjs'
import {serve} from '../lets-talk/server.mjs'
import {pamiecHttp} from '../one-button-3/serwer.mjs'
import {obokHttp} from './uruchom.mjs'
import {kasa} from '../pomocnik/kasa.mjs'
import {zegarWirtualny,uchoAtrapa,ustaAtrapa} from '../one-button/atrapy.mjs'
import {rozmowaGlosowa} from '../one-button/sterownik.mjs'
import {ustaZeStanem,pilnujUrzadzen} from '../pomocnik/glos.mjs'
const POZNO='Spóźniona odpowiedź o kinie.',KINO='Byłem wczoraj z córką w kinie.'
const brama=()=>{let pusc;const p=new Promise(r=>{pusc=r});return {p,pusc}}
// Serwer jak w użyciu: żądania przeglądarki z tokenem.
async function karta(t,w){
  const s=serve(w.app,{routes:new Map([['/memory',pamiecHttp()],['/obok',obokHttp()]])});s.listen(0,'127.0.0.1');await once(s,'listening');t.after(()=>{s.closeAllConnections();s.close()})
  const o='http://127.0.0.1:'+s.address().port,lab=(await (await fetch(o+'/')).text()).match(/name="lab" content="([^"]+)"/)[1]
  const post=async(url,d,x={})=>{const r=await fetch(o+url,{method:'POST',headers:{origin:o,'content-type':'application/json','x-lab':lab},body:JSON.stringify({account:'ania',...d}),...x});return r.json()}
  return {pyta:(text,x)=>post('/turn',{action:'ask',text,consent:true,zgodaOchrony:true},x),obok:(co,wartosc)=>post('/obok',{co,wartosc}).then(r=>r.wynik),post}
}
// Wspólny sprawdzian po wyłączeniu: nic nie przyszło, nic nie wychodzi, nic starego nie wraca po ponownym włączeniu, One działa.
async function poWylaczeniu(w,k,m){
  const n=m.zadania.length,l=w.drzwi.ania.licznik();assert.equal((await k.obok('stan')).wlaczony,false);const r=await k.pyta('Co u Ciebie?');assert.equal(r.answer.wylaczony,true);assert.equal(m.zadania.length,n,'model po wyłączeniu')
  const t=w.drzwi.ania.licznik();for(const x of ['treningi','tydzienPlanu','analiza','mojeStarty'])assert.equal(t[x],l[x],'dane po wyłączeniu: '+x)
  await w.one.s.ok('tydzienPlanu',{},await w.one.wejdz('ania'));await k.obok('wlacz');await k.pyta('Co słychać?');assert.doesNotMatch(JSON.stringify(m.zadania.slice(n).map(z=>z.messages)),/Spóźniona odpowiedź/)
}
test('cisza: wyłączony Wiesław sam się nie odzywa, nie czyta danych i nie wraca po restarcie',{skip},async t=>{
  const m=modelProbny(),w=await obok(t,{model:m}),k=await karta(t,w);await k.pyta(KINO);const s=await k.obok('wylacz');assert.equal(s.wlaczony,false);const l=JSON.stringify(w.drzwi.ania.licznik()),n=m.zadania.length;await czekaj(700);assert.equal(JSON.stringify(w.drzwi.ania.licznik()),l);assert.equal(m.zadania.length,n)
  w.stop();await w.start();assert.equal(w.pokoj().obok.stan().wlaczony,false)
})
test('oczekiwanie na model: odpowiedź przepada, koszt zostaje policzony, po włączeniu nie wraca',{skip},async t=>{
  const g=brama(),m=modelProbny((b,s,n)=>n===1?g.p.then(()=>POZNO):'Dobrze, słucham.'),w=await obok(t,{model:m}),k=await karta(t,w),p=k.pyta(KINO);await az(()=>m.zadania.length===1);await k.obok('wylacz');g.pusc()
  const r=await p;assert.equal(r.answer.stale,true);assert.doesNotMatch(JSON.stringify(r),/Spóźniona/);assert.ok(w.p.kasa.stan().rozmowaUSD>0);await poWylaczeniu(w,k,m)
})
test('oczekiwanie na One: wyłączenie w trakcie czytania planu nie dopuszcza danych ani modelu',{skip},async t=>{
  let stoj=null;const m=modelProbny(),w=await obok(t,{model:m,pobierz:async(u,o)=>{if(stoj&&/tydzienPlanu/.test(o.body))await stoj.p;return fetch(u,{...o,signal:undefined})}}),k=await karta(t,w);stoj=brama();const p=k.pyta('Co mam jutro w planie?');await czekaj(150);await k.obok('wylacz');stoj.pusc();stoj=null
  const r=await p;assert.equal(r.answer.stale,true);assert.equal(m.zadania.length,0);assert.equal(w.p.zrodlo.pochodzenie('bm/ania'),null);await poWylaczeniu(w,k,m)
})
test('drugi czytnik w drodze: rozmowa milknie, ale zagrożenie, które znajdzie, i tak wstrzymuje treningi w One',{skip},async t=>{
  const g=brama();let czyt=0;const m=modelProbny(()=>POZNO),w=await obok(t,{model:m,opcje:{transportCzytnika:async()=>{czyt++;await g.p;return {stop_reason:'end_turn',content:[{type:'text',text:'{"pilnosc":"zaraz","kto":"pisze"}'}],usage:{input_tokens:900,output_tokens:12}}}}}),k=await karta(t,w)
  const p=k.pyta('Coś mi dziś zupełnie nie idzie, siedzę i nie wiem.');await az(()=>czyt===1);await k.obok('wylacz');g.pusc();const r=await p;assert.equal(m.zadania.length,0,'model czeka na czytnik');assert.doesNotMatch(JSON.stringify(r),/Spóźniona/)
  await az(async()=>(await w.ochrona()).wyjasnienie?.nr.startsWith('112-'));assert.equal((await k.obok('stan')).wlaczony,false)
})
test('utrata sieci karty i serwera One: wyłączenie działa bez One, a zerwane żądanie nie zostawia odpowiedzi',{skip},async t=>{
  let pad=false;const g=brama(),m=modelProbny((b,s,n)=>n===1?g.p.then(()=>POZNO):'Dobrze, słucham.'),w=await obok(t,{model:m,pobierz:(...a)=>pad?Promise.reject(Error('sieć')):fetch(...a)}),k=await karta(t,w),c=new AbortController(),p=k.pyta(KINO,{signal:c.signal}).catch(()=>null);await az(()=>m.zadania.length===1)
  c.abort();await p;pad=true;const od=performance.now();assert.equal((await k.obok('wylacz')).wlaczony,false);assert.ok(performance.now()-od<1000);g.pusc();pad=false;await czekaj(50);await poWylaczeniu(w,k,m)
})
test('dwie karty: wyłączenie w jednej ucisza turę drugiej, a włączenie w drugiej nie oddaje starej odpowiedzi',{skip},async t=>{
  const g=brama(),m=modelProbny((b,s,n)=>n===1?g.p.then(()=>POZNO):'Dobrze, słucham.'),w=await obok(t,{model:m}),a=await karta(t,w),b=await karta(t,w),p=a.pyta(KINO);await az(()=>m.zadania.length===1);await b.obok('wylacz');await b.obok('wlacz');g.pusc();const r=await p;assert.equal(r.answer.stale,true,'wyłącz i włącz to też unieważnienie')
  await b.obok('wylacz');await poWylaczeniu(w,a,m)
})
test('zgoda jednej karty sprzed wyłączenia nie działa po włączeniu w drugiej',{skip},async t=>{
  const m=modelProbny(),w=await obok(t,{model:m}),k=await karta(t,w),nr=(await k.post('/turn',{action:'state'})).state.zgodaNr;await k.obok('wylacz');await k.obok('wlacz');await k.post('/turn',{action:'ask',text:KINO,consent:true,zgodaNr:nr});assert.equal(m.zadania.length,0)
})
test('uśpienie na dziesięć godzin w środku odpowiedzi: tura przepada bez względu na wyłącznik, a wyłączenie po obudzeniu działa od razu',{skip},async t=>{
  let sen=0;const g=brama(),m=modelProbny((b,s,n)=>n===1?g.p.then(()=>POZNO):'Dobrze, słucham.'),w=await obok(t,{model:m,opcje:{zegar:()=>Date.now()+sen}}),k=await karta(t,w),p=k.pyta(KINO);await az(()=>m.zadania.length===1);sen=36e6;g.pusc();const r=await p;assert.equal(r.answer.stale,true);assert.doesNotMatch(JSON.stringify(r),/Spóźniona/);await k.obok('wylacz');sen=0;await poWylaczeniu(w,k,m)
})
// ── Głos: te same zdarzenia, które wysyła pasek strony (uniewaznij), na sterowniku z atrapami urządzeń ──
function glos(t,tryb='rozmowa',pytaj=async()=>({text:'Długa odpowiedź. '.repeat(30)})){
  const z=zegarWirtualny(1_800_000_000_000),l=[],u=ustaZeStanem(ustaAtrapa({zegar:z}),x=>l.push(x)),ucho=uchoAtrapa();let pytan=0
  const s=rozmowaGlosowa({ucho,usta:u,zegar:z,ustawienia:{tryb},pytaj:(...a)=>{pytan++;return pytaj(...a)},stopTreningu:()=>({text:'STOP'})});return {z,u,l,ucho,s,pytan:()=>pytan}
}
async function cichoPo(x){const l=x.l.length,p=x.pytan();for(let i=0;i<20;i++)await x.z.plyn(30000);assert.equal(x.ucho.aktywne(),false,'mikrofon');assert.equal(x.u.stan().ruchUst,false,'usta');assert.equal(x.l.length,l,'lektor');assert.equal(x.pytan(),p,'pytania')}
test('nasłuch: wyłączenie zamyka mikrofon od razu i przez dziesięć minut nic nie rusza',async t=>{const x=glos(t);x.s.kliknij();await x.z.plyn(1000);assert.equal(x.ucho.aktywne(),true);x.s.uniewaznij('uzytkownik');assert.equal(x.ucho.aktywne(),false);await cichoPo(x)})
test('oczekiwanie w rozmowie głosowej: odpowiedź, która przyjdzie później, nie jest czytana',async t=>{const g=brama(),x=glos(t,'pisze-glos',()=>g.p);x.s.napisz('Co u Ciebie?');await x.z.plyn(500);x.s.uniewaznij('uzytkownik');g.pusc({text:POZNO});await x.z.plyn(500);await cichoPo(x)})
test('synteza: wyłączenie ucina zdanie w połowie, także po zmianie urządzenia w tej samej chwili',async t=>{
  const x=glos(t,'pisze-glos'),e=new EventTarget();let l=[{kind:'audiooutput',deviceId:'a',groupId:'a'},{kind:'audioinput',deviceId:'a',groupId:'a'}];e.enumerateDevices=async()=>l;pilnujUrzadzen(e,x.s);await new Promise(setImmediate)
  x.s.napisz('Co mam jutro?');await x.z.plyn(800);assert.equal(x.u.stan().ruchUst,true);x.s.uniewaznij('uzytkownik');assert.equal(x.u.stan().ruchUst,false);l=[{kind:'audiooutput',deviceId:'b',groupId:'b'}];e.dispatchEvent(new Event('devicechange'));await new Promise(setImmediate);await cichoPo(x)
})
// ── Proces zabity w trakcie czekania ──
async function proces(t,dir,one,faza){
  const kod=`import {uruchom} from ${JSON.stringify(new URL('./uruchom.mjs',import.meta.url).href)};const stoj=()=>new Promise(()=>{}),pisz=x=>process.stdout.write(x+'\\n'),faza=${JSON.stringify(faza)}
  const f0=globalThis.fetch;if(faza==='one')globalThis.fetch=(u,o)=>/tydzienPlanu/.test(o?.body??'')?(pisz('STOI'),stoj()):f0(u,o)
  const {app}=await uruchom({one:${JSON.stringify(one)},katalog:${JSON.stringify(dir)},model:{model:'claude-haiku-5-5',live:true,ask:async()=>{pisz('STOI');if(faza==='wynik'){setTimeout(()=>process.kill(process.pid,'SIGKILL'),30);return {text:'Dobrze.',cost:.00002}}return stoj()}}})
  const r=app.open('ania');await r.obok.wlacz();r.obok.ustawDane(true);r.run({text:'Byłem wczoraj z córką w kinie.',consent:true});setInterval(()=>{},1000)`
  const p=spawn(process.execPath,['--input-type=module','-e',kod],{stdio:['ignore','pipe','inherit'],env:{...process.env,NODE_NO_WARNINGS:'1'}});let o='';p.stdout.on('data',d=>{o+=d});t.after(()=>p.kill('SIGKILL'));await az(()=>o.includes('STOI'),15000);if(p.exitCode===null&&p.signalCode===null){p.kill('SIGKILL');await once(p,'exit')}
}
for(const [faza,ile] of [['one',0],['model',1],['wynik',null]])test('proces zabity, faza „'+faza+'”: rezerwacja '+(ile===0?'nie powstaje, zanim One nie odda danych':'jest najwyżej jedna, jawna, nie blokuje na stałe i zamyka się raz'),{skip},async t=>{
  const w=await obok(t,{wlacz:false});w.stop();const dir=join(w.dir,'zabity');await proces(t,dir,w.one.adres,faza);assert.ok(existsSync(join(dir,'kasa.sqlite')))
  let teraz=Date.now();const k=kasa({plik:join(dir,'kasa.sqlite'),zegar:()=>teraz});t.after(()=>k.zamknij());const n=k.niepotwierdzone();if(ile===null)assert.ok(n.length<=1);else assert.equal(n.length,ile)
  if(n[0]){assert.equal(n[0].osoba,'bm/ania');const przed=k.zostalo('bm/ania','rozmowa');assert.ok(przed<.06);assert.equal(k.potwierdz(n[0].nr,0),true);assert.equal(k.potwierdz(n[0].nr,0),false);assert.ok(k.zostalo('bm/ania','rozmowa')>przed)}
  teraz+=864e5;assert.ok(k.rezerwuj('bm/ania','rozmowa',.01),'następny dzień')
})
