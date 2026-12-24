import test,{after,before} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {jestPostgres} from './supabase-test/postgres.mjs'
import {SYSTEM} from './genesis/genesis.mjs'
import {plikiW} from './hosting/kopie.mjs'
import {kopiaPlikow,pozostalosci,wyczyscPliki} from './convergence/dane-osobowe.mjs'
import {otworzOne,wczytaj} from './migracja/wczytaj.mjs'
import {opis,rozlicz} from './migracja/rozliczenie.mjs'
import {MIGRACJA_DOZWOLONA} from './migracja/decyzje.mjs'
import {RODZAJE_DAWNYCH} from './convergence/dawne.mjs'
import {dzienW} from './migracja/przeklad.mjs'
import {zdanie} from './convergence/widok-historii.mjs'
import {OSOBY,TAJNE,uid} from './migracja/stara-probna.mjs'
import {DOBA,MIN,TERAZ,ath,scena} from './migracja/swiat-probny.mjs'

const pomin=jestPostgres?false:'brak Postgresa na tym komputerze',kod=k=>e=>e.kod===k
const zegar=()=>TERAZ+10*MIN
let s,A,baza,raport
const wczytajDo=(katalog,paczka=A.paczka,o={})=>wczytaj({paczka,katalog,wlasciciel:ath('trener'),zegar,...o})
before(async()=>{if(!pomin){s=scena();A=s.eksportuj();baza=s.nowy();raport=await wczytajDo(baza)}},{timeout:120000})
after(()=>s?.zamknij())
const sql=(katalog,plik,polecenie,...a)=>{const db=new DatabaseSync(plikiW(katalog)[plik]);try{return db.prepare(polecenie)[/^\s*select/i.test(polecenie)?'all':'run'](...a)}finally{db.close()}}
const konto=(katalog,kto)=>sql(katalog,'klub','SELECT konto FROM dawne_osoby WHERE zrodlo=?',ath(kto))[0]?.konto
const zrzut=(katalog,bez=[])=>Object.fromEntries(Object.entries(plikiW(katalog)).map(([n,plik])=>{
  const db=new DatabaseSync(plik,{readOnly:true})
  try{return [n,db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().filter(t=>!bez.includes(t.name)).map(t=>[t.name,db.prepare('SELECT * FROM "'+t.name+'"').all().map(w=>JSON.stringify(w)).sort()])]}finally{db.close()}
}))
async function sesja(o,kto,fn,rola='zawodnik'){
  const id=o.p.otworz(kto,'biegamy',rola),k=()=>o.p.kontekst(id)
  try{return await fn(id,k)}finally{o.p.zamknij(id)}
}

test('zamek: prawdziwe dane i brak wskazanego właściciela zatrzymują wczytanie, zanim cokolwiek powstanie',{skip:pomin},async()=>{
  assert.equal(MIGRACJA_DOZWOLONA,false)
  const k=s.nowy(),prawdziwa={...A.paczka,manifest:{...A.paczka.manifest,syntetyczna:false}}
  await assert.rejects(()=>wczytajDo(k,prawdziwa),kod(403))
  await assert.rejects(()=>wczytajDo(k,{...A.paczka,manifest:{...A.paczka.manifest,syntetyczna:undefined}}),kod(403))
  assert.equal(existsSync(k),false)
  await assert.rejects(()=>wczytajDo(k,A.paczka,{wlasciciel:null}),kod(422))
  await assert.rejects(()=>wczytajDo(k,A.paczka,{wlasciciel:ath('darek')}),kod(422),'usunięte konto nie zostanie właścicielem')
  assert.deepEqual(sql(k,'genesis','SELECT id FROM g_konta'),[])
  assert.deepEqual(sql(k,'klub','SELECT * FROM dawne_osoby'),[])
})

test('wczytanie: rozliczenie zgodne, drugi raz bez jednej zmiany w bazach',{skip:pomin},async()=>{
  const r=rozlicz({paczka:A.paczka,katalog:baza})
  assert.ok(r.ok,opis(r))
  assert.deepEqual([r.liczby.osoby.wOne,r.liczby.treningi.duplikaty,r.liczby.paryDoSprawdzenia],[15,1,2])
  assert.deepEqual([raport.osoby.nowe,raport.osoby.czekaNaDecyzje,raport.dziennik.osobne],[15,4,3])
  assert.deepEqual(r.liczby.ksiega,{rekordow:469,rozliczonych:454,usunieteKonta:10,doDecyzji:5},'rekordy, które czekają na decyzję, nie udają rozliczonych')
  assert.match(opis(r),/^ROZLICZENIE: ZGODNE/)
  assert.deepEqual([r.liczby.treningi.inneWDzienniku,r.liczby.treningi.inneCzekaja,r.liczby.treningi.innePodobne],[2,0,0],'rower i siła są w dzienniku, a nie tylko w historii')
  const przed=zrzut(baza),drugi=await wczytajDo(baza)
  assert.ok(!JSON.stringify(przed).includes(TAJNE),'samopoczucie, notatki i odpowiedzi trenera na nie zostają w starej bazie')
  assert.deepEqual([drugi.osoby.nowe,drugi.historia.nowe,drugi.historia.zmienione,drugi.dziennik.zapisane,drugi.ksiega.nowych],[0,0,0,0,0])
  assert.deepEqual(zrzut(baza),przed)
})

