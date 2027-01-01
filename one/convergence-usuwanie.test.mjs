import {dokumentSerii} from './seria-sqlite.mjs'
import {tabelePrzeliczenia} from './heritage/przeliczenie.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {copyFileSync,existsSync,mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {basename,dirname,join,relative,resolve} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import {srodowisko} from './convergence/srodowisko.mjs'
import {TABELA_KONSULTACJI} from './konsultacje.mjs'
import {MAPA,PLIKI} from './convergence/mapa-danych.mjs'
import {wyczyscPliki,kopiaPlikow,pozostalosci,rozbieznosci} from './convergence/dane-osobowe.mjs'
import {przydzialProfili} from './convergence/profile.mjs'
import {zwyciezca} from './heritage/postep.mjs'

// Wykonawca na plikach z prawdziwym schematem. Każda tabela dostaje dane dwóch osób i trenera.
// Usuwana osoba ma znikać co do bajtu, pozostałe nie mogą stracić ani jednego wiersza.
// Zegarek włączony na sucho: tabele powstają, a z niczym się nie łączy.
const ZEGAREK={ustawienia:{klient:'proba',sekret:'sekret-proby',powrot:'http://127.0.0.1:1/zegarek',klucz:Buffer.alloc(32,7),adresy:{zgoda:'http://127.0.0.1:1/z',zeton:'http://127.0.0.1:1/t',api:'http://127.0.0.1:1/api'}}}
const OLA='kx7oiaoiaoia2',ZOSIA='kq7zoszoszos2',EWA='ky7ewaewaewa2',TOM='kz7tomtomtom2',ORG='studio'
const kan=(kto,co)=>'KANAREK-'+kto.slice(1,3)+'-'+co,imie=kto=>'Imię '+kto.slice(1,3)
const baza=(plik,fn)=>{const db=new DatabaseSync(plik);try{return fn(db)}finally{db.close()}}
const wiersze=(db,t,w)=>{for(const x of w){const k=Object.keys(x);db.prepare(`INSERT INTO ${t}(${k.join()}) VALUES(${k.map(()=>'?').join()})`).run(...Object.values(x))}}
function osoba(pliki,k,druga,nr){
  const K=co=>kan(k,co),o={org:ORG,konto:k},b={...o,trener:TOM}
  baza(pliki.klub,db=>{
    wiersze(db,'zdarzenia',[{...o,rodzaj:'posilek',data:'2026-12-20',autor:'zawodnik',klucz:K('posilek'),wartosc:1},{...o,rodzaj:'wiadomosc',data:'2026-12-20',autor:TOM,klucz:K('od-trenera'),wartosc:2},
      {...o,rodzaj:'wiadomosc',data:'2026-12-20',autor:k,klucz:K('do-trenera'),wartosc:3},
      // Prywatny tekst: autor to rola i trener rozmowy, a wątek pilnuje okresu zgody.
      ...[['trener:','tekst od trenera'],['zawodnik:','tekst do trenera']].map(([rola,co],i)=>({...o,rodzaj:'wiadomosc',data:'2026-12-21',autor:rola+TOM,klucz:String(i).repeat(32),wartosc:-1,tresc:K(co),watek:JSON.stringify([TOM,1])})),
      {...o,rodzaj:'etykieta',data:'2026-12-20',autor:'etykieta/'+'e'.repeat(32),klucz:'[100,200,1,2,3]',wartosc:1}])
    wiersze(db,'wyniki_world',[{...o,kanal:K('gra'),nr:1,zrodlo:'gra',metry:100,punkty:5}])
    wiersze(db,'prywatna_kuchnia',[{...o,dane:JSON.stringify({przepis:K('kuchnia')})}])
    wiersze(db,'jadlospis',[{...o,id:String(nr).repeat(32),wersja:1,dzien:'2026-12-27',pora:0,nazwa:K('jadłospis'),skladniki:'[]',kupione:'[]',zapisano:1}])
    wiersze(db,'zakupy',[{...o,wersja:1,dane:JSON.stringify([{nazwa:K('zakupy'),kupione:false}]),zapisano:1}])
    wiersze(db,'odcinki',[{...o,dane:JSON.stringify({tytul:K('odcinek')})}])
    wiersze(db,'plan_biegow',[{...b,wersja:1,id:1,data:'2026-12-21',typ:K('plan'),metry:5000,czas:1}])
    wiersze(db,'odcinki_biegu',[{...b,wersja:1,plan:JSON.stringify([{opis:K('interwal')}])}])
    wiersze(db,'pomiary_biegu',[{...b,plan:1,nr:1,etap:1,raz:1,metry:400,sekundy:90,czas:1}])
    wiersze(db,'oceny_biegu',[{...b,plan:1,wersja:1,feel:'dobrze',comment:K('ocena'),dla:TOM,czas:1}])
    wiersze(db,'uwagi_biegu',[{...b,plan:1,znacznik:'z',nr:1,tekst:K('uwaga'),czas:1}])
    wiersze(db,'sygnaly_biegu',[{...b,plan:1,odpowiedz:K('sygnal'),okres:'x',ocena:1,czas:1}])
    wiersze(db,'partie_fit',[{...b,plan:1,pierwszy:1,start:1,dane:JSON.stringify({plik:K('fit')})}])
    wiersze(db,'przyjete_importy',[{...o,dostawca:'fit',id:K('import'),wersja:1,zapis:JSON.stringify({metry:5000})}])
    wiersze(db,'decyzje_fit',[{...o,klucz:K('decyzja'),podpis:'p',wynik:'{"stan":"zatwierdzona"}'}])
    wiersze(db,'oceny_serii',[{...o,seria:1,wersja:1,feel:'dobrze',comment:K('seria'),dla:TOM,czas:1}])
    wiersze(db,'aktywnosci',[{...o,id:String(nr).repeat(32),wersja:1,rodzaj:'Rower',dzien:'2026-12-20',czas:4500,metry:31200,zegarek:K('aktywność'),aktywna:1,odbiorca:JSON.stringify([TOM,1]),zapisano:1}])
    wiersze(db,'rodzaje_biegow',[{...o,dostawca:'reczny',wpis:K('rodzaj biegu'),wersja:1,rodzaj:'Tempo',zapisano:1}])
    wiersze(db,'warsztat_trenera',[{org:ORG,trener:k,id:String(nr).repeat(32),wersja:1,nazwa:K('szkic'),zrodlo:'własny',start:null,jednostki:'[]',uwagi:'[]',aktywny:1,zapisano:1}])
    wiersze(db,'wdrozenia_planu',[{...o,trener:TOM,nr,klucz:'a'.repeat(32),podpis:'p',nazwa:K('wdrożenie'),od_wersji:0,do_wersji:1,od:'2026-12-20',czas:1,cofnieto:0}])
    wiersze(db,'grupy_trenera',[{...o,trener:TOM,grupa:K('grupa')}])
    wiersze(db,'notatki_trenera',[{...o,trener:TOM,id:String(nr).repeat(32),wersja:1,tekst:K('notatka'),dzien:'2026-12-20',zapisano:1}])
    wiersze(db,'konsultacje',[{...o,trener:TOM,id:String(nr).repeat(32),wersja:1,dzien:'2026-12-20',od:600,minuty:30,forma:'telefon',zapisano:1}])
    wiersze(db,'bloki_planu',[{...o,trener:TOM,id:String(nr).repeat(32),wersja:1,nazwa:K('blok'),rodzaj:'Baza',od:'2026-12-01',do:'2026-12-20',metry_tygodnia:30000,zapisano:1}])
    wiersze(db,'rekordy_osobiste',[{...o,dystans:'10 km',wersja:1,czas:2700,dzien:'2026-12-20',zapisano:1}])
    wiersze(db,'plany_wlasne',[{...o,nr:1,klucz:'c'.repeat(32),podpis:'p',nazwa:K('własny plan'),od_wersji:0,do_wersji:1,od:'2026-12-20',do:'2026-12-27',czas:1}])
    wiersze(db,'starty_zawodnika',[{...o,id:String(nr).repeat(32),wersja:1,zawody:'z'.repeat(32),nazwa:K('start'),dzien:'2027-03-21',metry:10000,stan:'plan',odbiorca:JSON.stringify([TOM,1]),zapisano:1}])
    wiersze(db,'teczka_osoby',[{...o,rodzaj:'sprzet',id:String(nr).repeat(32),wersja:1,dane:JSON.stringify({nazwa:K('buty')}),odbiorca:JSON.stringify([TOM,1]),zapisano:1},{...o,rodzaj:'nawodnienie',id:'2026-12-20',wersja:1,dane:'{"ml":1500,"cel":null}',zapisano:1}])
    wiersze(db,'wiadomosci_zawodnikow',[{org:ORG,autor:k,adresat:ZOSIA,relacja:'r'+nr,klucz:String(nr).repeat(32),tekst:K('do zawodnika'),czas:1,odczyt:0,stan:'jest'},
      {org:ORG,autor:ZOSIA,adresat:k,relacja:'r'+nr,klucz:String(nr+2).repeat(32),tekst:K('od zawodnika'),czas:2,odczyt:0,stan:'jest'}])
    const moja=db.prepare('SELECT nr FROM wiadomosci_zawodnikow WHERE autor=?').get(k).nr
    wiersze(db,'zgloszenia_wiadomosci',[{org:ORG,wiadomosc:moja,kto:ZOSIA,powod:'spam',czas:3,decyzja:'zostaje',uzasadnienie:K('decyzja'),moderator:TOM}])
    wiersze(db,'zdjecia_rozmow',[{org:ORG,id:'foto-'+nr,autor:k,adresat:TOM,rodzaj:'trener',watek:'w',klucz:String(nr).repeat(32),skrot:'s',czas:1,szerokosc:1,wysokosc:1,obraz:Buffer.from(K('zdjęcie')),mini:Buffer.from(K('miniatura'))}])
    wiersze(db,'ustawienia_powiadomien',[{...o,wersja:1,wyciszone:'["osiagniecia"]',zapisano:1}])
    wiersze(db,'urzadzenia_push',[{...o,id:'tel-'+nr,skrot:'s'+nr,adres:'https://fcm.googleapis.com/'+K('telefon'),p256dh:'p',auth:'a',od:1}])
    wiersze(db,'regeneracja',[{...o,dzien:'2026-12-20',wersja:1,sen:450,hrv:55,tetno:48,zapisano:1}])
    wiersze(db,'zgody_porownan',[{...o,wersja:1,kategorie:'["rekordy"]',zapisano:1}])
    wiersze(db,'czeslaw_rozmowy',[{...o,osobowosc:'asystent',kto:'czlowiek',tekst:K('pytanie do Wiesława'),czas:1},{...o,osobowosc:'asystent',kto:'czeslaw',tekst:K('odpowiedź Wiesława'),zrodlo:'lokalna',czas:1}])
    // Własna propozycja osoby i propozycja trenera, która jej dotyczy: obie znikają z jej kontem.
    wiersze(db,'czeslaw_propozycje',[{...o,rola:'zawodnik',id:'p'+nr,narzedzie:'dodaj-start',typ:'zapiszStart',polecenie:JSON.stringify({nazwa:K('start od Wiesława')}),opis:K('opis propozycji'),stan:'czeka',utworzono:1},
      {org:ORG,konto:TOM,rola:'trener',id:'t'+nr,narzedzie:'notatka-o-zawodniku',typ:'zapiszNotatke',polecenie:JSON.stringify({cel:k,tekst:K('notatka z propozycji')}),opis:K('opis notatki'),stan:'czeka',utworzono:1}])
    wiersze(db,'czeslaw_preferencje',[{...o,rodzaj:'cel',wartosc:K('preferencja u Wiesława'),zrodlo:'reczne',zapisano:1,potwierdzono:1}])
    wiersze(db,'czeslaw_ostroznosc',[{konto:o.konto,poziom:K('ostroznosc'),waga:6,od:1}])
    wiersze(db,'czeslaw_wyczyszczono',[{konto:o.konto,kiedy:1}])
    wiersze(db,'czeslaw_alarmy',[{konto:o.konto,rodzaj:K('rodzaj sprawy'),od:1}])
    wiersze(db,'czeslaw_zarty',[{...o,zart:K('zart'),czas:1}])
    wiersze(db,'czeslaw_podpowiedzi',[{...o,rola:'zawodnik',klucz:'start:'+nr,rodzaj:K('rodzaj podpowiedzi'),stan:'odrzucona',pokazano:1,rozstrzygnieto:1}])
    wiersze(db,'profile_sportowe',[{...o,wersja:1,dane:JSON.stringify({uwagi:K('profil')}),zapisano:1}])
    wiersze(db,'zgloszenia_bolu',[{...o,id:String(nr).repeat(32),wersja:1,dzien:'2026-12-20',miejsce:'Kolano',strona:'lewa',nasilenie:'Lekki',wplyw:'Trenuję mniej',opis:K('ból'),stan:'trwa',dla:JSON.stringify([TOM,1]),zapisano:1}])
    wiersze(db,'dopiski_planu',[{...o,trener:TOM,wersja:nr,z_dnia:'2026-12-20',odbiorca:JSON.stringify([TOM,1])}])
    wiersze(db,'wykonania_planu',[{...o,trener:TOM,jednostka:nr,plan:nr,nr:1,stan:'wykonany',dostawca:'aktywnosc',wpis:K('wykonanie'),odbiorca:JSON.stringify([TOM,1]),zapisano:1}])
    wiersze(db,'odczucia_treningu',[{...o,dostawca:'reczny',wpis:'bieg-'+nr,wersja:1,feel:'good',comment:K('odczucie'),dla:JSON.stringify([TOM,1]),czas:1}])
    wiersze(db,'odpowiedzi_treningu',[{...o,dostawca:'reczny',wpis:'bieg-'+nr,wersja:1,trener:TOM,tekst:K('odpowiedź'),czas:1}])
    wiersze(db,'intervals_polaczenia',[{konto:k,org:ORG,atleta:'70'+nr,zeton:K('token'),stan:'czynne',ujawnienie:'intervals-1',od:1,nastepna:1,plan:'intervals-plan-1',plan_od:1}])
    wiersze(db,'intervals_plan',[{konto:k,numer:'one-'+String(nr).repeat(32),dzien:'2026-12-27',podpis:'p',kiedy:1}])
    wiersze(db,'telefony_biegu',[{...o,id:K('numer telefonu'),klucz:K('klucz telefonu'),nazwa:K('telefon biegu'),ujawnienie:'u',od:1,ostatnio:1}])
    wiersze(db,'telefony_kody',[{...o,kod:K('kod telefonu'),ujawnienie:'u',wygasa:1}])
    wiersze(db,'biegi_z_telefonu',[{...o,sesja:'s'+nr,stan:'zapisany',odcisk:'o',dane:JSON.stringify({rodzaj:K('bieg z telefonu')}),czas:1}])
    wiersze(db,'intervals_aktywnosci',[{...o,id:'i'+nr,stan:'inna',podpis:'p',dzien:'2026-12-20',dane:JSON.stringify({nazwa:'Rower',urzadzenie:K('zegarek')})}])
    wiersze(db,'intervals_zgody',[{stan:'skrot-'+nr,...o,ujawnienie:'intervals-1',wygasa:1}])
    // Historia z BiegaMy.run: własny trening, wiadomość od drugiej osoby i komentarz u niej.
    const dawny=(konto,rodzaj,inny,dane)=>({org:ORG,konto,rodzaj,id:rodzaj+'-'+nr,dzien:'2026-05-01',inny,stan:'historia',odcisk:'o',dane:JSON.stringify(dane)})
    wiersze(db,'dawne',[dawny(k,'trening',null,{typ:'Spokojny',metry:5000,komentarz:K('dawny trening'),bieg:{id:K('numer wewnętrzny')}}),dawny(k,'wiadomosc',null,{od:'trener',tresc:K('dawna od trenera')}),
      dawny(k,'rozmowa',druga,{od:imie(druga),z:imie(druga),tresc:kan(druga,'dawna wiadomość')}),dawny(druga,'komentarz',k,{od:imie(k),tresc:K('dawny komentarz')})])
    wiersze(db,'dawne_osoby',[{...o,zrodlo:K('dawny profil'),trener:TOM,stan:'gotowe',czas:1}])
    wiersze(db,'dawne_rekordy',[{org:ORG,tabela:'training_logs',klucz:K('dawny rekord'),konto:k,los:'bieg',odcisk:'o'}])
    wiersze(db,'dawne_pytania',[{org:ORG,konto:k,dzien:'2026-12-01',stan:'gotowe',czas:1,podpowiedz:null,licza:JSON.stringify(['bieg/telefon/'+K('numer wewnętrzny')]),
      zapisy:JSON.stringify([{klucze:['bieg/telefon/'+K('numer wewnętrzny')],dzien:'2026-12-01',godzina:1,metry:5000,czas:1500,skad:K('pytanie o trening')},{klucze:['stary/'+K('numer wewnętrzny')],dzien:'2026-12-01',godzina:null,metry:5100,czas:null,skad:'BiegaMy.run',dawny:{bieg:{id:K('numer wewnętrzny')}}}])}])
    wiersze(db,'kopie_planow',[{org:ORG,trener:TOM,zrodlo:k,parametry:JSON.stringify({cel:k,doKogo:[{cel:druga,wersja:1}]})}])
    // Studio OS: osoba jest klientem, a w części wierszy także obsługą, która coś zgłosiła albo wydała.
    const id=String(nr).repeat(32)
    wiersze(db,'studio_zgloszenia',[{org:ORG,id,lokalizacja:'a',rodzaj:'awaria',pilnosc:'zwykla',opis:'Zgłoszenie '+nr,stan:'przyjete',wylacza:0,zglosil:k,zrodlo:'personel',przyjal:TOM,czas:1,wersja:1}])
    wiersze(db,'studio_personel',[{...o,funkcja:'recepcja',lokalizacje:'["a"]',wersja:1}])
    wiersze(db,'studio_zmiany',[{...o,id,lokalizacja:'a',dzien:'2026-12-20',od:480,do:960}])
    wiersze(db,'studio_kartoteki',[{...o,etykiety:'[]',uwaga:K('kartoteka'),opieka:1,wita:0,wersja:1,zapisano:1}])
    wiersze(db,'studio_karnety',[{...o,id,produkt:'open',nazwa:K('karnet'),typ:'czasowy',obejmuje:'wszystko',od:'2026-12-01',do:'2026-12-31',anulowany:0,wydal:TOM,czas:1,wersja:1}])
    wiersze(db,'studio_zajecia',[{org:ORG,zajecia:'z'+nr,rodzaj:'grupowe',prowadzacy:k,minuty:60,opis:'Zajęcia '+nr,wersja:1}])
    wiersze(db,'studio_rezerwacje',[{...o,id,stanowisko:'bieznia-1',dzien:'2026-12-20',od:600,do:660,stan:'rezerwacja',karnet:id,czas:1}])
    wiersze(db,'studio_wejscia',[{...o,lokalizacja:'a',czas:1,dzien:'2026-12-20',rodzaj:'wolne',sposob:'qr',cofniete:0}])
    wiersze(db,'studio_przydzialy',[{...o,id,stanowisko:'bieznia-1',zrodlo:'plan',nazwa:K('trening na stanowisku'),kroki:'[]',zlecil:TOM,stan:'zakonczony',czas:1,krokow:0}])
    wiersze(db,'studio_sesje',[{org:ORG,id,termin:'z'+nr,lokalizacja:'a',nazwa:'Sesja '+nr,kroki:'[]',tryb:'sala',prowadzi:'trener',prowadzacy:k,stan:'koniec',start:1,przesuniecie:0,koniec:2,podsumowanie:'{}'}])
    wiersze(db,'studio_uczestnicy',[{...o,sesja:id,miejsce:1,zdalnie:0,pseudonim:K('pseudonim'),kroki:'[0]',metry:0}])
    wiersze(db,'studio_wyzwania_osoby',[{...o,wyzwanie:'w'}])
    wiersze(db,'studio_kontakty',[{...o,czas:nr,kto:TOM,wynik:'rozmowa'}])
    // Powitanie u drugiej osoby niesie imię nowej. Znika razem z jej kontem, choć leży u kogoś innego.
    wiersze(db,'studio_komunikaty',[{...o,rodzaj:'karnet',tekst:K('komunikat'),czas:1},{org:ORG,konto:druga,rodzaj:'powitanie',tekst:K('pierwszy raz'),cel:'t'+nr,czas:1}])
    wiersze(db,'studio_pary',[{org:ORG,termin:'t'+nr,nowy:k,wita:druga,czas:1}])
    // Inteligentna siłownia: klient z rozrachunkami i areną, a w części wierszy ta sama osoba jako obsługa.
    wiersze(db,'studio_ksiega',[{org:ORG,klucz:id,konto:k,rodzaj:'naleznosc',kwota:100,vat:'23',opis:'Pozycja '+nr,kto:TOM,dzien:'2026-12-20',czas:1},{org:ORG,klucz:'w'+id,rodzaj:'wplata',kwota:100,vat:'23',opis:'Wpłata '+nr,kto:k,dzien:'2026-12-20',czas:1}])
    wiersze(db,'studio_umowy',[{...o,id,karnet:id,produkt:'open',cena:100,vat:'23',wypowiedzenie:30,stan:'czynna',od:'2026-12-01',powod:K('powód rezygnacji'),czas:1,wersja:1}])
    wiersze(db,'studio_bony',[{org:ORG,id,skrot:'s'+nr,koncowka:'0000',produkt:'open',kupil:k,wydal:TOM,do:'2027-12-20',uzyl:k,uzyto:1,czas:1}])
    wiersze(db,'studio_identyfikatory',[{...o,id,rodzaj:'rfid',skrot:'s'+nr,koncowka:K('końcówka'),wydal:TOM,czas:1}])
    wiersze(db,'studio_wyjscia',[{...o,lokalizacja:'a',czas:1,dzien:'2026-12-20',sposob:'reczne'}])
    wiersze(db,'studio_goscie',[{org:ORG,id,zaprosil:k,skrot:'s'+nr,do:'2026-12-27',czas:1}])
    wiersze(db,'studio_leady',[{org:ORG,id,nazwa:imie(k),kontakt:K('kontakt'),zrodlo:'telefon',etap:'klient',opiekun:TOM,zgoda_kontakt:1,zgoda_oferty:0,konto:k,utworzono:1,zmieniono:1,wersja:1},
      {org:ORG,id:'o'+id,nazwa:'Zapytanie '+nr,kontakt:'zapytanie@example.test',zrodlo:'telefon',etap:'nowe',opiekun:k,zgoda_kontakt:1,zgoda_oferty:0,polecil:k,utworzono:1,zmieniono:1,wersja:1}])
    wiersze(db,'studio_leady_wpisy',[{org:ORG,lead:id,rodzaj:'telefon',tekst:K('rozmowa o zapytaniu'),kto:TOM,czas:1},{org:ORG,lead:'o'+id,rodzaj:'telefon',tekst:'Notatka '+nr,kto:k,czas:1}])
    wiersze(db,'studio_opiekunowie',[{...o,opiekun:TOM,czas:1}])
    wiersze(db,'studio_odpowiedzi',[{...o,ankieta:'a',ocena:9,uwaga:K('ankieta'),czas:1}])
    wiersze(db,'studio_polecenia',[{...o,kod:K('kod polecenia'),czas:1}])
    wiersze(db,'studio_koszty',[{org:ORG,sprzet:'s-1',kwota:100,opis:'Koszt '+nr,dzien:'2026-12-20',kto:k,czas:1}])
    wiersze(db,'studio_naprawy',[{org:ORG,zgloszenie:id,technik:k,przydzielil:TOM,dopuscil:TOM,uwaga:'Naprawa '+nr,czas:1}])
    wiersze(db,'studio_przekazane',[{...o,trening:id,czas:1}])
    wiersze(db,'studio_areny',[{org:ORG,id,lokalizacja:'a',nazwa:'Arena '+nr,rodzaj:'wspolna',minuty:20,druzyn:1,prowadzi:k,stan:'koniec',czas:1,przesuniecie:0,koniec:2,podsumowanie:'{}'}])
    wiersze(db,'studio_areny_osoby',[{...o,arena:id,tor:1,stanowisko:'bieznia-1',pseudonim:K('pseudonim areny'),druzyna:0,cel:3000,metry:100,zrodlo:'pomiar'}])
    wiersze(db,'studio_czekajacy',[{...o,rodzaj:'bieznia',lokalizacja:'a',dzien:'2026-12-20',od:600,do:660,czas:1}])
    wiersze(db,'studio_stawki',[{...o,za_zajecia:1,za_godzine:1,wersja:1}])
    wiersze(db,'studio_akceptacje',[{...o,rodzaj:'regulamin',nr:1,czas:1}])
    wiersze(db,'studio_wydarzenia_osoby',[{...o,wydarzenie:'w',czas:1}])
    wiersze(db,'studio_bilety',[{org:ORG,id,tytul:'Bilet '+nr,pilnosc:'zwykla',stan:'nowy',zglosil:k,czas:1,zmieniono:1}])
    wiersze(db,'studio_bilety_wpisy',[{org:ORG,bilet:id,strona:'studio',tekst:'Wpis '+nr,kto:k,czas:1}])
    wiersze(db,'studio_dostep',[{org:ORG,id,powod:'Powód '+nr,minuty:30,stan:'zgoda',poprosil:TOM,decyzja:k,czas:1}])
    wiersze(db,'studio_sila_plany',[{org:ORG,id:'plan-'+nr,nazwa:'Plan '+nr,cel:'sila',opis:'',bloki:'[]',autor:k,widoczny:0,aktywny:1,wersja:1}])
    wiersze(db,'studio_sila_przypisania',[{...o,id,plan:'plan-'+nr,trener:TOM,pokaz:1,czas:1},{org:ORG,id:'t'+id,plan:'plan-'+nr,zajecia:'z'+nr,trener:k,pokaz:0,czas:1}])
    wiersze(db,'studio_sila_sesje',[{...o,id,plan:'plan-'+nr,nazwa:K('trening siłowy'),stanowisko:'lustro-1',serie:'[]',stan:'{}',dzien:'2026-12-20',czas:1,koniec:2}])
    wiersze(db,'studio_sila_ciezary',[{...o,cwiczenie:'Przysiad',kg:40,czas:1}])
    wiersze(db,'studio_dziennik',[{org:ORG,czas:1,konto:k,czynnosc:'oferta',cel:'open'},{org:ORG,czas:1,konto:TOM,czynnosc:'kartoteka',cel:k}])
  })
  baza(pliki.proba,db=>wiersze(db,'proba',[{zakres:String(nr),nr:1,decyzja:'wczytaj'}]))
  baza(pliki.serie,db=>wiersze(db,'kroki',[{k:nr+'/2026-W51/1',nr:1}]))
  baza(pliki.heritage,db=>{
    const hv=(t,id,dane,rodzic=null)=>wiersze(db,'hv_'+t,[{org:ORG,id,rodzic,dane:JSON.stringify(dane)}])
    // Identyfikatory treści są w rzeczywistości losowe i nie zawierają numeru konta.
    const w='wpis-'+nr,wd='wpis-'+(11-nr)
    hv('osoby',k,{id:k,nazwa:K('nazwa'),widok:'publiczny'})
    hv('cele',k,{id:k,sekundy:3600,dni:3,opis:K('cel')})
    hv('wpisy',w,{id:w,autor:k,rodzaj:'tekst',tresc:K('wpis'),widok:'publiczny',kiedy:1})
    hv('komentarze','kom-'+nr,{id:'kom-'+nr,autor:k,tresc:K('komentarz u innej osoby'),kiedy:1},wd)
    hv('komentarze','obcy-'+nr,{id:'obcy-'+nr,autor:druga,tresc:'komentarz pod wpisem '+w,kiedy:1},w)
    hv('relacje','rel-'+nr,{id:'rel-'+nr,od:k,do:druga,typ:'obserwuj',kiedy:1})
    hv('relacje','blok-'+nr,{id:'blok-'+nr,od:druga,do:k,typ:'blok',kiedy:1})
    hv('pojedynki','poj-'+nr,{id:'poj-'+nr,od:k,do:TOM,tryb:'km',dni:7,stan:'koniec',a:77,b:88,wygrana:zwyciezca('km',77,88),zgodaAutora:true,zgodaAdresata:true})
    wiersze(db,'hv_historia',[{org:ORG,id:'poj-'+nr,dane:JSON.stringify({czas:1,stan:'koniec',a:77,b:88,wygrana:zwyciezca('km',77,88)})}])
    wiersze(db,'hv_reakcje',[{org:ORG,wpis:wd,kto:k,kiedy:1},{org:ORG,wpis:w,kto:TOM,kiedy:1}])
    wiersze(db,'hv_zgloszenia',[{org:ORG,t:'wpisy',id:w,kto:TOM,dane:JSON.stringify({kto:TOM,powod:'spam'})},{org:ORG,t:'komentarze',id:'kom-'+nr,kto:TOM,dane:JSON.stringify({kto:TOM,powod:'obraza'})},
      {org:ORG,t:'komentarze',id:'obcy-'+nr,kto:TOM,dane:JSON.stringify({kto:TOM,powod:'inne'})},{org:ORG,t:'wpisy',id:'wpis-trenera',kto:k,dane:JSON.stringify({kto:k,powod:'prywatnosc'})}])
    hv('moderacja','mod1-'+nr,{decyzja:{id:w,komentarz:null,ukryty:true,kto:TOM,powod:K('decyzja o wpisie'),nr:1,czas:1}},w)
    hv('moderacja','mod2-'+nr,{decyzja:{id:wd,komentarz:'kom-'+nr,ukryty:true,kto:TOM,powod:K('decyzja o komentarzu'),nr:1,czas:1}},wd)
    hv('moderacja','mod3-'+nr,{decyzja:{id:'wpis-trenera',komentarz:null,ukryty:false,kto:k,powod:'decyzja moderatora',nr:1,czas:1}},'wpis-trenera')
    hv('moderacja','mod4-'+nr,{foto:'foto-'+nr,tak:true,konto:TOM,czas:1,opis:K('decyzja o zdjęciu')},'foto-'+nr)
    wiersze(db,'hv_media',[{org:ORG,id:'foto-'+nr,autor:k,wpis:w,klucz:K('foto'),czas:1,stan:'zatwierdzone',hash:'h',obraz:Buffer.from(K('obraz')),mini:Buffer.from(K('mini')),w:10,h:10},
      {org:ORG,id:'awatar-'+nr,autor:k,wpis:'awatar:'+k,klucz:K('awatar'),czas:2,stan:'oczekuje',hash:'h',obraz:Buffer.from(K('portret')),mini:Buffer.from(K('miniatura portretu')),w:10,h:10}])
    wiersze(db,'heritage_decyzje',[{...o,nr,id:'easy_rider',czas:1,stan:'ważna',autor:TOM,powod:K('decyzja o odznace')}])
    wiersze(db,'heritage_podstawy',[{nr,podstawa:'ocena'}])
    wiersze(db,'heritage_oceny',[{...o,nr,czas:1,reguly:'v1',wynik:'[]'}])
    wiersze(db,'heritage_medale',[{...o,nr,id:'easy_rider',czas:1}])
    tabelePrzeliczenia(db)
    wiersze(db,'heritage_odzyskane',[{...o,id:'60km_tydzien',nr,czas:1,zapisano:2,wlasna:0}])
    wiersze(db,'heritage_import',[{...o,para:K('para'),n:1,podpis:'p',pomiar:'2026-12-20 5000 m'}])
    wiersze(db,'heritage_stan',[{...o,v:1,h:K('stan')}])
    wiersze(db,'heritage_sygnaly',[{...o,lista:JSON.stringify([K('sygnal sportowy')])}])
    wiersze(db,'heritage_zadania',[{org:ORG,kto:k,klucz:K('zadanie'),podpis:'p'}])
    wiersze(db,'one_cele_czas',[{...o,sekundy:3600,dni:3}])
    wiersze(db,'one_zapisy_celu',[{...o,klucz:K('zmiana celu'),sekundy:3600,dni:3}])
    wiersze(db,'one_odczyt_zdarzenia',[{...o,nr:K('odczyt')}])
    wiersze(db,'heritage_identity',[{...o,wersja:1,dane:'{}'}])
    wiersze(db,'heritage_soul',[{...o,wersja:1,ustawienia:'{}'}])
    wiersze(db,'heritage_przydzial',[{...o,bieg:'o1',ulica:'proba'}])
    wiersze(db,'heritage_gablota',[{...o,wersja:1,ustawienia:JSON.stringify({profil:['easy_rider'],ulubione:[]})}])
    wiersze(db,'heritage_akcja_udzialy',[{...o,id:'ulica-proby',kiedy:1,tekst:'ulica-1',metry:5000}])
    // World: kod drużyny jest jedyną treścią, którą osoba wpisuje tam sama.
    wiersze(db,'u3_stan',[{...o,dane:JSON.stringify({klub:K('drużyna World'),ramka:'miedz'})}])
    wiersze(db,'u3_czas',[{...o,szlak:'polska/trening/symulator/false',czas:80,slad:'[0,1]'}])
    wiersze(db,'u3_odcinki',[{...o,szlak:'polska/trening/symulator/false',nr:0,czas:20}])
    wiersze(db,'one_profile',[{...o,nr}])
  })
}
const profil=(zakres,k)=>({zakres,wersja:3,plan:Array(7).fill('Wolne'),zgoda:false,okresZgody:0,zlecenia:Array(7).fill(0),szkic:null,okresPlanu:0,okresTreningow:0,
  historia:[{typ:'zatwierdz',wersja:1,autor:TOM,kiedy:1,przed:Array(7).fill('Wolne'),propozycja:Array(7).fill(kan(k,'propozycja'))}]})
