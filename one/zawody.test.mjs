import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {swiat} from './convergence/swiat-fit.mjs'
import {tabeleDawne} from './convergence/dawne.mjs'
import {kopiaPlikow} from './convergence/dane-osobowe.mjs'
import {stronaOk} from './zawody.mjs'

const BETA={srodowisko:{beta:'Zamknięta Beta'}},ID=n=>n.toString(16).padStart(32,'0'),utc=t=>Date.parse(t)
const BIEG={id:ID(1),wersja:0,nazwa:'Bieg Wiosny',dzien:'2027-03-21',miejsce:'Łódź',dystanse:[5000,10000],strona:'https://bieg.example.com/zapisy',stan:'ogłoszone'}
async function baza(t){
  const x=await swiat(t,BETA)
  return {...x,ok:x.s.ok,ania:await x.wejdz('ania'),ela:await x.wejdz('ela'),piotr:await x.wejdz('piotr','trener'),tola:await x.wejdz('tola','trener')}
}
const start=(n,o={})=>({id:ID(n),wersja:0,nazwa:'Start '+n,dzien:'2026-05-10',metry:10000,cel:null,...o})
async function zWynikiem(x,sesja,n,o,wynik,stan='ukończony'){
  await x.ok('zapiszStart',start(n,o),sesja)
  return x.ok('zapiszWynik',{id:ID(n),wersja:1,stan,wynik},sesja)
}

test('kalendarz zawodów: dodaje trener, widzą wszyscy z organizacji, a powtórka i stara wersja niczego nie psują',async t=>{
  const x=await baza(t),{ok,ania,piotr,tola}=x
  assert.equal(await x.st('zapiszZawody',BIEG,ania),403)
  assert.deepEqual([await ok('zapiszZawody',BIEG,piotr),await ok('zapiszZawody',BIEG,piotr)].map(r=>r.ponowienie),[false,true])
  assert.equal(await x.st('zapiszZawody',{...BIEG,nazwa:'Inna'},piotr),409)
  for(const o of [{nazwa:''},{dzien:'2027-02-30'},{dystanse:[10000,5000]},{dystanse:[5000,5000]},{dystanse:[50]},{strona:'http://bieg.example.com'},{strona:'javascript:alert(1)'},{strona:'https://a@bieg.example.com'},{stan:'inny'},{autor:'piotr'},{dzien:'2020-01-01',id:ID(9)}])
    assert.equal(await x.st('zapiszZawody',{...BIEG,...o},piotr),400,JSON.stringify(o))
  const k=await ok('kalendarzZawodow',{},ania)
  assert.deepEqual(k.zawody.map(w=>[w.nazwa,w.dzien,w.miejsce,w.dystanse,w.moj]),[['Bieg Wiosny','2027-03-21','Łódź',[5000,10000],null]])
  await ok('zapiszZawody',{...BIEG,wersja:1,miejsce:null},tola)
  assert.equal((await ok('kalendarzZawodow',{},ania)).zawody[0].miejsce,null)
  assert.equal(await x.st('kalendarzZawodow',{},await x.wejdz('ewa','wlasciciel')),403)
  assert.ok(!stronaOk('https://localhost/')&&!stronaOk('https://a.pl/ x')&&stronaOk('https://a.pl/bieg?id=1'))
})

test('zapis na zawody tworzy zwykły start: jeden na zawody, na dystansie z kalendarza i tylko przed terminem',async t=>{
  const x=await baza(t),{ok,ania,piotr}=x,q={id:ID(5),zawody:ID(1),metry:10000,cel:2700}
  assert.equal(await x.st('zapiszSie',q,ania),404)
  await ok('zapiszZawody',BIEG,piotr)
  assert.equal(await x.st('zapiszSie',{...q,metry:21098},ania),400)
  assert.equal(await x.st('zapiszSie',q,piotr),403)
  assert.deepEqual([await ok('zapiszSie',q,ania),await ok('zapiszSie',q,ania)].map(r=>r.ponowienie),[false,true])
  assert.equal(await x.st('zapiszSie',{...q,id:ID(6)},ania),409)
  const m=await ok('mojeStarty',{},ania)
  assert.deepEqual([m.starty.map(w=>[w.nazwa,w.dzien,w.stan,w.cel]),m.przygotowania.length],[[['Bieg Wiosny','2027-03-21','zapisany',2700]],1])
  assert.deepEqual((await ok('kalendarzZawodow',{},ania)).zawody[0].moj,{id:ID(5),stan:'zapisany'})
  await ok('zapiszWynik',{id:ID(5),wersja:1,stan:'rezygnacja',wynik:null},ania)
  assert.deepEqual((await ok('mojeStarty',{},ania)).przygotowania,[])
  await ok('zapiszZawody',{...BIEG,id:ID(2),stan:'odwołane'},piotr)
  assert.equal(await x.st('zapiszSie',{...q,id:ID(7),zawody:ID(2)},ania),409)
})