test('rozliczenie wykrywa każde celowe uszkodzenie',{skip:pomin},()=>{
  const ala=konto(baza,'ala'),bartek=konto(baza,'bartek'),celina=konto(baza,'celina'),trener=konto(baza,'trener'),pierwszy="(SELECT min(nr) FROM przyjete_importy WHERE konto='"+ala+"')"
  const j=(pole,v)=>`json_set(dane,'$.${pole}',${v})`
  const psuj=[
    ['bieg zniknął z dziennika','klub',`DELETE FROM przyjete_importy WHERE nr=${pierwszy}`],
    ['bieg w dzienniku ma inne liczby','klub',`UPDATE przyjete_importy SET zapis=json_set(zapis,'$.metry',json_extract(zapis,'$.metry')+10) WHERE nr=${pierwszy}`],
    ['bieg zniknął z dziennika','klub',`UPDATE przyjete_importy SET konto='${celina}' WHERE nr=${pierwszy}`],
    ['bieg w dzienniku bez źródła','klub',`INSERT INTO przyjete_importy(org,konto,dostawca,id,wersja,zapis) SELECT org,konto,'biegamy','obcy',1,json_set(zapis,'$.id','obcy','$.dostawca','biegamy') FROM przyjete_importy WHERE nr=${pierwszy}`],
    ['powtórzony bieg w dzienniku bez decyzji','klub','DELETE FROM dawne_pytania'],
    ['powtórzony bieg w dzienniku bez decyzji','klub',`UPDATE dawne_pytania SET konto='${celina}'`],
    ['brakujący trening','klub',`DELETE FROM dawne WHERE rodzaj='trening' AND id=(SELECT id FROM dawne WHERE rodzaj='trening' AND konto='${ala}' LIMIT 1)`],
    ['trening, którego nie było w starej bazie','klub',`INSERT INTO dawne SELECT org,konto,rodzaj,'${uid(999999)}',dzien,inny,stan,odcisk,dane FROM dawne WHERE rodzaj='trening' AND stan='historia' LIMIT 1`],
    ['zmieniona treść treningu','klub',`UPDATE dawne SET dane=${j('typ',"'Inny'")} WHERE rodzaj='trening' AND json_extract(dane,'$.typ')='Rower'`],
    ['notatka po treningu w One','klub',`UPDATE dawne SET dane=${j('komentarz',"'Łydka ciągnęła'")} WHERE rodzaj='trening' AND json_extract(dane,'$.typ')='Rower'`],
    ['notatka po treningu w One','klub',`UPDATE dawne SET dane=${j('trener',"'Następnym razem wolniej'")} WHERE rodzaj='trening' AND json_extract(dane,'$.typ')='Rower'`],
    ['trening bez biegania zniknął z dziennika','klub',"DELETE FROM aktywnosci WHERE rodzaj='Rower'"],
    ['trening bez biegania ma w dzienniku inne liczby','klub',"UPDATE aktywnosci SET czas=czas+60 WHERE rodzaj='Rower'"],
    ['trening bez biegania ma w dzienniku inne liczby','klub',"UPDATE aktywnosci SET rodzaj='Spacer' WHERE rodzaj='Trening siłowy'"],
    ['trening bez biegania w dzienniku bez źródła','klub',"INSERT INTO aktywnosci SELECT org,konto,'obcy',1,rodzaj,dzien,czas,metry,'stara/obcy',1,odbiorca,1 FROM aktywnosci WHERE rodzaj='Rower'"],
    ['trening uznany za podobny bez podobnego wpisu','klub',"UPDATE dawne SET stan='aktywnosc-podobna' WHERE stan='aktywnosc'"],
    ['trening czeka, choć osoba zdecydowała już o trenerze','klub',"UPDATE dawne SET stan='aktywnosc-czeka' WHERE stan='aktywnosc'"],
    ['trening pominięty bez powodu','klub',`UPDATE dawne SET stan='historia',dane=${j('powod',"'nie-bieg'")} WHERE stan='aktywnosc'`],
    ['przesunięty start biegu','klub',`UPDATE dawne SET dane=${j('bieg.utc',"json_extract(dane,'$.bieg.utc')+3600000")} WHERE rodzaj='trening' AND stan='dziennik' AND konto='${ala}'`],
    ['trening pominięty bez powodu','klub',`UPDATE dawne SET stan='historia',dane=${j('powod',"'bez-czasu'")} WHERE rodzaj='trening' AND stan='czeka' AND konto='${bartek}'`],
    ['trening uznany za duplikat bez pary','klub',`UPDATE dawne SET dane=${j('duplikat',`'${uid(1)}'`)} WHERE json_extract(dane,'$.powod')='duplikat'`],
    ['plan nie trafił do kalendarza One','klub',`DELETE FROM plan_biegow WHERE konto='${ala}' AND id=1`],
    ['inny trening w kalendarzu One','klub',`UPDATE plan_biegow SET metry=metry+1000 WHERE konto='${ala}' AND id=1`],
    ['inny trening w kalendarzu One','klub',`UPDATE plan_biegow SET data=date(data,'+1 day') WHERE konto='${ala}' AND id=1`],
    ['inny trening w kalendarzu One','klub',`UPDATE odcinki_biegu SET plan=${"json_set(plan,'$.opis','Luźno')"} WHERE konto='${ala}' AND wersja=1`],
    ['inny trening w kalendarzu One','klub',`UPDATE odcinki_biegu SET plan=json_set(plan,'$.opis','Luźno') WHERE konto='${ala}' AND wersja=1;UPDATE dawne SET dane=${j('kalendarz.opis',"'Luźno'")} WHERE konto='${ala}' AND stan='kalendarz/1'`],
    ['inny trening w kalendarzu One','klub',"UPDATE odcinki_biegu SET plan=json_set(plan,'$.minuty',45) WHERE json_extract(plan,'$.minuty')=40"],
    ['inny trening w kalendarzu One','klub',`UPDATE plan_biegow SET typ='Mobilność' WHERE konto='${ala}' AND typ='Dzień wolny'`],
    ['plan nie trafił do kalendarza One','klub',`DELETE FROM plan_biegow WHERE konto='${celina}'`],
    ['plan nie trafił do kalendarza One','klub',"UPDATE dawne SET stan='plan-czeka' WHERE stan LIKE 'wlasny/%'"],
    ['plan nie trafił do kalendarza One','klub',"UPDATE dawne SET stan='historia' WHERE stan LIKE 'wlasny/%'"],
    ['dwa dawne treningi w jednym miejscu kalendarza One','klub',`UPDATE dawne SET stan='kalendarz/1' WHERE konto='${ala}' AND stan='kalendarz/2'`],
    ['w kalendarzu One jest trening, którego nie powinno być','klub',`UPDATE dawne SET stan='kalendarz/1' WHERE rodzaj='plan' AND konto='${ala}' AND stan='historia'`],
    ['plan, którego nie było w starej bazie','klub',`UPDATE dawne SET stan='skasowany' WHERE rodzaj='plan' AND konto='${ala}' AND stan='historia'`],
    ['brakujący plan','klub',`DELETE FROM dawne WHERE rodzaj='plan' AND konto='${ala}' AND stan='historia'`],
    ['brakująca odznaka','heritage',`DELETE FROM heritage_medale WHERE konto='${ala}' AND id='dystans_100'`],
    ['odznaka z inną datą','heritage',`UPDATE heritage_medale SET czas=czas+86400000 WHERE konto='${ala}' AND id='pierwszy_krok'`],
    ['odznaka, której nie było w starej bazie','heritage',`INSERT INTO heritage_medale VALUES('biegamy','${celina}','dystans_250',-1,1)`],
    ['brakujący wpis','heritage',`DELETE FROM hv_wpisy WHERE autor='${ala}'`],
    ['ukryty wpis znów jest widoczny','heritage',`UPDATE hv_wpisy SET dane=json_remove(dane,'$.ukryty')`],
    ['wpis z prywatnego profilu jest widoczny','heritage',`UPDATE hv_wpisy SET dane=${j('widok',"'publiczny'")} WHERE autor='${celina}'`],
    ['prywatny profil stał się widoczny','heritage',`UPDATE hv_osoby SET dane=${j('widok',"'znajomi'")} WHERE id='${celina}'`],
    ['profil społeczności pokazuje więcej niż imię','heritage',`UPDATE hv_osoby SET dane=${j('nazwa',"'Bartek Ręczny'")} WHERE id='${bartek}'`],
    ['brakujący komentarz','heritage','DELETE FROM hv_komentarze WHERE nr=(SELECT min(nr) FROM hv_komentarze)'],
    ['brakujące brawo','heritage','DELETE FROM hv_reakcje WHERE rowid=(SELECT min(rowid) FROM hv_reakcje)'],
    ['zgubiona blokada','heritage',"DELETE FROM hv_relacje WHERE typ='blok'"],
    ['brakująca znajomość','heritage',"DELETE FROM hv_relacje WHERE typ='znajomi'"],
    ['brakujące obserwowanie','heritage',"DELETE FROM hv_relacje WHERE typ='obserwuj' AND nr=(SELECT min(nr) FROM hv_relacje WHERE typ='obserwuj')"],
    ['zgubiony albo zmieniony pojedynek','heritage',`UPDATE hv_pojedynki SET dane=${j('wygrana',"'adresat'")}`],
    ['brakujące zawody','klub',"DELETE FROM dawne_wydarzenia WHERE rodzaj='zawody'"],
    ['brakujący zapis na zawody','klub',"DELETE FROM dawne WHERE rodzaj='zapis'"],
    ['brakujący albo zmieniony start','klub',"UPDATE starty_zawodnika SET metry=metry+100"],
    ['brakujący albo zmieniony start','klub',"UPDATE starty_zawodnika SET stan='plan'"],
    ['start nie czeka na decyzję osoby','klub',`INSERT INTO starty_zawodnika SELECT org,'${bartek}','f'||substr(id,2),wersja,zawody,nazwa,dzien,metry,cel,stan,wynik,odbiorca,zapisano FROM starty_zawodnika WHERE konto='${ala}'`],
    ['start nie czeka na decyzję osoby','klub',"UPDATE dawne SET stan='historia' WHERE stan='start-czeka'"],
    ['brakujący albo zmieniony start','klub',"INSERT INTO starty_zawodnika SELECT org,konto,'f'||substr(id,2),wersja,zawody,nazwa,dzien,metry,cel,stan,wynik,odbiorca,zapisano FROM starty_zawodnika"],
    ['brakujący albo zmieniony start','klub',"DELETE FROM starty_zawodnika;UPDATE dawne SET stan='historia' WHERE stan='start'"],
    ['brakujący albo zmieniony wynik','klub',`UPDATE dawne SET dane=${j('oficjalny',2000)} WHERE rodzaj='wynik'`],
    ['brakujący rekord życiowy','klub',`UPDATE dawne SET dane=${j('wynik',"'39:59'")} WHERE rodzaj='rekord'`],
    ['akcja bez historii albo z inną sumą','klub',`UPDATE dawne_wydarzenia SET dane=${j('metry',1)} WHERE rodzaj='akcja'`],
    ['zgubiony wkład w akcję','klub',`DELETE FROM dawne WHERE rodzaj='akcja' AND konto='${ala}'`],
    ['zgubiona wiadomość','klub',"DELETE FROM dawne WHERE rodzaj='wiadomosc'"],
    ['zgubiona wiadomość','klub',`DELETE FROM dawne WHERE rodzaj='rozmowa' AND konto='${bartek}'`],
    ['zgubiony komentarz pod treningiem','klub',"DELETE FROM dawne WHERE rodzaj='komentarz'"],
    ['rekord bez losu','klub',"DELETE FROM dawne_rekordy WHERE tabela='wpisy' AND klucz=(SELECT min(klucz) FROM dawne_rekordy WHERE tabela='wpisy')"],
    ['numer logowania zapisany w One','klub',`UPDATE dawne SET dane=${j('x',`'${uid(100003)}'`)} WHERE rodzaj='cel'`],
    ['osoba bez konta w One','genesis',`UPDATE g_migracje SET klucz='osoba/inna' WHERE klucz IN (SELECT 'osoba/'||odcisk FROM g_powiazania WHERE konto='${ala}');DELETE FROM g_powiazania WHERE konto='${ala}'`],
    ['konto wskazuje inny profil niż stara aplikacja','klub',`UPDATE dawne_osoby SET zrodlo=CASE konto WHEN '${ala}' THEN '${ath('bartek')}' ELSE '${ath('ala')}' END WHERE konto IN ('${ala}','${bartek}')`],
    ['brak roli zawodnika','genesis',`UPDATE g_czlonkostwa SET stan='odebrane' WHERE konto='${ala}'`],
    ['rola trenera niezgodna ze starą bazą','genesis',`UPDATE g_czlonkostwa SET konto='${ala}' WHERE konto='${trener}' AND rola='trener'`],
    ['inny trener niż w starej aplikacji','genesis',`UPDATE g_relacje SET stan='zakonczona' WHERE zawodnik='${ala}'`],
    ['zgoda bez udokumentowanej prośby','genesis',`UPDATE g_zgody SET zawodnik='${bartek}' WHERE zawodnik='${ala}'`],
    ['zgoda bez udokumentowanej prośby','genesis',`UPDATE g_zgody SET zakres='tetno' WHERE zawodnik='${ala}' AND zakres='plan'`],
    ['zagubiona udokumentowana zgoda','genesis',`DELETE FROM g_zgody WHERE zawodnik='${ala}'`]
  ]
  const niewykryte=[]
  for(const [oczekiwany,plik,polecenia] of psuj){
    const k=s.kopia(baza),db=new DatabaseSync(plikiW(k)[plik])
    db.exec('PRAGMA foreign_keys=OFF')
    for(const p of polecenia.split(';')){const {changes}=db.prepare(p).run();assert.ok(changes>0,'uszkodzenie niczego nie zmieniło: '+p)}
    db.close()
    const r=rozlicz({paczka:A.paczka,katalog:k}),kody=r.problemy.map(p=>p.kod)
    if(r.ok||!kody.includes(oczekiwany))niewykryte.push([oczekiwany,kody])
    else assert.match(opis(r),/NIEZGODNE/)
  }
  assert.deepEqual(niewykryte,[])
  assert.ok(psuj.length>=45)
})

