import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {cpSync,existsSync,mkdirSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import http from 'node:http'
import {join} from 'node:path'
import {deflateRawSync,crc32} from 'node:zlib'
import {centrum} from './prywatne/centrum.mjs'
import {miejsce} from './prywatne/swiat-domu.mjs'
import {rozpakuj} from './prywatne/zip.mjs'
import {porownaj,przyjmijPaczke,sprawdzWydanie} from './prywatne/wersje.mjs'

// Zastępczy serwer: zachowuje się jak prawdziwy albo psuje się na życzenie. Prawdziwe wydanie z paczki sprawdza prywatne/proba-centrum.py.
const STUB=zachowanie=>`import http from 'node:http';import {existsSync,writeFileSync,mkdirSync} from 'node:fs';import {join} from 'node:path'
const [dom,nr,port]=process.argv.slice(2),Z=${JSON.stringify(zachowanie)}
if(Z==='pada'){console.log(JSON.stringify({co:'nie-ruszylo',kod:'X',powod:'nie umiem'}));process.exit(1)}
if(Z==='zegar'){console.log(JSON.stringify({co:'nie-ruszylo',kod:409,powod:'Zegar cofnął się względem dziennika'}));process.exit(1)}
const s=http.createServer((q,r)=>r.end(nr));s.on('error',e=>{console.log(JSON.stringify({co:'nie-ruszylo',kod:e.code,powod:e.message}));process.exit(1)})
s.listen(Number(port),'127.0.0.1',()=>console.log(JSON.stringify({co:'gotowe',adres:'http://127.0.0.1:'+s.address().port})))
process.on('message',m=>{if(m.typ==='stop')process.exit(0);if(m.typ==='ruch')process.send({typ:'ruch',nr:m.nr,czas:Date.now()-(Z==='cisza'?2*3600000:0)})})
process.on('disconnect',()=>process.exit(0))
`
function wydanie(cel,nr,zachowanie='dobrze',zm={}){
  const d=join(cel,nr),pliki={'one/prywatne/start.mjs':STUB(zachowanie),'wersja.json':JSON.stringify({numer:nr,sha:createHash('sha1').update(nr+zachowanie).digest('hex'),stan:'kandydat',...zm})}
  const sumy={}
  for(const [n,t] of Object.entries(pliki)){mkdirSync(join(d,n,'..'),{recursive:true});writeFileSync(join(d,n),t);sumy[n]=createHash('sha256').update(t).digest('hex')}
  writeFileSync(join(d,'sumy.json'),JSON.stringify(sumy))
  return {d,pliki:{...pliki,'sumy.json':JSON.stringify(sumy)}}
}
function zip(pliki,{psuj=b=>b}={}){
  const czesci=[],spis=[];let od=0
  for(const [n,t] of Object.entries(pliki)){
    const nazwa=Buffer.from(n),b=Buffer.from(t),s=deflateRawSync(b),g=Buffer.alloc(30),c=Buffer.alloc(46)
    g.writeUInt32LE(0x04034b50);g.writeUInt16LE(8,8);g.writeUInt16LE(nazwa.length,26)
    c.writeUInt32LE(0x02014b50);c.writeUInt16LE(8,10);c.writeUInt32LE(crc32(b),16);c.writeUInt32LE(s.length,20);c.writeUInt32LE(b.length,24);c.writeUInt16LE(nazwa.length,28);c.writeUInt32LE(od,42)
    czesci.push(g,nazwa,s);spis.push(c,nazwa);od+=30+nazwa.length+s.length
  }
  const k=Buffer.concat(spis),e=Buffer.alloc(22),n=Object.keys(pliki).length
  e.writeUInt32LE(0x06054b50);e.writeUInt16LE(n,8);e.writeUInt16LE(n,10);e.writeUInt32LE(k.length,12);e.writeUInt32LE(od,16)
  return psuj(Buffer.concat([...czesci,k,e]))
}
const paczka=(t,nr,zachowanie,zm,o)=>{const {pliki}=wydanie(miejsce(t),nr,zachowanie,zm),p=join(miejsce(t),'p.zip');writeFileSync(p,zip(Object.fromEntries(Object.entries(pliki).map(([n,x])=>['BiegaMy dom/wersje/'+nr+'/'+n,x])),o));return p}
const wolnePorty=async n=>{const l=[];for(let i=0;i<n;i++)l.push(await new Promise(r=>{const s=http.createServer().listen(0,'127.0.0.1',()=>r(s))}));const p=l.map(s=>s.address().port);await Promise.all(l.map(s=>new Promise(r=>s.close(r))));return p}
async function pulpit(t,{zachowanie='dobrze',...o}={}){
  const program=miejsce(t),baza=join(miejsce(t),'Dane Żółwia i spacja'),okna=[],p=await wolnePorty(7)
  wydanie(join(program,'wersje'),'1.0.0',zachowanie)
  const opcje={program,baza,otworz:a=>okna.push(a),sam:false,cierpliwosc:1,pamiec:()=>4e9,porty:{centrum:[p[0]],prywatne:[p[1],p[2]],zapasowe:[p[3],p[4]],laboratorium:[p[5],p[6]]},...o},c=await centrum(opcje)
  t.po(()=>c.zamknij())
  const pytaj=async(co,q={},n={})=>{const r=await fetch(c.adres+'polecenie',{method:'POST',headers:{origin:c.adres.slice(0,-1),'x-centrum':c.zeton,...n},body:JSON.stringify({co,...q})}),j=await r.json().catch(()=>({}));return {s:r.status,...j}}
  const aktualizuj=async plik=>{const r=await fetch(c.adres+'aktualizacja',{method:'POST',headers:{origin:c.adres.slice(0,-1),'x-centrum':c.zeton},body:readFileSync(plik)});return {s:r.status,...await r.json()}}
  return {c,okna,pytaj,aktualizuj,opcje,program,baza,porty:opcje.porty,wersja:async()=>fetch('http://127.0.0.1:'+p[1]).then(r=>r.text(),()=>null)}
}

test('start: wielokrotne kliknięcie to jeden serwer, a drugie Centrum tylko otwiera istniejące okno',async t=>{
  const x=await pulpit(t)
  const w=await Promise.all([1,2,3,4].map(()=>x.pytaj('uruchom')))
  assert.deepEqual(w.map(r=>r.s),[200,200,200,200]);const pid=x.c.one.pid();assert.ok(pid)
  assert.equal((await x.pytaj('uruchom')).s,200);assert.equal(x.c.one.pid(),pid)
  const ile=x.okna.length,drugie=await centrum(x.opcje)
  assert.equal(drugie.juz,x.c.adres);assert.equal(x.okna.length,ile+1)
  assert.equal(await x.wersja(),'1.0.0')
  assert.equal((await x.pytaj('zatrzymaj')).s,200);assert.equal(await x.wersja(),null);assert.equal((await x.pytaj('stan')).wynik.prywatne.stan,'stoi')
})
test('start: zajęte miejsce, zły zegar, mało pamięci, brak dysku i zepsuty program mówią po polsku, co zrobić',async t=>{
  const x=await pulpit(t),obcy=http.createServer().listen(x.porty.prywatne[0],'127.0.0.1');await new Promise(r=>obcy.once('listening',r));t.po(()=>new Promise(r=>obcy.close(r)))
  const r=await x.pytaj('uruchom');assert.deepEqual([r.s,r.powod],[409,'port']);assert.match(r.blad,/zajmuje inny program/)
  assert.equal((await x.pytaj('zapasowyNumer',{tak:true})).s,200);assert.equal((await x.pytaj('uruchom')).s,200)
  let ram=90*1048576;const m=await pulpit(t,{pamiec:()=>ram}),z=await m.pytaj('uruchom')
  assert.deepEqual([z.powod,z.mimo],['pamiec',true]);assert.match(z.blad,/90 MB wolnej pamięci/)
  assert.equal((await m.pytaj('uruchom',{mimo:true})).s,200,'decyzja należy do człowieka')
  let miejsca=60*1048576;const n=await pulpit(t,{dysk:()=>miejsca}),pelny=await n.pytaj('uruchom')
  assert.equal(pelny.powod,'miejsce');assert.match(pelny.blad,/60 MB wolnego miejsca/);assert.equal((await n.aktualizuj(paczka(t,'2.0.0'))).powod,'miejsce')
  miejsca=9e9;assert.equal((await n.pytaj('uruchom')).s,200)
  const c=await pulpit(t,{zachowanie:'zegar'}),q=await c.pytaj('uruchom');assert.equal(q.powod,'zegar');assert.match(q.blad,/Ustaw poprawną datę/)
  const zly=await pulpit(t,{zachowanie:'pada'}),k=await zly.pytaj('uruchom')
  assert.equal(k.powod,'inny');assert.doesNotMatch(k.blad,/nie umiem|Error|stack|\//);assert.equal((await zly.pytaj('stan')).wynik.prywatne.stan,'blad')
  // Zegar komputera cofnięty o lata.
  let teraz=Date.now();const d=await pulpit(t,{zegar:()=>teraz});await d.pytaj('uruchom');await d.pytaj('zatrzymaj');teraz-=400*86400000;assert.equal((await d.pytaj('uruchom')).powod,'zegar')
})
test('oszczędny start: ikona otwiera od razu BiegaMy, drugie kliknięcie Centrum, a przy kłopocie Centrum otwiera się samo',async t=>{
  const x=await pulpit(t);assert.equal((await x.pytaj('stan')).wynik.oszczednie,false);await x.pytaj('oszczednie',{tak:true});assert.equal((await x.pytaj('uruchom',{tuOtworze:true})).wynik.adres,'http://127.0.0.1:'+x.porty.prywatne[0]);assert.equal(x.okna.length,1,'strona Centrum sama przechodzi do BiegaMy')
  await x.c.zamknij()
  // Bez kont pierwszy start zawsze zaczyna się od Centrum.
  const bez=[],a=await centrum({...x.opcje,otworz:u=>bez.push(u)});assert.deepEqual(bez,[a.adres]);await a.zamknij()
  mkdirSync(join(x.baza,'prywatnie','dane'),{recursive:true});writeFileSync(join(x.baza,'prywatnie','dane','konta.json'),JSON.stringify({v:1,konta:[{id:'a',nazwa:'A'}]}))
  const okna=[],b=await centrum({...x.opcje,otworz:u=>okna.push(u)});for(let i=0;i<100&&!okna.length;i++)await new Promise(r=>setTimeout(r,50))
  assert.deepEqual(okna,['http://127.0.0.1:'+x.porty.prywatne[0]]);const d=await centrum({...x.opcje,otworz:u=>okna.push(u)});assert.equal(d.juz,b.adres);assert.equal(okna[1],b.adres);await b.zamknij()
  const zajety=http.createServer().listen(x.porty.prywatne[0],'127.0.0.1');await new Promise(r=>zajety.once('listening',r));const c=[],e=await centrum({...x.opcje,otworz:u=>c.push(u)});for(let i=0;i<200&&!c.length;i++)await new Promise(r=>setTimeout(r,50));assert.deepEqual(c,[e.adres]);await e.zamknij();await new Promise(r=>zajety.close(r))
})
test('nagłe zatrzymanie serwera widać w Centrum, a ponowny start działa. Po zniknięciu Centrum serwer kończy się sam',async t=>{
  const x=await pulpit(t);await x.pytaj('uruchom')
  x.c.one.zabij();await new Promise(r=>setTimeout(r,300))
  const s=(await x.pytaj('stan')).wynik.prywatne;assert.equal(s.stan,'padlo');assert.match(s.powod.tekst,/Zapisane dane są całe/)
  assert.equal((await x.pytaj('uruchom')).s,200);assert.equal(await x.wersja(),'1.0.0')
})
test('poprzedni serwer jeszcze kończy pracę: start czeka na zwolnione miejsce, zamiast straszyć obcym programem',async t=>{
  const x=await pulpit(t,{cierpliwosc:6}),stary=http.createServer().listen(x.porty.prywatne[0],'127.0.0.1');await new Promise(r=>stary.once('listening',r));setTimeout(()=>stary.close(),1500)
  const r=await x.pytaj('uruchom');assert.equal(r.s,200,r.blad);assert.equal(await x.wersja(),'1.0.0')
})
test('Centrum słucha tylko własnego okna',async t=>{
  const x=await pulpit(t),surowo=(opcje,tresc='{"co":"stan"}')=>new Promise((ok,nie)=>{const u=new URL(x.c.adres),r=http.request({host:'127.0.0.1',port:u.port,path:'/polecenie',method:'POST',...opcje},o=>{o.resume();ok(o.statusCode)});r.on('error',nie);r.end(tresc)}),o=x.c.adres.slice(0,-1)
  assert.equal(await surowo({headers:{origin:o,'x-centrum':x.c.zeton}}),200)
  assert.equal(await surowo({headers:{origin:'https://zla.example.test','x-centrum':x.c.zeton}}),403)
  assert.equal(await surowo({headers:{origin:o}}),403)
  assert.equal(await surowo({headers:{host:'zla.example.test',origin:o,'x-centrum':x.c.zeton}}),421)
  const d=JSON.stringify((await x.pytaj('diagnostyka')).wynik);for(const n of ['Żółwia',x.program,x.c.zeton])assert.ok(!d.includes(n),n)
})
test('aktualizacja: dobra wchodzi, a zepsuta, niepełna, starsza, wycofana i niewstająca zostawiają działającą wersję',async t=>{
  const x=await pulpit(t);await x.pytaj('uruchom')
  const zle=[[paczka(t,'2.0.0','dobrze',{},{psuj:b=>b.subarray(0,b.length-40)}),'paczka'],[paczka(t,'2.0.0','dobrze',{},{psuj:b=>{b[120]^=255;return b}}),'paczka'],[paczka(t,'0.9.0'),'nie-nowsza'],[paczka(t,'2.0.0','dobrze',{stan:'wycofana'}),'paczka'],[paczka(t,'2.0.0','dobrze',{wezel:'99.0.0'}),'paczka'],[paczka(t,'2.0.1','pada'),'aktualizacja']]
  writeFileSync(join(x.baza,'tekst.zip'),'to nie zip');zle.push([join(x.baza,'tekst.zip'),'paczka'])
  for(const [p,powod] of zle){const r=await x.aktualizuj(p);assert.deepEqual([r.s,r.powod],[409,powod],r.blad+' · '+x.c.log.slice(-4).join(' | '));assert.equal(await x.wersja(),'1.0.0',powod)}
  assert.ok(!readdirSync(x.baza).some(n=>/^\.(paczka|proba)/.test(n)),'po nieudanych nie zostały pliki robocze')
  const r=await x.aktualizuj(paczka(t,'2.0.0'));assert.equal(r.s,200,r.blad);assert.equal(await x.wersja(),'2.0.0')
  const s=(await x.pytaj('stan')).wynik;assert.deepEqual([s.wersja,s.poprzednia],['2.0.0','1.0.0'])
  assert.equal((await x.pytaj('wroc',{numer:'1.0.0'})).s,200);assert.equal(await x.wersja(),'1.0.0')
  assert.equal((await x.pytaj('wroc',{numer:'2.0.1'})).powod,'wersja','wydanie, które nie wstaje, nie zostaje włączone');assert.equal(await x.wersja(),'1.0.0')
  // Wycofane wydanie nie uruchamia się samo, nawet gdy było ostatnio używane.
  await x.pytaj('zatrzymaj');const p=join(x.program,'wersje','1.0.0','wersja.json');writeFileSync(p,JSON.stringify({...JSON.parse(readFileSync(p)),stan:'wycofana'}))
  assert.notEqual((await x.pytaj('stan')).wynik.wersja,'1.0.0')
})
test('ZIP: wyjście poza katalog, zła suma i bomba zostają zatrzymane, zanim cokolwiek powstanie obok',t=>{
  const d=miejsce(t),p=join(d,'z.zip'),cel=join(d,'cel')
  for(const n of ['../obok.txt','a/../../obok.txt','/etc/obok','C:/obok','a\\..\\obok']){writeFileSync(p,zip({[n]:'x'}));assert.throws(()=>rozpakuj(p,cel),/niedozwoloną/,n)}
  writeFileSync(p,zip({'a.txt':'x'.repeat(5000)}));assert.throws(()=>rozpakuj(p,cel,{limit:100}),/za duża/)
  writeFileSync(p,zip({'a.txt':'zażółć','b/c.txt':''}));assert.deepEqual(rozpakuj(p,cel),['a.txt','b/c.txt']);assert.equal(readFileSync(join(cel,'a.txt'),'utf8'),'zażółć')
  assert.ok(!existsSync(join(d,'obok.txt')));assert.ok(porownaj('1.10.0','1.9.9')>0)
})
test('wydanie z dołożonym albo zmienionym plikiem nie przechodzi, a przerwane rozpakowanie nie myli następnego',t=>{
  const m=miejsce(t),{d}=wydanie(m,'1.2.3');assert.equal(sprawdzWydanie(d).numer,'1.2.3')
  const kopia=join(miejsce(t),'k');cpSync(d,kopia,{recursive:true});writeFileSync(join(kopia,'obcy.mjs'),'');assert.throws(()=>sprawdzWydanie(kopia),/niekompletna/);rmSync(join(kopia,'obcy.mjs'))
  writeFileSync(join(kopia,'one/prywatne/start.mjs'),'x');assert.throws(()=>sprawdzWydanie(kopia),/uszkodzona/)
  const cel=miejsce(t),p=paczka(t,'1.3.0');mkdirSync(join(cel,'1.3.0'));writeFileSync(join(cel,'1.3.0','smiec'),'x')
  assert.equal(przyjmijPaczke(p,cel,{czynna:'1.2.3'}).numer,'1.3.0');assert.equal(sprawdzWydanie(join(cel,'1.3.0')).numer,'1.3.0');assert.ok(readdirSync(cel).some(n=>n.includes('.uszkodzona-')),'dziwny katalog odłożony, nie skasowany')
})
