import test,{after,before,mock} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {jestPostgres} from './supabase-test/postgres.mjs'
import {plikiW} from './hosting/kopie.mjs'
import {kopiaPlikow,pozostalosci,wyczyscPliki} from './convergence/dane-osobowe.mjs'
import {licznik} from './migracja/licznik.mjs'
import {powrot} from './migracja/powrot.mjs'
import {opis,rozlicz} from './migracja/rozliczenie.mjs'
import {otworzOne,wczytaj} from './migracja/wczytaj.mjs'
import {srodowisko} from './convergence/srodowisko.mjs'
import {DOPUSZCZENIE} from './convergence/fit-probny.mjs'
import {PLATFORMA} from './genesis/zdarzenia.mjs'
import {SYSTEM} from './genesis/genesis.mjs'
import {uid} from './migracja/stara-probna.mjs'
import {podgladImportu} from './plan-importu.mjs'
import {kalendarzBiegow} from './terminy.mjs'
import {DOBA,MIN,TERAZ,ath,scena} from './migracja/swiat-probny.mjs'

// Jeden produkt. Przejście ze starej aplikacji, dziennik, plik GPX, rozmowa, społeczność, tożsamość i licznik akcji na tych samych bazach.
const pomin=jestPostgres?false:'brak Postgresa na tym komputerze',H=3600000,T=TERAZ+DOBA,JPEG=readFileSync(new URL('./widoki/konta.jpg',import.meta.url))
let s
before(()=>mock.timers.enable({apis:['Date'],now:T}))
before(()=>{if(!pomin)s=scena()},{timeout:120000})
after(()=>s?.zamknij())
const klub=(k,q,...a)=>{const db=new DatabaseSync(plikiW(k).klub);try{return db.prepare(q)[/^\s*select/i.test(q)?'all':'run'](...a)}finally{db.close()}}
const konto=(k,kto)=>klub(k,'SELECT konto FROM dawne_osoby WHERE zrodlo=?',ath(kto))[0].konto
const naLiczniku=()=>Math.round(Number(s.pg.zapytaj("select public.akcja_km_okna(id,start,(now() at time zone 'Europe/Warsaw')::date) km from public.akcje where slug='dla-fabianka'")[0].km)*100)
// Segmenty GPX takie, jakie robi przeglądarka: start od 31.12.1989, czas w ms, dystans w cm.
const gpx=(utc,...czesci)=>{let t=(utc-Date.UTC(1989,11,31))/1000;return czesci.map(([sekundy,metry])=>{const x=[t,sekundy*1000,null,metry*100,null,null,null,null,null];t+=sekundy;return x})}
async function osoba(o,kto,rola,fn){
  const id=o.p.otworz(kto,'biegamy',rola),uchwyt=()=>({id,rewizja:o.p.kontekst(id).rewizja})
  try{return await fn({id,her:q=>o.spolecznosc(uchwyt(),q),klub:(typ,q={})=>o.uslugi.wykonaj(o.p,id,typ,q),dziennik:()=>o.p.wykonaj(id,'porownaj',{})})}finally{o.p.zamknij(id)}
}
const otworz=(k,ms)=>otworzOne(k,{zegar:()=>ms,dopuszczona:()=>true})
const obraz=({magazyn})=>magazyn==='wpisy-zdjecia'||magazyn==='biegamy-assets'?JPEG:null

