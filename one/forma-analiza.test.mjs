import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {forma,punkty,obciazenie,tygodnie,profil,zDziennika,prognozy,sygnaly,trendPomiaru,wagi,rodzajWagi} from './forma.mjs'
import {czasZTekstu} from './analiza.mjs'
import {AKTYWNOSCI,BIEGI} from './rodzaje.mjs'
import {RODZAJE_BIEGU} from './terminy.mjs'
import {FORMA_EFFORT_FACTORS} from '../supabase/functions/_shared/reguly-treningow.mjs'

const DZIS='2026-12-23'
const d=n=>new Date(Date.parse(DZIS)+n*86400000).toISOString().slice(0,10)
const bieg=(n,o={})=>({dostawca:'reczny',id:'b'+n,dzien:d(n),grupa:'bieg',rodzaj:'Spokojny',metry:10000,czas:3000,ruch:null,...o})
const codziennie=(od,o)=>Array.from({length:-od+1},(_,i)=>bieg(od+i,o))
const NR=n=>String(n).padStart(32,'0')

test('punkty: minuty ruchu razy waga rodzaju, a bez rodzaju lub czasu nie ma liczby',()=>{
  assert.deepEqual([punkty(bieg(0)),punkty(bieg(0,{ruch:2400})),punkty(bieg(0,{rodzaj:'Interwały'})),punkty(bieg(0,{rodzaj:null})),punkty(bieg(0,{rodzaj:'Coś nowego'})),punkty(bieg(0,{czas:0}))],[75,60,225,null,null,null])
  // Każdy rodzaj, który da się zapisać w dzienniku albo w planie, ma wagę ze wspólnej tabeli.
  for(const n of [...BIEGI,...Object.keys(AKTYWNOSCI),...RODZAJE_BIEGU])assert.ok(Object.hasOwn(FORMA_EFFORT_FACTORS,rodzajWagi(n)),n)
  assert.ok(Object.values(wagi()).every(w=>w>0))
  assert.deepEqual(obciazenie([bieg(0),bieg(0,{rodzaj:null}),bieg(-9)],d(-6),DZIS),{punkty:75,treningi:2,bezPunktow:1,dni:1})
})

test('CTL, ATL i TSB: znane wartości, niezmienna przeszłość i odmowa przy brakach',()=>{
  // Stałe obciążenie: obie średnie stoją na tej samej liczbie, a różnica wynosi zero.
  const stale=forma(codziennie(-60),[],DZIS)
  assert.deepEqual([stale.stan,stale.dzis,stale.opis,stale.seria.length,stale.od],['policzona',{dzien:DZIS,ctl:75,atl:75,tsb:0},'neutralna',20,d(-60)])
  // Tydzień bez treningu po stałym obciążeniu: ręcznie policzony spadek 75·(1−1/42)^7 i 75·(1−1/7)^7.
  const przerwa=forma(codziennie(-60).filter(w=>w.dzien<=d(-7)),[],DZIS)
  assert.deepEqual([przerwa.dzis.ctl,przerwa.dzis.atl],[Math.round(750*(41/42)**7)/10,Math.round(750*(6/7)**7)/10])
  // Ten sam dzień ma tę samą formę, gdy patrzymy na niego dziś i gdy patrzyliśmy wtedy.
  const mieszane=codziennie(-90).map((w,i)=>({...w,czas:1800+600*(i%5)}))
  assert.deepEqual(forma(mieszane,[],DZIS).seria.find(v=>v.dzien===d(-10)),forma(mieszane,[],d(-10)).dzis)
  assert.deepEqual([forma([],[],DZIS).stan,forma(codziennie(-40),[],DZIS).stan,forma(codziennie(-40),[],DZIS).pelnaOd,forma(codziennie(-41),[],DZIS).stan],['brak wpisów','za krótko',d(1),'policzona'])
  // Dawny blok sprzed długiej dziury nie udaje bazy.
  assert.equal(forma([...codziennie(-20),bieg(-200),bieg(-199)],[],DZIS).stan,'za krótko')
  assert.equal(forma(codziennie(-80).filter(w=>w.dzien<d(-14)),[],DZIS).stan,'cisza')
  // Jeden bieg bez rodzaju albo jedna nierozliczona jednostka planu zatrzymuje liczbę i mówi, co uzupełnić.
  const bez=forma([...codziennie(-60),bieg(-3,{id:'x',rodzaj:null})],[{id:7,data:d(-2),stan:'brak danych'},{id:8,data:d(-2),stan:'niewykonany'}],DZIS)
  assert.deepEqual([bez.stan,bez.dzis,bez.braki],['braki',undefined,[{dzien:d(-2),co:'plan',jednostka:7},{dzien:d(-3),co:'rodzaj',dostawca:'reczny',id:'x'}]])
  const stary=forma([...codziennie(-60),bieg(-50,{rodzaj:null})],[],DZIS)
  assert.deepEqual([stary.stan,stary.starszeBraki],['policzona',1])
})