test('przerwanie w dowolnym miejscu: następna próba kończy pracę na tych samych kontach i bez powtórek',{skip:pomin},async()=>{
  const wzor=Object.values(zrzut(baza).klub).find(([t])=>t==='dawne')[1].length
  for(let etap=1;etap<=4;etap++){
    const k=s.nowy()
    let nr=0
    await assert.rejects(()=>wczytajDo(k,A.paczka,{zglos:()=>{if(++nr===etap)throw Error('przerwa '+etap)}}),/przerwa/)
    const zarezerwowane=sql(k,'klub','SELECT zrodlo,konto FROM dawne_osoby ORDER BY zrodlo')
    await wczytajDo(k)
    const r=rozlicz({paczka:A.paczka,katalog:k})
    assert.ok(r.ok,'etap '+etap+'\n'+opis(r))
    if(zarezerwowane.length)assert.deepEqual(sql(k,'klub','SELECT zrodlo,konto FROM dawne_osoby ORDER BY zrodlo'),zarezerwowane,'etap '+etap)
    assert.equal(sql(k,'klub','SELECT count(*) n FROM dawne')[0].n,wzor)
  }
  // Zapis numerów kont przetrwał, a tożsamość jeszcze nie powstała.
  const k=s.kopia(baza)
  for(const t of ['g_konta','g_powiazania'])assert.ok(sql(k,'genesis','SELECT count(*) n FROM '+t)[0].n>10)
  // Dziennik wczytany do połowy: część biegów już w nim jest, a historia o tym nie wie.
  sql(k,'klub',"UPDATE dawne SET stan='czeka' WHERE rodzaj='trening' AND stan='dziennik' AND rowid%2=0")
  const w=await wczytajDo(k)
  assert.equal(w.dziennik.zapisane,0)
  assert.ok(w.dziennik.byly>50)
  assert.ok(rozlicz({paczka:A.paczka,katalog:k}).ok)
})