test('trening z pliku GPX, ze starej aplikacji i z zegarka liczy się raz: w dzienniku, w społeczności i w liczniku akcji',{skip:pomin,timeout:180000},async()=>{
  const A=s.eksportuj(T),k=s.nowy(),D1=Date.parse('2026-12-20T00:00:00Z'),D2=D1+DOBA
  await wczytaj({paczka:A.paczka,katalog:k,wlasciciel:ath('trener'),zegar:()=>T})
  const ala=konto(k,'ala')
  let o=otworz(k,T)
  const sport=o=>osoba(o,ala,'zawodnik',x=>x.her({typ:'sport'})),dawne=w=>w.historia.filter(b=>b.nr<0).map(b=>[b.id,b.stan,b.czas])
  const przed=await sport(o)
  assert.ok(dawne(przed).length>0)
  const zapisz=(utc,...czesci)=>osoba(o,ala,'zawodnik',async x=>o.uslugi.importy.gpx(o.p,x.id,{lapy:gpx(utc,...czesci),wersja:x.dziennik().wersja,potwierdzam:true}))
  await zapisz(D2+6*H,[1200,3600],[1210,3640])
  await zapisz(D2+16*H,[1900,5500])
  const po=await sport(o)
  assert.equal(po.biegi.length,przed.biegi.length+2,'społeczność liczy każdy bieg z pliku raz')
  assert.deepEqual(dawne(po),dawne(przed),'dawnych odznak nikt nie przyznaje drugi raz')
  o.zamknij()
  // Pierwszy z tych biegów stara aplikacja dostała też z zegarka, jako 7,2 km.
  s.pg.zapytaj(`insert into public.training_logs(id,athlete_id,training_type,distance_km,duration,logged_at,created_at,source,external_source,external_id,external_type)
    values('${uid(740001)}','${ath('ala')}','Spokojny',7.2,'40:05','${new Date(D2+6*H).toISOString()}','${new Date(D2+8*H).toISOString()}','intervals','intervals','i9400001','Run')`)
  const bylo=naLiczniku(),B=s.eksportuj(T),L=licznik({paczka:B.paczka,katalog:k,zegar:()=>T})
  assert.deepEqual([L.raport.dopisane,L.raport.dopisaneKm,L.raport.juzLiczone],[1,5.5,1])
  s.pg.zapytaj(L.sql);s.pg.zapytaj(L.sql)
  assert.equal(naLiczniku()-bylo,550,'do licznika dochodzi tylko bieg, którego stara baza nie znała')
  // Dogrywka: ani wersja z zegarka, ani bieg dopisany do licznika nie wracają do One jako nowe treningi.
  const C=s.eksportuj(T),w=await wczytaj({paczka:C.paczka,katalog:k,zegar:()=>T+MIN}),r=rozlicz({paczka:C.paczka,katalog:k})
  assert.ok(r.ok,opis(r))
  assert.equal(w.dziennik.zapisane,0)
  o=otworz(k,T+2*MIN)
  const koniec=await sport(o)
  assert.deepEqual([koniec.biegi.length,dawne(koniec)],[po.biegi.length,dawne(przed)])
  // Poprawka dystansu idzie wszędzie: do dziennika, do społeczności i do licznika.
  const id=klub(k,"SELECT id FROM przyjete_importy WHERE konto=? AND dostawca='gpx' AND json_extract(zapis,'$.metry')=5500",ala)[0].id
  await osoba(o,ala,'zawodnik',x=>o.uslugi.koryguj(o.p,x.id,{id,dostawca:'gpx',operacja:'dystans',metry:6000,wersja:x.dziennik().wersja}))
  const poprawione=await sport(o)
  assert.equal(poprawione.biegi.reduce((a,b)=>a+b.metry,0)-koniec.biegi.reduce((a,b)=>a+b.metry,0),500)
  o.zamknij()
  const E=licznik({paczka:C.paczka,katalog:k,zegar:()=>T+3*MIN})
  assert.deepEqual([E.raport.dopisane,E.raport.poprawione],[0,1])
  s.pg.zapytaj(E.sql)
  assert.equal(naLiczniku()-bylo,600)
  assert.equal(powrot({paczka:s.eksportuj(T).paczka,katalog:k,zegar:()=>T+4*MIN}).raport.dopisane.training_logs,0,'powrót też nie ma czego powtórzyć')
})

test('akcja: trwająca prowadzi do żywego licznika, a zakończona pokazuje wynik organizatora',{skip:pomin},async()=>{
  const {paczka}=s.eksportuj(T),k=s.nowy()
  await wczytaj({paczka,katalog:k,wlasciciel:ath('trener'),zegar:()=>T})
  const zobacz=async ms=>{const o=otworzOne(k,{zegar:()=>ms});try{return Object.fromEntries((await osoba(o,konto(k,'ala'),'zawodnik',x=>x.her({typ:'akcje'}))).historiaAkcji.map(a=>[a.skrot,a]))}finally{o.zamknij()}}
  const a=await zobacz(T)
  assert.equal(a['dla-fabianka'].naZywo,'https://biegamy.run/dla-fabianka')
  assert.ok(a['dla-fabianka'].udzial.metry>0)
  const zamkniete=Object.values(a).filter(x=>x.skrot!=='dla-fabianka')
  assert.ok(zamkniete.length&&zamkniete.every(x=>!x.naZywo&&x.stan==='zakończona'))
  // Koniec akcji ogłoszony w starej bazie i przeniesiony dogrywką.
  klub(k,"UPDATE dawne_wydarzenia SET dane=json_set(dane,'$.do','2026-12-22') WHERE rodzaj='akcja' AND json_extract(dane,'$.skrot')='dla-fabianka'")
  assert.equal((await zobacz(T))['dla-fabianka'].naZywo,undefined)
  // Skrót bez strony w starej aplikacji nie zamienia się w martwy ani obcy odnośnik.
  for(const skrot of ['nie-ma-takiej','../index','INDEX']){
    klub(k,"UPDATE dawne_wydarzenia SET dane=json_set(dane,'$.do',NULL,'$.skrot',?) WHERE rodzaj='akcja' AND json_extract(dane,'$.nazwa') LIKE '%Fabian%'",skrot)
    assert.equal((await zobacz(T))[skrot].naZywo,undefined,skrot)
  }
})

