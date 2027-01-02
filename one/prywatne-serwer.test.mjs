import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import {existsSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {serwerPrywatny,zmiany} from './prywatne/serwer.mjs'
import {wydawcaPrywatny} from './prywatne/konta.mjs'
import {domowy,miejsce,osoba} from './prywatne/swiat-domu.mjs'
const HOST='one.test.ts.net',HASLO='sosnowy las 77',DZIEN=86400000
// Wejście takie, jakie daje Tailscale Serve: nazwa hosta i osoba. Cookie i obce nagłówki dokłada ten, kto sprawdza.
const pytaj=(port,sciezka,{metoda='GET',tresc,kto='filip@test',host=HOST,...n}={})=>new Promise((ok,nie)=>{
  const q=http.request({host:'127.0.0.1',port,path:sciezka,method:metoda,headers:{host,...(kto?{'tailscale-user-login':kto}:{}),...(metoda==='GET'?{}:{origin:'https://'+HOST,'content-type':'application/json'}),apikey:'ten-komputer',...(tresc===undefined?{}:{'content-length':Buffer.byteLength(JSON.stringify(tresc))}),...n}},r=>{const c=[];r.on('data',x=>c.push(x)).on('end',()=>{const b=Buffer.concat(c);let j=null;try{j=JSON.parse(b)}catch{};ok({s:r.statusCode,n:r.headers,b,j})})}).on('error',nie)
  q.end(tresc===undefined?undefined:JSON.stringify(tresc))
})
const start=async(t,d,x={})=>{const s=await serwerPrywatny(d,{host:HOST,osoby:['filip@test','kasia@test'],port:0,...x});let z=false;const stop=async()=>{if(!z){z=true;await s.stop()}};t.po(stop);return {...s,stop}}
const opis=JSON.parse(readFileSync(new URL('./alpha/mobile/wydanie.json',import.meta.url)))

test('prywatny serwer wpuszcza tylko dwie wskazane osoby, własny adres i własną stronę',async t=>{
  const d=miejsce(t),s=await start(t,d),p=(...a)=>pytaj(s.port,...a)
  for(const [co,x] of Object.entries({'bez osoby':{kto:null},'obca osoba':{kto:'obcy@test'},'obca nazwa':{host:'zly.example.test'},'obca strona':{origin:'https://zly.example.test'}}))assert.equal((await p('/',x)).s,403,co)
  assert.equal((await p('/v1',{metoda:'POST',tresc:{typ:'kontekst'},origin:'https://zly.example.test'})).s,403)
  assert.equal((await p('/v1',{metoda:'POST',tresc:{typ:'kontekst'},'sec-fetch-site':'cross-site'})).s,403)
  for(const [m,a] of [['POST','/v1/foto'],['DELETE','/v1'],['POST','//zly.example.test/v1'],['PUT','/']])assert.equal((await p(a,{metoda:m,tresc:{}})).s,403,m+' '+a)
  const obcy=await p('/',{kto:'obcy@test',accept:'text/html'});assert.match(obcy.b.toString(),/prywatny adres/);assert.doesNotMatch(obcy.b.toString(),/Filip|Kasia|osoby-dom/)
  const strona=await p('/');assert.equal(strona.s,200);assert.match(strona.b.toString(),/<meta name="one-serwer" content="tak">/);assert.match(strona.n['content-security-policy'],/connect-src 'self' https:\/\/one\.test\.ts\.net/)
  assert.equal(JSON.parse((await p('/aplikacja.webmanifest')).b).name,'BiegaMy')
  for(const bad of ['zly.example.com','one.ts.net/x','']) await assert.rejects(()=>serwerPrywatny(miejsce(t),{host:bad,osoby:['a']}),/ONE_HOST/)
  await assert.rejects(()=>serwerPrywatny(miejsce(t),{host:HOST,osoby:['a','b','c']}),/ONE_USERS/)
})

test('wersja na serwerze: numer, czas uruchomienia u nas, zmiany po polsku. Ponowny start nie zmienia czasu, nowe wydanie tak',async t=>{
  const d=miejsce(t);let teraz=Date.parse('2027-01-02T10:00:00Z');const A='a'.repeat(40),B='b'.repeat(40)
  let s=await start(t,d,{sha:A,zegar:()=>teraz});const w=(await pytaj(s.port,'/wersja-live')).j
  assert.deepEqual([w.version,w.sequence,w.sha,w.uruchomiona],[opis.version,opis.sequence,A,teraz])
  assert.equal(zmiany()[0].wersja,opis.version,'każda wersja ma opis zmian');for(const z of zmiany())assert.ok(z.zmiany.length&&/^\d{4}-\d\d-\d\d$/.test(z.dzien)&&!/[–—]/.test(z.zmiany.join()))
  await s.stop();teraz+=DZIEN;s=await start(t,d,{sha:A,zegar:()=>teraz});assert.equal((await pytaj(s.port,'/wersja-live')).j.uruchomiona,w.uruchomiona)
  await s.stop();s=await start(t,d,{sha:B,zegar:()=>teraz});assert.equal((await pytaj(s.port,'/wersja-live')).j.uruchomiona,teraz)
  assert.ok(!/haslo|filip/i.test(JSON.stringify(w)),'numer wersji nie mówi nic o osobach')
})

test('aktualizacja czeka na piszącego, ale otwarta karta, która tylko nasłuchuje, jej nie wstrzymuje',async t=>{
  let teraz=Date.now();const s=await start(t,miejsce(t),{zegar:()=>teraz}),zajete=async()=>(await pytaj(s.port,'/wersja-live')).n['x-one-busy']
  assert.equal(await zajete(),'0')
  const czeka=pytaj(s.port,'/v1',{metoda:'POST',tresc:{typ:'obserwuj',sesja:'x'}});assert.equal(await zajete(),'0');await czeka
  assert.equal((await pytaj(s.port,'/edycja-live',{metoda:'POST'})).s,204);assert.equal(await zajete(),'1');teraz+=121000;assert.equal(await zajete(),'0')
})

test('pliki programu telefon pobiera raz na wydanie, a danych osoby nikt nie zapamiętuje',async t=>{
  const s=await start(t,miejsce(t)),a=await pytaj(s.port,'/panel.mjs',{'accept-encoding':'gzip'}),b=await pytaj(s.port,'/panel.mjs',{'if-none-match':a.n.etag})
  assert.deepEqual([a.s,a.n['content-encoding'],b.s,b.b.length],[200,'gzip',304,0]);assert.match(a.n['cache-control'],/no-cache/);assert.ok(a.b.length<readFileSync(new URL('./panel.mjs',import.meta.url)).length/2)
  assert.deepEqual((await pytaj(s.port,'/panel.mjs')).b,readFileSync(new URL('./panel.mjs',import.meta.url)))
  for(const u of ['/','/one-sw.js','/wydanie','/konto-one/auth/v1/konta'])assert.equal((await pytaj(s.port,u)).n['cache-control'],'no-store',u)
})

test('zapamiętany telefon przeżywa aktualizację, a wylogowany już nie wraca',async t=>{
  const d=miejsce(t);let teraz=Date.now(),s=await start(t,d,{zegar:()=>teraz});const k=(...a)=>pytaj(s.port,'/konto-one/auth/v1'+a[0],{metoda:'POST',tresc:a[1],...(a[2]?{authorization:'Bearer '+a[2]}:{})}),znowu=async()=>{await s.stop();s=await start(t,d,{zegar:()=>teraz})}
  const o=(await k('/konta',{nazwa:'Filip',haslo:HASLO})).j,wejdz=async zapamietaj=>(await k('/token?grant_type=password',{email:o.login,password:HASLO,zapamietaj})).j,odswiez=z=>k('/token?grant_type=refresh_token',{refresh_token:z.refresh_token})
  const tel=await wejdz(true),karta=await wejdz(false),inny=await wejdz(true)
  const plik=join(d,'sesje.json'),tresc=readFileSync(plik,'utf8');for(const z of [tel,karta,inny])for(const x of [z.refresh_token,z.access_token])assert.ok(!tresc.includes(x),'żeton leży na dysku')
  assert.ok(!existsSync(join(d,'dane','sesje.json')),'sesje nie wchodzą do kopii danych')
  await znowu();const t2=(await odswiez(tel)).j;assert.ok(t2.access_token);assert.equal((await k('/logout',undefined,(await odswiez(inny)).j.access_token)).s,204)
  // Wylogowanie bez zakresu kończy wszystkie urządzenia tej osoby i zostaje prawdą po restarcie.
  await znowu();assert.equal((await odswiez(t2)).s,400)
  const a=await wejdz(true),b=await wejdz(false);teraz+=DZIEN;assert.equal((await odswiez(b)).s,400,'bez zapamiętania pół doby');const a2=(await odswiez(a)).j;assert.ok(a2.access_token);teraz+=29*DZIEN;const a3=(await odswiez(a2)).j;assert.ok(a3.access_token);teraz+=31*DZIEN;assert.equal((await odswiez(a3)).s,400,'trzydzieści dni bez użycia')
})

test('zgubiona odpowiedź w słabym zasięgu nie wylogowuje, a ukradziony stary żeton zamyka sesję',async t=>{
  const d=miejsce(t);let teraz=Date.now();const w=wydawcaPrywatny(join(d,'k.json'),{zegar:()=>teraz,plikSesji:join(d,'s.json')}),adres=await w.start();t.po(()=>w.zamknij())
  const k=async(a,q)=>{const r=await fetch(adres+a,{method:'POST',headers:{apikey:w.kluczPubliczny},body:JSON.stringify(q)});return {s:r.status,j:await r.json()}},odswiez=z=>k('/token?grant_type=refresh_token',{refresh_token:z.refresh_token})
  const o=(await k('/konta',{nazwa:'Filip',haslo:HASLO})).j,z=(await k('/token?grant_type=password',{email:o.login,password:HASLO,zapamietaj:true})).j
  const zgubiona=(await odswiez(z)).j;teraz+=600000;const nowa=await odswiez(z);assert.equal(nowa.s,200,'telefon ponawia starym żetonem')
  assert.equal((await odswiez(zgubiona)).s,400,'odpowiedź, która nie doszła, traci ważność')
  const dalej=(await odswiez(nowa.j)).j;const jeszcze=(await odswiez(dalej)).j;teraz+=600000;assert.equal((await odswiez(nowa.j)).s,400,'stary żeton po użyciu następnego to kradzież');assert.equal((await odswiez(jeszcze)).s,400,'i zamyka całą sesję')
})

test('bieg z telefonu wchodzi przez prywatny adres: kod raz, zgoda, jeden wpis mimo powtórki, bez obcych stron',async t=>{
  const s=await start(t,miejsce(t)),o=osoba({adres:s.adres,adresLogowania:s.adresLogowania,zegar:Date.now},s.wydawca);await o.zaloz('Filip',HASLO)
  const stan=await o.ok('telefonBiegu',{typ:'stan'});assert.equal(stan.laczenie,true);const kod=(await o.ok('telefonBiegu',{typ:'kod',ujawnienie:stan.ujawnienie.wersja})).kod
  const bez=x=>Object.fromEntries(Object.entries(x).filter(([,v])=>v!==undefined))
  const wyslij=(tresc,n={})=>new Promise((ok,nie)=>{const b=JSON.stringify(tresc),q=http.request({host:'127.0.0.1',port:s.port,path:'/v1/bieg-z-telefonu',method:'POST',headers:bez({host:HOST,'tailscale-user-login':'filip@test','content-type':'application/json','content-length':Buffer.byteLength(b),...n})},r=>{let w='';r.on('data',x=>w+=x).on('end',()=>ok({s:r.statusCode,j:w?JSON.parse(w):null}))});q.on('error',nie);q.end(b)})
  const polacz={v:1,typ:'polacz',kod,nazwa:'Samsung M12'};assert.equal((await wyslij(polacz,{origin:'https://zly.example.test'})).s,403);assert.equal((await wyslij(polacz,{'tailscale-user-login':'obcy@test'})).s,403)
  const k=await wyslij(polacz);assert.equal(k.s,200,JSON.stringify(k.j));assert.equal((await wyslij(polacz)).s,401,'kod działa raz')
  const trening={sesja:'5b1f0c52-7c2e-4a70-9a55-0a4c1d3f7e10',utc:Date.now()-7200000,strefa:'Europe/Warsaw',rodzaj:'Bieg',metry:5200,szacowaneM:0,czas:1800,aktywny:1800,ruch:1790,przerw:0,przerwyS:0,jakosc:'pełna',aplikacja:'0.6-lab'},w={v:1,typ:'wyslij',konto:k.j.konto,trening},a={authorization:'Bearer '+k.j.klucz}
  assert.equal((await wyslij(w)).s,401,'bez klucza telefonu');const r1=await wyslij(w,a),r2=await wyslij(w,a);assert.deepEqual([r1.j.stan,r2.j.stan,r2.j.powtorzenie],['zapisany','zapisany',true])
  const l=(await o.ok('treningi')).wpisy;assert.deepEqual(l.map(x=>x.metry),[5200]);assert.equal((await pytaj(s.port,'/wersja-live')).n['x-one-busy'],'0')
  assert.equal((await wyslij({...w,trening:{...trening,slad:[]}},a)).s,400,'trasa siecią nie przechodzi')
})

test('na komputerze w domu nic się nie zmienia: bez pamięci sesji, bez Wiesława i bez adresu aktualizacji',async t=>{
  const w=await domowy(t,{});for(const a of ['/na-serwerze.mjs','/wieslaw-sport.mjs','/czeslaw/tempo.mjs'])assert.notEqual((await fetch(w.adres+a)).status,200,a)
  assert.doesNotMatch(await (await fetch(w.adres+'/')).text(),/one-serwer/)
})
test('Wiesław tekstowy niczego nie zapisuje, nie wysyła pytań i nie ma dostępu do modelu',()=>{
  const k=readFileSync(new URL('./prywatne/wieslaw-sport.mjs',import.meta.url),'utf8')
  assert.doesNotMatch(k,/innerHTML|fetch\(|XMLHttp|WebSocket|indexedDB|sessionStorage|getUserMedia|SpeechRecognition|speechSynthesis/)
  assert.deepEqual([...new Set([...k.matchAll(/api\('(\w+)'/g)].map(m=>m[1]))].sort(),['kontekst','raportOkresu','treningi','tydzienPlanu'],'tylko cztery odczyty')
})