async function swiat(t){
  const s=srodowisko(t,{zegarek:ZEGAREK,telefonBiegu:{},ulica:{siec:[],soul:true,identity:true}})
  await s.start()
  await s.stop()
  baza(s.pliki.klub,db=>{db.exec(TABELA_KONSULTACJI);wiersze(db,'intervals_odwolania',[{zeton:'token-bez-osoby',od:1,nastepna:1}])})
  baza(s.pliki.heritage,db=>{
    wiersze(db,'one_pakiety',[{org:ORG,rodzaj:'studio',pakiet:'studio'}])
    wiersze(db,'hv_wpisy',[{org:ORG,id:'wpis-trenera',dane:JSON.stringify({id:'wpis-trenera',autor:TOM,tresc:'Wpis trenera',widok:'publiczny',kiedy:1})}])
  })
  osoba(s.pliki,OLA,EWA,5)
  osoba(s.pliki,EWA,OLA,6)
  const wizyta=(klient,typ)=>({org:ORG,klient,zajecia:'rano',typ,czas:1})
  baza(s.pliki.serie,db=>db.prepare('UPDATE migawka SET dane=? WHERE id=1').run(JSON.stringify({format:3,wizyty:[wizyta(OLA,'rezerwuj'),wizyta(OLA,'obecnosc'),wizyta(EWA,'czekaj')],
    odmowy:[{org:ORG,konto:OLA},{org:ORG,konto:EWA}],profile:[profil(5,OLA),profil(6,EWA)]})))
  // Dziennik sprzed trzeciej wersji leży w dokumencie, dzisiejszy w tabeli. Osoba ma zniknąć z obu.
  baza(s.pliki.serie,db=>wiersze(db,'wizyty',[wizyta(OLA,'rezerwuj'),wizyta(EWA,'obecnosc')].map((w,i)=>({nr:i+1,org:w.org,klient:w.klient,wpis:JSON.stringify(w)}))))
  baza(s.pliki.serie,db=>wiersze(db,'profile',[profil(5,OLA),profil(6,EWA)].map(p=>({zakres:p.zakres,dane:JSON.stringify(p)}))))
  return s
}
const bajty=pliki=>Object.fromEntries(PLIKI.map(n=>[n,readFileSync(pliki[n])]))
const spis=pliki=>Object.fromEntries(PLIKI.flatMap(n=>baza(pliki[n],db=>Object.keys(MAPA[n]).map(t=>[n+'.'+t,db.prepare('SELECT * FROM '+t).all().map(w=>JSON.stringify(w,(k,v)=>v instanceof Uint8Array?Buffer.from(v).toString('latin1'):v))]))))

