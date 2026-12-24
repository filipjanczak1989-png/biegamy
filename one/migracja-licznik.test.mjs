import test,{after,before,mock} from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {jestPostgres} from './supabase-test/postgres.mjs'
import {plikiW} from './hosting/kopie.mjs'
import {opisAktywnosci,zegarekIntervals} from './convergence/intervals.mjs'
import {rozstrzygnijKolizje} from '../supabase/functions/_shared/kolizja-importu.mjs'
import {numerZOne,osobyZOne,treningiZOne} from './migracja/biegi.mjs'
import {licznik} from './migracja/licznik.mjs'
import {powrot} from './migracja/powrot.mjs'
import {opis,rozlicz} from './migracja/rozliczenie.mjs'
import {otworzOne,wczytaj} from './migracja/wczytaj.mjs'
import {uid} from './migracja/stara-probna.mjs'
import {DOBA,MIN,TERAZ,ath,scena} from './migracja/swiat-probny.mjs'

// Akcja „Dla Fabianka” trwa, a część osób biega już w One. Licznik liczy prawdziwa funkcja starej bazy (akcja_km_okna), nie nasza kopia.
const pomin=jestPostgres?false:'brak Postgresa na tym komputerze',H=3600000,T=TERAZ+DOBA
let s
before(()=>mock.timers.enable({apis:['Date'],now:T}))
before(()=>{if(!pomin)s=scena()},{timeout:120000})
after(()=>s?.zamknij())
const naLiczniku=()=>Number(s.pg.zapytaj("select public.akcja_km_okna(id,start,(now() at time zone 'Europe/Warsaw')::date) km from public.akcje where slug='dla-fabianka'")[0].km)
const klub=(k,q,...a)=>{const db=new DatabaseSync(plikiW(k).klub);try{return db.prepare(q)[/^\s*select/i.test(q)?'all':'run'](...a)}finally{db.close()}}
const konto=(k,kto)=>klub(k,'SELECT konto FROM dawne_osoby WHERE zrodlo=?',ath(kto))[0].konto
// Wiersz, jaki zapisuje funkcja starej aplikacji po treningu z zegarka albo po ręcznym wpisie.
const staryWpis=(id,kto,km,czas,start,{typ='Spokojny',nr=null,ext=nr?'Run':null}={})=>s.pg.zapytaj(`insert into public.training_logs(id,athlete_id,training_type,distance_km,duration,logged_at,created_at,source,external_source,external_id,external_type)
  values('${uid(id)}','${ath(kto)}','${typ}',${km},'${czas}','${new Date(start).toISOString()}','${new Date(start+2*H).toISOString()}','${nr?'intervals':'manual'}',${nr?"'intervals'":"'app'"},'${nr??'app-'+id}',${ext?`'${ext}'`:'null'})`)
const zZegarka=(id,utc,metry,czas)=>({id,utc,strefa:'Europe/Warsaw',metry,czas,ruch:null,zrodlo:'sprzet'})