test('usunięte w One nie wraca z żadnej paczki, a ślady osoby znikają także z historii innych',{skip:pomin},async()=>{
  const k=s.kopia(baza),pliki=plikiW(k),bartek=konto(k,'bartek'),ala=konto(k,'ala')
  const eksport=JSON.stringify(kopiaPlikow(pliki,bartek))
  assert.match(eksport,/Historia z BiegaMy\.run/)
  assert.match(eksport,/Twój komentarz pod treningiem innej osoby/)
  assert.ok(!eksport.includes('Ala Kowalska'))
  assert.ok(sql(k,'klub','SELECT count(*) n FROM dawne WHERE konto=? AND inny=?',ala,bartek)[0].n>=2,'rozmowa i komentarz')
  const o=otworzOne(k,{zegar})
  o.g.usunKonto(bartek,{konto:bartek,powod:'decyzja-uzytkownika'})
  o.zamknij()
  wyczyscPliki(pliki,bartek)
  assert.deepEqual(pozostalosci(pliki,bartek),[])
  const w=await wczytajDo(k)
  assert.deepEqual(w.osoby.usunieteWOne,[ath('bartek')])
  assert.equal(konto(k,'bartek'),undefined)
  assert.equal(sql(k,'klub','SELECT count(*) n FROM dawne WHERE konto=? AND inny IS NOT NULL',ala)[0].n,0,'słowa usuniętej osoby nie wracają')
  assert.ok(!JSON.stringify(zrzut(k)).includes('Biegniemy?')||sql(k,'klub',"SELECT count(*) n FROM dawne WHERE dane LIKE '%Mocno!%'")[0].n===0)
  const r=rozlicz({paczka:A.paczka,katalog:k})
  assert.ok(r.ok,opis(r))
  assert.equal(r.liczby.osoby.usunieteWOne,1)
  // Ta sama osoba zakłada w One nowe konto: dostaje puste, a dawna historia, którą usunęła, nie wraca.
  const o2=otworzOne(k,{zegar})
  o2.g.zarejestruj(SYSTEM,{id:'nowybartek',nazwa:'Bartek',dostawca:'biegamy',podmiot:uid(100000+OSOBY.bartek)})
  o2.zamknij()
  assert.deepEqual((await wczytajDo(k)).osoby.usunieteWOne,[ath('bartek')])
  assert.equal(sql(k,'klub',"SELECT count(*) n FROM dawne WHERE konto='nowybartek'")[0].n,0)
})

test('konto założone w One przed przejściem dostaje historię, a jego dane i odznaki zostają',{skip:pomin},async()=>{
  const k=s.nowy(),o=otworzOne(k,{zegar})
  o.g.zarejestruj(SYSTEM,{id:'alawone',nazwa:'Ala z Bety',dostawca:'biegamy',podmiot:uid(100000+OSOBY.ala)})
  o.g.utworzOrganizacje(SYSTEM,{id:'biegamy',nazwa:'BiegaMy',wlasciciel:'alawone'})
  o.g.nadajRole(SYSTEM,{org:'biegamy',konto:'alawone',rola:'zawodnik'})
  o.zamknij()
  sql(k,'heritage',"INSERT INTO hv_osoby(org,id,dane) VALUES('biegamy','alawone',?)",JSON.stringify({id:'alawone',nazwa:'Alutka',widok:'znajomi'}))
  sql(k,'heritage',"INSERT INTO hv_wpisy(org,id,dzien,dane) VALUES('biegamy','w-becie','2026-12-21',?)",JSON.stringify({id:'w-becie',autor:'alawone',kiedy:TERAZ-DOBA,rodzaj:'tekst',tresc:'Z Bety',widok:'znajomi'}))
  sql(k,'heritage',"INSERT INTO heritage_medale VALUES('biegamy','alawone','pierwszy_krok',1,?)",TERAZ-DOBA)
  const w=await wczytajDo(k)
  assert.deepEqual([w.osoby.polaczone,w.osoby.nowe],[1,15])
  assert.equal(konto(k,'ala'),'alawone')
  assert.deepEqual(JSON.parse(sql(k,'heritage',"SELECT dane FROM hv_osoby WHERE id='alawone'")[0].dane),{id:'alawone',nazwa:'Alutka',widok:'znajomi'},'wybór osoby z One zostaje')
  assert.equal(sql(k,'heritage','SELECT id FROM hv_wpisy ORDER BY nr DESC LIMIT 1')[0].id,'w-becie','dawne wpisy stają przed nowszymi')
  assert.equal(sql(k,'heritage',"SELECT czas FROM heritage_medale WHERE konto='alawone' AND id='pierwszy_krok'")[0].czas,TERAZ-300*DOBA,'odznaka odzyskuje dawną datę')
  const r=rozlicz({paczka:A.paczka,katalog:k})
  assert.ok(r.ok,opis(r))
})

test('fale: najpierw wybrane osoby razem ze swoim trenerem, potem reszta, bez różnicy w wyniku',{skip:pomin},async()=>{
  const k=s.nowy(),fala=new Set([ath('ala')]),pierwsza=await wczytajDo(k,A.paczka,{fala})
  assert.deepEqual([pierwsza.osoby.nowe,!!konto(k,'ala'),!!konto(k,'trener'),!!konto(k,'bartek')],[2,true,true,false])
  const r1=rozlicz({paczka:A.paczka,katalog:k,fala:new Set([ath('ala'),ath('trener')])})
  assert.ok(r1.ok,opis(r1))
  assert.equal(r1.liczby.osoby.innaFala,13)
  await wczytajDo(k)
  const r=rozlicz({paczka:A.paczka,katalog:k})
  assert.ok(r.ok,opis(r))
  assert.equal(sql(k,'heritage',"SELECT count(*) n FROM hv_relacje WHERE typ='znajomi'")[0].n,1,'znajomość z osobą z drugiej fali')
  assert.equal(sql(k,'klub','SELECT count(*) n FROM dawne')[0].n,sql(baza,'klub','SELECT count(*) n FROM dawne')[0].n)
})

test('poprawka w starej aplikacji zmienia dziennik, ale nie wtedy, gdy ten bieg pilnuje już zegarek połączony w One',{skip:pomin},async()=>{
  const trening=A.paczka.dane.training_logs.find(l=>l.athlete_id===ath('ala')&&l.external_source==='intervals'&&l.training_type==='Spokojny'),B=structuredClone(A.paczka)
  B.dane.training_logs.find(l=>l.id===trening.id).distance_km=Number(trening.distance_km)+1
  for(const zegarek of [false,true]){
    const k=s.kopia(baza),ala=konto(k,'ala'),wDzienniku=()=>JSON.parse(sql(k,'klub','SELECT zapis FROM przyjete_importy WHERE konto=? AND dostawca=? AND id=? ORDER BY wersja DESC LIMIT 1',ala,'intervals',trening.external_id)[0].zapis).metry
    if(zegarek){sql(k,'klub','CREATE TABLE IF NOT EXISTS intervals_polaczenia(konto TEXT PRIMARY KEY)');sql(k,'klub','INSERT INTO intervals_polaczenia(konto) VALUES(?)',ala)}
    const przed=wDzienniku(),w=await wczytajDo(k,B)
    assert.deepEqual([wDzienniku()-przed,w.uwagi.zmienionePoPrzejsciu],zegarek?[0,1]:[1000,0],zegarek?'zegarek ma pierwszeństwo':'poprawka przechodzi')
  }
})