test('mapa danych obejmuje każdą tabelę i kolumnę działającego One, bez martwych wpisów',async t=>{
  const s=srodowisko(t,{zegarek:ZEGAREK,telefonBiegu:{}})
  await s.start()
  await s.stop()
  for(const n of PLIKI)baza(s.pliki[n],db=>{
    assert.deepEqual(rozbieznosci(db,n),[],n)
    const jest=new Set(db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(x=>x.name))
    for(const [t,m] of Object.entries(MAPA[n])){
      assert.equal(jest.has(t),!m.powstaje,'mapa zna tabelę, której nie ma, albo tabela powstała za wcześnie: '+n+'.'+t)
      // Każda tabela osobowa ma regułę usuwania i albo trafia do kopii danych, albo mówi, dlaczego nie.
      assert.ok(m.osobowe===false?m.powod:(m.usun||m.zamien||m.dokument)&&(m.kopia||m.technika||m.dokument),n+'.'+t)
    }
    db.exec('CREATE TABLE nowa_tabela(konto TEXT)')
    db.exec('ALTER TABLE '+Object.keys(MAPA[n])[0]+' ADD COLUMN nowe_pole TEXT')
    assert.equal(rozbieznosci(db,n).length,2,'nowa tabela i nowa kolumna są zauważone')
  })
  assert.throws(()=>wyczyscPliki(s.pliki,OLA),e=>e.kod===503)
  assert.throws(()=>kopiaPlikow(s.pliki,OLA),e=>e.kod===503)
})

