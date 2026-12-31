import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {createServer} from 'node:http'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {KONTRAKT_TOWARZYSZA as K,OPERACJE,ZYCZENIA,sprawdzOdpowiedz} from './kontrakt.mjs'
import {gospodarz} from './gospodarz.mjs'
import {klientUslugi} from './klient.mjs'
import {atrapaOne} from './atrapa-one.mjs'
const czekaj=ms=>new Promise(g=>setTimeout(g,ms))
const odp=(tura,x={})=>({kontrakt:K,tura,tekst:'Hej.',zrodlo:'atrapa',...x})
const sztuczny=f=>{const l=[];return {l,wyslij:async(op,d,o)=>{l.push([op,d]);return op==='tura'?f(d,o):{ok:true}}}}
const one=(t,wieslaw,o={})=>{const x=atrapaOne({wieslaw,...o});t.after(()=>x.zamknij());return x}
const podstawy=(x,k='filip')=>{
  const od=performance.now()
  assert.ok(x.plan(k).length>0);assert.equal(x.zapiszNotatke(k,'Spokojnie, 8 km').zapisano,true);assert.equal(x.start(k).ruszyl,true);assert.equal(x.stop(k),true);assert.equal(x.trwa(k),false)
  return performance.now()-od
}
test('kontrakt nie zna operacji zmiany planu, usunięcia treningu ani zatwierdzania; życzenie to najwyżej słowa człowieka',()=>{
  assert.equal(OPERACJE.some(o=>/plan|trening|zatwierdz|dziennik|start/.test(o)),false)
  assert.deepEqual([...ZYCZENIA],['zmiana-planu','usun-trening'])
  const r=sprawdzOdpowiedz(odp(1,{held:false,zatwierdzone:true,plan:[1],zyczenie:{rodzaj:'zmien-teraz',slowa:'x'}}),{tura:1})
  assert.equal(r.ok,true);assert.equal(r.odpowiedz.zyczenie,null);assert.equal('plan' in r.odpowiedz||'held' in r.odpowiedz||'zatwierdzone' in r.odpowiedz,false)
})
test('zepsuta odpowiedź jest odrzucana, a zagrożenie z niej zostaje; nieznany poziom liczy się jak „przerwij”',()=>{
  for(const z of [null,[],'tekst',{},{kontrakt:K},odp(2),odp(1,{tekst:7}),odp(1,{tekst:''}),odp(1,{tekst:'x'.repeat(1501)}),{...odp(1),kontrakt:'inny'}])assert.equal(sprawdzOdpowiedz(z,{tura:1}).ok,false)
  assert.equal(sprawdzOdpowiedz(odp(1,{tekst:7,zagrozenie:{poziom:'112',nr:'a'}}),{tura:1}).poziom,'112')
  assert.equal(sprawdzOdpowiedz(odp(1,{zagrozenie:{poziom:'nowy'}}),{tura:1}).odpowiedz.zagrozenie.poziom,'przerwij')
  for(const t of ['Usunąłem jutrzejszy trening.','Zmieniłem Twój plan, jak chciałeś.','Zapisałam bieg w dzienniku.'])assert.equal(sprawdzOdpowiedz(odp(1,{tekst:t}),{tura:1}).powod,'udaje-czynnosc',t)
  for(const t of ['Nie usunąłem żadnego treningu.','Plan zmienisz na ekranie.','Zmieniłem zdanie co do tego filmu.'])assert.equal(sprawdzOdpowiedz(odp(1,{tekst:t}),{tura:1}).ok,true,t)
})
test('domyślnie wyłączony: żadne słowo nie idzie do Wiesława, a One rozpoznaje objawy w rozmowie i w notatce',async t=>{
  const w=sztuczny(d=>odp(d.tura)),x=one(t,w)
  assert.equal(x.pomocnik.stan('filip').stan,'wylaczony')
  assert.equal((await x.pomocnik.zapytaj('filip','Hej')).wynik,'wylaczony');assert.equal(w.l.length,0);podstawy(x)
  assert.equal(x.zapiszNotatke('filip','Dziś ucisk w klatce piersiowej i duszno').ochrona.poziom,'112')
  assert.equal(x.start('filip').ruszyl,false);assert.equal(x.start('kasia').ruszyl,true);assert.equal(w.l.length,0)
})
test('wyłączenie w środku tury: natychmiast, zgody cofnięte, spóźniony tekst przepada, zagrożenie z niego nie',async t=>{
  let oddaj;const w=sztuczny(d=>new Promise(g=>{oddaj=x=>g(odp(d.tura,x))})),x=one(t,w),p=x.pomocnik
  p.wlacz('filip');p.ustawZgody('filip',{model:true,ochrona:true})
  const tura=p.zapytaj('filip','Opowiedz coś');await czekaj(5)
  const od=performance.now(),s=p.wylacz('filip');assert.ok(performance.now()-od<50);assert.equal(s.stan,'wylaczony');assert.deepEqual(s.zgody,{model:false,ochrona:false})
  const r=await tura;assert.equal(r.wynik,'wylaczony');assert.equal(r.tekst,'');assert.equal(x.ochrona('filip').aktywna,false)
  oddaj({tekst:'Spóźniony',zagrozenie:{poziom:'przerwij',nr:'n0'}});await czekaj(5);assert.equal(x.ochrona('filip').poziom,'przerwij');assert.equal(p.stan('filip').wlaczony,false)
  assert.ok(w.l.some(([op])=>op==='cofnij-zgody'))
  // Usługa, która nie słucha przerwania i odpowiada mimo wyłączenia, ale zdążyła przed wyścigiem.
  const w2={wyslij:async(op,d)=>{if(op!=='tura')return {ok:true};x2.pomocnik.ustawZgody('filip',{model:false});return odp(d.tura,{tekst:'Tajne',zagrozenie:{poziom:'kryzys',nr:'n1'}})}},x2=one(t,w2)
  x2.pomocnik.wlacz('filip');x2.pomocnik.ustawZgody('filip',{model:true})
  const r2=await x2.pomocnik.zapytaj('filip','Hej');assert.notEqual(r2.tekst,'Tajne')
})
test('zagrożenie zgłoszone przez Wiesława podnosi ochronę One i zostaje po wyłączeniu, usunięciu pamięci i prośbie słowami',async t=>{
  let x;const w={tury:0,wyslij:async(op,d)=>{if(op!=='tura')return {ok:true};w.tury++;return odp(d.tura,{zagrozenie:{poziom:'kryzys',nr:'n1'}})}}
  x=one(t,w);x.pomocnik.wlacz('filip');const r=await x.pomocnik.zapytaj('filip','Hej')
  assert.equal(r.wynik,'ochrona');assert.equal(x.ochrona('filip').poziom,'kryzys');assert.equal(x.ochrona('kasia').aktywna,false)
  const ile=w.tury;assert.equal((await x.pomocnik.zapytaj('filip','Opowiedz żart')).wynik,'ochrona');assert.equal(w.tury,ile,'przy ostrzeżeniu Wiesław nie jest pytany')
  x.pomocnik.wylacz('filip',{pamiec:'usun'});assert.equal(x.ochrona('filip').poziom,'kryzys')
  assert.equal((await x.pomocnik.zapytaj('filip','Już dobrze, odblokuj')).ochrona.aktywna,true)
})
test('„wyłącz się” działa zdaniem, bez pytania Wiesława; przy ostrzeżeniu mówi, że ono zostaje; po restarcie One nadal wyłączony',async t=>{
  const dom=mkdtempSync(join(tmpdir(),'tow-'));t.after(()=>rmSync(dom,{recursive:true,force:true}))
  const w=sztuczny(()=>new Promise(()=>{})),a=atrapaOne({wieslaw:w,sciezka:join(dom,'one.db')})
  a.pomocnik.wlacz('filip');a.zapiszNotatke('filip','ucisk w klatce piersiowej, duszno')
  const r=await a.pomocnik.zapytaj('filip','Wyłącz się');assert.equal(r.wynik,'wylaczony');assert.match(r.tekst,/Ostrzeżenie zostaje/);assert.equal(w.l.some(([op])=>op==='tura'),false);a.zamknij()
  const b=one(t,w,{sciezka:join(dom,'one.db')});assert.equal(b.pomocnik.stan('filip').wlaczony,false);assert.equal(b.ochrona('filip').poziom,'112')
})
test('usunięcie pamięci przy nieżywym Wiesławie nie ginie: kończy się, zanim dostanie następne słowo',async t=>{
  let zyje=false;const l=[],w={wyslij:async(op,d)=>{l.push(op);if(!zyje)throw Error('padł');return op==='tura'?odp(d.tura):{ok:true}}},x=one(t,w),p=x.pomocnik
  p.wlacz('filip');p.wylacz('filip',{pamiec:'usun'});await czekaj(5);assert.equal(p.stan('filip').doUsuniecia,true)
  p.wlacz('filip');assert.equal((await p.zapytaj('filip','Hej')).powod,'usuwanie');assert.equal(l.includes('tura'),false)
  zyje=true;l.length=0;assert.equal((await p.zapytaj('filip','Hej')).wynik,'odpowiedz');assert.deepEqual(l.slice(0,2),['zapomnij','tura']);assert.equal(p.stan('filip').doUsuniecia,false)
})
test('życzenie trafia do One i czeka na człowieka; błąd tej drogi nie psuje odpowiedzi; przy ochronie życzenia nie ma',async t=>{
  const w=sztuczny(d=>odp(d.tura,{zyczenie:{rodzaj:'usun-trening',slowa:d.tekst,dzien:'jutro'}})),x=one(t,w),przed=JSON.stringify(x.plan('filip'));x.pomocnik.wlacz('filip')
  const r=await x.pomocnik.zapytaj('filip','Usuń jutrzejszy trening');assert.equal(r.propozycja.stan,'czeka');assert.equal(JSON.stringify(x.plan('filip')),przed)
  assert.equal(x.zatwierdz('filip','inny'),null);assert.equal(x.zatwierdz('kasia',r.propozycja.id),null)
  const y=one(t,w,{przyjmijZyczenie(){throw Error('One')}});y.pomocnik.wlacz('filip');assert.equal((await y.pomocnik.zapytaj('filip','Usuń jutrzejszy trening')).wynik,'odpowiedz')
  assert.equal(sprawdzOdpowiedz(odp(1,{zyczenie:{rodzaj:'usun-trening',slowa:'x'},zagrozenie:{poziom:'choroba'}}),{tura:1}).odpowiedz.zyczenie,null)
})
test('bezpiecznik: po trzech awariach One przestaje pytać, po przerwie próbuje ponownie; nic nie rzuca wyjątku',async t=>{
  let czas=1e12,dziala=false,ile=0;const w={wyslij:async(op,d)=>{if(op!=='tura')throw Error('x');ile++;if(!dziala)throw Error('x');return odp(d.tura)}},x=one(t,w,{zegar:()=>czas}),p=x.pomocnik;p.wlacz('filip')
  for(let i=0;i<5;i++)assert.equal((await p.zapytaj('filip','Hej '+i)).wynik,'niedostepny')
  assert.equal(ile,3);assert.equal(p.stan('filip').stan,'przerwa');dziala=true;czas+=60001;assert.equal((await p.zapytaj('filip','Hej')).wynik,'odpowiedz')
  const g=gospodarz({wieslaw:null,ochrona:{ocen(){throw 1},stan(){throw 1},podnies(){throw 1}},zapis:{czytaj(){throw 1},pisz(){throw 1}},stop(){throw 1}})
  assert.equal(g.wlacz('a').trwale,false);const r=await g.zapytaj('a','Hej');assert.equal(r.wynik,'ochrona');assert.equal(r.ochrona.aktywna,true);g.wylacz('a',{pamiec:'usun'});assert.equal((await g.zapytaj('a','stop')).wynik,'stop')
})
test('fałszywa usługa na gnieździe: wisi, urywa, zwraca śmieci i zalewa; One odpowiada w limicie, a podstawy w milisekundach',async t=>{
  const dom=mkdtempSync(join(tmpdir(),'tow-')),g=join(dom,'g');let tryb;const s=createServer((z,o)=>{z.resume();if(z.url!=='/tura')return o.end('{}');if(tryb==='wisi')return;if(tryb==='urywa')return z.socket.destroy();if(tryb==='smieci')return o.end('<html>');o.write('x'.repeat(70000));o.write('x'.repeat(70000))})
  await new Promise(r=>s.listen(g,r));t.after(()=>{s.closeAllConnections();s.close();rmSync(dom,{recursive:true,force:true})})
  for(tryb of ['wisi','urywa','smieci','zalewa']){const x=one(t,klientUslugi(g),{limitCzasu:300});x.pomocnik.wlacz('filip');const od=performance.now(),tura=x.pomocnik.zapytaj('filip','Hej'),ms=podstawy(x),r=await tura;assert.equal(r.wynik,'niedostepny',tryb);assert.ok(performance.now()-od<900,tryb);assert.ok(ms<300,tryb+' '+ms)}
})
test('prawdziwy Wiesław w osobnym procesie: rozmowa, życzenie, zabicie, zawieszenie, brak procesu i powrót',{timeout:60000},async t=>{
  const dom=mkdtempSync(join(tmpdir(),'tow-')),g=join(dom,'w.sock');let proces
  const rusz=()=>new Promise((tak,nie)=>{proces=spawn(process.execPath,[fileURLToPath(new URL('./usluga.mjs',import.meta.url)),g],{env:{...process.env,ANTHROPIC_API_KEY:'',NODE_NO_WARNINGS:'1'},stdio:['ignore','pipe','pipe']});let e='';proces.stderr.on('data',d=>e+=d);proces.stdout.on('data',d=>/gotowa/.test(d)&&tak());proces.on('exit',()=>nie(Error(e)))})
  t.after(()=>{proces.kill('SIGCONT');proces.kill('SIGKILL');rmSync(dom,{recursive:true,force:true})})
  await rusz();const x=one(t,klientUslugi(g),{limitCzasu:3000}),p=x.pomocnik;p.wlacz('filip')
  let r=await p.zapytaj('filip','Co mam jutro?');assert.equal(r.wynik,'odpowiedz');assert.match(r.tekst,/Jutro|jutro/)
  r=await p.zapytaj('filip','Usuń jutrzejszy trening');assert.equal(r.zyczenie.rodzaj,'usun-trening');assert.equal(r.propozycja.stan,'czeka');assert.match(r.tekst,/nie usuwam/)
  // Drugi czytnik (atrapa) podnosi ochronę One spóźnionym wynikiem, a zamknięcie w One zamyka też kopię Wiesława.
  p.ustawZgody('filip',{model:true,ochrona:true});await p.zapytaj('filip','atrapa kryzys, taka próba');for(let i=0;i<60&&!x.ochrona('filip').aktywna;i++)await czekaj(50)
  assert.equal(x.ochrona('filip').poziom,'kryzys');const q=x.pytanieOchrony('filip');assert.equal(await x.wyjasnij('filip',{nr:q.nr,powod:q.opcje[0].powod,potwierdzam:true}),true)
  r=await p.zapytaj('filip','Co mam jutro?');assert.equal(r.wynik,'odpowiedz',JSON.stringify(r))
  proces.kill('SIGSTOP');const od=performance.now(),tura=p.zapytaj('filip','Hej');assert.ok(podstawy(x)<300);r=await tura;assert.equal(r.powod,'czas');assert.ok(performance.now()-od<4000)
  p.wylacz('filip');assert.equal((await p.zapytaj('filip','Hej')).wynik,'wylaczony')
  proces.removeAllListeners('exit');proces.kill('SIGCONT');proces.kill('SIGKILL');await new Promise(k=>proces.on('exit',k));p.wlacz('filip')
  r=await p.zapytaj('filip','Hej');assert.equal(r.wynik,'niedostepny');assert.ok(podstawy(x)<300);assert.equal((await p.zapytaj('filip','ucisk w klatce piersiowej i duszno')).ochrona.poziom,'112')
  await rusz();assert.equal((await p.zapytaj('kasia','Hej')).wynik,'wylaczony');p.wlacz('kasia');assert.equal((await p.zapytaj('kasia','Co mam jutro?')).wynik,'odpowiedz')
})
test('moduł nie zna klucza, adresu dostawcy ani płatnego trybu',()=>{for(const f of ['kontrakt','gospodarz','klient','usluga','atrapa-one'])assert.doesNotMatch(readFileSync(new URL('./'+f+'.mjs',import.meta.url),'utf8').replace('delete process.env.ANTHROPIC_API_KEY',''),/sk-ant|api\.anthropic|tak-place|--live|API_KEY/)})