test('rower i siła ze starej aplikacji: wchodzą raz, poprawka przechodzi, zmiana z One zostaje, a taki sam trening wpisany w One jest pytaniem',{skip:pomin},async()=>{
  const k=s.kopia(baza),ala=konto(k,'ala'),bartek=konto(k,'bartek'),trener=konto(k,'trener'),B=structuredClone(A.paczka),logi=B.dane.training_logs
  const rower=logi.find(l=>l.training_type==='Rower'),sila=logi.find(l=>l.training_type==='Siłownia'),dzien=l=>dzienW(Date.parse(l.logged_at)),nr=n=>String(n).repeat(32)
  const nowy=(n,kto,typ,dni,o={})=>{const l={...sila,id:uid(900000+n),athlete_id:ath(kto),training_type:typ,logged_at:new Date(TERAZ-dni*DOBA).toISOString(),source:'manual',external_source:'app',external_id:null,external_type:null,...o};logi.push(l);return l}
  const moje=async(kto=ala)=>{const o=otworzOne(k,{zegar});try{return await sesja(o,kto,async id=>({propozycje:o.uslugi.rozmowy.treningi(o.p,id,{}).propozycje,
    wpisy:o.uslugi.aktywnosci.lista('biegamy',kto).filter(w=>w.aktywna).map(w=>o.uslugi.rozmowy.treningi(o.p,id,{dostawca:'aktywnosc',id:w.id}).wpisy[0])}))}finally{o.zamknij()}}
  const zmien=async(fn,kto=ala)=>{const o=otworzOne(k,{zegar});try{return await sesja(o,kto,async id=>fn(o,id))}finally{o.zamknij()}}
  assert.deepEqual(sql(k,'klub','SELECT rodzaj,dzien,czas,metry,zegarek FROM aktywnosci WHERE konto=? ORDER BY rodzaj',ala).map(w=>({...w})),[
    {rodzaj:'Rower',dzien:dzien(rower),czas:5400,metry:31500,zegarek:rower.external_id},{rodzaj:'Trening siłowy',dzien:dzien(sila),czas:2700,metry:null,zegarek:sila.external_id}])
  // Zegarek połączony w One zna te same numery, więc nie proponuje ich drugi raz.
  sql(k,'klub','CREATE TABLE IF NOT EXISTS intervals_aktywnosci(org TEXT,konto TEXT,id TEXT,stan TEXT,podpis TEXT,dzien TEXT,dane TEXT,kolizje TEXT,brak INTEGER)')
  sql(k,'klub','INSERT INTO intervals_aktywnosci VALUES(?,?,?,?,?,?,?,?,?)','biegamy',ala,rower.external_id,'inna','',dzien(rower),JSON.stringify({nazwa:'Rower',utc:Date.parse(rower.logged_at),czas:5400,ruch:5400,metry:31500,zrodlo:'GARMIN_CONNECT'}),null,null)
  assert.deepEqual((await moje()).propozycje,[])
  // Ala poprawia siłę w One i dopisuje basen. W starej aplikacji zmieniły się obie dawne pozycje i doszły trzy nowe.
  await zmien((o,id)=>{
    const w=o.uslugi.aktywnosci.lista('biegamy',ala).find(w=>w.rodzaj==='Trening siłowy')
    o.uslugi.aktywnosci.zapiszAktywnosc(o.p,id,{id:w.id,wersja:w.rewizja,rodzaj:w.rodzaj,dzien:w.dzien,minuty:50,metry:null})
    o.uslugi.aktywnosci.zapiszAktywnosc(o.p,id,{id:nr(1),wersja:0,rodzaj:'Pływanie',dzien:dzienW(TERAZ-3*DOBA),minuty:30,metry:1000})
  })
  Object.assign(rower,{distance_km:33,duration:'1:35:00'});sila.duration='1:00:00'
  const basen=nowy(1,'ala','Pływanie',3,{duration:'31:00',distance_km:1}),joga=nowy(2,'ala','Joga',4,{duration:'40:00',distance_km:2})
  nowy(3,'ala','Odpoczynek',5,{duration:'10:00'});nowy(4,'bartek','Rower',6,{duration:'50:00',distance_km:20})
  const w=await wczytajDo(k,B),t=await moje()
  assert.deepEqual([w.dziennik.aktywnosci,w.dziennik.podobneAktywnosci],[2,1])
  assert.deepEqual(t.wpisy.map(w=>[w.rodzaj,w.czas,w.metry]).sort(),[['Joga i mobilność',2400,null],['Pływanie',1800,1000],['Rower',5700,33000],['Trening siłowy',3000,null]],'poprawka roweru przeszła, siła poprawiona w One została')
  assert.deepEqual(t.propozycje.map(p=>[p.rodzaj,p.czas,p.podobna,p.dawna]),[['Pływanie',1860,true,true]])
  assert.deepEqual([t.wpisy.find(w=>w.rodzaj==='Rower').zegarek,t.wpisy.find(w=>w.rodzaj==='Joga i mobilność').dawny],[true,true],'widać, skąd jest wpis')
  let r=rozlicz({paczka:B,katalog:k})
  assert.ok(r.ok,opis(r))
  assert.deepEqual([r.liczby.treningi.inneWDzienniku,r.liczby.treningi.inneCzekaja,r.liczby.treningi.innePodobne],[3,1,1],'rower Bartka czeka na jego decyzję o trenerze')
  await zmien((o,id)=>o.uslugi.aktywnosci.przyjmijZZegarka(o.p,id,{id:nr(2),zegarek:t.propozycje[0].id}))
  assert.equal((await moje()).wpisy.filter(w=>w.rodzaj==='Pływanie').length,2,'osoba uznała, że to dwa treningi')
  const przed=zrzut(k),drugi=await wczytajDo(k,B)
  assert.deepEqual([drugi.dziennik.aktywnosci,drugi.historia.zmienione],[0,0])
  assert.deepEqual(zrzut(k),przed)
  r=rozlicz({paczka:B,katalog:k})
  assert.ok(r.ok&&r.liczby.treningi.innePodobne===0,opis(r))
  // Bartek decyduje o trenerze. Dopiero wtedy jego rower wchodzi do dziennika, a trener widzi go tylko po zgodzie.
  await zmien(async(o,id)=>o.historia.polecenie(id,o.p.kontekst(id).rewizja,{typ:'decyzja',trener:true}),bartek)
  const o=otworzOne(k,{zegar})
  try{await sesja(o,trener,async id=>{
    assert.deepEqual(o.uslugi.rozmowy.treningi(o.p,id,{cel:bartek}).wpisy.filter(w=>w.grupa==='rower').map(w=>[w.czas,w.metry]),[[3000,20000]])
    assert.equal(o.uslugi.aktywnosci.lista('biegamy',ala).every(w=>w.odbiorca!==null),true)
  },'trener')}finally{o.zamknij()}
  assert.ok([basen,joga].every(l=>logi.includes(l)))
})