test('licznik akcji: do starej bazy trafia tylko to, czego ona nie zna, i każdy trening liczy się raz',{skip:pomin,timeout:120000},async()=>{
  const A=s.eksportuj(T),k=s.nowy()
  await wczytaj({paczka:A.paczka,katalog:k,wlasciciel:ath('trener'),zegar:()=>T})
  const ala=konto(k,'ala'),bartek=konto(k,'bartek'),D1=Date.parse('2026-12-20T00:00:00Z'),D2=D1+DOBA
  const sesja=async(o,kto,fn)=>{const id=o.p.otworz(kto,'biegamy','zawodnik');try{return await fn(id)}finally{o.p.zamknij(id)}}
  let o=otworzOne(k,{zegar:()=>T})
  const tel=(id,nr,utc,metry,czas)=>o.uslugi.importy.telefon(o.p,id,{id:nr,utc,strefa:'Europe/Warsaw',metry,czas,ruch:czas})
  let poprawiany
  await sesja(o,ala,async id=>{
    // Zegarek połączony w obu aplikacjach: ten sam numer treningu.
    o.uslugi.importy.zrodlo(o.p,id,'intervals',[zZegarka('i9100001',D1+7*H,10020,3300)])
    tel(id,'t1',D2+6*H,7240,2410)     // ten sam bieg stara baza dostała z zegarka jako 7,2 km
    tel(id,'t2',D2+16*H,5500,1900)    // tylko w One
    tel(id,'t3',D1+16*H,12300,3900)   // tego dnia stara baza ma podobny bieg, ale nie taki sam
    tel(id,'t4',Date.parse('2026-11-02T08:00:00Z'),9000,3000) // sprzed akcji
    const m=o.p.wykonaj(id,'porownaj',{})
    poprawiany=m.wpisy.filter(w=>w.dostawca==='biegamy'&&w.metry===6000&&w.dzien>='2026-11-10')[0]??m.wpisy.find(w=>w.dostawca==='intervals'&&w.dzien>='2026-11-10'&&w.id!=='i9100001')
    await o.uslugi.koryguj(o.p,id,{id:poprawiany.id,dostawca:poprawiany.dostawca,operacja:'dystans',metry:poprawiany.metry+400,wersja:m.wersja})
    // Spacery z ręki: jeden w czasie akcji, jeden schowany, jeden bez dystansu i jeden sprzed akcji. Do tego rower.
    const {zapiszAktywnosc,wycofajAktywnosc}=o.uslugi.aktywnosci
    for(const [n,rodzaj,dzien,metry] of [['a','Spacer','2026-12-20',4200],['b','Spacer','2026-12-21',3000],['c','Spacer','2026-12-20',null],['d','Rower','2026-12-20',30000],['e','Spacer','2026-11-02',5000]])
      zapiszAktywnosc(o.p,id,{id:n.repeat(32),wersja:0,rodzaj,dzien,minuty:60,metry})
    wycofajAktywnosc(o.p,id,{id:'b'.repeat(32),wersja:1,aktywna:false})
  })
  // Bartek połączył zegarek tylko w One. Jednego dnia ma już w starej bazie 95 km, a licznik przyjmuje najwyżej 100 km na dobę.
  await sesja(o,bartek,async id=>{o.uslugi.importy.zrodlo(o.p,id,'intervals',[zZegarka('i9200001',D1+8*H,8000,2700),zZegarka('i9200002',D2+15*H,20000,7000)])})
  o.zamknij()
  {
    const db=new DatabaseSync(plikiW(k).klub)
    zegarekIntervals({klient:'proba',sekret:'sekret-proby',powrot:'http://127.0.0.1:9/zegarek',klucz:Buffer.alloc(32,7)},{laboratorium:true})({db,importy:{},p:{}})
    for(const [id,type,distance] of [['i9200003','Walk',4200],['i9200004','Ride',30000],['i9200005','WeightTraining',0]]){
      const w=opisAktywnosci({id,type,distance,moving_time:3000,elapsed_time:3100,start_date:new Date(D1+12*H).toISOString(),start_date_local:new Date(D1+13*H).toISOString().slice(0,19),timezone:'Europe/Warsaw'},T)
      db.prepare('INSERT INTO intervals_aktywnosci(org,konto,id,stan,podpis,dzien,dane) VALUES(?,?,?,?,?,?,?)').run('biegamy',bartek,id,w.rodzaj,'x',w.dzien,JSON.stringify(w))
    }
    // Marsz, który Bartek usunął już w intervals.icu.
    db.exec("INSERT INTO intervals_aktywnosci(org,konto,id,stan,podpis,dzien,dane,brak) SELECT org,konto,'i9200006',stan,podpis,dzien,dane,1 FROM intervals_aktywnosci WHERE id='i9200003'")
    db.close()
  }
  // Marsz z zegarka Bartek przyjął do dziennika. Nadal liczy się raz, z zapisu zegarka.
  o=otworzOne(k,{zegar:()=>T})
  await sesja(o,bartek,async id=>{o.uslugi.aktywnosci.przyjmijZZegarka(o.p,id,{id:'f'.repeat(32),zegarek:'i9200003'})})
  o.zamknij()
  staryWpis(730001,'ala',10.02,'55:00',D1+7*H,{nr:'i9100001'})
  staryWpis(730002,'ala',7.2,'39:50',D2+6*H,{nr:'i9100002'})
  staryWpis(730003,'ala',12,'1:02:00',D1+16*H)
  staryWpis(730004,'bartek',95,'9:00:00',D2+4*H)
  const przed=naLiczniku(),B=s.eksportuj(T),{sql,raport}=licznik({paczka:B.paczka,katalog:k,zegar:()=>T})
  assert.equal(Math.round(raport.licznikKm*100),Math.round(przed*100))
  assert.deepEqual([raport.akcja,raport.dopisane,raport.osoby,raport.dopisaneKm,raport.poprawione,raport.juzLiczone],['dla-fabianka',4,2,37.7,1,1],'5,5 + 8 + 20 + marsz 4,2')
  assert.deepEqual(raport.spaceryZReki,{ile:1,osob:1,km:4.2},'spaceru wpisanego w One z ręki plik nie dopisuje, więc raport o nim mówi')
  assert.deepEqual([raport.doDecyzji.podobne.length,raport.doDecyzji.zmienioneWObuMiejscach,raport.doDecyzji.ukryteWOne],[1,[],[]])
  assert.ok(!/\bdelete\b|\btruncate\b|\bdrop\b/i.test(sql.replace(/'(?:[^']|'')*'/g,"''")),'plik niczego nie kasuje')
  assert.ok(![...sql.matchAll(/insert into public\.(\w+)/g)].some(x=>x[1]!=='training_logs'),'tylko treningi')
  s.pg.zapytaj(sql)
  const po=naLiczniku()
  // 5,5 z telefonu, 8 i 4,2 z zegarka Bartka, 5 z 20 km dnia, w którym ma już 95, i 0,4 z poprawki dystansu. Rower i bieg sprzed akcji się nie liczą.
  assert.equal(Math.round((po-przed)*100),Math.round((5.5+8+4.2+5+.4)*100))
  assert.deepEqual(s.pg.zapytaj(sql.trim().split('\n').at(-1).replace(/;$/,'')),[{slug:'dla-fabianka',licznik_km:Math.round(po*100)/100}],'ostatnie zdanie pliku pokazuje licznik po dopisaniu')
  s.pg.zapytaj(sql)
  assert.equal(naLiczniku(),po,'drugie uruchomienie niczego nie zmienia')

  // Następnego dnia nie ma już czego dopisać. Zegarek połączony później w starej aplikacji też nie liczy biegu drugi raz.
  const C=s.eksportuj(T)
  assert.deepEqual((({dopisane,poprawione})=>[dopisane,poprawione])(licznik({paczka:C.paczka,katalog:k,zegar:()=>T}).raport),[0,0])
  const dnia=s.pg.zapytaj(`select id,distance_km,training_type,duration,external_id,external_source,source from public.training_logs where athlete_id='${ath('ala')}' and (logged_at at time zone 'Europe/Warsaw')::date='${new Date(D2).toISOString().slice(0,10)}'`)
  // Funkcja, która przyjmuje zegarek w starej aplikacji, nie wchłonie wiersza z One: wieczorny bieg o tym samym dystansie i czasie wejdzie osobno.
  const zOne=dnia.find(l=>l.external_id==='telefon-t2'),zegarek={distance_km:5.52,isRun:true,duration:'31:30'}
  assert.deepEqual([rozstrzygnijKolizje(zegarek,dnia).akcja,rozstrzygnijKolizje(zegarek,dnia.map(l=>l===zOne?{...l,duration:'31:30'}:l)).akcja],['wstaw','wzbogac'])

  // Bieg dopisany wczoraj ktoś poprawił w One, a inny schował. Licznik idzie za jednym i za drugim, bo to wiersze z One.
  o=otworzOne(k,{zegar:()=>T+MIN})
  await sesja(o,ala,async id=>{await o.uslugi.koryguj(o.p,id,{id:'t2',dostawca:'telefon',operacja:'dystans',metry:5000,wersja:o.p.wykonaj(id,'porownaj',{}).wersja})})
  await sesja(o,bartek,async id=>{await o.uslugi.koryguj(o.p,id,{id:'i9200001',dostawca:'intervals',operacja:'wycofaj',wersja:o.p.wykonaj(id,'porownaj',{}).wersja})})
  o.zamknij()
  const E=licznik({paczka:C.paczka,katalog:k,zegar:()=>T+MIN})
  assert.deepEqual([E.raport.dopisane,E.raport.poprawione,E.raport.wylaczone,E.raport.doDecyzji.ukryteWOne.length],[0,1,1,0])
  s.pg.zapytaj(E.sql)
  assert.equal(Math.round((naLiczniku()-po)*100),-50-800)
  assert.deepEqual(s.pg.zapytaj("select distance_km::float8 km,duration from public.training_logs where external_id='telefon-t2'"),[{km:5,duration:null}],'poprawka dystansu nie dopisuje czasu, po którym stara aplikacja scala wpisy')
  // Ten sam bieg poprawiony po obu stronach: cudzej zmiany nikt nie nadpisuje, decyduje człowiek.
  const wStarej=km=>s.pg.zapytaj(`update public.training_logs set distance_km=${km} where external_id='telefon-t2'`)
  wStarej(5.3)
  o=otworzOne(k,{zegar:()=>T+MIN})
  await sesja(o,ala,async id=>{await o.uslugi.koryguj(o.p,id,{id:'t2',dostawca:'telefon',operacja:'dystans',metry:5200,wersja:o.p.wykonaj(id,'porownaj',{}).wersja})})
  o.zamknij()
  const obie=licznik({paczka:s.eksportuj(T).paczka,katalog:k,zegar:()=>T+MIN})
  assert.deepEqual([obie.raport.poprawione,obie.raport.doDecyzji.zmienioneWObuMiejscach.length],[0,1])
  s.pg.zapytaj(obie.sql)
  assert.equal(Number(s.pg.zapytaj("select distance_km km from public.training_logs where external_id='telefon-t2'")[0].km),5.3)
  wStarej(5.2)

  // Pełny powrót korzysta z tych samych zasad: bieg znany z zegarka nie wraca drugi raz, a podobny i ten sprzed akcji wracają.
  const F=s.eksportuj(T),p=powrot({paczka:F.paczka,katalog:k,zegar:()=>T+2*MIN})
  assert.equal(p.raport.dopisane.training_logs,4,'podobny, sprzed akcji, rower i siłownia')
  assert.equal(p.raport.doDecyzji.podobneBiegi.length,1)
  s.pg.zapytaj(p.sql)
  assert.equal(Number(s.pg.zapytaj(`select count(*) n from public.training_logs where athlete_id='${ath('ala')}' and distance_km between 7.1 and 7.3 and logged_at between '${new Date(D2).toISOString()}' and '${new Date(D2+DOBA).toISOString()}'`)[0].n),1)
  assert.equal(powrot({paczka:s.eksportuj(T).paczka,katalog:k,zegar:()=>T+3*MIN}).raport.dopisane.training_logs,0)

  // Dogrywka w drugą stronę: bieg, który obie aplikacje dostały osobno, zostaje w dzienniku One raz, także poprawiony albo schowany.
  o=otworzOne(k,{zegar:()=>T+4*MIN})
  await sesja(o,ala,async id=>{await o.uslugi.koryguj(o.p,id,{id:'t1',dostawca:'telefon',operacja:'dystans',metry:7900,wersja:o.p.wykonaj(id,'porownaj',{}).wersja})})
  o.zamknij()
  // Ala wpisała ten bieg do starej aplikacji także ręcznie. W One nadal jest jeden.
  staryWpis(729999,'ala',7.2,'39:50',D2+6*H)
  const biegow=()=>klub(k,'SELECT count(DISTINCT dostawca||id) n FROM przyjete_importy WHERE konto=?',ala)[0].n,bylo=biegow(),G=s.eksportuj(T)
  await wczytaj({paczka:G.paczka,katalog:k,zegar:()=>T+5*MIN})
  const r=rozlicz({paczka:G.paczka,katalog:k})
  assert.ok(r.ok,opis(r))
  assert.equal(biegow(),bylo,'do dziennika nic nie dochodzi po cichu')
  assert.deepEqual([r.liczby.treningi.juzWOne,r.liczby.treningi.pytania],[1,2],'zegarek poznajemy po starcie, a o oba wpisy z ręki, 7,2 i 12 km, pytamy')
  const slad=()=>JSON.parse(klub(k,"SELECT dane FROM dawne WHERE konto=? AND rodzaj='trening' AND id=?",ala,uid(730002))[0].dane)
  assert.deepEqual([slad().powod,slad().bieg??null],['juz-w-one',null],'treść starego wpisu zostaje w historii')
  o=otworzOne(k,{zegar:()=>T+6*MIN})
  await sesja(o,ala,async id=>{await o.uslugi.koryguj(o.p,id,{id:'t1',dostawca:'telefon',operacja:'wycofaj',wersja:o.p.wykonaj(id,'porownaj',{}).wersja})})
  o.zamknij()
  await wczytaj({paczka:G.paczka,katalog:k,zegar:()=>T+7*MIN})
  assert.equal(biegow(),bylo,'schowany w One nie wraca ze starej bazy')
  // Rozliczenie nie wierzy na słowo: bez biegu w One to byłby zgubiony trening.
  klub(k,"DELETE FROM przyjete_importy WHERE konto=? AND id='t1'",ala)
  assert.ok(rozlicz({paczka:G.paczka,katalog:k}).problemy.some(x=>x.kod==='trening uznany za znany, a One go nie ma'))
})

test('licznik akcji: bez trwającej akcji albo z nieznanym skrótem odmawia, a wyniku zakończonej nie zmienia',{skip:pomin},async()=>{
  const {paczka}=s.eksportuj(T),k=s.nowy()
  await wczytaj({paczka,katalog:k,wlasciciel:ath('trener'),zegar:()=>T})
  const z=zmiana=>({...paczka,dane:{...paczka.dane,akcje:paczka.dane.akcje.map(zmiana)}}),licz=(p,opcje={})=>licznik({paczka:p,katalog:k,zegar:()=>T,...opcje})
  assert.throws(()=>licz(paczka,{akcja:'nieznana'}),/Nie ma takiej akcji/)
  // Dzień po końcu to ostatnia chwila na rozliczenie i trzeba o nie poprosić. Potem wynik jest historią.
  const zamknieta=koniec=>z(a=>a.slug==='dla-fabianka'?{...a,koniec}:a)
  assert.throws(()=>licz(zamknieta('2026-12-22')),/Żadna akcja teraz nie trwa/)
  assert.equal(licz(zamknieta('2026-12-22'),{akcja:'dla-fabianka'}).raport.akcja,'dla-fabianka')
  for(const opcje of [{},{akcja:'dla-fabianka'}])assert.throws(()=>licz(zamknieta('2026-12-21'),opcje),/nie trwa|wynik jest ostateczny/)
  assert.throws(()=>licz(zamknieta('2026-12-21'),{akcja:'dla-fabianka'}),/wynik jest ostateczny/)
  assert.throws(()=>licz(z(a=>a.slug==='mikolajki'?{...a,koniec:null}:a)),/Trwa więcej niż jedna akcja/)
  assert.throws(()=>licz(z(a=>({...a,testowa:true}))),/Żadna akcja/)
})

test('ten sam trening w obu aplikacjach: łączy numer, wspólny start z dwóch urządzeń albo słowo zawodnika, a nigdy sam dzień i dystans',()=>{
  const U=Date.parse('2026-12-20T07:00:00Z'),bieg=(id,utc,metry,czas)=>({konto:'k1',dostawca:'telefon',id,zapis:JSON.stringify({dostawca:'telefon',id,utc,metry,czas,ruch:czas,wersja:1,aktywny:true})})
  const stary=(id,km,czas,dodatek)=>({id,athlete_id:'a1',training_type:'Spokojny',distance_km:km,duration:czas,logged_at:new Date(U).toISOString(),external_id:null,source:'intervals',...dodatek})
  const lacz=(biegi,stare)=>{const w=treningiZOne({d:{training_logs:stare},org:'biegamy',teraz:T,osoby:new Map([['k1',{ath:'a1'}]]),czytaj:(n,sql)=>sql.includes('FROM przyjete_importy')?biegi:[]});return [w.znane,w.podobne.length,w.nowe.length]}
  assert.deepEqual(lacz([bieg('1',U,8000,2400)],[stary('s1',8,'40:10')]),[['s1'],0,0],'dwa zegarki na jednej trasie')
  assert.deepEqual(lacz([bieg('1',U,8000,2400)],[stary('s1',8,'40:10',{source:'manual'})]),[[],1,0],'wpis z ręki zna tylko dzień, więc decyduje zawodnik')
  assert.deepEqual(lacz([bieg('1',U,8000,2400)],[stary('s1',9,'40:10')]),[[],1,0],'ten sam start, a inny dystans')
  assert.deepEqual(lacz([bieg('1',U,8000,2400)],[stary('s1',8,'40:10',{logged_at:new Date(U+6*H).toISOString()})]),[[],0,1],'taki sam bieg po południu to drugi trening')
  assert.deepEqual(lacz([bieg('1',U,8000,2400),bieg('2',U+6*H,8000,2400)],[stary('s1',8,'40:00')]),[['s1'],0,1],'dwa równe biegi, w starej bazie jeden')
  assert.deepEqual(lacz([bieg('1',U,8000,2400)],[stary(numerZOne('bieg','biegamy','k1','telefon','1'),10,'55:00',{external_id:'telefon-1'})]),[[],0,0],'dopisany stąd i zmieniony ręcznie w starej aplikacji')
})

test('do starej bazy wracają tylko treningi osób, które w One nadal należą do tej organizacji',()=>{
  const odcisk=sub=>createHash('sha256').update('podmiot\nbiegamy\n'+sub).digest('hex'),d={athletes:['s1','s2','s3'].map((sub,i)=>({id:'a'+(i+1),user_id:sub,created_at:'2026-01-0'+(i+1)}))}
  const w=osobyZOne({d,org:'biegamy',czytaj:(n,sql)=>sql.includes('g_powiazania')?[{odcisk:odcisk('s1'),konto:'k1'},{odcisk:odcisk('s2'),konto:'k2'}]:sql.includes('g_migracje')?[{klucz:'osoba/'+odcisk('s3')}]:[{konto:'k1'},{konto:'k9'}]})
  assert.deepEqual([[...w.osoby.keys()],w.usuniete,w.bezProfilu],[['k1'],['a3'],1],'k2 odszedł z organizacji, a3 usunął profil One, k9 nigdy nie był w starej aplikacji')
})

test('zegarek w starej aplikacji zasila licznik bez otwierania strony: import woła intervals.icu, a nie przeglądarka',()=>{
  const czytaj=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),hak=czytaj('supabase/functions/intervals-webhook/index.ts')
  assert.match(czytaj('supabase/config.toml'),/\[functions\.intervals-webhook\]\s+verify_jwt = false/)
  assert.match(hak,/sekretWebhookaOk\(HOOK_SECRET, body\)/)
  assert.match(hak,/from\('training_logs'\)\.insert\(/)
  assert.doesNotMatch(hak,/auth\.getUser\(/,'nikt nie musi być zalogowany')
})