test('trener widzi zapisy tylko swoich podopiecznych z bieżącej zgody, a zawodnik nie widzi zapisów innych',async t=>{
  const x=await baza(t),{ok,ania,ela,piotr,tola}=x
  await ok('zapiszZawody',BIEG,piotr)
  await ok('zapiszSie',{id:ID(5),zawody:ID(1),metry:5000,cel:null},ania)
  assert.deepEqual((await ok('kalendarzZawodow',{},piotr)).zawody[0].zapisani,[{nazwa:'Konto ania',metry:5000,stan:'zapisany'}])
  assert.deepEqual((await ok('kalendarzZawodow',{},tola)).zawody[0].zapisani,[])
  assert.doesNotMatch(JSON.stringify(await ok('kalendarzZawodow',{},ela)),/ania|zapisani/)
  for(const typ of ['statystykiStartow','mojeStarty'])for(const kto of [ela,tola])assert.equal(await x.st(typ,{cel:'ania'},kto),403,typ)
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan']})
  assert.deepEqual((await ok('kalendarzZawodow',{},await x.wejdz('piotr','trener'))).zawody[0].zapisani,[])
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan'],tekst:'proba-zgody'})
  assert.deepEqual((await ok('kalendarzZawodow',{},await x.wejdz('piotr','trener'))).zawody[0].zapisani,[],'nowa zgoda nie odsłania dawnego zapisu')
})

test('zmiana terminu nie przestawia startu sama, a odwołanie widać przy starcie',async t=>{
  const x=await baza(t),{ok,ania,piotr}=x
  await ok('zapiszZawody',BIEG,piotr)
  await ok('zapiszSie',{id:ID(5),zawody:ID(1),metry:5000,cel:null},ania)
  assert.equal((await ok('mojeStarty',{},ania)).starty[0].zmiana,undefined)
  await ok('zapiszZawody',{...BIEG,wersja:1,dzien:'2027-03-28'},piotr)
  let w=(await ok('mojeStarty',{},ania)).starty[0]
  assert.deepEqual([w.dzien,w.zmiana],['2027-03-21',{stan:'ogłoszone',dzien:'2027-03-28'}])
  assert.deepEqual([await ok('przyjmijTermin',{id:ID(5),wersja:1},ania),await ok('przyjmijTermin',{id:ID(5),wersja:1},ania)].map(r=>r.ponowienie),[false,true])
  w=(await ok('mojeStarty',{},ania)).starty[0]
  assert.deepEqual([w.dzien,w.zmiana],['2027-03-28',undefined])
  await ok('zapiszZawody',{...BIEG,wersja:2,dzien:'2027-03-28',stan:'odwołane'},piotr)
  assert.equal((await ok('mojeStarty',{},ania)).starty[0].zmiana.stan,'odwołane')
  assert.equal(await x.st('przyjmijTermin',{id:ID(5),wersja:2},ania),409)
})

test('wynik: po dniu startu, z możliwym czasem, tylko własny. Ukończenie bez czasu nie udaje wyniku',async t=>{
  const x=await baza(t),{ok,ania,ela,piotr}=x,w=(o={})=>({id:ID(1),wersja:1,stan:'ukończony',wynik:2710,...o})
  await ok('zapiszStart',start(1,{dzien:'2027-01-10'}),ania)
  assert.equal(await x.st('zapiszWynik',w(),ania),409,'start jeszcze się nie odbył')
  await ok('zapiszStart',start(1,{wersja:1}),ania)
  for(const o of [{wynik:60},{wynik:90000},{wynik:2710.5},{stan:'DNF'},{stan:'inny',wynik:null},{cel:'ania'}])assert.equal(await x.st('zapiszWynik',w({wersja:2,...o}),ania),400,JSON.stringify(o))
  assert.equal(await x.st('zapiszWynik',w({wersja:2}),ela),404)
  assert.equal(await x.st('zapiszWynik',w({wersja:2}),piotr),403)
  assert.deepEqual([await ok('zapiszWynik',w({wersja:2}),ania),await ok('zapiszWynik',w({wersja:2}),ania)].map(r=>r.ponowienie),[false,true])
  assert.equal(await x.st('zapiszStart',start(1,{wersja:3,metry:42195}),ania),400,'wynik nie pasuje do nowego dystansu')
  assert.equal(await x.st('zapiszStart',start(1,{wersja:3,dzien:'2027-05-10'}),ania),400,'start z wynikiem nie przenosi się w przyszłość')
  await ok('zapiszWynik',w({wersja:3,wynik:null}),ania)
  const s=await ok('statystykiStartow',{},ania)
  assert.deepEqual([s.dystanse,s.bezCzasu,s.rekordy,s.lata[0].ukonczone],[[],1,[],1])
})

