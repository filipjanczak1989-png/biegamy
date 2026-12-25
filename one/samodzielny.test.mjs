import test from 'node:test'
import assert from 'node:assert/strict'
import {SYSTEM} from './genesis/genesis.mjs'
import {swiat,utc} from './convergence/swiat-fit.mjs'

const BETA={srodowisko:{beta:'Zamknięta Beta'}}
const PON='2026-12-21',WT='2026-12-22',SR='2026-12-23',CZW='2026-12-24',NAST='2026-12-28',ZA2='2027-01-04'
const ID=n=>String(n).padStart(32,'0')
const DANE={dystans:'10k',dataStartu:'2027-02-28',dniWTygodniu:4,tempo:300,km:30,cel:null,bol:null}
// Ida nie ma trenera. Ania i Ela trenują z Piotrem.
const klub=async t=>{
  const x=await swiat(t,BETA)
  x.g.utworzKonto(SYSTEM,{id:'ida',nazwa:'Konto ida'})
  x.g.nadajRole('ewa',{org:'bm',konto:'ida',rola:'zawodnik'})
  x.ida=await x.wejdz('ida')
  x.tydzien=async(od,id=x.ida)=>x.s.ok('tydzienPlanu',{od},id)
  x.zapisz=async(id,o={},d=DANE)=>{
    const p=await x.s.ok('podgladPlanu',{...d,kolizje:o.kolizje??'dodaj'},id)
    return [p,{...d,kolizje:o.kolizje??'dodaj',klucz:o.klucz??ID(1),wersja:p.wersja,podpis:p.podpis}]
  }
  return x
}
const wlasny=(data,wersja,o={})=>({id:null,wersja,data,typ:'Spokojny bieg',metry:8000,...o})

test('osoba bez trenera układa plan generatorem i dostaje zwykłe treningi w tym samym kalendarzu, a całość może cofnąć',async t=>{
  const x=await klub(t),{ok}=x.s,ida=x.ida
  assert.deepEqual(await ok('mojePlany',{},ida),{sam:false,plany:[]})
  const [p,q]=await x.zapisz(ida)
  assert.deepEqual([p.ok,p.wersja,p.od,p.zastapione,p.twarde,p.zTrenerem],[true,0,NAST,0,[],0])
  assert.deepEqual((await x.tydzien(NAST)).jednostki,[],'podgląd niczego nie zapisuje')
  const w=await ok('zapiszPlan',q,ida)
  assert.deepEqual([w.nr,w.ponowienie,w.wstawiono],[1,false,p.nowe])
  assert.deepEqual(await ok('zapiszPlan',q,ida),{nr:1,ponowienie:true},'drugie kliknięcie nie podwaja planu')
  let tydzien=await x.tydzien(NAST)
  assert.equal(tydzien.jednostki.length,4)
  assert.ok(tydzien.jednostki.every(j=>j.autor==='zawodnik'&&j.stan==='zaplanowany'&&!j.dlaTrenera))
  // Każdy z nich to zwykły własny trening: zmiana, przesunięcie i kopia idą tymi samymi poleceniami.
  const [a,b]=tydzien.jednostki
  await ok('wlasnyTrening',{id:a.id,wersja:tydzien.wersje.wlasny,data:a.data,typ:'Rower',metry:null,minuty:50},ida)
  await ok('przesunTrening',{id:b.id,wersja:tydzien.wersje.wlasny+1,data:'2027-01-03'},ida)
  tydzien=await x.tydzien(NAST)
  assert.deepEqual([tydzien.jednostki[0].typ,tydzien.jednostki.filter(j=>j.data==='2027-01-03').some(j=>j.id===b.id)],['Rower',true])
  assert.equal(await x.st('zapiszPlan',{...q,klucz:ID(2)},ida),409,'kalendarz zmienił się po sprawdzeniu')
  const c=await ok('cofnijPlan',{nr:1},ida)
  assert.deepEqual([c.odwolano,c.zostalo,c.ponowienie],[p.nowe-2,2,false],'zmienione przez osobę zostaje')
  assert.equal((await ok('cofnijPlan',{nr:1},ida)).ponowienie,true)
  assert.equal((await x.tydzien(NAST)).jednostki.length,2)
  await x.restart()
  const l=await ok('mojePlany',{},await x.wejdz('ida'))
  assert.deepEqual([l.plany.length,l.plany[0].cofnieto,l.plany[0].nazwa],[1,true,'10 km · 2027-02-28'])
})