test('profil, rekordy i prognozy mają podstawę, a bez niej milczą',()=>{
  assert.equal(profil([],DZIS),null)
  assert.deepEqual(profil([bieg(-1)],DZIS),{tygodni:0})
  // 21 grudnia to poniedziałek. Trzy pełne tygodnie przed nim, w środkowym nie było biegania.
  const p=profil([bieg(-23),bieg(-20,{metry:20000,rodzaj:'Długi'}),bieg(-9),bieg(-8,{metry:null}),bieg(-7),bieg(0)],DZIS)
  assert.deepEqual([p.od,p.do,p.tygodni,p.biegow,p.bezDystansu,p.metryTygodnia,p.najdluzszy.metry,p.tempoSpokojne],[d(-23),d(-3),3,5,1,16667,20000,{biegow:3,tempo:300,podstawa:'calosc'}])
  assert.deepEqual(tygodnie([bieg(0),bieg(-1,{metry:null})],DZIS,2).map(t=>[t.od,t.trwa,t.metry,t.bezDystansu,t.punkty]),[[d(-9),false,0,0,0],[d(-2),true,10000,1,150]])
  // Bieg krótszy niż dystans albo dłuższy o ponad 2% nie jest rekordem na tym dystansie.
  assert.deepEqual(zDziennika([bieg(0,{metry:9990,czas:2000}),bieg(-1,{metry:10201,czas:2000}),bieg(-2,{metry:10200,czas:2700}),bieg(-3,{metry:10000,czas:2701}),bieg(-4,{metry:5000,czas:1200,grupa:'rower'})]),
    {'10 km':{czas:2700,dzien:d(-2),metry:10200,dostawca:'reczny',id:'b-2'}})
  const l=prognozy([{dystans:'10 km',czas:2700,dzien:d(-30),skad:'dziennik'},{dystans:'maraton',czas:14000,dzien:d(-300),skad:'wpisany'},{dystans:'5 km',czas:1200,dzien:null,skad:'wpisany'}],DZIS)
  assert.deepEqual(l.map(x=>[x.dystans,x.od,x.do]),[['5 km',Math.round(2700*.5**1.091),Math.round(2700*.5**1.06)],['10 km',null,undefined],['półmaraton',Math.round(2700*2.10975**1.06),Math.round(2700*2.10975**1.091)],['maraton',null,undefined]])
  assert.deepEqual([czasZTekstu('45:30','10 km'),czasZTekstu('1:45:10','półmaraton'),czasZTekstu('1:45','półmaraton'),czasZTekstu('około 45','10 km'),czasZTekstu(null,'10 km')],[2730,6310,null,null,null])
})