test('plan ze starej aplikacji: cały tydzień ze słowami trenera, własny osobno, a kto zmienił go w One, ten ma pierwszeństwo',{skip:pomin},async()=>{
  const k=s.kopia(baza),ala=konto(k,'ala'),bartek=konto(k,'bartek'),celina=konto(k,'celina'),trener=konto(k,'trener'),B=structuredClone(A.paczka),plany=B.dane.trainings
  const dz=n=>dzienW(TERAZ+n*DOBA),wzor=plany.find(t=>t.athlete_id===ath('ala')&&t.date===dz(1)),na=n=>plany.find(t=>t.athlete_id===ath('ala')&&t.date===dz(n))
  const nowy=(n,kto,dni,type,o={})=>{const t={...wzor,id:uid(910000+n),athlete_id:ath(kto),date:dz(dni),type,distance_km:null,duration_min:null,pace:null,heart_rate:null,description:null,steps:null,...o};plany.push(t);return t}
  const jako=async(kto,fn,rola='zawodnik')=>{const o=otworzOne(k,{zegar});try{return await sesja(o,kto,async id=>fn(o,id),rola)}finally{o.zamknij()}}
  const skrot=w=>[w.data,w.typ,w.metry??w.minuty??w.odcinki?.[0].sekundy??null,w.opis??''],plan=kto=>jako(kto,(o,id)=>({trenera:o.uslugi.terminy.czytaj(o.p,id)?.plan.map(skrot),odwolane:o.uslugi.terminy.czytaj(o.p,id)?.odwolane.map(skrot),wlasny:o.uslugi.terminy.wlasne(o.p,id).plan.map(skrot),nowe:o.uslugi.terminy.powiadomienie(o.p,id)?.nieprzeczytane}))
  const wgDni=l=>[...l].sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0),zgodne=paczka=>{const r=rozlicz({paczka,katalog:k});assert.ok(r.ok,opis(r));return r.liczby.plany}
  const INTERWALY='6 x 1 km, przerwa 2 min\nRozgrzewka 2 km, strefa tętna 2 / 6 × (1 km mocno, 3:45 do 3:50 min/km + Trucht 2 min)'
  assert.deepEqual(await plan(ala),{trenera:[[dz(1),'Bieg ciągły',9000,'2 km rozgrzewki, 5 km w 4:50, 2 km schłodzenia\nTempo: 4:50 · Tętno: 160-168'],[dz(3),'Interwały',8000,INTERWALY],[dz(4),'Dzień wolny',null,''],
    [dz(5),'Trening siłowy',40,'Przysiady <b>i deska</b> 🏋️‍♀️ "cytat" \\ukośnik\nnowy wiersz'],[dz(6),'Długi bieg',18000,'']],odwolane:[],wlasny:[],nowe:0},'plan trenera co do słowa i bez udawania nowości')
  assert.deepEqual((await plan(celina)).wlasny,[[dz(2),'Długi bieg',15000,'Z generatora']],'plan z generatora stoi we własnym kalendarzu')

  // Drugi dzień w starej aplikacji: nowe jednostki, w tym takie, których kalendarz One nie pokaże.
  const interwaly=nowy(1,'ala',8,'Interwaly',{distance_km:10}),naCzas=nowy(2,'ala',9,'Spokojny',{duration_min:60})
  nowy(3,'ala',9,'Odpoczynek');nowy(4,'ala',10,'Siłownia',{description:'wg kartki'})
  const wlasny=nowy(5,'ala',11,'Spokojny',{coach_id:null,plan_source:'generator',distance_km:5}),wlasnyBartka=nowy(6,'bartek',3,'Regeneracja',{coach_id:null,plan_source:null,duration_min:30}),drugiBartka=nowy(8,'bartek',4,'Spokojny',{coach_id:null,plan_source:null,distance_km:4})
  const dawnaTrenerka=nowy(9,'ala',14,'Spokojny',{distance_km:6,description:'Z wózkiem',coach_id:uid(100000+OSOBY.trenerka)}),wolnyCeliny=nowy(10,'celina',5,'Odpoczynek',{coach_id:null,plan_source:'generator'}),dlugiCeliny=plany.find(t=>t.athlete_id===ath('celina')&&t.date===dz(2))
  nowy(11,'ala',13,'Spokojny',{distance_km:6,coach_id:uid(100000+OSOBY.darek)})
  const [wolny2,bieg2]=[nowy(12,'celina',20,'Odpoczynek',{coach_id:null,plan_source:'generator'}),nowy(13,'celina',21,'Spokojny',{coach_id:null,plan_source:'generator',distance_km:7})]
  let w=await wczytajDo(k,B)
  assert.deepEqual(w.uwagi.planBezMiejsca,{'bez-miary':1,'zajety-dzien':1})
  let p=await plan(ala)
  assert.deepEqual([p.trenera.slice(5),p.wlasny,p.nowe],[[[dz(8),'Interwały',10000,''],[dz(9),'Spokojny bieg',3600,'']],[[dz(11),'Spokojny bieg',5000,'']],0],'plan trenera, którego w One nie ma, zostaje w historii')
  const dawne=()=>jako(ala,(o,id)=>o.uslugi.plan.tydzienPlanu(o.p,id,{od:dz(14)}).dawne.map(skrot))
  assert.deepEqual(await dawne(),[[dz(14),'Spokojny bieg',6000,'Z wózkiem']],'plan od poprzedniej trenerki stoi osobno, z jej słowami')
  let l=zgodne(B)
  assert.deepEqual([l.czeka,l.bezMiary,l.zmienioneWOne,l.skasowane],[2,1,0,0],'własny plan Bartka czeka na jego decyzję o trenerze')
  assert.deepEqual(await jako(trener,(o,id)=>o.uslugi.terminy.wlasne(o.p,id,ala).plan.map(skrot),'trener'),[[dz(11),'Spokojny bieg',5000,'']],'trener widzi własną jednostkę na udokumentowanej zgodzie')

  // W One trener zmienił interwały i dołożył dzień wolny. Ala przesunęła bieg na czas.
  await jako(trener,(o,id)=>{
    const z=o.uslugi.terminy.czytaj(o.p,id,ala),i=z.plan.find(x=>x.data===dz(3))
    const {wersja}=o.uslugi.terminy.zapisz(o.p,id,{cel:ala,data:i.data,id:i.id,metry:8500,typ:i.typ,opis:i.opis,wersja:z.wersja})
    o.uslugi.terminy.zapisz(o.p,id,{cel:ala,data:dz(12),id:null,metry:null,minuty:null,typ:'Dzień wolny',wersja})
  },'trener')
  for(const [dzien,typ,minuty] of [[2,'Rower',60],[22,'Dzień wolny',null]])await jako(celina,(o,id)=>o.uslugi.plan.wlasnyTrening(o.p,id,{id:null,wersja:o.uslugi.terminy.wlasne(o.p,id).wersja,data:dz(dzien),typ,metry:null,minuty}))
  await jako(ala,(o,id)=>{const z=o.uslugi.terminy.czytaj(o.p,id),i=z.plan.find(x=>x.data===dz(9));o.uslugi.plan.przesunTrening(o.p,id,{id:i.id,wersja:z.wersja,data:dz(10)})})
  // W tym czasie w starej aplikacji: nowy opis, zamienione dni, skasowane wybieganie, interwały bez kilometrów i bieg w dniu, który w One jest wolny.
  const C=structuredClone(B),c=C.dane.trainings,wC=t=>c.find(x=>x.id===t.id)
  wC(na(1)).description='Dziś lżej';wC(na(3)).distance_km=12;[wC(na(4)).date,wC(na(5)).date]=[dz(5),dz(4)];wC(interwaly).distance_km=null;wC(naCzas).duration_min=50;wC(wlasny).distance_km=7
  wC(dawnaTrenerka).coach_id=null;[wC(wolnyCeliny).date,wC(dlugiCeliny).date]=[dz(2),dz(5)];[wC(wolny2).date,wC(bieg2).date]=[dz(21),dz(22)]
  C.dane.trainings=c.filter(t=>![na(6).id,drugiBartka.id].includes(t.id))
  C.dane.trainings.push({...wC(na(1)),id:uid(910007),date:dz(12),description:null})
  w=await wczytajDo(k,C)
  assert.deepEqual([w.uwagi.zmienionePoPrzejsciu,w.uwagi.odwolanePlany,w.uwagi.planBezMiejsca],[2,2,{'bez-miary':2,'zajety-dzien':2}])
  assert.deepEqual((await plan(celina)).wlasny,[[dz(2),'Rower',60,''],[dz(5),'Długi bieg',15000,'Z generatora'],[dz(21),'Spokojny bieg',7000,''],[dz(22),'Dzień wolny',null,'']],
    'odpoczynek nie zostaje obok biegu: ani tego, który wszedł na jego dzień, ani tego, który ze swojego dnia nie mógł się ruszyć')
  p=await plan(ala)
  assert.deepEqual(p.trenera,wgDni([[dz(1),'Bieg ciągły',9000,'Dziś lżej\nTempo: 4:50 · Tętno: 160-168'],[dz(3),'Interwały',8500,INTERWALY],[dz(4),'Trening siłowy',40,'Przysiady <b>i deska</b> 🏋️‍♀️ "cytat" \\ukośnik\nnowy wiersz'],[dz(5),'Dzień wolny',null,''],
    [dz(10),'Spokojny bieg',3600,''],[dz(12),'Dzień wolny',null,'']]),'poprawki trenera przeszły, zmiany z One zostały, a dni wymieniły się miejscami')
  assert.deepEqual([wgDni(p.odwolane),p.wlasny],[[[dz(6),'Długi bieg',18000,''],[dz(8),'Interwały',10000,'']],[[dz(11),'Spokojny bieg',7000,'']]])
  assert.equal(p.nowe,8,'zmian, które trener zrobił w One, wczytanie nie oznacza jako przeczytane')
  assert.deepEqual(await dawne(),[[dz(14),'Spokojny bieg',6000,'Z wózkiem']],'trenerka usunęła konto w starej aplikacji, a plan nie przeskoczył do innego kalendarza')
  l=zgodne(C)
  assert.deepEqual([l.zmienioneWOne,l.skasowane,l.bezMiary],[4,2,2])
  const przed=zrzut(k),trzeci=await wczytajDo(k,C)
  assert.deepEqual([trzeci.historia.nowe,trzeci.historia.zmienione,trzeci.uwagi.odwolanePlany],[0,0,0])
  assert.deepEqual(zrzut(k),przed,'ta sama paczka niczego nie zmienia')
  // Po przeczytaniu następna poprawka ze starej aplikacji wchodzi po cichu.
  await jako(ala,(o,id)=>o.uslugi.terminy.odczytano(o.p,id,{wersja:o.uslugi.terminy.czytaj(o.p,id).wersja}))
  C.dane.trainings.find(t=>t.id===na(1).id).description='Jednak mocno'
  await wczytajDo(k,C)
  p=await plan(ala)
  assert.deepEqual([p.trenera[0][3].split('\n')[0],p.nowe],['Jednak mocno',0])
  // Historia mówi, czego kalendarz nie pokazał i dlaczego, a danych technicznych nie pokazuje.
  const historia=await jako(ala,async(o,id)=>(await o.historia.polecenie(id,o.p.kontekst(id).rewizja,{typ:'lista',rodzaj:'plan'})).lista)
  assert.deepEqual(historia.filter(x=>x.powod).map(x=>[x.dzien,x.powod]),[[dz(12),'zajety-dzien'],[dz(10),'bez-miary'],[dz(9),'zajety-dzien'],[dz(8),'bez-miary']])
  assert.ok(historia.every(x=>!('kalendarz' in x)))
  assert.match(zdanie('plan',historia.find(x=>x.dzien===dz(3))).reszta.join('\n'),/6 × \(1 km mocno/)

  // Bartek decyduje o trenerze i dopiero wtedy jego własny plan staje w One.
  assert.deepEqual((await plan(bartek)).wlasny,[])
  await jako(bartek,(o,id)=>o.historia.polecenie(id,o.p.kontekst(id).rewizja,{typ:'decyzja',trener:false}))
  assert.deepEqual((await plan(bartek)).wlasny,[[dz(3),'Regeneracja',30,'']])
  assert.equal(sql(k,'klub','SELECT odbiorca FROM dopiski_planu WHERE konto=?',bartek)[0].odbiorca,null,'bez zgody trener go nie zobaczy')
  assert.equal(zgodne(C).czeka,0)
  assert.ok(plany.includes(wlasnyBartka))
})

