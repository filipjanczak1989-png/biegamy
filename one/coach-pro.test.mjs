import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,utc} from './convergence/swiat-fit.mjs'

const BETA={srodowisko:{beta:'Zamknięta Beta'}}
const PON='2026-12-21',WT='2026-12-22',SR='2026-12-23',CZW='2026-12-24',NAST='2026-12-28'
const ID=n=>String(n).padStart(32,'0')
const j=(dzien,typ,o={})=>({dzien,typ,metry:null,...(typ==='Dzień wolny'?{minuty:null}:{}),...o})
// Piotr prowadzi Anię i Elę. Tola jest trenerką bez podopiecznych.
const klub=async t=>{
  const x=await swiat(t,BETA)
  x.ania=await x.wejdz('ania')
  x.piotr=await x.wejdz('piotr','trener')
  x.plan=async(kto='ania')=>(await x.s.ok('tydzienPlanu',{od:NAST},await x.wejdz(kto))).jednostki.map(w=>[w.data.slice(8),w.typ,w.metry??w.minuty??null])
  return x
}
const szkic=async(x,jednostki,id=ID(1),nazwa='Mój tydzień')=>{
  let w=await x.s.ok('nowySzkic',{id,nazwa},x.piotr)
  for(const jednostka of jednostki)w=await x.s.ok('jednostkaSzkicu',{id,wersja:w.wersja,nr:null,jednostka},x.piotr)
  return w
}

test('szkic od jednego treningu do sezonu: edycja, tygodnie z inną objętością, szablony, wersje i kosz',async t=>{
  const x=await klub(t),{ok}=x.s
  let w=await szkic(x,[j(0,'Spokojny bieg',{metry:8000}),j(2,'Trening siłowy',{minuty:40,opis:'Nogi'}),j(6,'Długi bieg',{metry:16000})])
  assert.deepEqual([w.wersja,w.dni,w.metry,(await ok('nowySzkic',{id:ID(9),nazwa:'Pusty'},x.piotr)).jednostek],[4,7,24000,0])
  assert.equal(await x.st('jednostkaSzkicu',{id:ID(1),wersja:2,nr:1,jednostka:null},x.piotr),409,'stary ekran')
  w=await ok('tydzienSzkicu',{id:ID(1),wersja:4,z:0,do:1,procent:110},x.piotr)
  assert.deepEqual(w.jednostki.slice(3).map(v=>[v.dzien,v.metry??v.minuty]),[[7,8800],[9,44],[13,17600]])
  assert.equal(await x.st('tydzienSzkicu',{id:ID(1),wersja:5,z:0,do:1,procent:110},x.piotr),409,'zajęty tydzień')
  assert.equal(await x.st('jednostkaSzkicu',{id:ID(1),wersja:5,nr:null,jednostka:j(0,'Dzień wolny')},x.piotr),409,'dzień wolny stoi sam')
  assert.equal(await x.st('jednostkaSzkicu',{id:ID(1),wersja:5,nr:null,jednostka:j(371,'Rower',{minuty:30})},x.piotr),400)
  // Własny szablon jednego treningu z odcinkami trafia w wybrany dzień szkicu, a jego objętości nie skalujemy.
  const odcinki=[{rodzaj:'Interwał',metry:1000,powtorzenia:5,przerwa:200,tempo:230}]
  await szkic(x,[j(0,'Interwały',{metry:5800,odcinki})],ID(2),'5 x 1000')
  w=await ok('wstawSzablon',{id:ID(1),wersja:5,szablon:ID(2),dzien:15},x.piotr)
  w=await ok('tydzienSzkicu',{id:ID(1),wersja:6,z:2,do:3,procent:50},x.piotr)
  assert.deepEqual(w.jednostki.at(-1),{nr:8,dzien:22,typ:'Interwały',metry:5800,odcinki})
  w=await ok('tydzienSzkicu',{id:ID(1),wersja:7,z:3,do:null,procent:100},x.piotr)
  w=await ok('jednostkaSzkicu',{id:ID(1),wersja:8,nr:1,jednostka:j(1,'Rytmy',{metry:7000})},x.piotr)
  assert.deepEqual([w.jednostki[0].dzien,w.jednostki[0].typ,w.jednostek],[1,'Rytmy',7])
  await ok('usunSzkic',{id:ID(2),wersja:2,aktywny:false},x.piotr)
  assert.equal(await x.st('warsztat',{id:ID(2)},x.piotr),404)
  const l=await ok('warsztat',{},x.piotr)
  assert.deepEqual([l.szkice.map(v=>v.id).sort(),l.usuniete.map(v=>v.id)],[[ID(1),ID(9)],[ID(2)]])
  await ok('usunSzkic',{id:ID(2),wersja:3,aktywny:true},x.piotr)
  // Szkice są prywatne: ani zawodnik, ani inny trener ich nie widzi. Plan zawodnika się nie zmienił.
  assert.deepEqual((await ok('warsztat',{},await x.wejdz('tola','trener'))).szkice,[])
  assert.equal(await x.st('warsztat',{id:ID(1)},await x.wejdz('tola','trener')),404)
  assert.equal(await x.st('warsztat',{},x.ania),403)
  assert.deepEqual((await ok('tydzienPlanu',{},x.ania)).wersje.trener,0)
  await x.restart()
  assert.equal((await ok('warsztat',{id:ID(1)},await x.wejdz('piotr','trener'))).jednostek,7)
})

