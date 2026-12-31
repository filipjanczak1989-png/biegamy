process.env.TZ='Europe/Warsaw'
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {swiat,utc,znajomosc} from './convergence/swiat-fit.mjs'
import {faktyOdznak,WSTRZYMANE} from './heritage/fakty-odznak.mjs'
import {zatwierdzenie} from './convergence/fit-probny.mjs'
// Dostawa EARNED IS EARNED na prawdziwym serwerze One: Genesis, klub i Heritage przez HTTP. Wszystkie konta i treści zmyślone.
const PIEC=['pierwszy_start','stary_druh','pliszka','coach_whisperer','spam_friend'],klucz=n=>n.toString(16).padStart(32,'0')
const baza=(p,f)=>{const db=new DatabaseSync(p,{timeout:5000});try{return f(db)}finally{db.close()}}
const wazne=w=>w.historia.filter(b=>b.stan==='ważna').map(b=>b.id)
const swiatO=t=>swiat(t,{teraz:utc('2026-12-23T17:00:00Z'),srodowisko:{beta:'Zamknięta Beta'}})
async function biegi(x,s,lista){let {wersja}=await x.dziennik(s);for(const [start,metry=5000,czas=1800] of lista){await x.s.ok('zapiszReczny',{utc:utc(start),metry,czas,wersja,potwierdzam:true},s);wersja=(await x.dziennik(s)).wersja}}