test('decyzja zawodnika: jedno pytanie, potem cała historia w dzienniku, a trener widzi ją tylko po zgodzie',{skip:pomin},async()=>{
  for(const zgoda of [true,false]){
    const k=s.kopia(baza),o=otworzOne(k,{zegar}),bartek=konto(k,'bartek'),trener=konto(k,'trener')
    try{
      await sesja(o,bartek,async(id,kon)=>{
        const stan=await o.historia.polecenie(id,kon().rewizja,{typ:'stan'})
        assert.deepEqual([stan.jest,stan.czeka],[true,true])
        assert.equal(o.p.wykonaj(id,'porownaj',{}).wpisy.length,0,'przed decyzją dziennik jest pusty')
        await assert.rejects(async()=>o.historia.polecenie(id,kon().rewizja,{typ:'decyzja'}),kod(400))
        await assert.rejects(async()=>o.historia.polecenie(id,'stara',{typ:'decyzja',trener:true}),kod(409))
        const w=await o.historia.polecenie(id,kon().rewizja,{typ:'decyzja',trener:zgoda})
        assert.equal(w.zapisane,26)
        assert.equal(o.p.wykonaj(id,'porownaj',{}).wpisy.length,26)
        assert.equal((await o.historia.polecenie(id,kon().rewizja,{typ:'stan'})).czeka,false)
        await assert.rejects(async()=>o.historia.polecenie(id,kon().rewizja,{typ:'decyzja',trener:true}),kod(409),'drugi raz już nie pyta')
        const skrzynka=(await o.spolecznosc({id,rewizja:kon().rewizja},{typ:'skrzynka'})).filter(z=>z.nowa)
        assert.deepEqual(skrzynka,[],'dawne odznaki nie zalewają skrzynki')
      })
      await sesja(o,trener,async id=>{
        const widzi=()=>o.p.wykonaj(id,'raportSerii',{cel:bartek})
        if(zgoda)assert.ok(widzi())
        else assert.throws(widzi,kod(403))
        assert.equal(o.p.rozmowa(id,bartek)!==null,zgoda)
      },'trener')
      const odbiorcy=sql(k,'klub',"SELECT DISTINCT json_extract(zapis,'$.odbiorca') x FROM przyjete_importy WHERE konto=?",bartek).map(r=>r.x)
      assert.equal(odbiorcy.length,1)
      assert.equal(odbiorcy[0]===null,!zgoda)
      await sesja(o,trener,async(id,kon)=>assert.rejects(async()=>o.historia.polecenie(id,kon().rewizja,{typ:'stan'}),kod(403)),'trener')
    }finally{o.zamknij()}
    const r=rozlicz({paczka:A.paczka,katalog:k})
    assert.ok(r.ok,opis(r))
    assert.equal(r.liczby.treningi.czeka,60)
  }
})