test('generator układa szkic, trener go poprawia i dopiero zatwierdzenie trafia do kalendarza',async t=>{
  const x=await klub(t),{ok}=x.s,q={id:ID(1),nazwa:'10 km wiosna',dystans:'10k',dataStartu:'2027-02-28',dniWTygodniu:4,tempo:300,km:30,czas:null}
  const g=await ok('generujSzkic',q,x.piotr)
  assert.ok(g.ok&&g.szkic.jednostek>=30&&g.szkic.start===NAST)
  assert.deepEqual([...new Set(g.szkic.jednostki.map(w=>w.typ))].sort(),['Bieg ciągły','Długi bieg','Interwały','Spokojny bieg'])
  assert.match(g.szkic.jednostki[0].opis,/^Tempo \d:\d\d\/km\. /)
  assert.match(g.szkic.uwagi.join(' '),/Sprawdź każdy tydzień/)
  assert.equal((await ok('generujSzkic',q,x.piotr)).szkic.wersja,1,'drugie kliknięcie to ten sam szkic')
  assert.deepEqual(await x.plan(),[])
  const zle=await ok('generujSzkic',{...q,id:ID(2),dystans:'marathon',dataStartu:'2027-01-10'},x.piotr)
  assert.ok(!zle.ok&&zle.powod.length>20,'za mało czasu to odmowa z wyjaśnieniem')
  for(const zly of [{dniWTygodniu:7},{km:0},{tempo:50},{dystans:'100k'},{dataStartu:'2027-02-30'},{bol:1},{nazwa:' '}])assert.equal(await x.st('generujSzkic',{...q,id:ID(3),...zly},x.piotr),400,JSON.stringify(zly))
  assert.equal(await x.st('generujSzkic',q,x.ania),403)
  const w=await ok('jednostkaSzkicu',{id:ID(1),wersja:1,nr:g.szkic.jednostki[0].nr,jednostka:j(0,'Rower',{minuty:50})},x.piotr)
  const p=await ok('podgladWdrozenia',{id:ID(1),od:NAST,osoby:['ania'],kolizje:'dodaj'},x.piotr)
  assert.deepEqual([p.osoby[0].wstaw,p.osoby[0].twarde,p.do<='2027-02-28'],[w.jednostek,[],true])
  await ok('wdrozPlan',{klucz:ID(7),id:ID(1),wersja:2,od:NAST,osoby:[{cel:'ania',wersja:0}],kolizje:'dodaj'},x.piotr)
  assert.deepEqual((await x.plan())[0],['28','Rower',50])
})

