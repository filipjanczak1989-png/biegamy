// Testy „A Year With Your Coach” (Sports Brain III): okresy i statystyka, dwuletnie historie, analizy wieloletnie z czterema rodzajami twierdzeń,
// dobór narzędzi i pamięć wyników. Dane syntetyczne; modelu nie uruchamia się.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {rokKalendarzowy,sezonSportowy,tydzienISO,tygodniWRoku,ostatnie,miesiac,przestepny,okresZ,chwilaZamkniecia,podsumowanieOkresu,poZamknieciu,najlepszeOkresu,stanNa} from './okresy.mjs'
import {PROFILE_LAT,GRUPY_PROFILI,historia} from './profile-lata.mjs'
import {PRZYPADKI_CZASU,przypadekCzasu} from './przypadki-czasu.mjs'
import {KOD_LAT,NARZEDZIA_LAT,RODZAJE_TWIERDZEN,twierdzeniaWyniku,wybierzTwierdzenia,okresLatZeSlow,paraOkresow} from './lata.mjs'
import {krok,nowyRejestr,rozpoznaj} from './rozmowa.mjs'
import {pakietDlaModelu,narzedziaDlaModelu,sprawdzWypowiedz,INSTRUKCJA} from './pakiet.mjs'
import {odpowiedzSportowa,sladOdpowiedzi} from './poziomy.mjs'
import {ograniczNarzedzia,LIMIT} from './dobor.mjs'
import {metodyDla} from './metody.mjs'
import {nowaPamiec,zPamieci,odciskDanych,wycofanoZgode} from './pamiec-wynikow.mjs'
import {przebiegCzasu} from './odbior/odbior-sb3-czas.mjs'
import {przebiegLat} from './odbior/odbior-sb3-lata.mjs'
import {zgodnosc} from './odbior/zgodnosc-sb3.mjs'
import {zrzutLat} from './odbior/zrzut-sb3.mjs'
import {OSIEM} from './odbior/generuj-sb3-lata.mjs'
const tu=p=>fileURLToPath(new URL(p,import.meta.url)),python=spawnSync('python3',['--version']).status===0,L=(w,n)=>w.liczby.find(l=>l.nazwa===n),Z={model:true,sport:true,zdrowie:false},C=k=>przypadekCzasu(k)