test('historia osoby: strony, porty zawodów i akcji, cisza w skrzynce i nic cudzego',{skip:pomin},async()=>{
  const k=s.kopia(baza),o=otworzOne(k,{zegar}),ala=konto(k,'ala')
  try{
    await sesja(o,ala,async(id,kon)=>{
      const q=x=>o.historia.polecenie(id,kon().rewizja,x),her=x=>o.spolecznosc({id,rewizja:kon().rewizja},x)
      const stan=await q({typ:'stan'})
      assert.equal(stan.czeka,false)
      assert.equal(stan.zegarek,true,'przypomnienie o ponownym połączeniu zegarka')
      assert.deepEqual(stan.rekordy,[{dystans:'10 km',wynik:'45:10',rok:2025}])
      assert.deepEqual(stan.akcje.map(a=>[a.nazwa,a.stan]),[['Bieg Mikołajkowy','zakończona'],['Dla Fabianka','trwa']])
      let od=0,wszystkie=[]
      while(od!==null){const w=await q({typ:'lista',rodzaj:'trening',od});wszystkie.push(...w.lista);od=w.dalej}
      assert.equal(wszystkie.length,stan.liczby.trening)
      assert.equal(new Set(wszystkie.map(w=>w.id)).size,wszystkie.length)
      assert.deepEqual(wszystkie.map(w=>w.dzien),wszystkie.map(w=>w.dzien).toSorted().reverse())
      assert.ok(wszystkie.every(w=>!('bieg' in w)&&!('aktywnosc' in w)&&!('inny' in w)))
      assert.deepEqual(wszystkie.filter(w=>['Rower','Siłownia'].includes(w.typ)).map(w=>w.wDzienniku),[true,true])
      const rozmowa=(await q({typ:'lista',rodzaj:'wiadomosc'})).lista
      assert.deepEqual(rozmowa.map(w=>[w.od,w.tresc]),[['ja','Dobrze, dzięki!'],['trener','Jutro odpocznij.']])
      for(const zle of [{typ:'lista',rodzaj:'obcy'},{typ:'lista',rodzaj:'trening',od:-1},{typ:'lista',rodzaj:'trening',konto:'x'},{typ:'usun'},{}])await assert.rejects(async()=>q(zle),kod(400))
      const starty=await her({typ:'starty'})
      assert.equal(starty.dostepne,true)
      assert.deepEqual(starty.starty.map(x=>[x.nazwa,x.zgloszenie,x.wynikMs]),[['Maraton Wiosenny',true,null]])
      assert.deepEqual(starty.cele.map(c=>c.nazwa),['Bieg „Dziesiątka”','Maraton Wiosenny','Ultra nad rzeką'])
      const akcje=await her({typ:'akcje'})
      assert.deepEqual([akcje.ulica,akcje.historiaAkcji.map(a=>[a.nazwa,a.stan,a.naDzien])],[null,[['Bieg Mikołajkowy','zakończona','2026-12-22'],['Dla Fabianka','trwa','2026-12-22']]],'suma ze starej bazy nie udaje zestawienia zatwierdzonego przez organizatora')
      const nowe=(await her({typ:'skrzynka'})).filter(z=>z.nowa)
      assert.deepEqual(nowe.map(z=>z.typ),['Zaproszenie do znajomych'],'czeka tylko to, na co trzeba odpowiedzieć')
      const sport=await her({typ:'sport'}),odznaka=sport.historia.find(b=>b.id==='pierwszy_krok')
      assert.equal(odznaka.czas,TERAZ-300*DOBA)
      assert.deepEqual(sport.historia.filter(b=>b.nr<0).map(b=>b.id),['pierwszy_krok','dystans_100'],'w kolejności zdobycia')
    })
    // Wynik potwierdzony przez organizatora trafia do Startów, zgłoszony samodzielnie tylko do historii.
    await sesja(o,konto(k,'bartek'),async(id,kon)=>assert.deepEqual((await o.spolecznosc({id,rewizja:kon().rewizja},{typ:'starty'})).starty.filter(x=>x.wynikMs).map(x=>[x.nazwa,x.wynikMs,x.stan]),[['Dycha Jesienna',2714000,'ukończenie']]))
    await sesja(o,konto(k,'celina'),async(id,kon)=>assert.equal((await o.historia.polecenie(id,kon().rewizja,{typ:'lista',rodzaj:'wiadomosc'})).lista.length,0))
  }finally{o.zamknij()}
})

test('historia: każdy wpis każdej osoby daje się przeczytać',{skip:pomin},async()=>{
  const k=s.kopia(baza),o=otworzOne(k,{zegar}),widziane=new Set()
  try{
    for(const {konto:kto} of sql(k,'klub',"SELECT DISTINCT konto FROM dawne WHERE konto IN (SELECT konto FROM dawne_osoby)"))await sesja(o,kto,async(id,kon)=>{
      const q=x=>o.historia.polecenie(id,kon().rewizja,x)
      for(const {id:rodzaj} of (await q({typ:'stan'})).rodzaje){
        widziane.add(rodzaj)
        for(let od=0;od!==null;){
          const w=await q({typ:'lista',rodzaj,od})
          for(const x of w.lista){
            const {glowne,reszta}=zdanie(rodzaj,x,ms=>new Date(ms).toISOString())
            assert.ok(glowne.length>3,rodzaj+' '+JSON.stringify(x))
            assert.doesNotMatch([glowne,...reszta].join(' '),/undefined|null|NaN|Invalid|\[object|^ ·|· ·/,rodzaj+' '+JSON.stringify(x))
          }
          od=w.dalej
        }
      }
    })
  }finally{o.zamknij()}
  assert.deepEqual([...widziane].sort(),Object.keys(RODZAJE_DAWNYCH).filter(r=>!['zegarek','brawa'].includes(r)).sort())
})
