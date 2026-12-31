// SOLID FOUNDATION: stronicowanie zmieniającej się listy, osoba po numerze, a nie po miejscu, i zgoda cofnięta w trakcie odpowiedzi.
import test from 'node:test'
import assert from 'node:assert/strict'
import {stronaUkladu,dobryUklad,wezUklad,zapamietajUklad} from './uklad.mjs'
import {mostCzeslawa} from './czeslaw-most.mjs'
import {odpowiedzLokalna} from './czeslaw/lokalne.mjs'
import {doZapisu,zZapisu} from './miejsce-trenera.mjs'
import {swiat,utc} from './convergence/swiat-fit.mjs'
const osoby=n=>Array.from({length:n},(_,i)=>({id:'o'+i}))

test('przeglądanie listy, z której ktoś wypada i do której ktoś dochodzi: każdy pokazany dokładnie raz',()=>{
  let lista=osoby(30),w=stronaUkladu(lista,null,0,12)
  const widziane=w.osoby.map(a=>a.id)
  // Trener załatwił trzy sprawy z pierwszej strony, jedna osoba cofnęła zgodę, a dwie doszły.
  lista=[{id:'nowa1'},...lista.filter(a=>!['o0','o3','o5','o20'].includes(a.id)),{id:'nowa2'}]
  for(let nr=1;nr<w.stron;nr++){w=stronaUkladu(lista,w.uklad,nr,12);widziane.push(...w.osoby.map(a=>a.id))}
  assert.equal(new Set(widziane).size,widziane.length,'nikt dwa razy')
  assert.deepEqual(lista.map(a=>a.id).filter(id=>!widziane.includes(id)),[],'nikt pominięty')
  assert.ok(!widziane.includes('o20'))
  assert.deepEqual(stronaUkladu(lista,['obcy',...lista.map(a=>a.id)],0,3).osoby.map(a=>a.id),lista.slice(0,2).map(a=>a.id),'obcy numer nic nie pokazuje')
  assert.deepEqual([stronaUkladu([],null,4,12).strona,stronaUkladu(osoby(3),null,4,12).osoby.length],[0,3])
  for(const zle of [['a','a'],[1],'a',{},7,'x'.repeat(17),'../../../etc/pass'])assert.equal(dobryUklad(zle),false)
  // Kolejność leży na serwerze pod krótkim numerem, osobno dla każdego trenera i najwyżej kwadrans.
  const nr=zapamietajUklad('piotr',['a','b'],1000)
  assert.equal(dobryUklad(nr),true)
  assert.deepEqual([wezUklad('piotr',nr,2000),wezUklad('ewa',nr,2000),wezUklad('piotr',nr,1000+900000),wezUklad('piotr',null)],[['a','b'],null,null,null])
})

test('Zespół, kalendarz zespołu i pulpit przyjmują układ, a cudze numery niczego nie odsłaniają',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{ok}=x.s,s=await x.wejdz('piotr','trener')
  for(const [typ,q] of [['panelTrenera',{}],['kalendarzZespolu',{od:'2026-12-21',dni:7}],['pulpit',{tekst:'',strona:0,cel:null}]]){
    const r=await ok(typ,q,s)
    assert.match(r.uklad,/^[A-Za-z0-9_-]{16}$/,typ+': krótki numer, a nie lista osób')
    const kto={panelTrenera:'zespol/bm/piotr',kalendarzZespolu:'kalendarz/bm/piotr',pulpit:'pulpit/bm/piotr'}[typ]
    assert.deepEqual([...wezUklad(kto,r.uklad)].sort(),['ania','ela'],typ)
    const z=await ok(typ,{...q,uklad:zapamietajUklad(kto,['tola','ela'])},s)
    assert.deepEqual(z.osoby.map(a=>a.id),['ela','ania'],typ)
    assert.doesNotMatch(JSON.stringify(z.osoby),/tola/i)
    for(const zle of [['ela'],'ela',7])assert.equal(await x.st(typ,{...q,uklad:zle},s),400)
    assert.deepEqual((await ok(typ,{...q,uklad:'AAAAbbbbCCCC1234'},s)).osoby.map(a=>a.id).sort(),['ania','ela'],'nieznany numer: lista układa się od nowa')
  }
})