test('kalendarz: rok przestępny, tydzień ISO na przełomie roku, sezon od 1 listopada, ostatnie N dni', ()=>{
  assert.deepEqual([2024,2025,1900,2000,2100].map(przestepny),[true,false,false,true,false]);assert.equal(rokKalendarzowy(2024).dni,366);assert.equal(rokKalendarzowy(2025).dni,365)
  assert.equal(tydzienISO('2024-12-30').nazwa,'2025-W01');assert.equal(tydzienISO('2027-01-03').nazwa,'2026-W53');assert.equal(tydzienISO('2021-01-03').nazwa,'2020-W53');assert.equal(tydzienISO('2026-01-01').nazwa,'2026-W01')
  assert.deepEqual([2020,2024,2025,2026].map(tygodniWRoku),[53,52,52,53]);assert.deepEqual([tydzienISO('2026-12-31').od,tydzienISO('2026-12-31').do],['2026-12-28','2027-01-03'])
  assert.equal(sezonSportowy('2026-10-31').nazwa,'2025/2026');assert.equal(sezonSportowy('2026-11-01').nazwa,'2026/2027');assert.equal(sezonSportowy('2024-02-29').dni,366);assert.equal(sezonSportowy('2025-02-28').dni,365)
  for(const n of [7,28,90,365]){const o=ostatnie('2026-12-20',n);assert.equal(o.dni,n);assert.equal(o.do,'2026-12-20')}
  assert.equal(ostatnie('2024-12-31',365).od,'2024-01-02','w roku przestępnym ostatnie 365 dni nie obejmują 1 stycznia');assert.equal(ostatnie('2023-12-31',365).od,'2023-01-01');assert.equal(miesiac('2024-02-10').do,'2024-02-29')
  assert.throws(()=>okresZ({rodzaj:'tydzien',dzien:'2025-02-29'},'2026-01-01'),/kalendarzu/);assert.throws(()=>okresZ({rodzaj:'ostatnie',dni:0},'2026-01-01'))
  assert.equal(chwilaZamkniecia('2026-03-28')-chwilaZamkniecia('2026-03-27'),86400000);assert.equal(chwilaZamkniecia('2026-03-29')-chwilaZamkniecia('2026-03-28'),82800000,'doba zmiany czasu ma 23 godziny');assert.equal(chwilaZamkniecia('2026-10-25')-chwilaZamkniecia('2026-10-24'),90000000)
})
test('RC XXVI: biegi przez północ sylwestra należą do dnia startu; rok, tydzień ISO i sezon nie gubią ani nie dublują metra', ()=>{
  const d=C('sylwester'),r26=podsumowanieOkresu(d,rokKalendarzowy(2026)),r27=podsumowanieOkresu(d,rokKalendarzowy(2027)),t=podsumowanieOkresu(d,tydzienISO('2026-12-31'))
  assert.equal(r26.metry,11700);assert.equal(r27.metry,16100);assert.equal(t.metry,27800);assert.equal(r26.przezPolnoc,1);assert.equal(r26.metry+r27.metry,t.metry,'tydzień 2026-W53 to suma jego części w obu latach')
  const k=C('koniecSezonu');assert.equal(podsumowanieOkresu(k,sezonSportowy('2026-10-31')).metry,11000,'bieg zaczęty 31.10 o 23:50 i bieg z 1.11.2025 o 00:00 należą do sezonu 2025/2026');assert.equal(podsumowanieOkresu(k,sezonSportowy('2026-11-01')).metry,4000)
  const z=C('zmianaCzasu');assert.equal(podsumowanieOkresu(z,rokKalendarzowy(2026)).biegi,5);assert.equal(podsumowanieOkresu(z,rokKalendarzowy(2026)).przezPolnoc,2)
  const s=C('innaStrefa');assert.equal(podsumowanieOkresu(s,miesiac('2026-06-15')).metry,10000,'23:30 w Nowym Jorku to czerwiec, choć w Warszawie jest już lipiec')
  const u=C('dwaUrzadzeniaPolnoc');assert.equal(podsumowanieOkresu(u,rokKalendarzowy(2026)).biegi,1);assert.equal(podsumowanieOkresu(u,{rodzaj:'zakres',od:'2026-08-14',do:'2026-08-14',dni:1,nazwa:'x'}).metry,10000)
  const p=C('przestepny2024');assert.equal(podsumowanieOkresu(p,rokKalendarzowy(2024)).metry,46000);assert.equal(podsumowanieOkresu(p,ostatnie('2024-12-31',365)).metry,36000);assert.equal(podsumowanieOkresu(p,miesiac('2024-02-01')).metry,17000)
  assert.equal(podsumowanieOkresu(C('pusty'),rokKalendarzowy(2026)).biegi,0);assert.equal(podsumowanieOkresu(C('bezProbek'),rokKalendarzowy(2026)).bezProbek>=1,true)
})
test('późny import i korekta: podsumowanie zamkniętego roku zmienia się jawnie, a stan z dnia zamknięcia da się odtworzyć', ()=>{
  const d=C('korektaStyczen'),z=poZamknieciu(d,rokKalendarzowy(2025));assert.equal(z.zamkniety,true);assert.equal(z.wtedy.metry+z.roznicaMetry,z.teraz.metry);assert.ok(z.korekt>=1&&z.poznychWpisow>=1);assert.notEqual(z.roznicaMetry,0)
  assert.equal(podsumowanieOkresu(stanNa(d,z.chwila),rokKalendarzowy(2025)).metry,z.wtedy.metry);assert.equal(poZamknieciu(d,rokKalendarzowy(2026)).zamkniety,false)
  const w=krok(nowyRejestr(),'okres_podsumowanie',{okres:{rodzaj:'rok',rok:2025}},{dane:d}).wynik;assert.equal(L(w,'zmiana dystansu po zamknięciu okresu').wartosc,z.roznicaMetry);assert.ok(w.twierdzenia.some(t=>t.rodzaj==='fakt'&&/po zamknięciu okresu/.test(t.tresc)))
  const h=historia('pozneImporty'),zh=poZamknieciu(h,rokKalendarzowy(2025));assert.equal(zh.korekt,3);assert.equal(zh.roznicaMetry,1200-800+2500)
  const n=historia('nocne');assert.ok(podsumowanieOkresu(n,rokKalendarzowy(2026)).przezPolnoc>10)
})
test('„5 km z 8” i dystans tuż pod progiem: rekordem jest tylko cały bieg na dystansie, od pełnych metrów do 2% ponad', ()=>{
  const d=C('piecZOsmiu'),n=najlepszeOkresu(d,null)['5 km'];assert.equal(n.zawody.czas,1270);assert.equal(n.zawody.dzien,'2026-05-01','przy równym czasie wygrywa wcześniejszy start');assert.equal(n.trening.czas,1280);assert.ok(![8000].includes(n.zawody.metry)&&![8000].includes(n.trening?.metry))
  for(const x of [n.zawody,n.trening].filter(Boolean))assert.ok(x.metry>=5000&&x.metry<=5100)
})
test('dwuletnie historie: co najmniej 20 profili, wszystkie wymagane grupy, dwa lata zapisów', ()=>{
  assert.ok(PROFILE_LAT.length>=20);for(const g of ['początkujący','ambitni amatorzy','maratończycy','wracający po przerwie','nieregularni','bez zegarka','dwa urządzenia','niepełne pomiary'])assert.ok(GRUPY_PROFILI[g]?.every(k=>PROFILE_LAT.includes(k))&&GRUPY_PROFILI[g].length,g)
  let dwa=0;for(const k of PROFILE_LAT){const d=historia(k),lata=new Set(d.zapisy.map(z=>z.dzien.slice(0,4)));if(lata.has('2025')&&lata.has('2026'))dwa++;assert.deepEqual(historia(k).zapisy.length,d.zapisy.length,'powtarzalne: '+k)}
  assert.ok(dwa>=PROFILE_LAT.length-1,'tylko osoba początkująca nie ma poprzedniego roku');assert.equal(new Set(historia('poczatek').zapisy.map(z=>z.dzien.slice(0,4))).has('2025'),true)
  const bez=historia('bezZegarka');assert.ok(bez.zapisy.filter(z=>z.zrodlo==='recznie').length>bez.zapisy.length/2)
})
test('niezależny wzorzec czasu: każda liczba każdego okresu 48 dzienników zgadza się co do metra i sekundy', {skip:!python&&'brak python3'}, ()=>{
  const kat=mkdtempSync(join(tmpdir(),'sb3-czas-')),plik=join(kat,'lata.json');writeFileSync(plik,JSON.stringify(zrzutLat()))
  for(const [skrypt,wzorzec] of [['wzorzec-sb3-czas.py','wzorzec-sb3-czas.json'],['wzorzec-sb3-lata.py','wzorzec-sb3-lata.json']]){
    const r=spawnSync('python3',['-I',tu('./odbior/'+skrypt),plik],{encoding:'utf8',maxBuffer:1<<28});assert.equal(r.status,0,r.stderr);assert.equal(r.stdout,readFileSync(tu('./odbior/'+wzorzec),'utf8'),wzorzec+' w repozytorium jest tym, co daje wzorzec dziś')}
  const c=przebiegCzasu();assert.deepEqual(c.roznice,[]);assert.ok(c.liczby>=30000);const l=przebiegLat();assert.deepEqual(l.roznice,[]);assert.ok(l.liczby>=8000)
})
test('zgodność podsumowań: rok = suma miesięcy = suma przyciętych tygodni ISO; One (okres, rekordy) i moduł dają to samo', ()=>{
  const z=zgodnosc();assert.deepEqual(z.roznice,[]);assert.ok(z.sprawdzen>=10000)
})
test('osiem pytań: każde trafia do narzędzia, a odpowiedź nie zawiera liczby spoza wyniku', ()=>{
  const ocz=['lata_postep','lata_wolniej','lata_porownanie','lata_regularnosc','lata_strata','dlaczego','sezon_gdyby','lata_rekord']
  for(const k of ['upal','progresja','kontuzja','bezZegarka','poczatek','nieregularny']){const dane=historia(k)
    OSIEM.forEach((q,i)=>{const r=rozpoznaj(q,{dane});assert.equal(r?.nazwa,ocz[i],q);const w=krok(nowyRejestr(),r.nazwa,r.argumenty,{dane}).wynik;assert.notEqual(w.stan,'błąd wywołania',q+' '+k)
      for(const poziom of ['krotka','normalna','szczegolowa']){const o=odpowiedzSportowa(w,{poziom});assert.equal(sladOdpowiedzi(o,w).zgodne,true,k+' '+q+' '+poziom+': '+sladOdpowiedzi(o,w).obce)}
      const p=pakietDlaModelu(w,{zgody:Z}).pakiet;assert.ok(p);if(w.twierdzenia)assert.ok(p.t.every(([r])=>'fohb'.includes(r)))})}
  assert.equal(rozpoznaj('Co zmieniłoby skrócenie dystansu?',{dane:historia('upal')}).argumenty.wariant,'skrocenie')
  assert.equal(krok(nowyRejestr(),'sezon_gdyby',{wariant:'skrocenie'},{dane:historia('upal')}).wynik.stan,'dopytaj','bez wielkości skrócenia narzędzie pyta, a nie zakłada')
})
test('cztery rodzaje twierdzeń: fakt, obliczenie, hipoteza i brak nie mieszają się', ()=>{
  assert.deepEqual(Object.keys(RODZAJE_TWIERDZEN),['fakt','obliczenie','hipoteza','brak'])
  for(const k of [...PROFILE_LAT.map(x=>historia(x)),...PRZYPADKI_CZASU.map(C)])for(const n of NARZEDZIA_LAT){const w=KOD_LAT[n.nazwa]({},{dane:k});if(!w.twierdzenia)continue
    for(const t of w.twierdzenia){assert.ok(t.rodzaj in RODZAJE_TWIERDZEN);if(t.rodzaj==='hipoteza')assert.match(t.tresc,/^możliw/,'hipoteza zaczyna się od „możliwe”: '+t.tresc);else assert.doesNotMatch(t.tresc,/^możliw|prawdopodobnie|zapewne|chyba/,t.rodzaj+' nie spekuluje: '+t.tresc)
      assert.doesNotMatch(t.tresc,/przetren|kontuzj|chor[oy]|uraz|lekarz|powinien|powinna|zalecam|musisz/i,'bez ocen zdrowia i zaleceń: '+t.tresc)}
    assert.deepEqual(w.hipotezy,w.twierdzenia.filter(t=>t.rodzaj==='hipoteza').map(t=>t.tresc));assert.deepEqual(w.nieWiadomo,w.twierdzenia.filter(t=>t.rodzaj==='brak').map(t=>t.tresc))}
  const a=KOD_LAT.lata_wolniej({},{dane:C('wolniejProg')});assert.equal(a.kierunek,'wolniej');assert.equal(a.hipotezy.length,2);assert.ok(a.hipotezy.every(h=>/dane nie dowodzą przyczyny/.test(h)))
  const b=KOD_LAT.lata_wolniej({},{dane:C('wolniejGranice')});assert.deepEqual(b.hipotezy.map(h=>/tętno/.test(h)),[true],'5°C to jeszcze nie hipoteza, 3 ud./min już tak')
  const c=KOD_LAT.lata_wolniej({},{dane:C('wolniejNieDosc')});assert.equal(c.kierunek,'bez wyraźnej zmiany');assert.equal(c.hipotezy.length,0);assert.ok(c.twierdzenia.some(t=>t.rodzaj==='obliczenie'&&/nie potwierdzają/.test(t.tresc)),'gdy założenie pytania nie zgadza się z danymi, narzędzie to mówi i nie szuka przyczyn')
  const d=KOD_LAT.lata_wolniej({},{dane:C('wolniejDwadziescia')});assert.equal(d.hipotezy.length,0);assert.ok(d.nieWiadomo.some(x=>/nie ma różnicy, która tłumaczyłaby/.test(x)),'bez współwystępującej zmiany: brak wyjaśnienia, a nie domysł')
  assert.equal(KOD_LAT.lata_wolniej({},{dane:C('pusty')}).stan,'brak danych');assert.equal(KOD_LAT.lata_postep({},{dane:C('postepTetno')}).werdykt,'bez wyraźnej zmiany','szybciej przy wyższym tętnie to nie sygnał postępu')
  const p=KOD_LAT.lata_porownanie({},{dane:historia('progresja')});assert.ok(p.nieWiadomo.some(x=>/„lepszy”/.test(x)),'moduł nie ocenia, czy rok był lepszy');assert.equal(p.werdykt,undefined)
  const po=KOD_LAT.lata_porownanie({},{dane:historia('poczatek')});assert.equal(po.stan,'czesciowe');assert.ok(po.nieWiadomo.some(x=>/dziennik zaczyna się/.test(x)))
  const stary=krok(nowyRejestr(),'tempo',{dystans:{wartosc:10,jednostka:'km'},czas:{zapis:'50:00'}},{}).wynik,ts=twierdzeniaWyniku(stary);assert.ok(ts.length&&ts.every(t=>t.rodzaj in RODZAJE_TWIERDZEN)&&!ts.some(t=>t.rodzaj==='hipoteza'))
  const wiele=[{rodzaj:'obliczenie',tresc:'a'},{rodzaj:'fakt',tresc:'b'},{rodzaj:'fakt',tresc:'c'},{rodzaj:'hipoteza',tresc:'d'},{rodzaj:'brak',tresc:'e'}],w3=wybierzTwierdzenia(wiele,3).map(t=>t.rodzaj);assert.deepEqual(w3,['obliczenie','hipoteza','brak'],'skrót zachowuje hipotezę, jej obliczenie i brak informacji')
})
test('rekord a trasa: życiowy, roku, sezonu albo tylko wynik na tej samej trasie; treningu i innej trasy się nie myli', ()=>{
  const w=KOD_LAT.lata_rekord({},{dane:C('trasaDystans')});assert.equal(w.werdykt,'najlepszy start roku, nie rekord życiowy');assert.equal(L(w,'najlepszy wcześniejszy wynik na tej trasie: czas').wartosc,2600,'start z dystansem krótszym o ponad 2% nie jest tą samą trasą')
  assert.equal(L(w,'poprzedni najlepszy start na 10 km: czas').wartosc,2600,'9890 m to nie 10 km');const wszystkie=new Set(PROFILE_LAT.map(k=>KOD_LAT.lata_rekord({},{dane:historia(k)}).werdykt).filter(Boolean));assert.ok(wszystkie.size>=5,[...wszystkie].join())
  const t=KOD_LAT.lata_rekord({},{dane:historia('trasa')});assert.ok(t.hipotezy.some(h=>/podejścia/.test(h)));assert.throws(()=>KOD_LAT.lata_rekord({start:'2026-02-30'},{dane:historia('trasa')}),/kalendarzu/)
  assert.equal(KOD_LAT.lata_rekord({start:'2020-01-01'},{dane:historia('trasa')}).stan,'brak danych')
})
test('korekty wieloturowe: „chodziło mi o sezon”, „o ostatnie 60 dni”, „o zeszły rok” przeliczają wynik i unieważniają poprzedni', ()=>{
  const dane=historia('urlop');let r=nowyRejestr();const tura=(n,a)=>{const k=krok(r,n,a,{dane});r=k.rejestr;return k.wynik}
  const a=tura('lata_porownanie',{}),b=tura('popraw',{obliczenie:a.obliczenie,okres:'chodziło mi o sezon'});assert.equal(b.wejscie.skala,'sezon');assert.equal(b.poprawia,a.obliczenie);assert.equal(r.wpisy.find(x=>x.id===a.obliczenie).wazne,false)
  const c=tura('lata_wolniej',{}),d=tura('popraw',{obliczenie:c.obliczenie,okres:'ostatnie 60 dni'});assert.equal(d.wejscie.dni,60)
  const e=tura('okres_podsumowanie',{}),f=tura('popraw',{obliczenie:e.obliczenie,okres:'zeszły rok'});assert.equal(f.wejscie.okres.od,'2025-01-01');assert.notEqual(L(f,'dystans').wartosc,L(e,'dystans').wartosc)
  const g=tura('lata_postep',{}),h=tura('popraw',{obliczenie:g.obliczenie,okres:'zeszły rok'});assert.equal(h.stan,'dopytaj');assert.equal(tura('popraw',{obliczenie:a.obliczenie,okres:'bla'}).stan,'dopytaj')
  assert.deepEqual(okresLatZeSlow('w zeszłym sezonie','2026-12-20'),{rodzaj:'sezon',dzien:'2026-10-31'});assert.equal(okresLatZeSlow('coś innego','2026-12-20'),null);assert.equal(paraOkresow('rok','2026-12-20').poprzedni.do,'2025-12-20')
})
test('zgody i odbiorca: bez zgody na dane sportowe nie ma narzędzi wieloletnich; trener nie widzi biegów sprzed zgody', ()=>{
  const bez=narzedziaDlaModelu({zgody:{model:true,sport:false}}).map(n=>n.name);assert.ok(!bez.some(n=>/^(lata_|okres_|sezon_)/.test(n)))
  for(const q of OSIEM){const d=ograniczNarzedzia(q,{zgody:{model:true,sport:false}});assert.ok(![...d.narzedzia,...d.katalog].some(n=>/^(lata_|okres_|sezon_)/.test(n.name)),q);assert.ok(ograniczNarzedzia(q,{zgody:Z}).narzedzia.length<=LIMIT)}
  const w=krok(nowyRejestr(),'lata_postep',{},{dane:historia('progresja')}).wynik;assert.equal(pakietDlaModelu(w,{zgody:{model:true,sport:false}}).pakiet,null)
  const dane=historia('bazaRowna'),zgoda={...dane,zapisy:dane.zapisy.map(z=>z.dzien<'2026-01-01'?{...z,sprzedZgody:true}:z)},wl=KOD_LAT.lata_porownanie({},{dane:zgoda,odbiorca:'wlasciciel'}),tr=KOD_LAT.lata_porownanie({},{dane:zgoda,odbiorca:'trener'})
  assert.ok(L(wl,'wcześniej: dystans').wartosc>0);assert.equal(L(tr,'wcześniej: biegi').wartosc,0,'trener nie dostaje roku sprzed zgody');assert.equal(L(tr,'teraz: dystans').wartosc,L(wl,'teraz: dystans').wartosc)
  assert.ok(INSTRUKCJA.includes('Hipotezę mówisz jako możliwość'));assert.equal(sprawdzWypowiedz('Zwolniłeś o 9 sekund, bo było cieplej o 12 stopni.',[pakietDlaModelu(KOD_LAT.lata_wolniej({},{dane:C('wolniejProg')}),{zgody:Z}).pakiet]).zgodne,false)
})
test('pamięć wyników: trafienie jest identyczne z liczeniem, korekta i nowy dzień unieważniają, zgoda zmienia klucz, wycofanie czyści', ()=>{
  const dane=historia('pozneImporty'),p=nowaPamiec(),licz=d=>()=>krok(nowyRejestr(),'lata_porownanie',{},{dane:d}).wynik,K={osoba:'a',narzedzie:'lata_porownanie',argumenty:{},odbiorca:'wlasciciel',zgody:Z}
  const a=zPamieci(p,{...K,dane},licz(dane)),kopia={...dane,zapisy:[...dane.zapisy]},b=zPamieci(p,{...K,dane:kopia},()=>{throw new Error('nie powinno liczyć')});assert.equal(a.zrodlo,'policzone');assert.equal(b.zrodlo,'pamięć');assert.equal(b.wynik,a.wynik);assert.ok(Object.isFrozen(b.wynik.liczby))
  const z=dane.zapisy.find(x=>x.dzien==='2026-06-10'||x.dzien>'2026-06-10'),kor={...dane,zapisy:[...dane.zapisy,{...z,wersja:(z.wersja??1)+1,metry:z.metry+2000}]},c=zPamieci(p,{...K,dane:kor},licz(kor));assert.equal(c.zrodlo,'policzone');assert.match(c.powod,/zmieniły/)
  assert.equal(L(c.wynik,'teraz: dystans').wartosc,L(a.wynik,'teraz: dystans').wartosc+2000);assert.notEqual(odciskDanych(kor),odciskDanych(dane));assert.equal(odciskDanych(kopia),odciskDanych(dane))
  assert.equal(zPamieci(p,{...K,dane:{...kor,dzis:'2026-12-21'}},licz({...kor,dzis:'2026-12-21'})).zrodlo,'policzone','nowy dzień to inne okna');assert.equal(zPamieci(p,{...K,argumenty:{skala:'sezon'},dane:kor},()=>krok(nowyRejestr(),'lata_porownanie',{skala:'sezon'},{dane:kor}).wynik).zrodlo,'policzone')
  zPamieci(p,{...K,dane:kor},licz(kor));assert.equal(zPamieci(p,{...K,dane:kor},licz(kor)).zrodlo,'pamięć')
  for(const [co,zm] of [['zgoda na zdrowie',{zgody:{...Z,zdrowie:true}}],['brak zgody na sport',{zgody:{...Z,sport:false}}],['trener',{odbiorca:'trener'}],['inna osoba',{osoba:'b'}]])assert.equal(zPamieci(p,{...K,...zm,dane:kor},licz(kor)).zrodlo,'policzone',co+' to inny klucz')
  assert.equal(zPamieci(p,{...K,dane:kor},licz(kor)).zrodlo,'pamięć')
  for(const [pole,zm] of [['metry',1],['czas',1],['aktywny',false],['rodzaj','Inny rodzaj']])assert.notEqual(odciskDanych({...dane,zapisy:dane.zapisy.map((x,i)=>i===5?{...x,[pole]:typeof zm==='number'?x[pole]+zm:zm}:x)}),odciskDanych(dane),pole)
  assert.notEqual(odciskDanych({...dane,jednostki:dane.jednostki.slice(1)}),odciskDanych(dane));assert.notEqual(odciskDanych({...dane,niedostepnosci:[{od:'2026-01-01',do:'2026-01-02'}]}),odciskDanych(dane))
  assert.ok(wycofanoZgode(p,'a')>=3);assert.equal([...p.wpisy.values()].some(w=>w.osoba==='a'),false);assert.equal(zPamieci(p,{...K,dane:kor},licz(kor)).zrodlo,'policzone')
  const blad=zPamieci(p,{...K,narzedzie:'lata_rekord',argumenty:{start:'zła'},dane},()=>krok(nowyRejestr(),'lata_rekord',{start:'2026-02-30'},{dane}).wynik);assert.equal(blad.wynik.stan,'błąd wywołania');assert.equal(zPamieci(p,{...K,narzedzie:'lata_rekord',argumenty:{start:'zła'},dane},()=>({stan:'policzone'})).zrodlo,'policzone','błędu pamięć nie przechowuje')
  const maly=nowaPamiec({limit:2});for(const o of ['x','y','z'])zPamieci(maly,{...K,osoba:o,dane},licz(dane));assert.equal(maly.wpisy.size,2)
})
test('metody: każde nowe narzędzie ma metodę z zakresem, ograniczeniami i oznaczeniem pewności źródła', ()=>{
  for(const n of NARZEDZIA_LAT){const m=metodyDla(n.nazwa);assert.ok(m.length,n.nazwa);for(const x of m){assert.ok(x.wzor&&x.zakres&&x.ograniczenia.length&&x.zrodla.length);for(const z of x.zrodla)assert.ok(['definicja','rekord wydawcy','umowa BiegaMy','źródło wtórne','fragment wyszukiwarki','niepotwierdzone w źródle'].includes(z.pewnosc),z.pewnosc)}}
  for(const id of ['rokDoRoku','wolniej','rekordTrasa'])assert.ok(metodyDla('lata_postep').concat(metodyDla('lata_rekord'),metodyDla('lata_wolniej')).filter(m=>m.id===id).every(m=>m.zrodla.some(z=>z.pewnosc==='umowa BiegaMy')),id+': heurystyka jest oznaczona jako umowa')
})
test('pliki generowane z kodu są aktualne: kontrakt dla Cloud III i pomiar doboru na drugim zestawie pytań', async ()=>{
  const g=await import('./odbior/generuj-sb3-lata.mjs');assert.equal(readFileSync(tu('./kontrakt-sports-brain-3-lata.json'),'utf8'),JSON.stringify(g.kontrakt(),null,1)+'\n');assert.equal(readFileSync(tu('./odbior/ekonomia-sb3-lata.json'),'utf8'),JSON.stringify(g.ekonomia(),null,1)+'\n')
  const e=g.ekonomia();assert.equal(e.pytania.nieosiagalne,0,'narzędzie, którego dobór nie wybrał, jest zawsze w katalogu');assert.ok(e.definicje.doborZLimitem<e.definicje.wszystkieZwiezle/5);assert.equal(e.zgody.bezZgodySport.narzedziaZDanych,0)
})