test('usunięcie konta sprząta naraz awatar, zdjęcia, rozmowę, biegi z pliku i dawną historię, a przejście niczego nie przywraca',{skip:pomin,timeout:180000},async()=>{
  const {paczka}=s.eksportuj(T),k=s.nowy(),wczytajDo=ms=>wczytaj({paczka,katalog:k,wlasciciel:ath('trener'),zegar:()=>ms,odczytajMedia:obraz})
  const w=await wczytajDo(T)
  assert.ok(w.uwagi.obrazy.awatary>5&&w.uwagi.obrazy.zdjecia===1)
  const ala=konto(k,'ala'),trener=konto(k,'trener')
  let o=otworz(k,T)
  await osoba(o,ala,'zawodnik',async x=>{
    o.uslugi.importy.gpx(o.p,x.id,{lapy:gpx(T-20*H,[1900,5500]),wersja:x.dziennik().wersja,potwierdzam:true})
    x.klub('wiadomosc',{klucz:'a'.repeat(32),tekst:'Prywatne słowa Ali do trenera'})
  })
  await osoba(o,trener,'trener',async x=>x.klub('wiadomosc',{cel:ala,klucz:'b'.repeat(32),tekst:'Prywatna odpowiedź trenera'}))
  o.zamknij()
  // Kopia danych każdej strony: Ala ma całą rozmowę, trener tylko swoje słowa.
  const pliki=plikiW(k),kopia=kto=>JSON.stringify(kopiaPlikow(pliki,kto))
  assert.ok(['Prywatne słowa Ali','Prywatna odpowiedź trenera','"rodzaj":"awatar"','GPX'].every(x=>kopia(ala).includes(x)))
  assert.deepEqual(['Prywatna odpowiedź trenera','Prywatne słowa Ali'].map(x=>kopia(trener).includes(x)),[true,false])
  const media=kto=>{const db=new DatabaseSync(pliki.heritage,{readOnly:true});try{return db.prepare('SELECT count(*) n FROM hv_media WHERE autor=?').get(kto).n}finally{db.close()}}
  assert.deepEqual([media(ala),media(trener)],[1,2])
  o=otworzOne(k,{zegar:()=>T+MIN})
  o.g.usunKonto(ala,{konto:ala,powod:'decyzja-uzytkownika'})
  o.zamknij()
  wyczyscPliki(pliki,ala)
  assert.deepEqual(pozostalosci(pliki,ala),[])
  for(const [n,p] of Object.entries(pliki))for(const co of ['Prywatne słowa Ali','Prywatna odpowiedź trenera'])assert.ok(!readFileSync(p).includes(co),n+': '+co)
  // Ta sama paczka i te same zdjęcia jeszcze raz: osoba, która odeszła, nie wraca ani z treningami, ani z awatarem.
  await wczytajDo(T+2*MIN)
  assert.deepEqual([media(ala),media(trener),klub(k,'SELECT count(*) n FROM przyjete_importy WHERE konto=?',ala)[0].n],[0,2,0])
  assert.ok(rozlicz({paczka,katalog:k}).ok)
})

