import test,{after,before,mock} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {jestPostgres} from './supabase-test/postgres.mjs'
import {plikiW,przedStartem} from './hosting/kopie.mjs'
import {wyczyscPliki} from './convergence/dane-osobowe.mjs'
import {gospodarz} from './hosting/gospodarz.mjs'
import {nowySekret,totp,wydawcaProbny} from './convergence/wydawca-probny.mjs'
import {dowodBiegaMy} from './convergence/logowanie.mjs'
import {celeBezDystansu} from './convergence/dawne.mjs'
import {otworzOne,wczytaj} from './migracja/wczytaj.mjs'
import {opis,rozlicz} from './migracja/rozliczenie.mjs'
import {ROZLICZONE,powrot} from './migracja/powrot.mjs'
import {MAPA} from './convergence/mapa-danych.mjs'
import {porownajPaczki} from './migracja/paczka.mjs'
import {OSOBY,TAJNE,uid} from './migracja/stara-probna.mjs'
import {DOBA,MIN,TERAZ,ath,scena} from './migracja/swiat-probny.mjs'

const pomin=jestPostgres?false:'brak Postgresa na tym komputerze',H=3600000,login=kto=>uid(100000+OSOBY[kto])
// Kalendarz, dziennik i społeczność One pytają o bieżącą chwilę. Próba ma jeden wynik bez względu na dzień, w którym biegnie.
const jest=ms=>mock.timers.setTime(ms)
let s
before(()=>mock.timers.enable({apis:['Date'],now:TERAZ}))
before(()=>{if(!pomin)s=scena()},{timeout:120000})
after(()=>s?.zamknij())
const sql=(katalog,plik,q,...a)=>{const db=new DatabaseSync(plikiW(katalog)[plik]);try{return db.prepare(q)[/^\s*select/i.test(q)?'all':'run'](...a)}finally{db.close()}}
const konto=(katalog,kto)=>sql(katalog,'klub','SELECT konto FROM dawne_osoby WHERE zrodlo=?',ath(kto))[0]?.konto
const wczytajDo=(katalog,paczka,ms=TERAZ+10*MIN)=>{jest(ms);return wczytaj({paczka,katalog,wlasciciel:ath('trener'),zegar:()=>ms})}
const zgodne=(paczka,katalog)=>{const r=rozlicz({paczka,katalog});assert.ok(r.ok,opis(r));return r}
const wpiszTrening=(id,kto,o)=>s.pg.zapytaj(`insert into public.training_logs(id,athlete_id,training_type,distance_km,duration,logged_at,created_at,source,external_source,external_id) values('${uid(id)}','${ath(kto)}','Spokojny',${o.km},'${o.czas}','${new Date(o.start).toISOString()}','${new Date(o.zapis??o.start+H).toISOString()}','${o.zrodlo??'manual'}','${o.zrodlo==='intervals'?'intervals':'app'}',${o.nr?`'${o.nr}'`:'null'});`)
async function sesja(o,k,fn,rola='zawodnik'){
  const id=o.p.otworz(k,'biegamy',rola)
  try{return await fn(id,()=>o.p.kontekst(id).rewizja,x=>o.spolecznosc({id,rewizja:o.p.kontekst(id).rewizja},x))}finally{o.p.zamknij(id)}
}

test('dogrywka: zmiany ze starej aplikacji między dwoma wczytaniami wchodzą raz, a decyzje z One zostają',{skip:pomin},async()=>{
  jest(TERAZ)
  // Dzień przed pierwszym wczytaniem Ala wpisała dwa biegi ręcznie, bez zegarka.
  wpiszTrening(700001,'ala',{km:7.3,czas:'40:00',start:TERAZ-DOBA})
  wpiszTrening(700002,'ala',{km:9.1,czas:'50:00',start:TERAZ-2*DOBA})
  const A=s.eksportuj(),k=s.nowy()
  await wczytajDo(k,A.paczka)
  zgodne(A.paczka,k)
  const ala=konto(k,'ala'),trener=konto(k,'trener'),biegow=()=>sql(k,'klub','SELECT count(DISTINCT dostawca||id) n FROM przyjete_importy WHERE konto=?',ala)[0].n,przed=biegow()
  // Trener zmienił już w One jeden z przeniesionych biegów.
  let o=otworzOne(k,{zegar:()=>TERAZ+20*MIN})
  const plan=s.pg.zapytaj(`select id,date,type,distance_km from public.trainings where athlete_id='${ath('ala')}' and status='planned' and coach_id is not null order by date`),dlugiBieg=plan.find(p=>Number(p.distance_km)===18).id
  await sesja(o,trener,async id=>{
    const w=o.uslugi.terminy.czytaj(o.p,id,ala),bieg=w.plan.find(b=>b.metry===8000),dlugi=w.plan.find(b=>b.metry===18000)
    const {wersja}=o.uslugi.terminy.zapisz(o.p,id,{cel:ala,data:bieg.data,id:bieg.id,metry:8500,typ:'Interwały',wersja:w.wersja})
    o.uslugi.terminy.zapisz(o.p,id,{cel:ala,data:dlugi.data,id:dlugi.id,metry:18000,typ:dlugi.typ,opis:'Ostatnie 2 km szybciej',wersja})
  },'trener')
  o.zamknij()
  // Następny dzień w starej aplikacji.
  s.pg.zapytaj(`update public.trainings set date='2026-12-24',distance_km=11 where id='${plan[0].id}';update public.trainings set distance_km=6 where id='${plan[1].id}';update public.trainings set distance_km=16 where id='${dlugiBieg}'`)
  wpiszTrening(700003,'ala',{km:12.5,czas:'1:05:00',start:TERAZ+2*H,zrodlo:'intervals',nr:'i7700003'})
  // Zegarek dosłał trening, który Ala miała już wpisany ręcznie, a drugi wpis ręczny został wzbogacony danymi z zegarka.
  wpiszTrening(700004,'ala',{km:7.31,czas:'39:40',start:TERAZ-DOBA+4*H,zrodlo:'intervals',nr:'i7700004',zapis:TERAZ+3*H})
  s.pg.zapytaj(`update public.training_logs set external_source='intervals',external_id='i7700002' where id='${uid(700002)}'`)
  const [podwojny]=s.pg.zapytaj(`select id from public.training_logs where athlete_id='${ath('ala')}' and distance_km=5 and duration='27:00' order by logged_at`)
  s.pg.zapytaj(`update public.training_logs set distance_km=5.6,comment='Poprawiam dystans' where id='${podwojny.id}'`)
  s.pg.zapytaj(`update public.friendships set status='accepted' where status='pending'`)
  const [wpis]=s.pg.zapytaj(`select id from public.wpisy where athlete_id='${ath('bartek')}'`)
  s.pg.zapytaj(`update public.wpisy set ukryty_at=now() where id='${wpis.id}'`)
  s.pg.zapytaj(`insert into public.wpisy(id,athlete_id,tresc,created_at) values('${uid(700010)}','${ath('ala')}','Nowy wpis ze starej aplikacji','${new Date(TERAZ+H).toISOString()}')`)
  s.pg.zapytaj(`insert into public.achievements(id,athlete_id,badge_id,earned_at) values('${uid(700011)}','${ath('ala')}','dystans_5000','${new Date(TERAZ+H).toISOString()}')`)
  const [stary]=s.pg.zapytaj(`select id from public.messages limit 1`)
  s.pg.zapytaj(`delete from public.messages where id='${stary.id}'`)
  const B=s.eksportuj(TERAZ+DOBA),w=await wczytajDo(k,B.paczka,TERAZ+DOBA+MIN)
  assert.equal(biegow(),przed+1,'doszedł jeden nowy bieg, bez dwóch powtórek z zegarka')
  assert.deepEqual(w.ksiega.zniknely,[{tabela:'messages',klucz:stary.id}],'skasowane w starej aplikacji czeka na decyzję, nic nie znika samo')
  const kalendarz=id=>sql(k,'klub',"SELECT p.data,p.metry,p.wersja,p.id FROM plan_biegow p JOIN dawne d ON d.konto=p.konto AND d.stan='kalendarz/'||p.id WHERE d.id=? ORDER BY p.wersja DESC LIMIT 1",id)[0]
  assert.deepEqual([kalendarz(plan[0].id).data,kalendarz(plan[0].id).metry],['2026-12-24',11000],'trener przesunął bieg w starej aplikacji')
  assert.equal(kalendarz(plan[1].id).metry,8500,'zmiana zrobiona w One wygrywa')
  assert.equal(kalendarz(dlugiBieg).metry,18000,'słowna wskazówka trenera też jest zmianą zrobioną w One')
  const zapis=sql(k,'klub','SELECT zapis FROM przyjete_importy WHERE konto=? AND id=? ORDER BY wersja DESC LIMIT 1',ala,podwojny.id)[0]
  assert.equal(JSON.parse(zapis.zapis).metry,5600,'poprawka dystansu to nowa wersja tego samego biegu')
  const hv=(t,id)=>JSON.parse(sql(k,'heritage','SELECT dane FROM hv_'+t+' WHERE id=?',id)[0].dane)
  assert.equal(hv('wpisy',wpis.id).ukryty,true,'moderacja obowiązuje też w One')
  assert.equal(hv('wpisy',uid(700010)).tresc,'Nowy wpis ze starej aplikacji')
  assert.equal(sql(k,'heritage',"SELECT count(*) n FROM hv_relacje WHERE typ='zapros'")[0].n,0)
  assert.equal(sql(k,'heritage',"SELECT count(*) n FROM hv_relacje WHERE typ='znajomi'")[0].n,2)
  assert.deepEqual(sql(k,'heritage','SELECT id FROM heritage_medale WHERE konto=? AND nr<0 ORDER BY nr',ala).map(r=>r.id),['pierwszy_krok','dystans_100','dystans_5000'])
  const kopia=JSON.stringify(sql(k,'klub','SELECT * FROM dawne ORDER BY konto,rodzaj,id')),trzeci=await wczytajDo(k,B.paczka,TERAZ+DOBA+2*MIN)
  assert.deepEqual([trzeci.historia.nowe,trzeci.historia.zmienione,trzeci.dziennik.zapisane,trzeci.ksiega.zmienionych],[0,0,0,0])
  assert.equal(JSON.stringify(sql(k,'klub','SELECT * FROM dawne ORDER BY konto,rodzaj,id')),kopia)
})

