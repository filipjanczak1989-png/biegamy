import {fileURLToPath} from 'node:url'
process.env.TZ='Europe/Warsaw'
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,mkdtempSync,rmSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {dirname,join} from 'node:path'
import {tmpdir} from 'node:os'
import {DatabaseSync} from 'node:sqlite'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {przedPowrotem,raport,stanPrzeliczenia,wlacz,wstrzymaj,wycofaj} from './heritage/przeliczenie.mjs'
import {odciski,proba,przelicz,zmienione} from './przelicz-odznaki.mjs'
import {jazdyZZegarka} from './heritage/jazdy.mjs'
import {noweZdarzenia} from './widok-rozmow.mjs'
import {jestPostgres} from './supabase-test/postgres.mjs'
import {otworzOne,wczytaj} from './migracja/wczytaj.mjs'
import {opis,rozlicz} from './migracja/rozliczenie.mjs'
import {MIN,TERAZ,ath,scena} from './migracja/swiat-probny.mjs'
// Decyzja „według daty treningu, z całej historii” na prawdziwym serwerze One przez HTTP. Wszystkie konta i treści zmyślone.
const T=utc('2026-12-23T17:00:00Z'),baza=(p,f)=>{const db=new DatabaseSync(p,{timeout:5000});try{return f(db)}finally{db.close()}}
const swiatO=t=>swiat(t,{teraz:T,srodowisko:{beta:'Zamknięta Beta'}})
async function biegi(x,s,lista){let {wersja}=await x.dziennik(s);for(const [start,metry=5000,czas=1800] of lista){await x.s.ok('zapiszReczny',{utc:utc(start),metry,czas,wersja,potwierdzam:true},s);wersja=(await x.dziennik(s)).wersja}}
const LISTOPAD=[['2026-11-02T10:00:00Z',21000,7000],['2026-11-04T10:00:00Z',21000,7000],['2026-11-07T10:00:00Z',10000,3500],['2026-11-08T10:00:00Z',10000,3500]]
const medale=x=>baza(x.s.pliki.heritage,db=>db.prepare('SELECT konto,id,nr,czas FROM heritage_medale ORDER BY konto,id').all().map(w=>({...w})))
const ma=(x,konto='ania')=>new Map(medale(x).filter(m=>m.konto===konto).map(m=>[m.id,new Date(m.czas).toISOString().slice(0,10)]))
const her=(x,fn)=>baza(x.s.pliki.heritage,fn),skrzynka=async(x,s)=>(await x.s.ok('zdarzenia',{},s)).zdarzenia
const przeczytajWszystko=async(x,s)=>{for(const z of await skrzynka(x,s))if(z.nowa)await x.s.ok('zdarzenia',{nr:z.nr},s)}