test('rozmowa i awatar trzymają się relacji i zgody: nowy trener nie czyta cudzej rozmowy',{skip:pomin,timeout:120000},async()=>{
  const {paczka}=s.eksportuj(T),k=s.nowy()
  await wczytaj({paczka,katalog:k,wlasciciel:ath('trener'),zegar:()=>T,odczytajMedia:obraz})
  const ala=konto(k,'ala'),trener=konto(k,'trener'),trenerka=konto(k,'trenerka'),o=otworzOne(k,{zegar:()=>T})
  try{
    const rola=(kto,r)=>o.g.kontekst(kto).role.some(x=>x.org==='biegamy'&&x.rola===r)
    assert.ok(rola(trener,'trener')&&rola(trenerka,'trener'))
    await osoba(o,ala,'zawodnik',async x=>x.klub('wiadomosc',{klucz:'c'.repeat(32),tekst:'Tylko dla pierwszego trenera'}))
    const czyta=(kto)=>osoba(o,kto,'trener',async x=>{try{return x.klub('skrzynka',{cel:ala}).wiadomosci.map(m=>m.tekst)}catch(e){return e.kod}})
    assert.deepEqual([await czyta(trener),await czyta(trenerka)],[['Tylko dla pierwszego trenera'],403])
    o.g.zmienTrenera(SYSTEM,{org:'biegamy',zawodnik:ala,z:trener,na:trenerka})
    assert.deepEqual([await czyta(trener),await czyta(trenerka)],[403,403],'nowa relacja nie daje zgody')
    o.g.udzielZgody(ala,{org:'biegamy',odbiorca:trenerka,zakresy:['plan','treningi'],tekst:'one-zgoda-trener-v2'})
    assert.deepEqual([await czyta(trener),await czyta(trenerka)],[403,[]],'zgoda otwiera nową rozmowę, a nie starą')
  }finally{o.zamknij()}
})

test('zadany trening zalicza bieg z zegarka, z telefonu i ze starej aplikacji, a plik dodany bez planu zostaje bez planu',async()=>{
  const stan={plan:[{id:1,data:'2026-12-22',typ:'Spokojny bieg',metry:9000,wersja:1}]}
  const zaliczony=async(dostawca,metry)=>{
    const w={id:'x',dostawca,metry,utc:Date.parse('2026-12-22T07:00:00Z'),zrodlo:'recznie',wersja:1}
    return (await podgladImportu({kontekst:()=>({org:'o',konto:'k',rola:'zawodnik',rewizja:1}),wykonaj:()=>({wpisy:[w],wersja:1}),rozmowa:()=>null},'s',kalendarzBiegow(stan))).wyniki[0].planned_training_id
  }
  assert.deepEqual(await Promise.all(['intervals','biegamy','gpx','telefon'].map(d=>zaliczony(d,9100))),['bieg-1','bieg-1',null,'bieg-1'],'plik wybiera człowiek przy dodawaniu, a bieg z telefonu przychodzi sam (NR02-01)')
  assert.equal(await zaliczony('biegamy',3000),null,'jedna trzecia dystansu to jeszcze nie wykonany trening')
})

test('nowe polecenia RC3 ma wyłącznie zawodnik: siedem ról, sześć poleceń, a operator otwiera tylko zapis z pliku',async t=>{
  const s=srodowisko(t,{docelowy:true}),g=await s.start(),z={},numer={},role=['wlasciciel','pracownik','administrator','klub','trener','zawodnik']
  for(const [i,r] of [...role,'operator'].entries())z[r]=await s.zarejestruj(numer[r]='k'+String.fromCharCode(97+i).repeat(12),'Rola '+r)
  await s.toz(z.wlasciciel,{typ:'zaloz',id:'las',nazwa:'Las',rodzaj:'studio',klucz:'o'})
  for(const r of role.slice(1))g.nadajRole(SYSTEM,{org:'las',konto:numer[r],rola:r})
  g.nadajRole(SYSTEM,{org:PLATFORMA,konto:numer.operator,rola:'operator'})
  g.polaczZTrenerem(SYSTEM,{org:'las',zawodnik:numer.zawodnik,trener:numer.trener})
  const T0=Date.now(),plik={lapy:gpx(T0-5*H,[1200,3600]),potwierdzam:true,wersja:0},data=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(T0)
  const generator={dystans:'10k',dataStartu:new Date(T0+90*DOBA).toISOString().slice(0,10),dniWTygodniu:4,km:30,tempo:300,cel:null,bol:0}
  const sprobuj=async r=>{
    const sesja=(await s.toz(z[r],{typ:'wejdz',org:r==='operator'?PLATFORMA:'las',rola:r})).sesja,st=async(typ,q)=>(await s.post(typ,q,sesja)).s
    return [await st('dawne',{typ:'stan'}),await st('generator',generator),await st('etykietaPorcji',{data,nr:1}),await st('kuchnia',{}),await st('zapiszGpx',plik),await st('wiadomosc',{klucz:'d'.repeat(32),tekst:'Cześć'})]
  }
  for(const r of [...role.filter(r=>!['zawodnik','trener'].includes(r)),'operator'])assert.deepEqual(await sprobuj(r),[403,403,403,403,403,403],r)
  assert.deepEqual((await sprobuj('trener')).slice(0,5),[403,403,403,403,403],'trener nie sięga po dane podopiecznego')
  // Bez zgody nie ma rozmowy, bez decyzji operatora nie ma zapisu z pliku, a cudzej ani nieistniejącej etykiety nie widać.
  assert.deepEqual(await sprobuj('zawodnik'),[200,200,404,200,403,403])
  g.dopusc(numer.operator,{org:'las',...DOPUSZCZENIE})
  g.udzielZgody(numer.zawodnik,{org:'las',odbiorca:numer.trener,zakresy:['plan','treningi'],tekst:'one-zgoda-trener-v2'})
  assert.deepEqual(await sprobuj('zawodnik'),[200,200,404,200,200,200])
  assert.equal((await sprobuj('wlasciciel'))[4],403,'dopuszczenie organizacji nie daje nikomu cudzego dziennika')
})