test('sygnały niosą liczby i nie wychodzą z pustych danych',()=>{
  assert.deepEqual(sygnaly({wpisy:[],dzis:DZIS}),[])
  const baza=[-10,-12,-17,-19,-24,-26,-31,-33].map(n=>bieg(n))
  assert.deepEqual(sygnaly({wpisy:[...baza,bieg(0),bieg(-2),bieg(-4)],dzis:DZIS}),[{rodzaj:'szybki wzrost kilometrów',metry:30000,srednia:20000}])
  assert.deepEqual(sygnaly({wpisy:[...baza,bieg(0),bieg(-2),bieg(-4,{metry:6000})],dzis:DZIS}),[],'równo 130% to jeszcze nie sygnał')
  assert.deepEqual(sygnaly({wpisy:[...baza.slice(0,6),bieg(0),bieg(-2),bieg(-4)],dzis:DZIS}),[],'bez czterech tygodni z bieganiem nie ma porównania')
  assert.deepEqual(sygnaly({wpisy:[-15,-17,-20,-22,-25,-27,-30,-33].map(n=>bieg(n)),dzis:DZIS}),[{rodzaj:'nagła przerwa',ostatni:d(-15)}])
  const oceny=[{dzien:d(-1),feel:'bad'},{dzien:d(-5),feel:'bad'},{dzien:d(-6),feel:'good'},{dzien:d(-20),feel:'bad'}]
  assert.deepEqual(sygnaly({wpisy:[bieg(0)],oceny,dzis:DZIS}),[{rodzaj:'kilka ciężkich treningów',ile:2,ocen:3}])
  assert.deepEqual(sygnaly({wpisy:[bieg(0)],oceny:null,dzis:DZIS}),[])
  assert.deepEqual(sygnaly({wpisy:[bieg(0)],forma:{stan:'policzona',dzis:{tsb:-31},monotonia_7d:2.1,jednostajny:2.1},dzis:DZIS}).map(x=>x.rodzaj),['zmęczenie wyraźnie nad formą','mało zróżnicowany tydzień'])
  const sen=Array.from({length:4},(_,i)=>({dzien:d(-i),sen:480-i*20,hrv:null}))
  assert.deepEqual([trendPomiaru(sen,'sen',DZIS),trendPomiaru(sen,'hrv',DZIS)],[{tydzien:{pomiarow:4,srednia:450},wczesniej:{pomiarow:0,srednia:null}},{tydzien:{pomiarow:0,srednia:null},wczesniej:{pomiarow:0,srednia:null}}])
})