// Tabela tworzona dopiero przy pierwszym użyciu nie istnieje przy starcie i powyższy test jej nie widzi. Tak umknęły tabele
// odznak: po pierwszej ocenie eksport i usunięcie konta stawały (znalazła to Astra Cloud, black-box B10/C13).
// Dlatego czytamy też źródła wszystkich modułów, do których działający serwer ma drogę.
// Pliki świadka poza pięcioma bazami. Konto usunięte znika z nich przez usunZOchrony() i dopisz() (próby niżej, swiadek.test.mjs i ochrona-trwala.test.mjs).
const POZA_MAPA={decyzje:'swiadek.mjs',wpisy:'swiadek-wpisow.mjs',wpisy_stan:'swiadek-wpisow.mjs',...Object.fromEntries(['ochrona','zamkniecia','rozmowy','niepewni','przerwy','potwierdzili','powroty','biegi'].map(t=>[t,'ochrona/zapas.mjs'])),...Object.fromEntries(['plany','okresy_planu','zmiany_bolu','niepotwierdzone'].map(t=>[t,'swiadek-planow.mjs']))}
test('każda tabela, którą serwer może utworzyć, jest w mapie danych',()=>{
  const katalog=import.meta.dirname,kolej=[join(katalog,'hosting','gospodarz.mjs')],widziane=new Set(),tabele=new Map()
  while(kolej.length){
    const f=kolej.pop()
    if(widziane.has(f)||!existsSync(f))continue
    widziane.add(f)
    const tresc=readFileSync(f,'utf8')
    for(const [,m] of tresc.matchAll(/(?:from|import|wymagany)\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/g))kolej.push(resolve(dirname(f),m))
    for(const [,t] of tresc.matchAll(/CREATE TABLE (?:IF NOT EXISTS )?([\w${}]+)/g))tabele.set(t,relative(katalog,f))
  }
  assert.ok(widziane.size>70&&tabele.size>40)
  const znane=new Set(Object.values(MAPA).flatMap(m=>Object.keys(m))),wspolne=[...znane].some(t=>t.startsWith('hv_'))
  const obce=[...tabele].filter(([t])=>!znane.has(t)&&!t.startsWith('g_')&&!(t==='hv_${t}'&&wspolne)&&!Object.hasOwn(POZA_MAPA,t))
  assert.deepEqual(obce,[])
  for(const t of Object.keys(POZA_MAPA))assert.ok(tabele.has(t),'zbędny wyjątek '+t)
})