test('rekord życiowy bierze wynik z zawodów, obok dziennika, i zasila przewidywany czas. DNF i zły dystans się nie liczą',async t=>{
  const x=await baza(t),{ok,ania,piotr}=x
  await zWynikiem(x,ania,1,{dzien:'2026-10-10'},2650)
  await zWynikiem(x,ania,2,{dzien:'2026-10-20'},null,'DNF')
  await zWynikiem(x,ania,3,{dzien:'2026-10-25',metry:9800},2400)
  await zWynikiem(x,ania,4,{dzien:'2026-10-30',metry:21097},6000)
  await ok('zapiszReczny',{utc:utc('2026-12-20T07:00:00Z'),metry:10050,czas:2700,wersja:0,potwierdzam:true},ania)
  const a=await ok('analiza',{},ania),r=a.rekordy.find(w=>w.dystans==='10 km')
  assert.deepEqual(r.wyniki.map(w=>[w.skad,w.czas]),[['zawody',2650],['dziennik',2700]])
  assert.equal(a.rekordy.find(w=>w.dystans==='półmaraton').wyniki[0].czas,6000)
  assert.equal(a.prognozy.find(w=>w.dystans==='5 km').zrodlo.czas,2650)
  assert.deepEqual((await ok('statystykiStartow',{},ania)).rekordy.map(w=>[w.dystans,w.czas,w.skad]),[['10 km',2650,'zawody'],['półmaraton',6000,'zawody']])
  assert.deepEqual((await ok('analiza',{cel:'ania'},piotr)).rekordy.find(w=>w.dystans==='10 km').wyniki.map(w=>w.skad),['zawody','dziennik'])
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan']})
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan'],tekst:'proba-zgody'})
  assert.ok(!(await ok('analiza',{cel:'ania'},await x.wejdz('piotr','trener'))).rekordy.some(w=>w.wyniki.some(z=>z.skad==='zawody')),'nowa zgoda nie odsłania dawnych startów')
})

test('statystyki startów: dystans, rok po roku i cele, bez przeliczania między dystansami',async t=>{
  const x=await baza(t),{ok,ania}=x
  await zWynikiem(x,ania,1,{dzien:'2025-05-10',cel:2900},2800)
  await zWynikiem(x,ania,2,{dzien:'2026-05-10',cel:2700},2750)
  await zWynikiem(x,ania,3,{dzien:'2026-06-10',metry:5000},1290)
  await zWynikiem(x,ania,4,{dzien:'2026-07-10'},null,'DNS')
  await ok('zapiszStart',start(5,{dzien:'2026-08-10'}),ania)
  const s=await ok('statystykiStartow',{},ania),d=s.dystanse.find(w=>w.metry===10000)
  assert.deepEqual([d.najlepszy,d.ostatni,d.zmiana,d.starty.map(w=>w.wynik)],[2750,2750,-50,[2800,2750]])
  assert.equal('zmiana' in s.dystanse.find(w=>w.metry===5000),false,'jeden start nie ma porównania')
  assert.deepEqual(s.lata,[{rok:'2026',ukonczone:2,dnf:0,dns:1,metry:15000,celow:1,osiagniete:0},{rok:'2025',ukonczone:1,dnf:0,dns:0,metry:10000,celow:1,osiagniete:1}])
  assert.equal(s.bezWyniku,1)
  assert.equal(s.bieganie,null,'pusty dziennik to brak danych')
})