test('zawodnik i trener: ta sama forma, raport okresu, rekordy, sygnały i granice dostępu',async t=>{
  const x=await swiat(t,{teraz:Date.parse('2026-11-01T10:00:00Z'),srodowisko:{beta:'Zamknięta Beta'}}),{ok}=x.s
  x.czas(utc('2026-12-23T17:00:00Z'))
  let ania=await x.wejdz('ania'),piotr=await x.wejdz('piotr','trener')
  assert.deepEqual([(await ok('analiza',{},ania)).forma.stan,(await ok('analiza',{cel:'ania'},piotr)).profil],['brak wpisów',null])
  for(let n=0;n<45;n++)await ok('zapiszAktywnosc',{id:NR(n+1),wersja:0,rodzaj:'Rower',dzien:d(-n),minuty:60,metry:null},ania)
  let a=await ok('analiza',{},ania),b=await ok('analiza',{cel:'ania'},piotr)
  assert.deepEqual([a.forma.stan,a.forma.dzis,b.forma.dzis,b.podopieczny],['policzona',{dzien:DZIS,ctl:60,atl:60,tsb:0},a.forma.dzis,'Konto ania'])
  assert.deepEqual([a.profil.biegow,a.profil.metryTygodnia,a.prognozy.every(z=>z.od===null)],[0,0,true])
  // Bieg z ręki bez rodzaju wstrzymuje formę, a oznaczenie rodzaju ją przywraca.
  await ok('zapiszReczny',{utc:utc('2026-12-22T17:00:00Z'),metry:10000,czas:2700,wersja:0,potwierdzam:true},ania)
  a=await ok('analiza',{},ania)
  assert.deepEqual([a.forma.stan,a.forma.braki[0].co,a.forma.dzis,a.rekordy[1].wyniki[0].czas,a.prognozy[2].zrodlo.dystans],['braki','rodzaj',undefined,2700,'10 km'])
  await ok('rodzajBiegu',{dostawca:a.forma.braki[0].dostawca,id:a.forma.braki[0].id,wersja:0,rodzaj:'Start'},ania)
  assert.equal((await ok('analiza',{},ania)).forma.dzis.ctl>60,true)
  // Rekord wpisany: lepszy czas wygrywa, źródło zostaje, stary ekran i niemożliwe tempo odpadają.
  const r={dystans:'10 km',wersja:0,czas:2600,dzien:'2026-10-04'}
  await ok('zapiszRekord',r,ania)
  assert.equal((await ok('zapiszRekord',r,ania)).ponowienie,true)
  assert.deepEqual((await ok('analiza',{},ania)).rekordy[1].wyniki.map(w=>[w.skad,w.czas]),[['wpisany',2600],['dziennik',2700]])
  for(const [q,k] of [[{...r,czas:2500},409],[{...r,wersja:1,czas:600},400],[{...r,wersja:1,dzien:'2026-12-24'},400],[{...r,dystans:'7 km'},400]])assert.equal(await x.st('zapiszRekord',q,ania),k)
  assert.equal(await x.st('zapiszRekord',{...r,wersja:1},piotr),403)
  await ok('zapiszRekord',{dystans:'10 km',wersja:1,czas:null,dzien:null},ania)
  assert.deepEqual((await ok('analiza',{},ania)).rekordy[1].wyniki.map(w=>w.skad),['dziennik'])
  // Trwający tydzień porównujemy z tymi samymi dniami poprzedniego.
  const w=await ok('raportOkresu',{rodzaj:'tydzien',dzien:DZIS},ania)
  assert.deepEqual([w.okres.od,w.okres.do,w.poprzedni.od,w.poprzedni.do,w.trwa,w.poprzedniPelny],['2026-12-21',DZIS,'2026-12-14','2026-12-16',true,false])
  assert.deepEqual([w.okres.grupy.rower.ile,w.okres.obciazenie,w.poprzedni.obciazenie.punkty],[3,{punkty:405,treningi:4,bezPunktow:0,dni:3},180])
  const m=await ok('raportOkresu',{rodzaj:'miesiac',dzien:'2026-11-20',cel:'ania'},piotr)
  assert.deepEqual([m.okres.od,m.okres.do,m.poprzedni.od,m.poprzedni.do,m.trwa,m.okres.forma.stan],['2026-11-01','2026-11-30','2026-10-01','2026-10-31',false,'za krótko'])
  assert.equal(await x.st('raportOkresu',{rodzaj:'tydzien',dzien:'2026-12-30'},ania),400)
  // Ciężkie treningi: trener wie o nich tylko z ocen pokazanych jemu.
  for(const [n,dlaTrenera] of [[1,true],[2,true],[3,false]])await ok('ocenaTreningu',{dostawca:'aktywnosc',id:NR(n),feel:'bad',comment:'',wersja:0,dlaTrenera},ania)
  const ciezkie=async(q,id)=>(await ok('analiza',q,id)).sygnaly.find(z=>z.rodzaj==='kilka ciężkich treningów')?.ile
  piotr=await x.wejdz('piotr','trener')
  assert.deepEqual([await ciezkie({},ania),await ciezkie({cel:'ania'},piotr)],[3,2])
  assert.ok((await ok('panelTrenera',{},piotr)).osoby.find(o=>o.id==='ania').sygnaly.some(z=>z.rodzaj==='kilka ciężkich treningów'&&z.ile===2))
  // Regeneracja: tylko zawodnik, tylko możliwe wartości, brak pola to brak pomiaru.
  const p={dzien:DZIS,wersja:0,sen:450,hrv:null,tetno:48}
  await ok('zapiszRegeneracje',p,ania)
  assert.deepEqual([(await ok('regeneracja',{},ania)).dni,(await ok('regeneracja',{},ania)).trendy.sen.tydzien],[[{dzien:DZIS,wersja:1,sen:450,hrv:null,tetno:48}],{pomiarow:1,srednia:null}])
  for(const [q,k] of [[{...p,sen:460},409],[{...p,wersja:1,tetno:0},400],[{...p,wersja:1,sen:null,tetno:null},400],[{...p,dzien:'2026-12-24'},400]])assert.equal(await x.st('zapiszRegeneracje',q,ania),k)
  for(const typ of ['regeneracja','zapiszRegeneracje'])assert.equal(await x.st(typ,typ==='regeneracja'?{}:p,piotr),403)
  assert.ok(!JSON.stringify(await ok('analiza',{cel:'ania'},piotr)).includes('hrv'))
  // Obca trenerka i cofnięta zgoda.
  assert.equal(await x.st('analiza',{cel:'ania'},await x.wejdz('tola','trener')),403)
  assert.equal(await x.st('analiza',{cel:'ania'},ania),403)
  await x.restart()
  ania=await x.wejdz('ania')
  assert.equal((await ok('regeneracja',{},ania)).dni.length,1)
  await ok('usunRegeneracje',{dzien:DZIS,wersja:1},ania)
  assert.deepEqual((await ok('regeneracja',{},ania)).dni,[])
  x.g.cofnijZgody('ania',{org:'bm',odbiorca:'piotr',zakresy:['treningi']})
  assert.equal(await x.st('analiza',{cel:'ania'},await x.wejdz('piotr','trener')),403)
})