test('usunięcie danych: osoba znika z czterech plików co do bajtu, pozostali nie tracą niczego',async t=>{
  const s=await swiat(t)
  // Dawna wersja wiersza, skasowana zwykłym poleceniem, zostaje w wolnym miejscu pliku. Też ma zniknąć.
  for(const n of PLIKI)baza(s.pliki[n],db=>{
    db.exec('PRAGMA secure_delete=OFF; CREATE TABLE tymczasowa(x TEXT)')
    for(let i=0;i<200;i++)db.prepare('INSERT INTO tymczasowa VALUES(?)').run('KANAREK-x7-dawna-wersja-'+i+'-'.repeat(200))
    db.exec('DROP TABLE tymczasowa')
  })
  const przed=spis(s.pliki),stare=bajty(s.pliki)
  // Próba jest coś warta tylko wtedy, gdy każda tabela osobowa rzeczywiście ma dane usuwanej osoby.
  for(const n of PLIKI)for(const [tab,m] of Object.entries(MAPA[n]))if(m.osobowe!==false&&m.usun){
    const p={k:OLA,numery:'["5"]'}
    const ile=baza(s.pliki[n],db=>db.prepare(`SELECT count(*) n FROM ${tab} WHERE ${m.usun}`).get(Object.fromEntries(Object.entries(p).filter(([k])=>m.usun.includes(':'+k)))).n)
    assert.ok(ile>0,'brak danych próbnych w '+n+'.'+tab)
  }
  for(const n of PLIKI)assert.ok(stare[n].includes('KANAREK-x7-dawna-wersja'),n)
  const w=wyczyscPliki(s.pliki,OLA)
  assert.ok(w.wiersze>30)
  const po=bajty(s.pliki),stan=spis(s.pliki)
  for(const n of PLIKI)assert.ok(!po[n].includes('KANAREK-x7-'),n+': treść usuniętej osoby')
  assert.deepEqual(pozostalosci(s.pliki,OLA),[])
  assert.deepEqual([stan['proba.proba'],stan['serie.kroki']],[przed['proba.proba'].filter(x=>x.includes('"6"')),przed['serie.kroki'].filter(x=>x.includes('6/2026'))])
  // Numer konta zostaje wyłącznie w miejscach opisanych w mapie jako część cudzej historii.
  const gdzie=Object.entries(stan).filter(([,x])=>x.some(y=>y.includes(OLA))).map(([k])=>k).sort()
  assert.deepEqual(gdzie,['heritage.hv_moderacja','heritage.hv_zgloszenia','klub.kopie_planow'])
  // Ewa: wszystkie jej wiersze bez zmian, poza tym, co łączyło ją z Olą.
  const ewy=x=>Object.fromEntries(Object.entries(x).map(([k,v])=>[k,v.filter(y=>y.includes('KANAREK-y7-'))]).filter(([,v])=>v.length))
  const roznice=Object.entries(ewy(przed)).filter(([k,v])=>JSON.stringify(v)!==JSON.stringify(ewy(stan)[k])).map(([k])=>k)
  // Migawka jest jednym dokumentem obu osób. Komentarz Ewy pod wpisem Oli znika razem z wpisem i decyzją o nim.
  // Z dawnej historii znikają rozmowy i komentarze, w których była Ola, a ze studia prośba do Oli, żeby przywitała Ewę.
  assert.deepEqual(roznice.sort(),['heritage.hv_komentarze','heritage.hv_moderacja','klub.dawne','klub.studio_komunikaty','serie.migawka'])
  assert.deepEqual(stan['klub.dawne'].map(x=>JSON.parse(x)).map(x=>[x.konto,x.rodzaj]).sort(),[[EWA,'trening'],[EWA,'wiadomosc']])
  const m=JSON.parse(JSON.parse(stan['serie.migawka'][0]).dane)
  assert.deepEqual([m.profile.map(p=>p.zakres),m.odmowy.map(o=>o.konto),m.wizyty.length],[[6],[EWA],3])
  assert.ok(m.wizyty[0].klient.startsWith('byly-')&&m.wizyty[0].klient===m.wizyty[1].klient&&m.wizyty[2].klient===EWA,'liczby zajęć zostają pod losowym znakiem')
  assert.ok(stan['heritage.hv_wpisy'].some(x=>x.includes('Wpis trenera')))
  // Powtórka niczego nie zmienia, a numer profilu nie wraca do obiegu.
  assert.equal(wyczyscPliki(s.pliki,OLA).wiersze,0)
  baza(s.pliki.heritage,db=>assert.equal(przydzialProfili(db)(ORG,'knowaosoba123'),7))
})