test('pięć odznak włączonych i cztery wstrzymane: próg i tuż pod progiem, przez HTTP; w fakcie są tylko liczby',async t=>{
  const x=await swiatO(t),{ok}=x.s,ania=await x.wejdz('ania'),ela=await x.wejdz('ela')
  await biegi(x,ania,Array.from({length:12},(_,i)=>['2026-12-'+String(i+8).padStart(2,'0')+'T10:00:00Z']))
  await biegi(x,ela,[['2026-12-20T10:00:00Z']])
  let w=wazne(await x.sport(ania));assert.deepEqual(w.filter(id=>PIEC.includes(id)),[])
  await znajomosc(x,ania,ela)
  assert.ok(!wazne(await x.sport(ania)).includes('pliszka'),'zaproszenie wysłała Ania');assert.ok(wazne(await x.sport(ela)).includes('pliszka'))
  // Odznaki z odczuć stoją do odbioru prywatności: nawet spełniony warunek ich nie daje.
  const wpisy=[...(await ok('treningi',{},ania)).wpisy,...(await ok('treningi',{od:10},ania)).wpisy]
  for(const [i,w] of wpisy.entries())await ok('ocenaTreningu',{dostawca:w.dostawca,id:w.id,feel:i?'good':'bad',comment:'Zmyślony wpis pod treningiem',wersja:0,dlaTrenera:false},ania)
  assert.deepEqual(wazne(await x.sport(ania)).filter(id=>WSTRZYMANE.includes(id)),[])
  const start={id:klucz(1),wersja:0,nazwa:'Bieg Wiosny',dzien:'2027-03-21',metry:10000,cel:null}
  await ok('zapiszStart',start,ania);assert.ok(!wazne(await x.sport(ania)).includes('pierwszy_start'),'sam plan to nie zapis')
  baza(x.s.pliki.klub,db=>db.prepare("UPDATE starty_zawodnika SET stan='zapisany'").run());assert.ok(wazne(await x.sport(ania)).includes('pierwszy_start'))
  // Reguła liczy całą rozmowę z trenerem, w obie strony.
  for(let i=0;i<25;i++)await ok('wiadomosc',{klucz:klucz(100+i),tekst:'Pytanie '+i},ania)
  const piotr=await x.wejdz('piotr','trener');for(let i=0;i<24;i++)await ok('wiadomosc',{cel:'ania',klucz:klucz(200+i),tekst:'Odpowiedź '+i},piotr)
  assert.ok(!wazne(await x.sport(ania)).includes('coach_whisperer'));await ok('wiadomosc',{klucz:klucz(300),tekst:'Pięćdziesiąta'},ania);assert.ok(wazne(await x.sport(ania)).includes('coach_whisperer'))
  for(let i=0;i<99;i++)await ok('napisz',{do:'ela',klucz:klucz(400+i),tekst:'Cześć '+i},ania)
  assert.ok(!wazne(await x.sport(ania)).includes('spam_friend'));await ok('napisz',{do:'ela',klucz:klucz(499),tekst:'Setna'},ania)
  const s=await x.sport(ania);assert.ok(wazne(s).includes('spam_friend'));assert.doesNotMatch(JSON.stringify(s),/Zmyślony wpis|Setna|Odpowiedź|"feel"/)
  assert.ok(!wazne(await x.sport(ela)).includes('spam_friend'),'liczą się wiadomości wysłane')
  assert.ok(!wazne(s).includes('stary_druh'));x.czas(utc('2027-12-24T17:00:00Z'));const potem=await x.sport(await x.wejdz('ania'));assert.ok(wazne(potem).includes('stary_druh'))
  assert.deepEqual(PIEC.filter(id=>!wazne(potem).includes(id)),['pliszka'])
})
const zPlatforma=(x,h,o={odczucia:true})=>baza(x.s.pliki.klub,db=>faktyOdznak(db,o)({kontekst:()=>({org:'bm',konto:'ania',rola:'zawodnik'}),wykonaj:()=>({historia:h})},'s'))
test('po odbiorze prywatności: liczby z odczuć są poprawne, a ocena wycofanego biegu się nie liczy',async t=>{
  const x=await swiatO(t),{ok}=x.s,ania=await x.wejdz('ania')
  await biegi(x,ania,[['2026-12-21T10:00:00Z'],['2026-12-22T10:00:00Z']])
  const [a,b]=(await ok('treningi',{},ania)).wpisy;await ok('ocenaTreningu',{dostawca:a.dostawca,id:a.id,feel:'bad',comment:'',wersja:0,dlaTrenera:false},ania);await ok('ocenaTreningu',{dostawca:b.dostawca,id:b.id,feel:'great',comment:'Lekko',wersja:0,dlaTrenera:false},ania)
  const licz=async()=>{const {zle,dobre,komentarzeTreningu}=zPlatforma(x,(await x.dziennik(ania)).historia);return [zle,dobre,komentarzeTreningu]}
  assert.deepEqual(await licz(),[1,1,1]);assert.ok(!('zle' in zPlatforma(x,[],{})))
  await ok('koryguj',{wersja:(await x.dziennik(ania)).wersja,id:a.id,dostawca:a.dostawca,operacja:'wycofaj'},ania);assert.deepEqual(await licz(),[0,1,1])
})
test('bieg z planu FIT: ocena przy odcinkach liczy się raz, także po drugiej ocenie i po wycofaniu',async t=>{
  const x=await swiatO(t),{ok}=x.s,ania=await x.wejdz('ania'),w=await x.bieg('ania',ania,utc('2026-12-22T07:00:00Z'))
  await x.s.her(ania,zatwierdzenie(w,'k1'));await ok('ocenaBiegu',{plan:1,nr:13,wersja:0,feel:'bad',comment:'Zmyślony wpis',dlaTrenera:false},ania)
  const s=await x.sport(ania);assert.deepEqual(wazne(s).filter(id=>WSTRZYMANE.includes(id)),[]);assert.doesNotMatch(JSON.stringify(s),/Zmyślony wpis/)
  const {historia}=await x.dziennik(ania),licz=h=>zPlatforma(x,h)
  assert.equal(licz(historia).zle,1);assert.equal(licz(historia.map(a=>({...a,wersje:[{...a.wersje.at(-1),aktywny:false}]}))).zle,0)
  baza(x.s.pliki.klub,db=>db.prepare("INSERT INTO odczucia_treningu VALUES('bm','ania','fit',?,1,'bad','',NULL,1)").run(w.id));assert.equal(licz(historia).zle,1,'nowy trener, ten sam bieg')
})
test('historia z BiegaMy.run dolicza się bez podwajania, a brak tabel nie zatrzymuje oceny',()=>{
  const db=new DatabaseSync(':memory:'),p={kontekst:()=>({org:'bm',konto:'ania',rola:'zawodnik'}),wykonaj:()=>({historia:[]})},f=faktyOdznak(db,{odczucia:true})
  assert.deepEqual(f(p,'s'),{zle:0,dobre:0,komentarzeTreningu:0,wiadomosci:0,doJednejOsoby:0,signups:0})
  db.exec('CREATE TABLE dawne(org TEXT,konto TEXT,rodzaj TEXT,id TEXT,dzien TEXT,inny TEXT,stan TEXT,odcisk TEXT,dane TEXT)')
  const w=db.prepare('INSERT INTO dawne VALUES(?,?,?,?,?,?,?,?,?)');let n=0
  const d=(rodzaj,o={},ile=1)=>{for(let i=0;i<ile;i++)w.run(o.org??'bm',o.konto??'ania',rodzaj,'d'+n++,'2025-05-05',o.inny??null,o.stan??'jest','x',JSON.stringify(o.dane??{}))}
  d('wiadomosc',{},50);d('wiadomosc',{stan:'skasowany'},3);d('wiadomosc',{konto:'ela'},9);d('wiadomosc',{org:'inna'},9)
  d('rozmowa',{inny:'ela',dane:{od:'ja'}},60);d('rozmowa',{inny:'ola',dane:{od:'ja'}},40);d('rozmowa',{inny:'ela',dane:{od:'inny'}},70)
  d('komentarz',{dane:{od:'ja'}});d('komentarz',{dane:{od:'trener'}});d('zapis',{},2)
  assert.deepEqual(f(p,'s'),{zle:0,dobre:0,komentarzeTreningu:1,wiadomosci:50,doJednejOsoby:60,signups:2})
  db.exec('CREATE TABLE starty_zawodnika(org TEXT,konto TEXT,stan TEXT)');for(const stan of ['zapisany','ukończony','rezygnacja'])db.prepare("INSERT INTO starty_zawodnika VALUES('bm','ania',?)").run(stan)
  assert.equal(f(p,'s').signups,2,'zapis przeniesiony stoi w obu miejscach i liczy się raz')
  assert.throws(()=>f({...p,kontekst:()=>({org:'bm',konto:'piotr',rola:'trener'})},'s'),e=>e.kod===403)
})