test('powrót: stara baza dostaje wszystko, co powstało w One, dokładnie raz, bez powiadomień i bez poszerzania widoczności',{skip:pomin},async()=>{
  const A=s.eksportuj(TERAZ+DOBA),k=s.nowy(),T=TERAZ+DOBA+H
  await wczytajDo(k,A.paczka,T)
  const ala=konto(k,'ala'),bartek=konto(k,'bartek'),trener=konto(k,'trener'),celina=konto(k,'celina'),grazyna=konto(k,'grazyna')
  let teraz=T
  const o=otworzOne(k,{zegar:()=>teraz}),kl=()=>{jest(++teraz);return 'k'+teraz}
  const suma=kto=>s.pg.zapytaj(`select suma,ile from public.suma_biegowa('${ath(kto)}','-infinity','infinity')`)[0],przed=suma('ala')
  let poprawiony,ukryty,dwaRazy
  await sesja(o,ala,async(id,rew,her)=>{
    const m=o.p.wykonaj(id,'porownaj',{}),recznie=m.wpisy.filter(w=>w.dostawca==='biegamy'),stare=m.wpisy.filter(w=>w.dostawca==='intervals')
    poprawiony=recznie.find(w=>w.metry===6000)
    await o.uslugi.koryguj(o.p,id,{id:poprawiony.id,dostawca:'biegamy',operacja:'dystans',metry:6400,wersja:m.wersja})
    // Ten bieg ktoś poprawi także w starej aplikacji, już po przejściu.
    dwaRazy=recznie.find(w=>w.metry===5000)
    await o.uslugi.koryguj(o.p,id,{id:dwaRazy.id,dostawca:'biegamy',operacja:'dystans',metry:5300,wersja:o.p.wykonaj(id,'porownaj',{}).wersja})
    ukryty=stare[0]
    await o.uslugi.koryguj(o.p,id,{id:ukryty.id,dostawca:'intervals',operacja:'wycofaj',wersja:o.p.wykonaj(id,'porownaj',{}).wersja})
    // Nowe biegi z trzech źródeł. Jeden z zegarka zna już także stara baza.
    o.uslugi.importy.zrodlo(o.p,id,'intervals',[{id:'i8800001',utc:T-5*H,strefa:'Europe/Warsaw',metry:10234,czas:3700,ruch:3600,zrodlo:'sprzet'},{id:'i8800002',utc:T-9*H,strefa:'Europe/Warsaw',metry:4000,czas:1500,ruch:null,zrodlo:'sprzet'}])
    o.uslugi.importy.telefon(o.p,id,{id:'tel-1',utc:T-2*H,strefa:'Europe/Warsaw',metry:3210,czas:1200,ruch:1100})
    // Bieg zapisany i schowany już w One nie wraca do starej aplikacji.
    o.uslugi.importy.telefon(o.p,id,{id:'tel-2',utc:T-12*H,strefa:'Europe/Warsaw',metry:2500,czas:900,ruch:900})
    const schowany=o.p.wykonaj(id,'porownaj',{})
    await o.uslugi.koryguj(o.p,id,{id:'tel-2',dostawca:schowany.wpisy.find(w=>w.id==='tel-2').dostawca,operacja:'wycofaj',wersja:schowany.wersja})
    // To, co zna tylko dziennik One: aktywności z ręki (jedna wycofana), rodzaj biegu i rozmowa pod treningiem.
    const {aktywnosci,rozmowy}=o.uslugi,dzien='2026-12-20'
    for(const [i,rodzaj] of ['Rower','Trening siłowy'].entries())aktywnosci.zapiszAktywnosc(o.p,id,{id:String(i).repeat(32),wersja:0,rodzaj,dzien,minuty:40,metry:null})
    aktywnosci.wycofajAktywnosc(o.p,id,{id:'1'.repeat(32),wersja:1,aktywna:false})
    o.uslugi.trener.zapiszProfilSportowy(o.p,id,{wersja:0,cel:null,opisCelu:'',dystans:null,odRoku:null,dni:[],dlugiBieg:null,pora:null,nawierzchnie:[],sprzet:'',uwagi:TAJNE+' profil'})
    o.uslugi.trener.zapiszBol(o.p,id,{id:'9'.repeat(32),wersja:0,dzien:new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'}),miejsce:'Kolano',strona:'lewa',nasilenie:'Lekki',wplyw:'Trenuję normalnie',opis:TAJNE+' ból',stan:'trwa',koniec:null,dlaTrenera:false})
    // Rower, który stara baza ma, poprawiony dopiero w One.
    const dawny=aktywnosci.lista('biegamy',ala).find(w=>w.rodzaj==='Rower'&&w.zegarek)
    aktywnosci.zapiszAktywnosc(o.p,id,{id:dawny.id,wersja:dawny.rewizja,rodzaj:'Rower',dzien:dawny.dzien,minuty:95,metry:32000})
    aktywnosci.rodzajBiegu(o.p,id,{dostawca:'intervals',id:'i8800001',rodzaj:'Interwały',wersja:0})
    aktywnosci.rodzajBiegu(o.p,id,{dostawca:'telefon',id:'tel-1',rodzaj:'Podbiegi',wersja:0})
    aktywnosci.rodzajBiegu(o.p,id,{dostawca:'biegamy',id:poprawiony.id,rodzaj:'Tempo',wersja:0})
    rozmowy.ocenaTreningu(o.p,id,{dostawca:'intervals',id:'i8800001',feel:'good',comment:TAJNE+' samopoczucie',wersja:0,dlaTrenera:true})
    o.uslugi.trener.zapiszRekord(o.p,id,{dystans:'5 km',wersja:0,czas:1500,dzien:null})
    o.uslugi.trener.zapiszStart(o.p,id,{id:'5'.repeat(32),wersja:0,nazwa:'Bieg Wiosny',dzien:'2027-03-21',metry:10000,cel:null})
    o.uslugi.trener.wpisPosilku(o.p,id,{data:new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'}),klucz:'7'.repeat(32),wersja:null,pora:1,nazwa:TAJNE+' posiłek',kcal:500,etykieta:null,mikro:null})
    o.uslugi.trener.zapiszWJadlospisie(o.p,id,{id:'8'.repeat(32),wersja:0,dzien:new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'}),pora:1,nazwa:TAJNE+' plan',gramy:null,etykieta:null,skladniki:[]})
    await her({typ:'post',tresc:'Z One, dla "wszystkich" \' i \\ tak',widok:'publiczny',klucz:kl()})
    await her({typ:'post',tresc:TAJNE+' dla znajomych',widok:'znajomi',klucz:kl()})
    const wpisBartka=(await her({typ:'strona',lista:'wpisy'})).wpisy.find(w=>w.autor===trener)
    await her({typ:'komentarz',id:wpisBartka.id,tresc:'Komentarz z One',klucz:kl()})
    await her({typ:'reakcja',id:wpisBartka.id,brawo:true,klucz:kl()})
    await her({typ:'obserwuj',id:grazyna,klucz:kl()})
    await her({typ:'sport'})
  })
  await sesja(o,celina,async(id,rew,her)=>her({typ:'post',tresc:TAJNE+' z prywatnego profilu',widok:'publiczny',klucz:kl()}))
  await sesja(o,bartek,async(id,rew,her)=>her({typ:'profil',nazwa:'Bartek',widok:'prywatny',klucz:kl()}))
  o.g.rozlaczZTrenerem(bartek,{org:'biegamy',zawodnik:bartek,trener,powod:'koniec współpracy'})
  // Przeniesiona zgoda to plan i treningi. Oceny pod treningiem trener nie widzi, dopóki zawodniczka sama nie włączy odczuć.
  const podBiegiem=id=>o.uslugi.rozmowy.treningi(o.p,id,{cel:ala,dostawca:'intervals',id:'i8800001'}).wpisy[0]
  await sesja(o,trener,async id=>{
    const {ocena,znacznik}=podBiegiem(id)
    assert.deepEqual([ocena,znacznik],[null,undefined])
  },'trener')
  o.g.udzielZgody(ala,{org:'biegamy',odbiorca:trener,zakresy:['odczucia'],tekst:'proba-zgody'})
  // Zakres obejmuje nowe dane. Ocenę sprzed zgody zawodniczka pokazuje świadomie, zapisując ją jeszcze raz.
  await sesja(o,trener,async id=>assert.equal(podBiegiem(id).ocena,null,'pierwsze nadanie zakresu odsłoniło ocenę sprzed zgody'),'trener')
  await sesja(o,ala,async id=>{
    const ocena=(wersja,dlaTrenera)=>o.uslugi.rozmowy.ocenaTreningu(o.p,id,{dostawca:'intervals',id:'i8800001',feel:'good',comment:TAJNE+' samopoczucie',wersja,dlaTrenera})
    ocena(1,false)
    ocena(2,true)
  })
  await sesja(o,trener,async id=>{
    const w=o.uslugi.terminy.czytaj(o.p,id,ala),[pierwszy,drugi]=w.plan
    let wersja=o.uslugi.terminy.zapisz(o.p,id,{cel:ala,data:'2027-01-12',id:null,metry:15000,typ:'Długi bieg',wersja:w.wersja}).wersja
    wersja=o.uslugi.terminy.zapisz(o.p,id,{cel:ala,data:'2027-01-13',id:null,metry:7000,typ:'Podbiegi',wersja}).wersja
    wersja=o.uslugi.terminy.zapisz(o.p,id,{cel:ala,data:'2026-12-25',id:pierwszy.id,metry:9900,typ:pierwszy.typ,wersja}).wersja
    o.uslugi.terminy.decyzjaBiegu(o.p,id,{cel:ala,id:drugi.id,decyzja:'odwołano',wersja})
    o.uslugi.rozmowy.odpowiedzTreningu(o.p,id,{cel:ala,dostawca:'intervals',id:'i8800001',znacznik:podBiegiem(id).znacznik,tekst:TAJNE+' odpowiedź'})
    o.uslugi.trener.zapiszNotatke(o.p,id,{cel:ala,id:'3'.repeat(32),wersja:0,dzien:'2026-12-23',tekst:TAJNE+' notatka trenera'})
    o.uslugi.trener.zapiszBlok(o.p,id,{cel:ala,id:'4'.repeat(32),wersja:0,nazwa:'Baza',rodzaj:'Baza',od:'2027-01-11',do:'2027-02-07',metryTygodnia:null})
    for(const [nr,aktywny] of [['5',true],['6',false]]){const w=o.uslugi.trener.nowySzkic(o.p,id,{id:nr.repeat(32),nazwa:'Szkic '+nr});if(!aktywny)o.uslugi.trener.usunSzkic(o.p,id,{id:w.id,wersja:w.wersja,aktywny})}
  },'trener')
  o.zamknij()
  // Osoba usunięta w One i zegarek, który równolegle dosłał jeden bieg także do starej bazy.
  const o2=otworzOne(k,{zegar:()=>teraz+1}),osobaB=konto(k,'henryk')
  o2.g.usunKonto(osobaB,{konto:osobaB,powod:'decyzja-uzytkownika'})
  o2.zamknij()
  wyczyscPliki(plikiW(k),osobaB)
  wpiszTrening(710002,'ala',{km:4,czas:'25:00',start:T-9*H,zrodlo:'intervals',nr:'i8800002'})
  s.pg.zapytaj(`update public.training_logs set distance_km=5.2 where id='${dwaRazy.id}'`)
  // Wyzwalacz starej bazy, który przy zwykłym zapisie wysłałby powiadomienie.
  s.pg.zapytaj(`create table one_proba.powiadomienia(kto uuid);create function one_proba.powiadom() returns trigger language plpgsql as $$begin insert into one_proba.powiadomienia values(new.athlete_id);return new;end$$;
    create trigger proba_powiadom after insert on public.training_logs for each row execute function one_proba.powiadom()`)
  try{
    const B=s.eksportuj(TERAZ+DOBA+2*H),wroc=()=>powrot({paczka:B.paczka,katalog:k,zegar:()=>TERAZ+DOBA+2*H})
    // Rozjemca unieważnił jedną z odznak zdobytych w One. Do starej aplikacji nie trafi.
    const odznak=wroc().raport.dopisane.achievements,medal=sql(k,'heritage',"SELECT id FROM heritage_medale WHERE konto=? AND nr>=0 ORDER BY czas DESC,id LIMIT 1",ala)[0].id
    sql(k,'heritage',"INSERT INTO heritage_decyzje(org,konto,id,stan,czas,autor,powod) VALUES('biegamy',?,?,'unieważniona',?,'rozjemca','próba')",ala,medal,TERAZ+DOBA+2*H)
    const {sql:plik,raport}=wroc()
    assert.deepEqual(raport.dopisane,{training_logs:2,trainings:2,wpisy:1,wpisy_komentarze:1,spolecznosc_brawa:1,friendships:0,follows:1,blokady:0,achievements:raport.dopisane.achievements})
    assert.ok(raport.dopisane.achievements>0,'odznaki zdobyte w One')
    assert.equal(raport.dopisane.achievements,odznak-1,'unieważniona odznaka nie wraca')
    assert.deepEqual(raport.doDecyzji.zmienioneWObuMiejscach,[{tabela:'training_logs',id:dwaRazy.id}])
    assert.deepEqual(raport.doDecyzji.usunieteWOne,[ath('henryk')])
    assert.equal(raport.doDecyzji.ukryteBiegi.length,1)
    assert.equal(raport.doDecyzji.odwolanePlany.length,1)
    assert.equal(raport.doDecyzji.wezszyWidok,2,'wpis dla znajomych i wpis z prywatnego profilu zostają w One')
    const {aktywnosciInneNizBieg,zmienioneAktywnosci,decyzjeOWykonaniuPlanu,odczuciaPodTreningami,odpowiedziPodTreningami,notatkiTrenera,blokiPlanu,szkicePlanow,rekordyWpisane,startyZawodnika,wpisyZywienia,zaplanowanePosilki,profileSportowe,zgloszeniaBolu,innyRodzajBiegu}=raport.doDecyzji
    assert.deepEqual([aktywnosciInneNizBieg,zmienioneAktywnosci,decyzjeOWykonaniuPlanu,odczuciaPodTreningami,odpowiedziPodTreningami],[1,1,0,1,1],'raport mówi, czego plik nie przenosi, a wycofanej aktywności i dawnej bez zmian nie liczy')
    assert.deepEqual([notatkiTrenera,blokiPlanu,szkicePlanow],[1,1,1],'praca trenera zapisana tylko w One, bez usuniętego szkicu')
    assert.deepEqual([rekordyWpisane,startyZawodnika,wpisyZywienia,zaplanowanePosilki,profileSportowe,zgloszeniaBolu],[1,1,1,1,1,1])
    assert.deepEqual(innyRodzajBiegu,[poprawiony.id],'rodzaju starego rekordu plik nie zmienia, tylko go wskazuje')
    assert.ok(!plik.includes(TAJNE))
    assert.ok(!/\bdelete\b|\btruncate\b|\bdrop\b/i.test(plik.replace(/'(?:[^']|'')*'/g,"''")),'plik niczego nie kasuje')
    const wykonaj=()=>s.pg.zapytaj(plik)
    wykonaj()
    const po=suma('ala')
    assert.equal(Math.round((po.suma-przed.suma)*100),Math.round((10.23+3.21+4+.4+.2)*100),'nowe biegi, poprawka dystansu i bieg z zegarka, każdy raz')
    assert.equal(s.pg.zapytaj(`select distance_km from public.training_logs where id='${dwaRazy.id}'`)[0].distance_km,5.2,'zmianę zrobioną w obu miejscach rozstrzyga człowiek')
    assert.equal(po.ile,przed.ile+3)
    const [z1]=s.pg.zapytaj(`select training_type,duration,pace,source,external_id from public.training_logs where external_id='i8800001'`)
    assert.deepEqual(z1,{training_type:'Interwały',duration:'1:00:00',pace:'5:52',source:'intervals',external_id:'i8800001'})
    assert.deepEqual(s.pg.zapytaj(`select training_type,public.is_run_type(training_type) biegowy from public.training_logs where external_id='telefon-tel-1'`),[{training_type:'Wybieganie',biegowy:true}],'nazwa nieznana starej aplikacji nie gubi kilometrów')
    assert.equal(s.pg.zapytaj('select count(*) n from one_proba.powiadomienia')[0].n,0,'nikt nie dostaje powiadomień o starych zdarzeniach')
    assert.deepEqual(s.pg.zapytaj(`select type,distance_km,description from public.trainings where date in ('2027-01-12','2027-01-13') and athlete_id='${ath('ala')}' order by date`),[{type:'Wybieganie',distance_km:15,description:null},{type:'Interwały',distance_km:7,description:'Podbiegi'}])
    assert.equal(s.pg.zapytaj(`select count(*) n from public.trainings where date='2026-12-25' and distance_km=9.9`)[0].n,1)
    assert.deepEqual(s.pg.zapytaj(`select is_public,coach_id from public.athletes where id='${ath('bartek')}'`),[{is_public:false,coach_id:null}],'ukryty profil i koniec współpracy obowiązują też po powrocie')
    assert.equal(s.pg.zapytaj(`select tresc from public.wpisy where tresc like 'Z One%'`)[0].tresc,'Z One, dla "wszystkich" \' i \\ tak')
    const C=s.eksportuj(TERAZ+DOBA+3*H)
    wykonaj()
    assert.deepEqual(porownajPaczki(C.katalog,s.eksportuj(TERAZ+DOBA+3*H).katalog),[],'drugie uruchomienie niczego nie zmienia')
    assert.deepEqual(powrot({paczka:C.paczka,katalog:k}).raport.dopisane,Object.fromEntries(Object.keys(raport.dopisane).map(t=>[t,0])),'nic więcej do dopisania')

    // Po powrocie ludzie znów przechodzą do One: te same bazy, bez jednej powtórki, i osobno do pustych baz.
    const ile=()=>sql(k,'klub','SELECT count(DISTINCT dostawca||id) n FROM przyjete_importy WHERE konto=?',ala)[0].n,bylo=ile(),planow=sql(k,'klub','SELECT count(*) n FROM plan_biegow WHERE konto=?',ala)[0].n
    await wczytajDo(k,C.paczka,TERAZ+DOBA+4*H)
    assert.equal(ile(),bylo)
    assert.equal(sql(k,'klub','SELECT count(*) n FROM plan_biegow WHERE konto=?',ala)[0].n,planow)
    const pusta=s.nowy()
    await wczytajDo(pusta,C.paczka,TERAZ+DOBA+4*H)
    const r=zgodne(C.paczka,pusta),b=r.bilans.find(x=>x.osoba===ath('ala'))
    assert.equal(b.staraKm,Math.round(suma('ala').suma*1000))
    assert.equal(sql(pusta,'heritage',"SELECT count(*) n FROM hv_wpisy WHERE json_extract(dane,'$.tresc') LIKE 'Z One%'")[0].n,1)
  }finally{s.pg.zapytaj('drop trigger proba_powiadom on public.training_logs;drop function one_proba.powiadom();drop table one_proba.powiadomienia')}
})

test('powrót planu: tylko pola zmienione w One, odcinki słowami, a rekordu ruszonego w obu miejscach plik nie zmienia',{skip:pomin,timeout:120000},async()=>{
  jest(TERAZ)
  const z=scena(),dz=n=>new Date(TERAZ+n*DOBA).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
  try{
    const dlugi='Bieg przez las, '.repeat(60).trim(),wiersz=(n,kto)=>`where athlete_id='${ath(kto)}' and date='${dz(n)}'`
    z.pg.zapytaj(`update public.trainings set description='${dlugi}' ${wiersz(6,'ala')};update public.trainings set pace='3:45',heart_rate='170' ${wiersz(3,'ala')}`)
    const przed=z.pg.zapytaj('select * from public.trainings order by id'),A=z.eksportuj(),k=z.nowy()
    await wczytajDo(k,A.paczka)
    zgodne(A.paczka,k)
    const bez=powrot({paczka:A.paczka,katalog:k}).raport
    assert.deepEqual([bez.dopisane.trainings,bez.poprawione,bez.doDecyzji.zmienioneWObuMiejscach],[0,0,[]],'plan, którego nikt w One nie ruszył, nie wraca wcale')
    const ala=konto(k,'ala'),celina=konto(k,'celina'),trener=konto(k,'trener'),o=otworzOne(k,{zegar:()=>TERAZ+20*MIN}),odcinki=[{rodzaj:'Interwał',metry:800,powtorzenia:5,przerwa:400,tempo:225}]
    await sesja(o,trener,async id=>{
      const w=o.uslugi.terminy.czytaj(o.p,id,ala)
      let {wersja}=w
      const zmien=(dzien,pola)=>{const {id:nr,data,typ,metry,minuty,odcinki,opis}=w.plan.find(x=>x.data===dz(dzien)),b={data,typ,metry,...(minuty===undefined?{}:{minuty}),...(odcinki&&!pola.metry?{odcinki}:{}),...(opis?{opis}:{}),...pola};wersja=o.uslugi.terminy.zapisz(o.p,id,{cel:ala,id:nr,wersja,...b}).wersja}
      zmien(1,{data:dz(2)});zmien(3,{metry:9000,opis:'7 x 1 km'});zmien(5,{minuty:50});zmien(6,{opis:'Krócej, bo wyścig'})
      const nowy=q=>{wersja=o.uslugi.terminy.zapisz(o.p,id,{cel:ala,id:null,wersja,...q}).wersja}
      nowy({data:dz(8),typ:'Interwały',metry:5600,odcinki,opis:'Żwawo'});nowy({data:dz(9),typ:'Trening siłowy',metry:null,minuty:45});nowy({data:dz(10),typ:'Spokojny bieg',metry:null,odcinki:[{rodzaj:'Bieg',sekundy:2700,powtorzenia:1,przerwa:0,tempo:null}]})
    },'trener')
    await sesja(o,celina,async id=>{
      const w=o.uslugi.terminy.wlasne(o.p,id),[g]=w.plan
      const {wersja}=o.uslugi.plan.przesunTrening(o.p,id,{id:g.id,wersja:w.wersja,data:dz(4)})
      o.uslugi.plan.wlasnyTrening(o.p,id,{id:null,wersja,data:dz(5),typ:'Rower',metry:null,minuty:60})
    })
    o.zamknij()
    const B=z.eksportuj(TERAZ+H),{sql:plik,raport}=powrot({paczka:B.paczka,katalog:k,zegar:()=>TERAZ+H})
    assert.deepEqual([raport.dopisane.trainings,raport.poprawione,raport.doDecyzji.skroconePlany.length,raport.doDecyzji.odwolanePlany.length],[4,4,1,0])
    z.pg.zapytaj(plik)
    const po=z.pg.zapytaj('select * from public.trainings order by id'),stary=t=>przed.find(x=>x.id===t.id),roznice=t=>Object.fromEntries(Object.keys(t).filter(x=>JSON.stringify(t[x])!==JSON.stringify(stary(t)[x])).map(x=>[x,t[x]]))
    assert.deepEqual(po.filter(t=>stary(t)&&Object.keys(roznice(t)).length).map(t=>[stary(t).type,roznice(t)]).sort((a,b)=>a[0]<b[0]?-1:1),[
      ['Długi',{date:dz(4)}],['Interwały',{distance_km:9,pace:null,heart_rate:null,description:'7 x 1 km',steps:null}],['Siłownia',{duration_min:50}],['Tempo',{date:dz(2)}]],'słowa i tempo trenera zostają tam, gdzie nikt ich nie zmienił')
    assert.deepEqual(po.filter(t=>!stary(t)).map(t=>[String(t.date).slice(0,10),t.type,t.distance_km,t.duration_min,t.description,t.plan_source,t.coach_id===null]).sort((a,b)=>a[0]<b[0]?-1:1),[
      [dz(5),'Rower',null,60,null,null,true],[dz(8),'Interwały',5.6,null,'Żwawo · Interwał · 5 × 800 m · 3:45 min/km · między nimi 400 m truchtu','coach',false],[dz(9),'Siłownia',null,45,null,'coach',false],[dz(10),'Spokojny',null,45,null,'coach',false]])
    const drugi=powrot({paczka:z.eksportuj(TERAZ+H+MIN).paczka,katalog:k,zegar:()=>TERAZ+H+MIN}).raport
    assert.deepEqual([drugi.dopisane.trainings,drugi.poprawione,drugi.doDecyzji.zmienioneWObuMiejscach],[0,0,[]],'następny plik wie, co zapisał poprzedni')
    // Kto w tym czasie zrobił albo zmienił trening w starej aplikacji, temu plik niczego nie nadpisze.
    for(const zmiana of ["status='done'","description='Jednak inaczej'"]){
      z.pg.zapytaj(`update public.trainings set date='${dz(1)}',${zmiana} where date='${dz(2)}' and athlete_id='${ath('ala')}'`)
      const r=powrot({paczka:z.eksportuj(TERAZ+2*H).paczka,katalog:k,zegar:()=>TERAZ+2*H}).raport
      assert.deepEqual([r.poprawione,r.doDecyzji.zmienioneWObuMiejscach.length],[0,1],zmiana)
      z.pg.zapytaj(`update public.trainings set date='${dz(2)}',status='planned',description='2 km rozgrzewki, 5 km w 4:50, 2 km schłodzenia' where date='${dz(1)}' and athlete_id='${ath('ala')}'`)
    }
    // Ponowne przejście tej samej osoby: One poznaje swoje zmiany i swoje dopisane jednostki.
    const ile=()=>sql(k,'klub','SELECT count(*) n FROM plan_biegow')[0].n,bylo=ile(),C=z.eksportuj(TERAZ+3*H)
    await wczytajDo(k,C.paczka,TERAZ+3*H)
    assert.equal(ile(),bylo)
    zgodne(C.paczka,k)
  }finally{z.zamknij()}
})

test('powrót mówi, których modułów stara aplikacja w ogóle nie zna i ilu osób to dotyczy',{skip:pomin},async()=>{
  jest(TERAZ)
  const A=s.eksportuj(),k=s.nowy()
  await wczytajDo(k,A.paczka)
  const ala=konto(k,'ala'),bartek=konto(k,'bartek'),zostaje=()=>powrot({paczka:A.paczka,katalog:k,zegar:()=>TERAZ+30*MIN}).raport.zostajeWOne
  assert.deepEqual(zostaje(),{},'zaraz po przejściu nie ma niczego, czego stara aplikacja nie zna')
  for(const [i,kto] of [ala,ala,bartek,'k-obca'].entries())sql(k,'klub','INSERT INTO studio_rezerwacje VALUES(?,?,?,?,?,?,?,?,?,?)','biegamy','r'+i,'bieznia-1',kto,'2027-01-0'+(i+1),720,780,'rezerwacja',null,TERAZ)
  sql(k,'klub','INSERT INTO studio_rezerwacje VALUES(?,?,?,?,?,?,?,?,?,?)','inna-organizacja','r9','bieznia-1',ala,'2027-01-09',720,780,'rezerwacja',null,TERAZ)
  sql(k,'klub',"INSERT INTO zdarzenia(org,konto,rodzaj,data,autor,klucz,wartosc,tresc) VALUES('biegamy',?,'wiadomosc','2027-01-02','zawodnik:x','w1',-1,'Dzień dobry')",ala)
  assert.deepEqual(zostaje(),{'Wiadomości z trenerem':1,'Rezerwacje stanowisk':2},'osoby, a nie wiersze, i tylko z tej organizacji')
  // Każda tabela osoby jest albo rozliczona, albo w raporcie. Wpis o tabeli, której nie ma, ukryłby literówkę.
  for(const [baza,lista] of Object.entries(ROZLICZONE))assert.deepEqual(lista.filter(t=>!MAPA[baza][t]?.kopia),[],baza)
})

test('starty: przyszły zapis i cel są na liście startów One, bez dystansu czekają na osobę, a wycofane w starej aplikacji znikają',{skip:pomin},async()=>{
  jest(TERAZ)
  const maraton=s.pg.zapytaj("select id from public.races where name='Maraton Wiosenny'")[0].id,bez=uid(730001)
  const cele=(kto,lista)=>s.pg.zapytaj(`update public.athletes set race_goals='${JSON.stringify(lista)}' where id='${ath(kto)}'`)
  s.pg.zapytaj(`insert into public.races(id,name,date,distance_km,status,created_at) values('${bez}','Festiwal Biegowy','2027-02-14',null,'approved',now());insert into public.race_signups(id,race_id,athlete_id,created_at) values('${uid(730002)}','${bez}','${ath('ala')}',now())`)
  s.pg.zapytaj(`delete from public.race_signups where race_id='${maraton}' and athlete_id='${ath('bartek')}'`)
  const zMaratonem={name:'Maraton Wiosenny',date:'2027-04-18',race_id:maraton},ultra={name:'Ultra nad  rzeką',date:'2027-06-12'}
  cele('ala',[zMaratonem,ultra,{name:'Zeszłoroczny',date:'2025-06-12'}])
  cele('bartek',[zMaratonem])
  // Bartka przypisał trener, bez prośby. Powrót z wcześniejszej próby zakończył tę współpracę, więc ją przywracamy.
  s.pg.zapytaj(`update public.athletes set coach_id='${login('trener')}' where id='${ath('bartek')}'`)
  const A=s.eksportuj(),k=s.nowy()
  await wczytajDo(k,A.paczka)
  const ala=konto(k,'ala'),bartek=konto(k,'bartek'),trener=konto(k,'trener'),lista=kto=>sql(k,'klub','SELECT zawody,nazwa,dzien,metry,cel,stan,wersja FROM starty_zawodnika WHERE konto=? ORDER BY dzien,id',kto).map(w=>({...w}))
  const wejdz=async(kto,fn,rola)=>{const o=otworzOne(k,{zegar:()=>TERAZ+20*MIN});try{return await sesja(o,kto,(id,rew)=>fn(o,id,rew),rola)}finally{o.zamknij()}}
  const start=o=>({zawody:'dawne/'+maraton,nazwa:'Maraton Wiosenny',dzien:'2027-04-18',metry:42195,cel:null,stan:'zapisany',wersja:1,...o})
  assert.deepEqual([lista(ala),lista(bartek)],[[start()],[]],'Ala prosiła o trenera w starej aplikacji, a Bartek dopiero zdecyduje, tak jak o planie i biegach')
  zgodne(A.paczka,k)
  await wejdz(bartek,(o,id,rew)=>o.historia.polecenie(id,rew(),{typ:'decyzja',trener:false}))
  assert.deepEqual([lista(ala),lista(bartek)],[[start()],[start({stan:'plan'})]],'zapis i cel na te same zawody to jeden start')
  zgodne(A.paczka,k)
  // Trener widzi start na tej samej zgodzie co plan. Kto jej nie dał, tego startu nie pokazujemy.
  await wejdz(trener,(o,id)=>{
    assert.deepEqual(o.uslugi.trener.mojeStarty(o.p,id,{cel:ala}).starty.map(w=>w.nazwa),['Maraton Wiosenny'])
    assert.equal(Object.hasOwn(o.uslugi.trener.mojeStarty(o.p,id,{cel:ala}),'dawneCele'),false,'cel bez dystansu to rozmowa z osobą, nie z trenerem')
    assert.throws(()=>o.uslugi.trener.mojeStarty(o.p,id,{cel:bartek}),e=>e.kod===403)
  },'trener')
  await wejdz(ala,(o,id)=>{
    const {mojeStarty,zapiszSie,zapiszStart,kalendarzZawodow}=o.uslugi.trener,x=()=>mojeStarty(o.p,id,{}).dawneCele,[festiwal,rzeka]=x()
    assert.deepEqual(celeBezDystansu(new DatabaseSync(plikiW(k).klub,{readOnly:true}))('biegamy',ala,'2027-03-01').map(c=>c.nazwa),['Ultra nad rzeką'],'po dniu zawodów cel już o nic nie pyta')
    assert.deepEqual([festiwal,rzeka].map(({id:_,...c})=>c),[{zawody:'dawne/'+bez,nazwa:'Festiwal Biegowy',dzien:'2027-02-14',stan:'zapisany'},{nazwa:'Ultra nad rzeką',dzien:'2027-06-12',stan:'plan'}],'dystansu nie zgadujemy, a przeszły cel zostaje w historii')
    zapiszSie(o.p,id,{id:festiwal.id,zawody:festiwal.zawody,metry:15000,cel:null})
    zapiszStart(o.p,id,{id:rzeka.id,wersja:0,nazwa:rzeka.nazwa,dzien:rzeka.dzien,metry:62000,cel:null})
    assert.deepEqual([x(),kalendarzZawodow(o.p,id,{}).zawody.map(w=>w.moj?.stan)],[[],['zapisany','zapisany']])
    zapiszStart(o.p,id,{id:rzeka.id,wersja:1,nazwa:'Ultra, wersja nocna',dzien:rzeka.dzien,metry:62000,cel:null})
    assert.deepEqual(x(),[],'zmiana nazwy nie przywraca pytania o dystans')
  })
  zgodne(A.paczka,k)
  assert.equal(powrot({paczka:A.paczka,katalog:k,zegar:()=>TERAZ+30*MIN}).raport.doDecyzji.startyZawodnika,2,'do decyzji idą tylko starty, których stara baza nie zna')
  // Bartek dopisał w One docelowy czas. Potem stara aplikacja zmieniła termin zawodów: nietknięty start idzie za nią, a zmieniony mówi o tym osobie.
  await wejdz(bartek,(o,id)=>o.uslugi.trener.zapiszStart(o.p,id,{id:o.uslugi.trener.mojeStarty(o.p,id,{}).starty[0].id,wersja:1,nazwa:'Maraton Wiosenny',dzien:'2027-04-18',metry:42195,cel:14400}))
  s.pg.zapytaj(`update public.races set date='2027-04-25' where id='${maraton}'`)
  const B=s.eksportuj()
  await wczytajDo(k,B.paczka)
  zgodne(B.paczka,k)
  assert.deepEqual([lista(ala).length,lista(ala).find(w=>w.metry===42195)],[3,start({dzien:'2027-04-25'})],'drugie wczytanie niczego nie dubluje')
  await wejdz(bartek,(o,id)=>assert.deepEqual(o.uslugi.trener.mojeStarty(o.p,id,{}).starty.map(w=>[w.dzien,w.cel,w.zmiana]),[['2027-04-18',14400,{stan:'ogłoszone',dzien:'2027-04-25'}]]))
  // Ala wypisała się w starej aplikacji, ale cel zostaje, więc start zostaje już nie jako zapis. Bartek skasował cel, który zdążył zmienić w One.
  s.pg.zapytaj(`delete from public.race_signups where race_id='${maraton}'`)
  cele('bartek',[])
  const C=s.eksportuj()
  await wczytajDo(k,C.paczka)
  zgodne(C.paczka,k)
  assert.deepEqual(lista(ala).find(w=>w.metry===42195),start({dzien:'2027-04-25',stan:'plan'}))
  assert.deepEqual(lista(bartek),[start({stan:'plan',cel:14400,wersja:2})],'zmieniony w One jest już sprawą osoby')
  cele('ala',[ultra])
  const D=s.eksportuj()
  await wczytajDo(k,D.paczka)
  assert.deepEqual(lista(ala).map(w=>w.metry),[15000,62000],'nietknięty start znika razem z celem, a dodane w One zostają')
  // Cel wraca i dopiero potem dochodzi zapis: to dalej jeden start. Usunięty w One nie wraca z kolejnym wczytaniem.
  cele('ala',[zMaratonem])
  await wczytajDo(k,s.eksportuj().paczka)
  assert.equal(lista(ala).find(w=>w.metry===42195)?.stan,'plan')
  const zapis=n=>s.pg.zapytaj(`insert into public.race_signups(id,race_id,athlete_id,created_at) values('${uid(n)}','${maraton}','${ath('ala')}',now())`)
  zapis(730003)
  const E=s.eksportuj()
  await wczytajDo(k,E.paczka)
  zgodne(E.paczka,k)
  assert.deepEqual([lista(ala).length,lista(ala).find(w=>w.metry===42195)?.stan],[3,'zapisany'])
  await wejdz(ala,(o,id)=>{const w=o.uslugi.trener.mojeStarty(o.p,id,{}).starty.find(w=>w.metry===42195);o.uslugi.trener.usunStart(o.p,id,{id:w.id,wersja:w.wersja})})
  s.pg.zapytaj(`update public.races set city='Inny las',date='2027-04-26' where id='${maraton}'`)
  const F=s.eksportuj()
  await wczytajDo(k,F.paczka)
  assert.equal(lista(ala).length,2)
  assert.deepEqual(zgodne(F.paczka,k).liczby.wydarzenia.startyUsunieteWOne,1)
  // Kto zapisał się w One sam, zanim przyszedł jego dawny zapis, ma jeden start: swój.
  await wejdz(ala,(o,id)=>o.uslugi.trener.zapiszSie(o.p,id,{id:'e'.repeat(32),zawody:'dawne/'+maraton,metry:42195,cel:13000}))
  s.pg.zapytaj(`delete from public.race_signups where race_id='${maraton}'`)
  cele('ala',[])
  await wczytajDo(k,s.eksportuj().paczka)
  zapis(730004)
  await wczytajDo(k,s.eksportuj().paczka)
  assert.deepEqual(lista(ala).filter(w=>w.metry===42195).map(w=>w.cel),[13000])
  const [{metry}]=sql(k,'klub',"SELECT json_extract(dane,'$.start.metry') metry FROM dawne WHERE konto=? AND rodzaj='zapis' AND stan='historia' AND json_extract(dane,'$.start.zawody')=?",ala,'dawne/'+maraton)
  assert.deepEqual([metry,celeBezDystansu(new DatabaseSync(plikiW(k).klub,{readOnly:true}))('biegamy',ala,'2026-12-24').some(c=>c.zawody==='dawne/'+maraton)],[42195,false],'o znany dystans nie pytamy')
})

test('prawdziwy serwer: stare hasło otwiera konto z całym dorobkiem, a dogrywka działa przy pracującym One',{skip:pomin,timeout:120000},async t=>{
  // Scena w czasie rzeczywistym, bo serwer i logowanie używają prawdziwego zegara.
  mock.timers.reset()
  const teraz=Date.now(),zywa=scena({teraz:teraz-H})
  t.after(()=>zywa.zamknij())
  const A=zywa.eksportuj(teraz-H),k=zywa.nowy(),kopie=join(zywa.dir,'kopie')
  // Tak jak na serwerze: najpierw rejestr usunięć przy pustych bazach, dopiero potem ludzie.
  przedStartem({katalog:k,kopie})
  await wczytaj({paczka:A.paczka,katalog:k,wlasciciel:ath('trener')})
  // Rola trenera otwiera dane innych osób, więc wymaga kodu z aplikacji. Trener włącza go w BiegaMy.run przed dniem przejścia.
  const sekret=nowySekret(),ludzie=[['ala','haslo-ali-1'],['bartek','haslo-bartka-1'],['trener','haslo-trenera-1'],['darek','haslo-darka-1']]
    .map(([n,haslo])=>({id:login(n),email:n+'@example.test',haslo,nazwa:n,rola:'zawodnik',...(n==='trener'?{totp:sekret}:{})}))
  const w=wydawcaProbny(ludzie),adres=await w.start()
  t.after(()=>w.zamknij())
  const u=await gospodarz({tryb:'proba',katalog:k,kopie,logowanie:{wydawca:adres,klucz:w.kluczPubliczny},pisz:()=>{}})
  t.after(()=>u.stop())
  const baza='http://127.0.0.1:'+u.port,post=async(typ,q,id,rewizja)=>{const r=await fetch(baza+'/v1',{method:'POST',headers:{origin:baza,'content-type':'application/json'},body:JSON.stringify({typ,q,sesja:id,rewizja})});return {s:r.status,j:await r.json().catch(()=>null)}}
  const wejdz=async(n,rola='zawodnik')=>{
    const o=ludzie.find(x=>x.nazwa===n),z=await dowodBiegaMy({wydawca:adres,klucz:w.kluczPubliczny},{email:o.email,haslo:o.haslo,kod:o.totp?totp(o.totp,Date.now()):''})
    const l=await post('wejscie',{typ:'zaloguj',dostawca:'biegamy',dowod:z.dowod})
    if(l.s!==200)return {s:l.s}
    const {sesja}=(await post('wejscie',{typ:'wejdz',zeton:l.j.zeton,org:'biegamy',rola})).j??{}
    return {s:200,konto:l.j.konto,zeton:l.j.zeton,q:async(typ,q={})=>{const {rewizja}=(await post('kontekst',{},sesja)).j;return post(typ,q,sesja,rewizja)}}
  }
  const ala=await wejdz('ala')
  assert.equal(ala.konto,konto(k,'ala'),'to samo logowanie, bez rejestracji')
  assert.equal((await wejdz('darek')).s,401,'usunięte konto nie ma wstępu')
  const stan=(await ala.q('dawne',{typ:'stan'})).j
  assert.deepEqual([stan.jest,stan.czeka],[true,false])
  assert.ok(stan.liczby.trening>40)
  const sport=(await ala.q('heritage',{typ:'sport'})).j
  assert.ok(sport.historia.some(b=>b.id==='pierwszy_krok'&&b.nr<0))
  assert.ok(sport.biegi.length>40)
  assert.deepEqual((await ala.q('heritage',{typ:'starty'})).j.dostepne,true)
  const bartek=await wejdz('bartek')
  assert.equal((await bartek.q('dawne',{typ:'stan'})).j.czeka,true)
  const decyzja=await bartek.q('dawne',{typ:'decyzja',trener:true})
  assert.deepEqual([decyzja.s,decyzja.j.zapisane>20],[200,true])
  const trener=await wejdz('trener','trener')
  assert.equal(trener.s,200)
  const plan=await trener.q('plan',{})
  assert.equal(plan.s,200,JSON.stringify(plan.j).slice(0,200))
  const osoby=plan.j.osoby.map(a=>a.id)
  assert.ok(osoby.includes(ala.konto)&&osoby.includes(bartek.konto),'trener widzi osoby, które się zgodziły')
  // Dogrywka przy włączonym serwerze. Ala w tym czasie korzysta z aplikacji.
  zywa.pg.zapytaj(`insert into public.training_logs(id,athlete_id,training_type,distance_km,duration,logged_at,created_at,source,external_source,external_id) values('${uid(720001)}','${ath('ala')}','Spokojny',8.88,'48:00','${new Date(teraz-2*H).toISOString()}','${new Date(teraz-H).toISOString()}','intervals','intervals','i7200001')`)
  const B=zywa.eksportuj(Date.now()),przed=sport.biegi.length,ruch=Promise.all(Array.from({length:20},()=>ala.q('heritage',{typ:'strona',lista:'wpisy'})))
  const w2=await wczytaj({paczka:B.paczka,katalog:k,wlasciciel:ath('trener')})
  assert.equal(w2.dziennik.zapisane,1)
  assert.ok((await ruch).every(r=>r.s===200),'w trakcie dogrywki nikt nie dostał błędu')
  assert.equal((await ala.q('heritage',{typ:'sport'})).j.biegi.length,przed+1,'nowy bieg widać bez restartu')
  assert.ok(rozlicz({paczka:B.paczka,katalog:k}).ok)
  assert.ok(readFileSync(plikiW(k).klub).length>0)
})