test('zapis zgadza się z podglądem, a złe dane i cudze ręce dostają odmowę',async t=>{
  const x=await klub(t),{ok}=x.s,ida=x.ida,[,q]=await x.zapisz(ida)
  for(const o of [{km:31},{dniWTygodniu:5},{kolizje:'pomin'},{podpis:'x'}])assert.equal(await x.st('zapiszPlan',{...q,...o},ida),409,JSON.stringify(o))
  for(const o of [{dystans:'100k'},{dniWTygodniu:7},{tempo:50},{km:0},{dataStartu:'2027-02-30'},{cel:0},{bol:4},{kolizje:'nadpisz'},{klucz:'x'},{cel:'ania'},{konto:'ania'}])assert.equal(await x.st('zapiszPlan',{...q,...o},ida),400,JSON.stringify(o))
  const zle=await ok('podgladPlanu',{...DANE,dystans:'marathon',dataStartu:'2027-01-10',kolizje:'dodaj'},ida)
  assert.ok(!zle.ok&&zle.powod.length>20,'za mało czasu to odmowa z wyjaśnieniem')
  assert.equal(await x.st('zapiszPlan',{...q,dystans:'marathon',dataStartu:'2027-01-10'},ida),409)
  const piotr=await x.wejdz('piotr','trener')
  for(const [typ,d] of [['podgladPlanu',{...DANE,kolizje:'dodaj'}],['zapiszPlan',q],['kopiujTydzien',{z:PON,do:NAST,procent:100,kolizje:'dodaj',klucz:ID(3),wersja:0}],['cofnijPlan',{nr:1}],['mojePlany',{}],['zapiszStart',{id:ID(1),wersja:0,nazwa:'Bieg',dzien:NAST,metry:5000,cel:null}],['usunStart',{id:ID(1),wersja:1}]])
    assert.equal(await x.st(typ,d,piotr),403,typ)
  await ok('zapiszPlan',q,ida)
  assert.equal(await x.st('cofnijPlan',{nr:1},await x.wejdz('ela')),404,'cudzego planu nie widać')
  // Odpowiedź o bólu jest daną o zdrowiu: bez zgody zapis jej nie przyjmie, a po zgodzie nigdzie nie zostaje.
  const [bez,zBolem]=[await ok('podgladPlanu',{...DANE,kolizje:'pomin'},await x.wejdz('ela')),await ok('podgladPlanu',{...DANE,bol:2,kolizje:'pomin'},await x.wejdz('ela'))]
  assert.notEqual(bez.podpis,zBolem.podpis)
})

test('zajęte dni: pominięcie, zastąpienie i dzień wolny, a plan trenera zostaje nietknięty',async t=>{
  const x=await klub(t),{ok}=x.s,piotr=await x.wejdz('piotr','trener')
  const dni=(await (async()=>{const [,q]=await x.zapisz(x.ida);await ok('zapiszPlan',q,x.ida);return x.tydzien(NAST)})()).jednostki.map(j=>j.data)
  // Trener zadaje bieg w dniu, który generator też chce zająć. Inaczej próba nie zobaczy, czy „pomiń” omija jego dni.
  const dzienTrenera=dni[2]
  await ok('zlecBieg',{cel:'ania',id:null,data:dzienTrenera,typ:'Długi bieg',metry:12000,wersja:0},piotr)
  const ania=await x.wejdz('ania'),wzor=await ok('podgladPlanu',{...DANE,kolizje:'dodaj'},ania)
  await ok('wlasnyTrening',wlasny(dni[0],0,{typ:'Dzień wolny',metry:null,minuty:null}),ania)
  await ok('wlasnyTrening',wlasny(dni[1],1,{typ:'Rower',metry:null,minuty:40}),ania)
  const dodaj=await ok('podgladPlanu',{...DANE,kolizje:'dodaj'},ania)
  assert.deepEqual([dodaj.twarde.map(w=>w.data),dodaj.zajete,dodaj.zTrenerem],[[dni[0]],[dni[0],dni[1]],1])
  assert.equal(await x.st('zapiszPlan',{...DANE,kolizje:'dodaj',klucz:ID(1),wersja:2,podpis:dodaj.podpis},ania),409,'dzień wolny stoi sam')
  const pomin=await ok('podgladPlanu',{...DANE,kolizje:'pomin'},ania)
  assert.equal(pomin.pominiete,3,'pomijamy też dzień trenera')
  const [z,q]=await x.zapisz(ania,{kolizje:'zastap'})
  assert.deepEqual([z.zastapione,z.nowe],[2,wzor.nowe])
  assert.equal(await x.st('zapiszPlan',{...q,wersja:q.wersja-1},ania),409,'podgląd sprzed zmiany planu na drugim urządzeniu')
  await ok('zapiszPlan',q,ania)
  const tydzien=await x.tydzien(NAST,ania)
  assert.deepEqual(tydzien.jednostki.filter(j=>j.autor==='trener').map(j=>[j.data,j.typ,j.metry]),[[dzienTrenera,'Długi bieg',12000]])
  assert.ok(tydzien.jednostki.filter(j=>j.autor==='zawodnik').every(j=>j.dlaTrenera),'trener ze zgodą widzi nowy plan')
  assert.equal((await ok('tydzienPlanu',{cel:'ania',od:NAST},await x.wejdz('piotr','trener'))).jednostki.length,tydzien.jednostki.length)
  const c=await ok('cofnijPlan',{nr:1},ania)
  assert.deepEqual([c.przywrocono,(await x.tydzien(NAST,ania)).jednostki.filter(j=>j.autor==='zawodnik').map(j=>j.typ)],[2,['Dzień wolny','Rower']])
})