test('jeden szkic dla wielu osób: kolizje, wszystko albo nic, ponowienie i cofnięcie bez kasowania cudzych zmian',async t=>{
  const x=await klub(t),{ok}=x.s
  await szkic(x,[j(0,'Spokojny bieg',{metry:6000}),j(2,'Rower',{minuty:60}),j(4,'Dzień wolny')])
  await ok('zlecBieg',{cel:'ania',id:null,data:'2026-12-30',typ:'Długi bieg',metry:12000,wersja:0},x.piotr)
  await ok('zlecBieg',{cel:'ania',id:null,data:'2027-01-01',typ:'Rower',metry:null,minuty:30,wersja:1},x.piotr)
  const q={id:ID(1),od:NAST,osoby:['ania','ela']}
  const pod=async kolizje=>(await ok('podgladWdrozenia',{...q,kolizje},x.piotr)).osoby.map(o=>[o.cel,o.wersja,o.wstaw,o.odwolaj,o.pominiete,o.twarde.length])
  assert.deepEqual(await pod('dodaj'),[['ania',2,3,0,0,1],['ela',0,3,0,0,0]])
  assert.deepEqual(await pod('pomin'),[['ania',2,1,0,2,0],['ela',0,3,0,0,0]])
  assert.deepEqual(await pod('zastap'),[['ania',2,3,2,0,0],['ela',0,3,0,0,0]])
  const w={klucz:ID(5),id:ID(1),wersja:4,od:NAST,osoby:[{cel:'ela',wersja:0},{cel:'ania',wersja:2}]}
  assert.equal(await x.st('wdrozPlan',{...w,kolizje:'dodaj'},x.piotr),409)
  assert.deepEqual(await x.plan('ela'),[],'odmowa u jednej osoby nie zostawia planu u drugiej')
  assert.equal(await x.st('wdrozPlan',{...w,osoby:[...w.osoby.slice(0,1),{cel:'ania',wersja:1}],kolizje:'zastap'},x.piotr),409,'plan zmienił się po podglądzie')
  assert.equal(await x.st('wdrozPlan',{...w,osoby:[...w.osoby,{cel:'marek',wersja:0}],kolizje:'zastap'},x.piotr),403,'obca osoba zatrzymuje całość')
  assert.equal(await x.st('wdrozPlan',{...w,kolizje:'zastap'},await x.wejdz('tola','trener')),404,'cudzego szkicu nie ma')
  const a=await ok('wdrozPlan',{...w,kolizje:'zastap'},x.piotr)
  assert.deepEqual([a.nr,a.wstawiono,(await ok('wdrozPlan',{...w,kolizje:'zastap'},x.piotr)).ponowienie],[1,6,true])
  assert.equal(await x.st('wdrozPlan',{...w,kolizje:'pomin'},x.piotr),409,'ten sam klucz, inne polecenie')
  const nowy=[['28','Spokojny bieg',6000],['30','Rower',60],['01','Dzień wolny',null]]
  assert.deepEqual([await x.plan(),await x.plan('ela')],[nowy,nowy])
  // Ania przesunęła rower. Cofnięcie zostawia jej zmianę, przywraca to, co mieści się w planie, a u Eli usuwa wszystko.
  x.ania=await x.wejdz('ania')
  const t1=await ok('tydzienPlanu',{od:NAST},x.ania)
  await ok('przesunTrening',{id:t1.jednostki.find(v=>v.typ==='Rower').id,wersja:t1.wersje.trener,data:'2026-12-29'},x.ania)
  assert.deepEqual((await ok('wdrozenia',{},x.piotr)).wdrozenia.map(v=>[v.nr,v.osoby.length,v.cofnieto]),[[1,2,false]])
  assert.deepEqual(await ok('cofnijWdrozenie',{nr:1},x.piotr),{odwolano:5,przywrocono:2,zostalo:1,ponowienie:false})
  assert.equal((await ok('cofnijWdrozenie',{nr:1},x.piotr)).ponowienie,true)
  assert.deepEqual([await x.plan(),await x.plan('ela')],[[['29','Rower',60],['30','Długi bieg',12000],['01','Rower',30]],[]])
  // Plan Ani jako szkic: sama treść, bez nazwiska, i wprost do Eli.
  const kopia=await ok('szkicZPlanu',{cel:'ania',id:ID(3),nazwa:'Blok',od:NAST,do:'2027-01-03'},x.piotr)
  assert.deepEqual(kopia.jednostki.map(v=>[v.dzien,v.typ]),[[1,'Rower'],[2,'Długi bieg'],[4,'Rower']])
  assert.doesNotMatch(JSON.stringify(kopia),/ania/i)
  assert.equal(await x.st('szkicZPlanu',{cel:'marek',id:ID(4),nazwa:'Blok',od:NAST,do:'2027-01-03'},x.piotr),403)
  // Bez zgody na plan nie ma ani podglądu, ani zapisu, ani nazwiska na liście wdrożeń.
  x.g.cofnijZgody('ela',{org:'bm',odbiorca:'piotr',zakresy:['plan']})
  x.piotr=await x.wejdz('piotr','trener')
  assert.equal(await x.st('podgladWdrozenia',{...q,kolizje:'dodaj'},x.piotr),403)
  assert.deepEqual((await ok('wdrozenia',{},x.piotr)).wdrozenia.map(v=>[v.osoby.length,v.dawnych]),[[1,1]])
})