test('usunięcie trenera: zawodnicy zachowują otrzymane plany i oceny, znika to, co trener miał dla siebie',async t=>{
  const s=await swiat(t),przed=spis(s.pliki)
  wyczyscPliki(s.pliki,TOM)
  const po=spis(s.pliki)
  for(const tab of ['plan_biegow','odcinki_biegu','pomiary_biegu','oceny_biegu','uwagi_biegu','partie_fit','oceny_serii','przyjete_importy','aktywnosci','odczucia_treningu','odpowiedzi_treningu','dopiski_planu','wykonania_planu','bloki_planu','plany_wlasne','starty_zawodnika','teczka_osoby','rekordy_osobiste','regeneracja','zgloszenia_bolu','zgody_porownan','profile_sportowe'])assert.deepEqual(po['klub.'+tab],przed['klub.'+tab],tab)
  for(const tab of ['kopie_planow','sygnaly_biegu','wdrozenia_planu','grupy_trenera','notatki_trenera'])assert.deepEqual(po['klub.'+tab],[],tab)
  assert.ok(!po['klub.zdarzenia'].some(x=>x.includes(TOM)),'wiadomości trenera znikają')
  assert.ok(!po['heritage.hv_wpisy'].some(x=>x.includes('Wpis trenera')))
  assert.deepEqual(po['serie.migawka'],przed['serie.migawka'],'decyzje w planach zawodników zostają')
  assert.deepEqual(pozostalosci(s.pliki,TOM),[])
})

test('przerwane czyszczenie da się wznowić w każdym pliku: numer profilu znika dopiero na końcu',async t=>{
  for(const n of PLIKI){
    const s=await swiat(t)
    baza(s.pliki[n],db=>db.exec('CREATE TABLE cos_nowego(x TEXT)'))
    assert.throws(()=>wyczyscPliki(s.pliki,OLA),e=>e.kod===503&&/cos_nowego/.test(e.message),n)
    baza(s.pliki.heritage,db=>assert.equal(db.prepare('SELECT nr FROM one_profile WHERE konto=?').get(OLA).nr,5,n))
    baza(s.pliki[n],db=>db.exec('DROP TABLE cos_nowego'))
    wyczyscPliki(s.pliki,OLA)
    const stan=spis(s.pliki)
    for(const x of PLIKI)assert.ok(!bajty(s.pliki)[x].includes('KANAREK-x7-'),n+' '+x)
    // Te wiersze nie mają numeru konta, tylko numer profilu. Bez niego nikt by ich już nie znalazł.
    assert.deepEqual([stan['proba.proba'].length,stan['serie.kroki'].length,JSON.parse(JSON.parse(stan['serie.migawka'][0]).dane).profile.length],[1,1,1],n)
  }
})

test('każda reguła mapy jest potrzebna: bez niej zostają dane, a wykonawca albo test to zauważa',async t=>{
  // Wiersze bez numeru konta w treści. Wykonawca sam ich nie rozpozna, więc pilnuje ich tylko ta lista.
  const bezNumeru=new Set(['heritage.heritage_podstawy','proba.proba','serie.kroki','serie.profile','heritage.hv_historia','heritage.hv_moderacja','heritage.hv_zgloszenia','klub.zgloszenia_wiadomosci','klub.studio_leady_wpisy'])
  // Świat powstaje raz, a każda reguła dostaje kopię jego plików.
  const wzor=await swiat(t),kopia=()=>{
    const dir=mkdtempSync(join(tmpdir(),'usuwanie-')),pliki=Object.fromEntries(Object.entries(wzor.pliki).map(([n,p])=>{assert.ok(!existsSync(p+'-wal'),n+': baza zamknięta');copyFileSync(p,join(dir,basename(p)));return [n,join(dir,basename(p))]}))
    return {pliki,usun:()=>rmSync(dir,{recursive:true,force:true})}
  }
  const czysty=kopia()
  wyczyscPliki(czysty.pliki,OLA)
  const dobrze=spis(czysty.pliki)
  czysty.usun()
  const reguly=PLIKI.flatMap(n=>Object.entries(MAPA[n]).filter(([,m])=>m.usun||m.zamien).map(([tab,m])=>[n,tab,m]))
  // Wszystkie reguły także na Windows.
  let sprawdzone=0
  for(const [n,tab,m] of reguly){
    const pole=m.usun?'usun':'zamien',regula=m[pole],s=kopia()
    try{
      m[pole]=m.usun?'0':'UPDATE '+tab+' SET '+m.kolumny.split(',')[0]+'=NULL WHERE 0'
      if(bezNumeru.has(n+'.'+tab)){
        wyczyscPliki(s.pliki,OLA)
        assert.notDeepEqual(spis(s.pliki)[n+'.'+tab],dobrze[n+'.'+tab],n+'.'+tab)
      }else assert.throws(()=>wyczyscPliki(s.pliki,OLA),e=>e.kod===500&&e.message.includes(n+'.'+tab),n+'.'+tab)
    }finally{m[pole]=regula;s.usun()}
    sprawdzone++
  }
  t.diagnostic('reguły sprawdzone: '+sprawdzone+' z '+reguly.length)
})