test('kopia tygodnia: inna objętość, odcinki bez zmian, tylko własne treningi i nic w minionych dniach',async t=>{
  const x=await klub(t),{ok}=x.s,ida=x.ida,odcinki=[{rodzaj:'Interwał',metry:1000,powtorzenia:5,przerwa:200,tempo:230}]
  await ok('wlasnyTrening',wlasny(PON,0),ida)
  await ok('wlasnyTrening',wlasny(SR,1,{typ:'Interwały',metry:5800,odcinki,opis:'Tor'}),ida)
  await ok('wlasnyTrening',wlasny('2026-12-26',2,{typ:'Trening siłowy',metry:null,minuty:40}),ida)
  const q={z:PON,do:NAST,procent:110,kolizje:'pomin',klucz:ID(1),wersja:3}
  assert.deepEqual(await ok('kopiujTydzien',q,ida),{nr:1,ponowienie:false,wstawiono:3,odwolano:0,pominieto:0})
  assert.equal((await ok('kopiujTydzien',q,ida)).ponowienie,true)
  assert.equal(await x.st('kopiujTydzien',{...q,procent:120},ida),409,'ten sam zapis, inna treść')
  assert.deepEqual((await x.tydzien(NAST)).jednostki.map(j=>[j.data.slice(8),j.typ,j.metry??j.minuty,j.opis??null,j.odcinki?.[0].powtorzenia??null]),
    [['28','Spokojny bieg',8800,null,null],['30','Interwały',5800,'Tor',5],['02','Trening siłowy',44,null,null]])
  for(const o of [{do:PON},{z:WT},{procent:201},{procent:29},{do:'2027-01-05'},{cel:'ania'}])assert.equal(await x.st('kopiujTydzien',{...q,klucz:ID(2),wersja:6,...o},ida),400,JSON.stringify(o))
  assert.equal(await x.st('kopiujTydzien',{...q,klucz:ID(2),wersja:6,z:'2027-02-01'},ida),409,'pusty tydzień')
  assert.equal(await x.st('kopiujTydzien',{...q,klucz:ID(2),wersja:6,z:NAST,do:'2026-12-14'},ida),409,'przeszłości nie planujemy')
  // Kopia do trwającego tygodnia omija dni, które minęły.
  const teraz=await ok('kopiujTydzien',{z:NAST,do:PON,procent:100,kolizje:'pomin',klucz:ID(4),wersja:6},ida).catch(e=>e)
  assert.ok(teraz instanceof Error,'wszystkie dni minęły albo są zajęte')
  // Treningu trenera kopia tygodnia nie powiela.
  await ok('zlecBieg',{cel:'ania',id:null,data:WT,typ:'Długi bieg',metry:12000,wersja:0},await x.wejdz('piotr','trener'))
  assert.equal(await x.st('kopiujTydzien',{...q,wersja:0},await x.wejdz('ania')),409)
})

test('wykonanego treningu nie rusza ani zastąpienie, ani cofnięcie',async t=>{
  const x=await klub(t),{ok}=x.s,ida=x.ida
  await ok('wlasnyTrening',wlasny(PON,0),ida)
  await ok('wlasnyTrening',wlasny('2026-12-25',1,{typ:'Rower',metry:null,minuty:60}),ida)
  await ok('kopiujTydzien',{z:PON,do:NAST,procent:100,kolizje:'dodaj',klucz:ID(1),wersja:2},ida)
  x.czas(utc('2026-12-28T18:00:00Z'))
  const s=await x.wejdz('ida')
  await ok('zapiszReczny',{utc:utc('2026-12-28T07:00:00Z'),metry:8100,czas:2700,wersja:0,potwierdzam:true},s)
  assert.equal((await x.tydzien(NAST,s)).jednostki[0].stan,'wykonany')
  const k={z:PON,do:NAST,procent:120,kolizje:'zastap',klucz:ID(2),wersja:4}
  assert.deepEqual(await ok('kopiujTydzien',k,s),{nr:2,ponowienie:false,wstawiono:1,odwolano:1,pominieto:1})
  const c=await ok('cofnijPlan',{nr:1},s)
  assert.deepEqual([c.odwolano,c.zostalo],[0,2])
  assert.deepEqual((await x.tydzien(NAST,s)).jednostki.map(j=>[j.typ,j.metry??j.minuty,j.stan]),[['Spokojny bieg',8000,'wykonany'],['Rower',72,'zaplanowany']])
})