test('panel grupy mówi, kto czeka i gdzie brakuje danych, a brak zgody nie jest zerem',async t=>{
  const x=await klub(t),{ok}=x.s
  await ok('zlecBieg',{cel:'ania',id:null,data:PON,typ:'Spokojny bieg',metry:8000,wersja:0},x.piotr)
  await ok('zlecBieg',{cel:'ania',id:null,data:WT,typ:'Rower',metry:null,minuty:60,wersja:1},x.piotr)
  await ok('zlecBieg',{cel:'ania',id:null,data:CZW,typ:'Trening siłowy',metry:null,minuty:40,wersja:2},x.piotr)
  await ok('zapiszReczny',{utc:utc(PON+'T07:00:00Z'),metry:7600,czas:2400,wersja:0,potwierdzam:true},x.ania)
  const wpis=(await ok('treningi',{},x.ania)).wpisy[0]
  await ok('ocenaTreningu',{dostawca:wpis.dostawca,id:wpis.id,feel:'good',comment:'Było dobrze',wersja:0,dlaTrenera:true},x.ania)
  await ok('ustawGrupe',{cel:'ania',grupa:'Poranna',nalezy:true},x.piotr)
  const p=await ok('panelTrenera',{},x.piotr),a=p.osoby.find(o=>o.id==='ania'),e=p.osoby.find(o=>o.id==='ela')
  assert.equal(p.osoby[0].id,'ania','najpierw ten, kto czeka')
  assert.deepEqual(a.sygnaly.map(v=>[v.rodzaj,v.ile??null]),[['czeka na odpowiedź',1],['brak danych o wykonaniu',1]])
  assert.deepEqual([a.tydzien.plan.jednostek,a.tydzien.plan.wykonane,a.ostatni,a.planDo,a.grupy],[3,1,PON,CZW,['Poranna']])
  const g=a.tydzien.grupy
  assert.deepEqual([g.bieg.metry,g.bieg.plan.metry,g.rower.ile,g.rower.plan.sekundy,g.rower.doDzis.sekundy,g.sila.plan.sekundy,g.sila.doDzis.sekundy],[7600,8000,0,3600,3600,2400,0])
  assert.deepEqual(e.sygnaly.map(v=>v.rodzaj),['brak planu na 7 dni','brak wpisów w dzienniku'])
  assert.deepEqual((await ok('panelTrenera',{grupa:'Poranna'},x.piotr)).osoby.map(o=>o.id),['ania'])
  assert.deepEqual(p.razem['czeka na odpowiedź'],1)
  assert.doesNotMatch(JSON.stringify(p),/Było dobrze/,'treść notatki zostaje w dzienniku')
  await ok('odpowiedzTreningu',{cel:'ania',dostawca:wpis.dostawca,id:wpis.id,znacznik:(await ok('treningi',{cel:'ania'},x.piotr)).wpisy[0].znacznik,tekst:'Super'},x.piotr)
  assert.equal((await ok('panelTrenera',{},x.piotr)).razem['czeka na odpowiedź'],undefined)
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['treningi']})
  x.piotr=await x.wejdz('piotr','trener')
  const bez=(await ok('panelTrenera',{},x.piotr)).osoby.find(o=>o.id==='ania')
  assert.deepEqual([bez.zakresy,bez.sygnaly,bez.tydzien,bez.ostatni],[{plan:true,treningi:false},[{rodzaj:'brak zgody',waga:1,zakresy:['treningi']}],undefined,undefined])
  assert.equal(await x.st('panelTrenera',{},await x.wejdz('ania')),403)
  assert.deepEqual((await ok('panelTrenera',{},await x.wejdz('tola','trener'))).osoby,[])
})