test('samo wgranie niczego nie zmienia; po włączeniu wracają odznaki z datą treningu i jedno podsumowanie',async t=>{
  const x=await swiatO(t),ania=await x.wejdz('ania');await biegi(x,ania,LISTOPAD);await x.sport(ania);await przeczytajWszystko(x,ania)
  assert.ok(!ma(x).has('60km_tydzien'),'dziś przepada');const przed=medale(x)
  her(x,db=>wlacz(db,T));x.czas(T+60000);const s=await x.sport(ania),m=ma(x)
  assert.deepEqual(['60km_tydzien','40km_tydzien','50km_miesiaca','weekend_runner'].map(id=>m.get(id)),['2026-11-08','2026-11-04','2026-11-07','2026-11-08']);assert.ok(!m.has('80km_tydzien'))
  assert.deepEqual(medale(x).filter(m=>przed.some(p=>p.konto===m.konto&&p.id===m.id)),przed,'wcześniejsze bez zmian');assert.ok(s.historia.some(b=>b.id==='60km_tydzien'))
  const nowe=(await skrzynka(x,ania)).filter(z=>z.nowa);assert.deepEqual(nowe.map(z=>z.typ),['Odzyskane osiągnięcia']);const [z]=nowe
  assert.equal(z.odznaki.length,medale(x).length-przed.length);assert.deepEqual(z.odznaki.find(o=>o.id==='60km_tydzien'),{id:'60km_tydzien',nazwa:'60 km / tydzień',dzien:'2026-11-08'})
  assert.equal((await x.s.ok('powiadomienia',{},ania)).spolecznosc,1);await x.s.ok('zdarzenia',{nr:z.nr},ania);assert.equal((await x.s.ok('powiadomienia',{},ania)).spolecznosc,0)
  // Bieżąca odznaka po włączeniu powiadamia jak zwykle.
  x.czas(utc('2026-12-24T17:00:00Z'));const jutro=await x.wejdz('ania');await biegi(x,jutro,[['2026-12-24T08:00:00Z',22000,8000]]);await x.sport(jutro)
  const po=(await skrzynka(x,jutro)).filter(z=>z.nowa).map(z=>z.typ);assert.ok(po.includes('Zdobyta odznaka')&&!po.includes('Odzyskane osiągnięcia'),po.join())
})
test('ekran pokazuje podsumowanie jako jeden wiersz z listą i przyciskiem do gabloty',()=>{
  const slowa=[],el=(p,tag,t='')=>{slowa.push(tag+':'+t);return {}},guziki=[]
  noweZdarzenia({},[{nr:'1',typ:'Odzyskane osiągnięcia',nowa:true,odznaki:[{id:'a',nazwa:'60 km / tydzień',dzien:'2026-11-08'},{id:'b',nazwa:'Weekend runner',dzien:'2026-11-08'}]}],{el,przycisk:(p,t)=>guziki.push(t),przeczytaj(){},dalej(){},odznaki(){}})
  assert.deepEqual(slowa.filter(s=>/^(p|summary|li):/.test(s)),['p:Odzyskane osiągnięcia','summary:Odznaki z dawnych treningów · 2','li:60 km / tydzień · 08.11.2026','li:Weekend runner · 08.11.2026']);assert.equal(guziki[0],'Zobacz odznaki')
})
test('tydzień na przełomie roku, późny import i korekta',async t=>{
  const x=await swiatO(t);let ania=await x.wejdz('ania');await biegi(x,ania,[['2026-12-22T10:00:00Z',5000,1800]]);await x.sport(ania);her(x,db=>wlacz(db,T))
  x.czas(utc('2027-02-10T10:00:00Z'));ania=await x.wejdz('ania');await biegi(x,ania,[['2027-01-03T10:00:00Z',66000,24000],['2026-12-28T10:00:00Z',14000,5000]]);await x.sport(ania)
  assert.equal(ma(x).get('80km_tydzien'),'2027-01-03')
  const w=(await x.dziennik(ania)).historia.find(h=>h.wersje.at(-1).metry===66000);await x.s.ok('koryguj',{wersja:(await x.dziennik(ania)).wersja,id:w.id,dostawca:w.dostawca,operacja:'wycofaj'},ania)
  const s=await x.sport(ania);assert.ok(ma(x).has('80km_tydzien'),'zdobyta zostaje');assert.ok(!s.spelnione.includes('80km_tydzien'))
})
test('jeden wysiłek z dwóch urządzeń i jazda zapisana jako bieg liczą się poprawnie',async t=>{
  const x=await swiatO(t),ania=await x.wejdz('ania'),ela=await x.wejdz('ela');await biegi(x,ania,[['2026-11-03T10:00:00Z',25000,9000]]);await biegi(x,ela,[['2026-11-03T10:00:00Z',25000,9000]])
  const dopisz=(konto,id,start,metry,czas)=>baza(x.s.pliki.klub,db=>{const w=JSON.parse(db.prepare('SELECT zapis FROM przyjete_importy WHERE konto=?').get(konto).zapis);db.prepare('INSERT INTO przyjete_importy(org,konto,dostawca,id,wersja,zapis) VALUES(?,?,?,?,?,?)').run('bm',konto,'intervals',id,1,JSON.stringify({...w,id,dostawca:'intervals',zrodlo:'sprzet',utc:utc(start),metry,czas,ruch:null}))})
  dopisz('ania','z1','2026-11-03T10:00:30Z',25300,9010);dopisz('ela','z2','2026-11-05T10:00:00Z',30000,4300)
  // Ela: zegarek zapisał ten sam czas jako rower.
  baza(x.s.pliki.klub,db=>{db.exec('CREATE TABLE IF NOT EXISTS intervals_aktywnosci(org TEXT,konto TEXT,id TEXT,stan TEXT,podpis TEXT,dzien TEXT,dane TEXT,kolizje TEXT,brak INTEGER)');db.prepare('INSERT INTO intervals_aktywnosci VALUES(?,?,?,?,?,?,?,?,?)').run('bm','ela','r1','inna','','2026-11-05',JSON.stringify({nazwa:'Rower',utc:utc('2026-11-05T10:00:10Z'),czas:4300,metry:30100}),null,null)})
  her(x,db=>wlacz(db,T));x.czas(T+1000);await x.sport(ania);await x.sport(ela)
  assert.deepEqual([ma(x).has('20km_tydzien'),ma(x).has('40km_tydzien')],[true,false]);assert.deepEqual([ma(x,'ela').has('20km_tydzien'),ma(x,'ela').has('40km_tydzien')],[true,false])
})
test('bieżący tydzień po włączeniu: dawna reguła nie dubluje biegu z dwóch urządzeń, a wycofanie zostawia to, co dałaby sama',async t=>{
  const x=await swiatO(t),ania=await x.wejdz('ania');await biegi(x,ania,[['2026-12-22T10:00:00Z',25000,9000]])
  baza(x.s.pliki.klub,db=>{const w=JSON.parse(db.prepare("SELECT zapis FROM przyjete_importy WHERE konto='ania'").get().zapis);db.prepare('INSERT INTO przyjete_importy(org,konto,dostawca,id,wersja,zapis) VALUES(?,?,?,?,?,?)').run('bm','ania','intervals','z1',1,JSON.stringify({...w,id:'z1',dostawca:'intervals',zrodlo:'sprzet',utc:utc('2026-12-22T10:00:30Z'),metry:25300,czas:9010,ruch:null}))})
  her(x,db=>wlacz(db,T));x.czas(T+1000);await x.sport(ania)
  assert.deepEqual([ma(x).has('20km_tydzien'),ma(x).has('40km_tydzien')],[true,false])
  her(x,db=>wycofaj(db,T+2000,{potwierdzam:true}));assert.ok(ma(x).has('20km_tydzien'),'tę odznakę dałaby też dawna reguła')
})
test('jazda usunięta przez osobę z dziennika niczego nie wstrzymuje',()=>{
  const db=new DatabaseSync(':memory:'),czytaj=jazdyZZegarka(db),p={kontekst:()=>({org:'bm',konto:'ela',rola:'zawodnik'})};assert.deepEqual(czytaj(p,'s'),[])
  db.exec('CREATE TABLE intervals_aktywnosci(org TEXT,konto TEXT,id TEXT,stan TEXT,dane TEXT,brak INTEGER);CREATE TABLE aktywnosci(org TEXT,konto TEXT,id TEXT,wersja INTEGER,aktywna INTEGER,zegarek TEXT)')
  for(const id of ['r1','r2'])db.prepare("INSERT INTO intervals_aktywnosci VALUES('bm','ela',?,'inna',?,NULL)").run(id,JSON.stringify({nazwa:'Rower',utc:T,czas:id==='r1'?100:200}))
  const w=db.prepare("INSERT INTO aktywnosci VALUES('bm','ela','a1',?,?,'r1')");w.run(1,1);assert.equal(czytaj(p,'s').length,2);w.run(2,0);assert.deepEqual(czytaj(p,'s'),[{utc:T,czas:200}])
})
test('przerwanie w połowie, ponowne uruchomienie, wstrzymanie i wycofanie; wyniki akcji bez zmian',async t=>{
  const x=await swiatO(t),ania=await x.wejdz('ania'),ela=await x.wejdz('ela'),katalog=dirname(x.s.pliki.heritage);await biegi(x,ania,LISTOPAD);await biegi(x,ela,LISTOPAD);await x.sport(ania);await x.sport(ela)
  // Zamknięta akcja z zamrożonym wynikiem i ręczna decyzja rozjemcy.
  her(x,db=>{db.exec('CREATE TABLE zamrozony_wynik_akcji(id TEXT,metry INTEGER)');db.prepare('INSERT INTO zamrozony_wynik_akcji VALUES(?,?)').run('mikolajkowy',123456)})
  const przed=medale(x),d0=odciski(katalog);await x.s.stop()
  her(x,db=>wlacz(db,T+1));const zegar=()=>T+5000
  await assert.rejects(przelicz(katalog,{zegar,poKoncie:w=>{if(w.kont===1)throw Error('brak prądu')}}),/brak prądu/)
  const polowa=her(x,raport);assert.equal(polowa.osob,1)
  // Drugie włączenie po przerwie nie przesuwa granicy.
  her(x,db=>assert.equal(wlacz(db,T+4000).od,T+1));await przelicz(katalog,{zegar});const r=her(x,raport),m1=medale(x);assert.equal(r.osob,2);assert.equal(r.odzyskanych,2*polowa.odzyskanych)
  await przelicz(katalog,{zegar});assert.deepEqual(medale(x),m1);assert.deepEqual(zmienione(d0,odciski(katalog)),[])
  her(x,db=>db.exec("CREATE TRIGGER stop BEFORE DELETE ON heritage_odzyskane WHEN old.konto='ela' BEGIN SELECT RAISE(ABORT,'przerwane'); END"))
  assert.throws(()=>her(x,db=>wycofaj(db,T+5500,{potwierdzam:true})),/przerwane/);assert.deepEqual(medale(x),m1,'przerwane wycofanie nic nie usuwa');her(x,db=>db.exec('DROP TRIGGER stop'))
  her(x,db=>{db.prepare("INSERT INTO heritage_decyzje(org,konto,id,stan,czas,autor,powod) VALUES('bm','ela','60km_tydzien','ważna',?,'ewa','próba')").run(T+5600);assert.throws(()=>wycofaj(db,T+6000),e=>e.kod===400);assert.equal(wstrzymaj(db,T+6000).stan,'wstrzymane')})
  assert.deepEqual(medale(x),m1,'wstrzymanie zostawia odznaki')
  const w=her(x,db=>wycofaj(db,T+7000,{potwierdzam:true}));assert.deepEqual(w,{usuniete:r.odzyskanych-1,zostaly:1});assert.deepEqual(medale(x).filter(m=>!(m.konto==='ela'&&m.id==='60km_tydzien')),przed)
  assert.deepEqual(her(x,db=>wycofaj(db,T+8000,{potwierdzam:true})),{usuniete:0,zostaly:0});await przelicz(katalog,{zegar:()=>T+9000});assert.equal(medale(x).length,przed.length+1,'po wycofaniu działają dawne reguły')
  her(x,db=>wlacz(db,T+10000));await przelicz(katalog,{zegar:()=>T+11000});assert.deepEqual(medale(x).map(({nr,...m})=>m),m1.map(({nr,...m})=>m),'ponowne włączenie daje ten sam wynik')
  assert.equal(her(x,stanPrzeliczenia).stan,'czynne')
})
test('narzędzie operatora: próba na kopii nie dotyka oryginału, włączenie wymaga kopii',async t=>{
  const x=await swiatO(t),ania=await x.wejdz('ania'),katalog=dirname(x.s.pliki.heritage);await biegi(x,ania,LISTOPAD);await x.sport(ania);await x.s.stop()
  const przed=odciski(katalog),p=await proba(katalog,{zegar:()=>T+5000});assert.equal(p.dobrze,true,JSON.stringify(p));assert.ok(p.odzyskanych>=4);assert.equal(p.wycofanie.usuniete+p.wycofanie.zostaly,p.odzyskanych);assert.deepEqual(odciski(katalog),przed)
  assert.doesNotMatch(JSON.stringify(p),/ania/)
  const tmp=mkdtempSync(join(tmpdir(),'odznaki-test-'));t.after(()=>rmSync(tmp,{recursive:true,force:true}))
  const uruchom=(...a)=>spawnSync(process.execPath,['--no-warnings',fileURLToPath(new URL('./przelicz-odznaki.mjs',import.meta.url)),katalog,...a],{encoding:'utf8',env:{...process.env,TZ:'Europe/Warsaw'}})
  assert.equal(uruchom('wlacz').status,2);assert.deepEqual(odciski(katalog),przed)
  const kopia=join(tmp,'przed.sqlite'),r=uruchom('wlacz','--kopia',kopia);assert.equal(r.status,0,r.stderr);assert.ok(existsSync(kopia));assert.equal(JSON.parse(r.stdout).stan,'czynne')
  assert.equal(uruchom('wycofaj','--kopia',join(tmp,'b.sqlite')).status,2,'bez potwierdzenia');assert.equal(uruchom('wycofaj','--kopia',kopia,'--potwierdzam').status,1,'kopii nie nadpisujemy')
})
test('po przejściu z BiegaMy.run: dawne odznaki i zamknięty Bieg Mikołajkowy bez zmian, a rozliczenie przejścia dalej się zgadza',{skip:jestPostgres?false:'brak Postgresa na tym komputerze',timeout:120000},async()=>{
  const s=scena()
  try{
    const A=s.eksportuj(),katalog=s.nowy(),zegar=()=>TERAZ+10*MIN,pozniej=()=>TERAZ+20*MIN;await wczytaj({paczka:A.paczka,katalog,wlasciciel:ath('trener'),zegar})
    const czytaj=sql=>baza(join(katalog,'heritage.sqlite'),db=>db.prepare(sql).all().map(w=>({...w}))),dawne=()=>czytaj('SELECT * FROM heritage_medale WHERE nr<0 ORDER BY konto,id')
    const akcje=async()=>{const one=otworzOne(katalog,{zegar:pozniej});try{const {org,konto}=baza(one.pliki.klub,db=>db.prepare('SELECT org,konto FROM dawne_osoby WHERE zrodlo=?').get(ath('ala')));const id=one.p.otworz(konto,org,'zawodnik');return JSON.stringify(await one.spolecznosc({id,rewizja:one.p.kontekst(id).rewizja},{typ:'akcje'}))}finally{one.zamknij()}}
    const p=await proba(katalog,{zegar:pozniej});assert.equal(p.dobrze,true,JSON.stringify(p));assert.ok(p.konta.kont>0)
    await przelicz(katalog,{zegar:pozniej});const d=dawne(),a=await akcje(),o=odciski(katalog);assert.ok(d.length);assert.match(a,/Mikołajkowy/)
    baza(join(katalog,'heritage.sqlite'),db=>wlacz(db,pozniej()));await przelicz(katalog,{zegar:()=>TERAZ+30*MIN})
    assert.deepEqual(dawne(),d);assert.equal(await akcje(),a);assert.deepEqual(zmienione(o,odciski(katalog)),[]);const r=rozlicz({paczka:A.paczka,katalog});assert.ok(r.ok,opis(r))
  }finally{s.zamknij()}
})

test('powrót do 1.4.6: bez włączenia baza nie ma nowych tabel, a po „przed-powrotem” znów ich nie ma. Odznaki zostają i nie wracają drugi raz',async t=>{
  const x=await swiatO(t),ania=await x.wejdz('ania'),nowe=()=>her(x,db=>db.prepare("SELECT name FROM sqlite_master WHERE name IN ('heritage_przeliczenia','heritage_odzyskane')").all().length)
  await biegi(x,ania,LISTOPAD);await x.sport(ania)
  assert.equal(nowe(),0)
  her(x,db=>wlacz(db,T));x.czas(T+60000);await x.sport(ania)
  const m=medale(x);assert.ok(ma(x).has('60km_tydzien'));assert.equal(nowe(),2)
  assert.ok(her(x,przedPowrotem).odzyskanych>0);assert.equal(nowe(),0)
  x.czas(T+120000);await x.sport(ania);assert.deepEqual(medale(x),m)
  her(x,db=>wlacz(db,T+130000));x.czas(T+180000);await x.sport(ania);assert.deepEqual(medale(x),m)
  assert.equal(her(x,raport).odzyskanych,0)
})