test('pulpit pokazuje wskazaną osobę po numerze, a gdy jej nie ma, mówi to zamiast podstawić inną',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{ok}=x.s
  let r=await ok('pulpit',{tekst:'',strona:7,cel:'ela'},await x.wejdz('piotr','trener'))
  assert.deepEqual([r.profil.id,r.brakWskazanej],['ela',undefined],'osoba rozstrzyga o stronie')
  x.g.cofnijZgody('ela',{org:'bm',odbiorca:'piotr',zakresy:['plan','treningi','odczucia']})
  const s=await x.wejdz('piotr','trener')
  assert.equal(await x.st('pulpit',{tekst:'',strona:0,cel:'ela'},s),403,'bez zgody nie ma ani planu, ani podstawionej osoby')
  assert.deepEqual((await ok('pulpit',{tekst:'',strona:0,cel:null},s)).osoby.map(a=>a.id),['ania'],'reszta zespołu działa dalej')
})

test('Wiesław liczy osoby po numerze: dwa treningi jednej osoby to jedna osoba, a dwie o tym samym imieniu to dwie',()=>{
  const p=planDzis=>({'poranny-przeglad':{osob:3,bezWgladu:0,planDzis,planWczoraj:[],starty:[],uwaga:[]}}),pytaj=l=>odpowiedzLokalna('trener','Kto dziś trenuje?',p(l)),tresc=o=>o?.tresc??o
  assert.match(tresc(pytaj([{id:'a',nazwa:'Ania',typ:'Interwały'},{id:'a',nazwa:'Ania',typ:'Siła'}])),/^Dziś trenuje 1 osoba/)
  assert.match(tresc(pytaj([{id:'a',nazwa:'Ania',typ:'Interwały'},{id:'b',nazwa:'Ania',typ:'Siła'}])),/^Dziś trenują 2 osoby/)
})

test('zgoda cofnięta, gdy Wiesław układa odpowiedź trenerowi: policzona odpowiedź nie wychodzi',async t=>{
  let otwarta=true
  const serwer=(await import('node:http')).createServer((q,r)=>{r.writeHead(otwarta?200:401,{'content-type':'application/json'}).end(JSON.stringify(otwarta?{konto:'piotr',org:'bm',rola:'trener'}:{}))})
  await new Promise(ok=>serwer.listen(0,'127.0.0.1',ok));t.after(()=>serwer.close())
  const most=mostCzeslawa({czeslaw:()=>({sprzataj(){},slad:()=>null,emocja:()=>null,zapytaj:async()=>{otwarta=false;return {tresc:'Ania ma dziś 16 km',zrodlo:'lokalna'}}})})
  await assert.rejects(most.polecenie('czeslaw',{id:'s',rewizja:1,adres:'http://127.0.0.1:'+serwer.address().port},{tekst:'Co ma Ania?',miejsce:'ogolne'}),{kod:401})
})

test('miejsce po odświeżeniu: ta sama osoba, dziesięć minut, bez nazwisk i szukanego słowa',()=>{
  const m={typ:'Plan i wykonanie',cel:'ania',od:'2026-12-21',skad:{typ:'Zespół',cel:null,zespol:{grupa:'Poranna',strona:2,od:'2026-12-21',filtr:'bez planu',sortuj:'nazwa',szukaj:'Nowak',uklad:'AAAAbbbbCCCC1234',osoba:'ania'}}}
  const p=doZapisu(m,'x',1000,812.4),t=JSON.stringify(p)
  assert.doesNotMatch(t,/Nowak|szukaj/)
  const w=zZapisu(t,'x',2000)
  assert.deepEqual([w.typ,w.cel,w.od,w.y,w.skad.zespol.strona,w.skad.zespol.filtr,w.skad.zespol.uklad],['Plan i wykonanie','ania','2026-12-21',812,2,'bez planu','AAAAbbbbCCCC1234'])
  assert.deepEqual([zZapisu(t,'inna osoba',2000),zZapisu(t,'x',601000),zZapisu(t,'x',500),zZapisu('{',  'x',1)],[null,null,null,null])
  assert.equal(doZapisu({typ:'Zmyślony'},'x',1),null)
  assert.equal(doZapisu({typ:'Zespół',cel:'<b>',od:'jutro'},'x',1).cel,null)
})