test('kopia danych: komplet własnych treści, niczyich numerów ani treści innych osób',async t=>{
  const s=await swiat(t),kopia=kopiaPlikow(s.pliki,OLA,id=>id===ORG?'Studio próbne':id),tekst=JSON.stringify(kopia)
  for(const co of ['posilek','od-trenera','do-trenera','gra','kuchnia','odcinek','plan','interwal','ocena','uwaga','fit','import','decyzja','seria','propozycja','nazwa','cel','wpis','komentarz u innej osoby',
    'decyzja o wpisie','decyzja o komentarzu','para','sygnal sportowy','telefon biegu','bieg z telefonu','zegarek','dawny trening','dawna od trenera','dawny komentarz','dawny profil','pytanie o trening','tekst od trenera','tekst do trenera','aktywność','wykonanie','szkic','wdrożenie','grupa','notatka','blok','rodzaj biegu','odczucie','odpowiedź'])assert.ok(tekst.includes(kan(OLA,co)),co)
  assert.ok(!tekst.includes(kan(OLA,'token')),'token zegarka nie trafia do kopii danych')
  for(const co of ['klucz telefonu','kod telefonu'])assert.ok(!tekst.includes(kan(OLA,co)),co+' nie trafia do kopii danych')
  assert.ok(tekst.includes(Buffer.from(kan(OLA,'obraz')).toString('base64')),'zdjęcie')
  const sekcjaWpisow=(lista,co)=>lista.find(x=>x.sekcja.startsWith('Dziennik:')).wiersze.filter(r=>r.tresc?.includes(co)).map(r=>[r.autor,r.zawodnik??null])
  assert.deepEqual([sekcjaWpisow(kopia,'tekst od trenera'),sekcjaWpisow(kopia,'tekst do trenera')],[[['trener 1',null]],[['zawodnik',null]]],'wiadomo, czyje to słowa')
  assert.deepEqual(kopia.find(x=>x.sekcja==='Zdjęcia').wiersze.map(r=>r.rodzaj??'wpis'),['wpis','awatar'])
  // Trener dostaje w swojej kopii to, co sam napisał, bez słów i numerów zawodników.
  const paczkaTrenera=kopiaPlikow(s.pliki,TOM),tekstTrenera=JSON.stringify(paczkaTrenera)
  assert.deepEqual(sekcjaWpisow(paczkaTrenera,'tekst od trenera').map(x=>x[0]),['Ty','Ty'])
  assert.equal(new Set(sekcjaWpisow(paczkaTrenera,'tekst od trenera').map(x=>x[1])).size,2)
  for(const x of [OLA,EWA,TOM,'tekst do trenera'])assert.ok(!tekstTrenera.includes(x),x)
  for(const cudze of [EWA,TOM,OLA,'KANAREK-y7-',imie(EWA),'numer wewnętrzny','komentarz pod wpisem wpis-5','Wpis trenera'])assert.ok(!tekst.includes(cudze),cudze)
  const sekcja=n=>kopia.find(x=>x.sekcja.startsWith(n))?.wiersze
  assert.deepEqual(sekcja('Znajomi').map(r=>[r.rodzaj,r.od,r.do]),[['obserwuj','Ty','osoba 1'],['obserwuj','osoba 1','Ty'],['blok','Ty','osoba 1']],'blokada założona przez kogoś innego nie trafia do kopii')
  assert.deepEqual(sekcja('Pytania o powtórzone')[0].zapisy.map(z=>[z.metry,z.osobny_trening,'klucze' in z]),[[5000,true,false],[5100,false,false]])
  const p=sekcja('Pojedynki')[0]
  assert.deepEqual([p.od,p.twoj_wynik,p.wynik],['Ty',77,'przegrana'])
  assert.ok(!JSON.stringify(sekcja('Pojedynki')).includes('88'),'wynik drugiej strony jest jej daną')
  assert.ok(sekcja('Plan biegów').every(r=>r.trener==='trener 1'&&r.organizacja==='Studio próbne'))
  assert.equal(sekcja('Wizyty').length,2)
  // Każda sekcja mapy, która ma dane tej osoby, jest w kopii.
  const etykiety=PLIKI.flatMap(n=>Object.values(MAPA[n]).filter(m=>m.kopia).map(m=>m.kopia.etykieta)).filter(e=>e!=='Kopiowanie planów wykonane jako trener')
  assert.deepEqual(etykiety.filter(e=>!kopia.some(x=>x.sekcja===e)),[])
  const trenera=JSON.stringify(kopiaPlikow(s.pliki,TOM))
  assert.ok(trenera.includes('zawodnik 1')&&trenera.includes(kan(EWA,'uwaga')),'trener dostaje własne uwagi')
  for(const cudze of [EWA,OLA,kan(OLA,'ocena'),kan(OLA,'plan'),kan(OLA,'kuchnia')])assert.ok(!trenera.includes(cudze),cudze)
})

// Pełna droga przez HTTP, w trybie docelowym: nowa organizacja, prawdziwe moduły, ponowne podanie hasła.
// Próbne dane używały kiedyś 'a' i 'b', a moduł społeczności zapisuje 'autor' i 'adresat'. Dlatego wynik liczy tu jego własna funkcja.
test('kopia danych: wynik pojedynku zgadza się z ekranem, także remis i pojedynek w toku',()=>{
  const wiersz=MAPA.heritage.hv_pojedynki.kopia.wiersz
  const oczami=(kto,d)=>wiersz({dane:JSON.stringify({id:'p',od:OLA,do:EWA,tryb:'km',...d})},id=>id===kto?'Ty':'osoba 1').wynik
  for(const [a,b,ola,ewa] of [[12,7,'wygrana','przegrana'],[7,12,'przegrana','wygrana'],[9,9,'remis','remis']]){
    const d={stan:'koniec',a,b,wygrana:zwyciezca('km',a,b)}
    assert.deepEqual([oczami(OLA,d),oczami(EWA,d)],[ola,ewa],a+':'+b)
  }
  for(const stan of ['zaproszenie','trwa'])assert.equal(oczami(OLA,{stan,a:1,b:2}),null)
})
test('usunięcie konta przez HTTP: wejście odcięte, dane znikają, pozostali pracują dalej, także po restarcie',async t=>{
  const s=srodowisko(t,{docelowy:true})
  let g=await s.start()
  const z={},nr={wiola:'kwwwwwwwwwww2',piotr:'kpppppppppppp',ania:'kaaaaaaaaaaaa',ela:'keeeeeeeeeeee'}
  for(const [id,nazwa] of [['wiola','Wiola Właścicielka'],['piotr','Piotr Trener'],['ania','Ania Znikająca'],['ela','Ela Zostająca']])z[id]=await s.zarejestruj(nr[id],nazwa,'sub-'+id)
  const wejdz=async(id,rola)=>(await s.toz(z[id],{typ:'wejdz',org:'las',rola})).sesja
  const wl=q=>s.cmd(z.wiola,'las','wlasciciel',q)
  await s.toz(z.wiola,{typ:'zaloz',id:'las',nazwa:'Studio Las',rodzaj:'studio',klucz:'o'})
  for(const [id,rola] of [['piotr','trener'],['ania','zawodnik'],['ela','zawodnik']]){
    await wl({typ:'zapros',konto:nr[id],rola,klucz:'z-'+id})
    await s.toz(z[id],{typ:'odpowiedz',org:'las',rola,tak:true,klucz:'o-'+id})
  }
  for(const id of ['ania','ela']){
    await wl({typ:'polacz',zawodnik:nr[id],trener:nr.piotr,klucz:'r-'+id})
    await s.ok('genesis',{typ:'udziel',odbiorca:nr.piotr,zakresy:['plan','treningi'],klucz:'u-'+id},await wejdz(id,'zawodnik'))
  }
  const jutro=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(Date.now()+86400000)
  for(const id of ['ania','ela'])await s.ok('zlecBieg',{cel:nr[id],data:jutro,typ:'Spokojny bieg',metry:8000,id:null,wersja:0},await wejdz('piotr','trener'))
  let ania=await wejdz('ania','zawodnik')
  const ela=await wejdz('ela','zawodnik')
  for(const [id,sesja,nazwa] of [['ania',ania,'Ania Społeczna'],['ela',ela,'Ela Społeczna']]){
    await s.ok('importuj',{},sesja)
    await s.ok('rozstrzygnij',{wersja:1,decyzja:'duplikat'},sesja)
    await s.her(sesja,{typ:'profil',nazwa,widok:'publiczny',klucz:'p-'+id})
  }
  await s.her(ania,{typ:'post',tresc:'Wpis Ani znika',widok:'publiczny',klucz:'w1'})
  await s.her(ela,{typ:'post',tresc:'Wpis Eli zostaje',widok:'publiczny',klucz:'w2'})
  const wpisEli=(await s.her(ania,{typ:'stan'})).wpisy.find(w=>w.tresc==='Wpis Eli zostaje')
  await s.her(ania,{typ:'komentarz',id:wpisEli.id,tresc:'Komentarz Ani znika',klucz:'k1'})
  await s.her(ania,{typ:'pojedynek',id:nr.ela,tryb:'km',dni:7,zgoda:true,klucz:'d1'})
  const wlasciciel=await wejdz('wiola','wlasciciel')
  await s.ok('rezerwuj',{zajecia:await s.termin(wlasciciel,[nr.ania,nr.ela]),klient:nr.ania},wlasciciel)
  // Kopia danych i usunięcie: sama otwarta sesja nie wystarcza.
  const q=(typ,dodatek={})=>s.wejscie({typ,zeton:z.ania,konto:nr.ania,dostawca:'test',dowod:s.dowod('sub-ania'),...dodatek})
  assert.deepEqual((await s.wejscie({typ:'mojeDane',zeton:z.ania})).j,{numer:nr.ania,przeszkody:[]})
  assert.equal((await s.wejscie({typ:'kopiaDanych',zeton:z.ania,konto:nr.ania})).s,400,'bez hasła')
  for(const konto of [undefined,nr.ela,'nikt'])for(const typ of ['kopiaDanych','usunKonto'])
    assert.equal((await q(typ,{konto,...(typ==='usunKonto'?{potwierdzenie:'USUŃ KONTO',klucz:'x'}:{})})).s,403,typ+' dla konta '+konto)
  assert.equal((await q('kopiaDanych',{dowod:s.dowod('sub-ela')})).s,401,'cudze hasło')
  assert.equal((await q('kopiaDanych',{dowod:s.dowod('sub-ania',{kiedy:Date.now()-600000})})).s,401,'hasło podane dawno')
  const kopia=(await q('kopiaDanych')).j,tekst=JSON.stringify(kopia)
  for(const co of ['Ania Znikająca','Ania Społeczna','Wpis Ani znika','Komentarz Ani znika','Studio Las','"trener 1"'])assert.ok(tekst.includes(co),co)
  for(const co of ['Piotr Trener','Ela Zostająca','Ela Społeczna','Wpis Eli zostaje','Wiola',nr.piotr,nr.ela,nr.wiola])assert.ok(!tekst.includes(co),co)
  for(const [dodatek,k] of [[{},400],[{potwierdzenie:'usuń konto',klucz:'x'},400],[{potwierdzenie:'USUŃ KONTO',klucz:'x',dowod:s.dowod('sub-ela')},401]])assert.equal((await q('usunKonto',dodatek)).s,k,JSON.stringify(dodatek).slice(0,50))
  assert.equal((await s.wejscie({typ:'usunKonto',zeton:z.wiola,konto:nr.wiola,dostawca:'test',dowod:s.dowod('sub-wiola'),potwierdzenie:'USUŃ KONTO',klucz:'x'})).s,409,'jedyna właścicielka najpierw przekazuje albo zamyka organizację')
  assert.deepEqual((await s.wejscie({typ:'mojeDane',zeton:z.wiola})).j.przeszkody,[{organizacja:'Studio Las',powod:'Ostatni właściciel'}])
  assert.equal(g.kontekst(nr.ania).stan,'aktywne')
  const w=await q('usunKonto',{potwierdzenie:'USUŃ KONTO',klucz:'usun'})
  assert.deepEqual([w.s,w.j,s.zgloszenia],[200,{usuniete:true,gotowe:true},[]])
  // Wejście odcięte natychmiast: sesja One, sesja tożsamości, ponowne logowanie.
  assert.equal((await s.post('wlasne',{},ania)).s,401)
  assert.equal((await s.wejscie({typ:'ja',zeton:z.ania})).s,401)
  assert.equal((await s.wejscie({typ:'zaloguj',dostawca:'test',dowod:s.dowod('sub-ania')})).s,401)
  async function pozostali(){
    const e=await wejdz('ela','zawodnik'),stan=await s.her(e,{typ:'stan'})
    assert.deepEqual(stan.wpisy.map(x=>[x.tresc,x.komentarze.length]),[['Wpis Eli zostaje',0]])
    assert.ok(!JSON.stringify(stan).includes(nr.ania)&&!JSON.stringify(stan).includes('Ani'),'społeczność nie pamięta Ani')
    assert.ok(JSON.stringify((await s.ok('historiaSerii',{},e)).biegi).includes('8000'))
    assert.deepEqual((await s.ok('plan',{},await wejdz('piotr','trener'))).osoby.map(o=>o.nazwa),['Ela Zostająca'])
    const st=await s.ok('studio',{},await wejdz('wiola','wlasciciel'))
    assert.deepEqual([st.klienci.map(k=>k.nazwa),st.zajecia.flatMap(x=>x.lista)],[['Ela Zostająca'],[]])
    assert.ok(!JSON.stringify(await wl({typ:'czlonkowie'})).includes(nr.ania))
    assert.ok((await wl({typ:'historiaKonta',konto:nr.ania})).every(h=>h.powod===null),'historia ról zostaje pod numerem')
  }
  await pozostali()
  // Z pliku numer znika przy czyszczeniu bazy. Pamięć serwera, z której liczą raporty studia, też nie może go znać, i to bez czekania na restart.
  const wizyty=s.wnetrze().p.obiekt(await wejdz('wiola','wlasciciel')).wizyty()
  assert.ok(wizyty.some(w=>w.typ==='rezerwuj'&&w.klient.startsWith('byly-')),'wizyta zostaje pod losowym znakiem')
  assert.ok(!JSON.stringify(wizyty).includes(nr.ania),'pamięć serwera')
  // Uśpiony profil tygodniowy też zniknął, a kolejny zapis One go nie przywraca.
  await s.ok('genesis',{typ:'nazwa',nazwa:'Ela Zostająca',klucz:'nn'},await wejdz('ela','zawodnik'))
  baza(s.pliki.serie,db=>assert.equal(dokumentSerii(db).profile.length,1))
  const pliki=()=>Object.fromEntries([...PLIKI.map(n=>[n,s.pliki[n]]),['genesis',s.pliki.klub.replace('klub.sqlite','genesis.sqlite')]].map(([n,p])=>[n,readFileSync(p)]))
  await s.stop()
  for(const [n,b] of Object.entries(pliki()))for(const co of ['Ania Znikająca','Ania Społeczna','Wpis Ani znika','Komentarz Ani znika'])assert.ok(!b.includes(co),n+': '+co)
  assert.deepEqual(pozostalosci(s.pliki,nr.ania),[])
  g=await s.start()
  assert.ok(g.sprawdz().ok)
  g.odtworz()
  for(const id of ['wiola','piotr','ela'])z[id]=await s.zetonDla('sub-'+id)
  await pozostali()
  // Ta sama osoba może zacząć od nowa. Nic ze starego konta nie wraca.
  z.ania=await s.zarejestruj('knnnnnnnnnnnn','Ania od nowa','sub-ania')
  assert.deepEqual((await s.toz(z.ania,{typ:'ja'})).role,[])
  await wl({typ:'zapros',konto:'knnnnnnnnnnnn',rola:'zawodnik',klucz:'z-nowa'})
  await s.toz(z.ania,{typ:'odpowiedz',org:'las',rola:'zawodnik',tak:true,klucz:'o-nowa'})
  ania=await wejdz('ania','zawodnik')
  assert.deepEqual([(await s.ok('porownaj',{},ania)).wpisy,(await s.ok('historiaSerii',{},ania)).biegi],[[],null])
})