test('ręczny wpis i tydzień od trenera: siedem ról, a plan i treningi to dwie osobne zgody',async t=>{
  const s=srodowisko(t,{docelowy:true}),g=await s.start(),z={},numer={},role=['wlasciciel','pracownik','administrator','klub','trener','zawodnik']
  for(const [i,r] of [...role,'operator'].entries())z[r]=await s.zarejestruj(numer[r]='k'+String.fromCharCode(97+i).repeat(12),'Rola '+r)
  await s.toz(z.wlasciciel,{typ:'zaloz',id:'las',nazwa:'Las',rodzaj:'studio',klucz:'o'})
  for(const r of role.slice(1))g.nadajRole(SYSTEM,{org:'las',konto:numer[r],rola:r})
  g.nadajRole(SYSTEM,{org:PLATFORMA,konto:numer.operator,rola:'operator'})
  g.polaczZTrenerem(SYSTEM,{org:'las',zawodnik:numer.zawodnik,trener:numer.trener})
  const utc=Math.floor((Date.now()-5*H)/60000)*60000,pon=new Date('2027-01-04T12:00Z'),cel=numer.zawodnik
  const tydzien=Array.from({length:7},(_,i)=>({data:new Date(pon.getTime()+i*DOBA).toISOString().slice(0,10),typ:i?'Dzień wolny':'Spokojny bieg',opis:'Tylko dla podopiecznego',metry:i?null:5000,...(i?{minuty:null}:{})}))
  const sprobuj=async r=>{
    const sesja=(await s.toz(z[r],{typ:'wejdz',org:r==='operator'?PLATFORMA:'las',rola:r})).sesja,p=async(typ,q)=>s.post(typ,q,sesja)
    const w=[await p('zapiszReczny',{utc,metry:3600,czas:1200,wersja:0,potwierdzam:true}),await p('zlecBieg',{cel,wersja:0,tydzien}),await p('historiaBiegow',{cel,kalendarz:true})]
    for(const x of w)if(x.s!==200)assert.deepEqual(x.j,{},r+' nie dostaje przy odmowie żadnej wskazówki')
    return w.map(x=>x.s)
  }
  for(const r of [...role.filter(r=>r!=='zawodnik'),'operator'])assert.deepEqual(await sprobuj(r),[403,403,403],r)
  assert.deepEqual(await sprobuj('zawodnik'),[200,403,403],'swój bieg zapisuje sam, a planu sobie nie zadaje')
  const zgoda=zakresy=>g.udzielZgody(cel,{org:'las',odbiorca:numer.trener,zakresy,tekst:'one-zgoda-trener-v2'})
  zgoda(['treningi'])
  assert.deepEqual(await sprobuj('trener'),[403,403,403],'zgoda na treningi nie otwiera planu')
  zgoda(['plan'])
  assert.deepEqual(await sprobuj('trener'),[403,200,200],'trener zadaje tydzień, ale nie zapisuje biegu za zawodnika')
  g.cofnijZgody(cel,{org:'las',odbiorca:numer.trener,zakresy:['plan']})
  assert.deepEqual(await sprobuj('trener'),[403,403,403],'cofnięta zgoda działa od razu')
  for(const r of ['wlasciciel','klub','operator'])assert.deepEqual(await sprobuj(r),[403,403,403],r)
})