test('spóźnione wykonanie: bieg dosłany po kilku dniach zalicza swój dzień, a pominięty trening nie milczy o podobnym biegu',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{ok}=x.s,PON='2026-12-21',WT='2026-12-22'
  let w=0
  for(const data of [PON,WT])await ok('zlecBieg',{cel:'ania',id:null,data,typ:'Spokojny bieg',metry:8000,wersja:w++},await x.wejdz('piotr','trener'))
  x.czas(utc('2026-12-26T10:00:00Z'))
  const plan=async()=>(await ok('tydzienPlanu',{od:PON},await x.wejdz('ania'))).jednostki,sygnaly=async()=>(await ok('panelTrenera',{},await x.wejdz('piotr','trener'))).osoby.find(a=>a.id==='ania').sygnaly
  assert.deepEqual((await plan()).map(j=>j.stan),['brak danych','brak danych'])
  assert.equal((await sygnaly()).find(v=>v.rodzaj==='brak danych o wykonaniu').ile,2)
  const j=(await plan())[1]
  await ok('wykonanieTreningu',{id:j.id,wersja:j.wersja,nr:0,stan:'niewykonany',dostawca:null,wpis:null},await x.wejdz('ania'))
  assert.equal((await plan())[1].podobny,undefined,'bez biegu nie ma o czym mówić')
  // Zegarek dosyła oba biegi cztery dni później.
  const wersja=async()=>(await ok('porownaj',{},await x.wejdz('ania'))).wersja
  for(const [d,m] of [[PON,7900],[WT,8100]])await ok('zapiszReczny',{utc:utc(d+'T07:00:00Z'),metry:m,czas:2500,wersja:await wersja(),potwierdzam:true},await x.wejdz('ania'))
  const p=await plan()
  assert.deepEqual(p.map(v=>[v.stan,v.wykonanie?.metry,v.podobny]),[['wykonany',7900,undefined],['niewykonany',undefined,true]])
  assert.equal((await sygnaly()).some(v=>v.rodzaj==='brak danych o wykonaniu'),false)
  await ok('wykonanieTreningu',{id:j.id,wersja:j.wersja,nr:1,stan:'wykonany',dostawca:p[1].kandydaci[0].dostawca,wpis:p[1].kandydaci[0].id},await x.wejdz('ania'))
  assert.deepEqual((await plan()).map(v=>[v.stan,v.podobny]),[['wykonany',undefined],['wykonany',undefined]])
})

test('miejsce trenera obejmuje pulpit z wybraną osobą i kalendarz zespołu, a rozmowy z Wiesławem nie zapamiętuje',()=>{
  const p=zZapisu(JSON.stringify(doZapisu({typ:'Planowanie',cel:'ania',zespol:{strona:2,uklad:'AAAAbbbbCCCC1234'}},'x',1000)),'x',2000)
  assert.deepEqual([p.typ,p.cel,p.zespol.strona,p.zespol.uklad],['Planowanie','ania',2,'AAAAbbbbCCCC1234'])
  const k=zZapisu(JSON.stringify(doZapisu({typ:'Zespół',zespol:{strona:0,kalendarz:{od:'2026-12-21',dni:14,grupa:'Poranna',strona:1,uklad:'<b>',osoba:'ania',lewo:120.6}}},'x',1000)),'x',2000).zespol.kalendarz
  assert.deepEqual([k.od,k.dni,k.grupa,k.strona,k.uklad,k.osoba,k.lewo],['2026-12-21',14,'Poranna',1,null,'ania',121])
  assert.equal(doZapisu({typ:'Wiesław',cel:'ania'},'x',1),null)
})