test('notatki widzi tylko ich autor, a bloki sezonu zestawiają cel, plan i wykonanie',async t=>{
  const x=await klub(t),{ok}=x.s,n={cel:'ania',id:ID(1),wersja:0,dzien:SR,tekst:'Woli biegać rano.\nStart w kwietniu.'}
  await ok('zapiszNotatke',n,x.piotr)
  assert.equal((await ok('zapiszNotatke',n,x.piotr)).ponowienie,true)
  await ok('zapiszNotatke',{...n,wersja:1,tekst:'Woli biegać wieczorem.'},x.piotr)
  assert.equal(await x.st('zapiszNotatke',{...n,wersja:1,tekst:'Inna'},x.piotr),409)
  assert.deepEqual((await ok('notatkiTrenera',{cel:'ania'},x.piotr)).notatki.map(v=>[v.tekst,v.wersja]),[['Woli biegać wieczorem.',2]])
  for(const s of [x.ania,await x.wejdz('tola','trener'),await x.wejdz('ela')])assert.equal(await x.st('notatkiTrenera',{cel:'ania'},s),403)
  assert.equal(await x.st('usunNotatke',{cel:'ania',id:ID(1),wersja:1},x.piotr),409)
  await ok('usunNotatke',{cel:'ania',id:ID(1),wersja:2},x.piotr)
  assert.deepEqual((await ok('notatkiTrenera',{cel:'ania'},x.piotr)).notatki,[])
  const b={cel:'ania',id:ID(2),wersja:0,nazwa:'Baza zimowa',rodzaj:'Baza',od:PON,do:'2027-01-17',metryTygodnia:40000}
  await ok('zapiszBlok',b,x.piotr)
  assert.equal(await x.st('zapiszBlok',{...b,id:ID(3),od:'2027-01-17',do:'2027-02-01'},x.piotr),409,'bloki nie nachodzą na siebie')
  assert.equal(await x.st('zapiszBlok',{...b,id:ID(3),od:'2027-02-01',do:'2027-01-20'},x.piotr),400)
  await ok('zapiszBlok',{...b,id:ID(3),nazwa:'Budowa',rodzaj:'Budowa',od:'2027-01-18',do:'2027-02-28',metryTygodnia:null},x.piotr)
  await ok('zlecBieg',{cel:'ania',id:null,data:PON,typ:'Spokojny bieg',metry:8000,wersja:0},x.piotr)
  await ok('zapiszReczny',{utc:utc(PON+'T07:00:00Z'),metry:8200,czas:2400,wersja:0,potwierdzam:true},x.ania)
  const moje=await ok('blokiPlanu',{},x.ania)
  assert.deepEqual(moje.bloki.map(v=>[v.nazwa,v.tygodni,v.celMetry,v.grupy.bieg.plan.metry,v.grupy.bieg.metry,v.plan.wykonane]),[['Baza zimowa',4,160000,8000,8200,1],['Budowa',6,null,0,0,0]])
  assert.equal(await x.st('zapiszBlok',b,x.ania),403)
  // Nowy trener zaczyna bez cudzych notatek i bloków, a dawny traci dostęp.
  x.g.rozlaczZTrenerem('ewa',{org:'bm',zawodnik:'ania',trener:'piotr',powod:'zmiana'})
  x.g.polaczZTrenerem('ewa',{org:'bm',zawodnik:'ania',trener:'tola'})
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'tola',zakresy:['plan','treningi'],tekst:'proba-zgody'})
  const tola=await x.wejdz('tola','trener')
  assert.deepEqual([(await ok('blokiPlanu',{cel:'ania'},tola)).bloki,(await ok('notatkiTrenera',{cel:'ania'},tola)).notatki],[[],[]])
  assert.equal(await x.st('blokiPlanu',{cel:'ania'},await x.wejdz('piotr','trener')),403)
})