test('SB2-01: próg monotonii liczy się z wartości dokładnej, zapis nie przeczy sygnałowi, a każdy krok w stronę równych dni podnosi monotonię',async()=>{
  const {maloZroznicowany}=await import('./forma.mjs'),{monotoniaIStrain}=await import('../supabase/functions/_shared/reguly-treningow.mjs')
  // Policzone ręcznie, suma i suma kwadratów: S=215, K=8225; 5·S²=231125 i 28·K=230300. Ponad progiem, choć zapis do 0,1 to „2”.
  assert.deepEqual([maloZroznicowany([40,40,40,40,15,0,40]),monotoniaIStrain([40,40,40,40,15,0,40]).monotonia_7d],[true,2])
  assert.deepEqual([[0,0,0,0,0,0,0],[60,0,0,0,0,0,0],[40,40,40,40,40,0,0],[40,40,40,40,40,40,0],[40,40,40,40,40,40,40]].map(x=>maloZroznicowany(x)),[false,false,false,true,true])
  assert.equal(maloZroznicowany([40,40,40]),false,'za mało dni')
  // Osiem tygodni po siedem dni: ostatni dzień rośnie od zera do średniej, sygnał włącza się raz i już nie gaśnie.
  let bylo=false,wlaczen=0
  for(let x=0;x<=40;x++){
    const jest=maloZroznicowany([40,40,40,40,40,x,x])
    assert.ok(jest||!bylo,'x='+x)
    if(jest&&!bylo)wlaczen++
    bylo=jest
  }
  assert.equal(wlaczen,1)
  const wpisy=Array.from({length:56},(_,i)=>({n:55-i,p:[40,40,40,40,15,0,40][(i)%7]})).filter(o=>o.p).map(o=>({...bieg(-o.n),czas:o.p*60,ruch:null,metry:o.p*200,rodzaj:'Spokojny'})),f=forma(wpisy,[],DZIS)
  assert.equal(f.stan,'policzona')
  if(f.monotonia_7d===2){
    assert.ok(f.jednostajny>2&&f.jednostajny<2.1)
    assert.ok(sygnaly({wpisy,forma:f,dzis:DZIS}).some(s=>s.rodzaj==='mało zróżnicowany tydzień'&&s.monotonia===f.jednostajny))
  }else assert.fail('przykład przestał leżeć przy progu: '+f.monotonia_7d)
})