// Pierwszy plik: czyszczenie nie zaczęło się nigdzie. Ostatni: pozostałe trzy są już czyste.
for(const [gdzie,plik] of [['pierwszym','klub'],['ostatnim','heritage']])test('awaria w trakcie czyszczenia, w '+gdzie+' pliku: konto jest już zamknięte, a start serwera kończy pracę',async t=>{
  const s=srodowisko(t,{docelowy:true})
  let g=await s.start()
  const z=await s.zarejestruj('kaaaaaaaaaaaa','Ania Znikająca','sub-ania')
  const w=await s.zarejestruj('kwwwwwwwwwww2','Wiola','sub-wiola')
  await s.toz(w,{typ:'zaloz',id:'las',nazwa:'Las',rodzaj:'studio',klucz:'o'})
  await s.cmd(w,'las','wlasciciel',{typ:'zapros',konto:'kaaaaaaaaaaaa',rola:'zawodnik',klucz:'z'})
  await s.toz(z,{typ:'odpowiedz',org:'las',rola:'zawodnik',tak:true,klucz:'o1'})
  const sesja=(await s.toz(z,{typ:'wejdz',org:'las',rola:'zawodnik'})).sesja
  await s.her(sesja,{typ:'profil',nazwa:'Ania Społeczna',widok:'publiczny',klucz:'p'})
  baza(s.pliki[plik],db=>db.exec('CREATE TABLE z_nowej_wersji(konto TEXT)'))
  const profile=()=>baza(s.pliki.serie,db=>dokumentSerii(db).profile.map(p=>p.zakres))
  const numer=baza(s.pliki.heritage,db=>db.prepare('SELECT nr FROM one_profile WHERE konto=?').get('kaaaaaaaaaaaa').nr),przed=profile()
  assert.ok(przed.includes(numer))
  const r=await s.wejscie({typ:'usunKonto',zeton:z,konto:'kaaaaaaaaaaaa',dostawca:'test',dowod:s.dowod('sub-ania'),potwierdzenie:'USUŃ KONTO',klucz:'u'})
  assert.deepEqual([r.s,r.j],[200,{usuniete:true,gotowe:false}])
  // Pliki czekają na ponowienie, a One już usunął profil u siebie i nie odda go przy następnym zapisie.
  assert.deepEqual(profile(),przed.filter(n=>n!==numer))
  assert.match(s.zgloszenia.join(),/z_nowej_wersji/)
  assert.ok(!s.zgloszenia.join().includes('kaaaaaaaaaaaa')&&!s.zgloszenia.join().includes('Ania'),'zgłoszenie nie zawiera danych osoby')
  assert.equal((await s.post('wlasne',{},sesja)).s,401,'dostęp odcięty mimo awarii')
  // Kolejne zmiany w Genesis nie ponawiają nieudanego czyszczenia za każdym razem.
  await s.cmd(w,'las','wlasciciel',{typ:'nazwaOrganizacji',nazwa:'Las 2',klucz:'no'})
  assert.equal(s.zgloszenia.length,1)
  await s.stop()
  // Start z nieznaną tabelą działa, ale zaległość pozostaje widoczna.
  g=await s.start()
  assert.equal(g.usuniecia((await import('./genesis/genesis.mjs')).SYSTEM)[0].wyczyszczone,null)
  await s.stop()
  baza(s.pliki[plik],db=>db.exec('DROP TABLE z_nowej_wersji'))
  assert.ok(readFileSync(s.pliki.heritage).includes('Ania Społeczna'))
  g=await s.start()
  assert.ok(g.usuniecia((await import('./genesis/genesis.mjs')).SYSTEM)[0].wyczyszczone>0)
  assert.ok(!readFileSync(s.pliki.heritage).includes('Ania Społeczna'))
})