test('cel startowy: zapis, zmiana, usunięcie i przygotowania z planu oraz dziennika, bez zera zamiast braku',async t=>{
  const x=await klub(t),{ok}=x.s,ida=x.ida,q={id:ID(1),wersja:0,nazwa:'Bieg Wiosny',dzien:'2027-01-17',metry:10000,cel:2700}
  assert.deepEqual(await ok('zapiszStart',q,ida),{wersja:1,ponowienie:false})
  assert.deepEqual(await ok('zapiszStart',q,ida),{wersja:1,ponowienie:true})
  assert.equal(await x.st('zapiszStart',{...q,cel:2600},ida),409)
  for(const o of [{nazwa:' Bieg'},{nazwa:''},{nazwa:'a\nb'},{dzien:'2027-02-30'},{metry:50},{metry:10000.5},{cel:900},{cel:20000},{id:'x'},{stan:'zapisany'}])assert.equal(await x.st('zapiszStart',{...q,wersja:1,...o},ida),400,JSON.stringify(o))
  await ok('wlasnyTrening',wlasny(CZW,0),ida)
  await ok('wlasnyTrening',wlasny(CZW,1,{typ:'Rower',metry:null,minuty:30}),ida)
  await ok('zapiszReczny',{utc:utc('2026-12-22T07:00:00Z'),metry:12100,czas:3900,wersja:0,potwierdzam:true},ida)
  await ok('zapiszRekord',{dystans:'5 km',wersja:0,czas:1300,dzien:'2026-11-01'},ida)
  const m=await ok('mojeStarty',{},ida),p=m.przygotowania[0]
  assert.deepEqual([m.starty.length,m.starty[0].stan,m.starty[0].cel,p.dni,p.tygodnie.length],[1,'plan',2700,25,12])
  assert.deepEqual(p.tygodnie.at(-4),{od:PON,trwa:true,plan:{jednostek:2,metry:8000},wykonano:{jednostek:0,biegow:1,metry:12100,najdluzszy:12100}})
  assert.equal(p.tygodnie.at(-3).wykonano,null,'tydzień, który nie nadszedł, nie ma zera')
  assert.equal(m.prognozy.find(w=>w.dystans==='10 km').zrodlo.dystans,'5 km')
  assert.equal(m.prognozy.find(w=>w.dystans==='maraton').od,null)
  await ok('zapiszStart',{...q,wersja:1,dzien:'2026-12-01'},ida)
  assert.deepEqual((await ok('mojeStarty',{},ida)).przygotowania,[],'miniony start nie ma odliczania')
  assert.equal(await x.st('usunStart',{id:ID(1),wersja:1},ida),409)
  assert.deepEqual([await ok('usunStart',{id:ID(1),wersja:2},ida),await ok('usunStart',{id:ID(1),wersja:2},ida)],[{usunieto:true},{usunieto:false}])
})

test('start widzi trener ze zgodą na plan, od zapisu w okresie tej zgody. Nikt inny',async t=>{
  const x=await klub(t),{ok}=x.s,ania=await x.wejdz('ania'),q={id:ID(1),wersja:0,nazwa:'Bieg Wiosny',dzien:'2027-03-21',metry:21098,cel:null}
  await ok('zapiszStart',q,ania)
  const piotr=await x.wejdz('piotr','trener'),m=await ok('mojeStarty',{cel:'ania'},piotr)
  assert.deepEqual([m.starty.map(w=>w.nazwa),m.podopieczny],[['Bieg Wiosny'],'Konto ania'])
  assert.doesNotMatch(JSON.stringify(m),/odbiorca|piotr/)
  assert.deepEqual((await ok('mojeStarty',{cel:'ela'},piotr)).starty,[])
  for(const [cel,s] of [['ida',piotr],['ania',await x.wejdz('tola','trener')]])assert.equal(await x.st('mojeStarty',{cel},s),403)
  assert.equal(await x.st('mojeStarty',{cel:'ania'},await x.wejdz('ela')),403)
  assert.deepEqual((await ok('mojeStarty',{},await x.wejdz('ela'))).starty,[])
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan']})
  assert.equal(await x.st('mojeStarty',{cel:'ania'},await x.wejdz('piotr','trener')),403)
  x.g.udzielZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['plan'],tekst:'proba-zgody'})
  assert.deepEqual((await ok('mojeStarty',{cel:'ania'},await x.wejdz('piotr','trener'))).starty,[],'nowa zgoda nie odsłania tego, co było wcześniej')
  await ok('zapiszStart',{...q,wersja:1,cel:6300},await x.wejdz('ania'))
  assert.equal((await ok('mojeStarty',{cel:'ania'},await x.wejdz('piotr','trener'))).starty.length,1)
})