test('porównanie dwóch startów i lat: czego dziennik nie obejmuje, tego nie pokazujemy jako zera',async t=>{
  const x=await baza(t),{ok,ania,ela,piotr}=x
  await zWynikiem(x,ania,1,{dzien:'2026-05-10'},2800)
  await zWynikiem(x,ania,2,{dzien:'2026-12-20'},2700)
  await zWynikiem(x,ania,3,{dzien:'2026-12-21',metry:5000},1290)
  for(const [i,[d,metry]] of [['2026-10-01',8000],['2026-12-01',12000],['2026-12-20',10000]].entries())await ok('zapiszReczny',{utc:utc(d+'T07:00:00Z'),metry,czas:Math.round(metry*.33),wersja:i,potwierdzam:true},ania)
  const p=await ok('porownajStarty',{a:ID(2),b:ID(1)},ania)
  assert.deepEqual(p.starty.map(w=>[w.dzien,w.tempo,w.przed]),[['2026-05-10',280,null],['2026-12-20',270,{biegow:1,metry:12000,najdluzszy:12000}]])
  for(const [a,b,kod] of [[1,1,400],[1,3,400],[1,9,404]])assert.equal(await x.st('porownajStarty',{a:ID(a),b:ID(b)},ania),kod)
  assert.equal(await x.st('porownajStarty',{a:ID(1),b:ID(2)},ela),404)
  const g=(await ok('statystykiStartow',{},ania)).bieganie
  assert.deepEqual([g.teraz.metry,g.poprzednio,g.pierwszy],[30000,null,'2026-10-01'])
  assert.deepEqual([g.miesiace[8].teraz,g.miesiace[10].teraz],[null,{biegow:0,metry:0,czas:0,bezDystansu:0}],'wrzesień przed dziennikiem, listopad bez biegania')
  assert.equal((await ok('porownajStarty',{a:ID(1),b:ID(2),cel:'ania'},piotr)).starty.length,2)
})

test('dawne zawody stoją w tym samym kalendarzu, a czas potwierdzony przez organizatora ma osobne źródło',async t=>{
  const x=await baza(t),{ok,ania,ela}=x,db=new DatabaseSync(x.s.pliki.klub)
  try{
    tabeleDawne(db)
    db.prepare("INSERT INTO dawne_wydarzenia VALUES('bm','zawody','r1','2027-04-18',?)").run(JSON.stringify({nazwa:'Maraton Wiosenny',metry:42195,miejsce:'Łódź',strona:'https://maraton.example.com/'}))
    const w=db.prepare("INSERT INTO dawne VALUES('bm','ania','wynik',?,?,null,'historia','o',?)")
    w.run('w1','2025-04-20',JSON.stringify({nazwa:'Maraton',metry:42195,oficjalny:14400}))
    w.run('w2','2025-05-20',JSON.stringify({nazwa:'Zgłoszony',metry:42195,czas:13000}))
  }finally{db.close()}
  const k=(await ok('kalendarzZawodow',{},ania)).zawody
  assert.deepEqual(k.map(w=>[w.id,w.nazwa,w.dystanse,w.skad]),[['dawne/r1','Maraton Wiosenny',[42195],'dawne']])
  await ok('zapiszSie',{id:ID(5),zawody:'dawne/r1',metry:42195,cel:null},ania)
  const s=await ok('statystykiStartow',{},ania)
  assert.deepEqual(s.dystanse.map(d=>d.starty.map(w=>[w.nazwa,w.wynik,w.skad])),[[['Maraton',14400,'organizator']]],'czasu niepotwierdzonego nie bierzemy')
  assert.deepEqual([s.bezCzasu,s.lata.map(r=>[r.rok,r.ukonczone,r.metry])],[0,[['2025',1,42195]]],'zgłoszony czas nie dokłada ukończonego startu')
  assert.deepEqual((await ok('statystykiStartow',{},ela)).dystanse,[])
})

test('wynik jest w kopii danych osoby, a kalendarz zawodów nie przechowuje żadnej osoby',async t=>{
  const x=await baza(t),{ok,ania,piotr}=x
  await ok('zapiszZawody',BIEG,piotr)
  await zWynikiem(x,ania,1,{nazwa:'Mój start'},2710)
  const kopia=JSON.stringify(kopiaPlikow(x.s.pliki,'ania'))
  assert.ok(kopia.includes('Mój start')&&kopia.includes('2710'))
  const db=new DatabaseSync(x.s.pliki.klub,{readOnly:true})
  try{assert.doesNotMatch(JSON.stringify(db.prepare('SELECT * FROM zawody').all()),/piotr|ania/)}finally{db.close()}
})
