import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,klucz,dzien,DZIS} from './studio/swiat-testowy.mjs'
import {opisPlanu} from './studio/index.mjs'
import {krokiZPlanu} from './studio/innowacje.mjs'

test('analiza: należność, wpłata, prognoza, netto i brutto są osobno, a zajęcia mają przychód i koszt z jawnej reguły',async t=>{
  const x=await swiat(t),{os,odmowa}=x,p=await x.produkt({cena:12300},{odnawialny:true}),z=await x.zajecia({godzina:'11:00',prowadzacy:'tomek'})
  const s=await x.sprzedaj('k1',p,{odnawialna:true})
  await os('rita','wplata',{klucz:klucz(),dotyczy:s.naleznosc,kwota:5000,metoda:'karta'})
  await x.zapisz('k1',z);await x.czas(DZIS,'11:05');await os('rita','obecnosc',{zajecia:z,konto:'k1'})
  await os('wiola','zapiszStawke',{konto:'tomek',zaZajecia:4000,zaGodzine:0,wersja:0})
  await odmowa(403,'max','zapiszStawke',{konto:'tomek',zaZajecia:1,zaGodzine:0,wersja:1})
  const q={od:DZIS,do:dzien(0)},f=await os('wiola','analizaFinansow',q)
  assert.deepEqual([f.zrealizowane.naleznosciBrutto,f.zrealizowane.naleznosciNetto,f.zrealizowane.wplaty,f.naDzis.zaleglosci,f.naDzis.powtarzalny,f.arpu],[12300,10000,5000,7300,12300,10000])
  assert.deepEqual([f.prognoza.odnowienia,f.prognoza.umow],[12300,1])
  assert.deepEqual([f.zajecia[0].przychod,f.zajecia[0].koszt,f.zajecia[0].wynik],[10000,4000,6000])
  const k=await os('max','analizaKlientow',q);assert.deepEqual([k.aktywni,k.nowi,k.czasWizyty,k.zWyjsciem],[1,1,null,0])
  await x.czas(DZIS,'12:05');await os('rita','odnotujWyjscie',{konto:'k1',miejsce:'a'})
  assert.equal((await os('max','analizaKlientow',q)).czasWizyty,60)
  const o=await os('max','analizaObiektu',q);assert.equal(o.oblozenie[0][11],1)
  await odmowa(403,'max','analizaObiektu',{...q,lokalizacja:'obca'})
  assert.equal((await os('wiola','rozliczenieTrenerow',q))[0].doRozliczenia,4000)
  await odmowa(403,'max','rozliczenieTrenerow',q);await odmowa(400,'max','eksportAnalizy',{co:'trenerzy',...q})
  const e=await os('wiola','eksportAnalizy',{co:'finanse',...q})
  assert.match(e.tresc,/SYMULACJA/);assert.match(e.tresc,/PROGNOZA/)
  assert.ok((await os('wiola','metody')).length>15)
})
test('white label: kontakt, regulamin w wersjach, akceptacja tylko obowiązującej, wydarzenie z limitem miejsc',async t=>{
  const x=await swiat(t,{drugie:true}),{os,odmowa}=x,w={telefon:'22 000 00 00',email:'kontakt@example.test',strona:'https://example.test',opis:'Klub nad jeziorem',ekran:'Miło, że jesteś',gosc:''}
  await odmowa(400,'wiola','zapiszWitryne',{...w,strona:'javascript:alert(1)',wersja:0},/https/)
  await odmowa(400,'wiola','zapiszWitryne',{...w,domena:'zla domena',wersja:0},/domeny/)
  await os('wiola','zapiszWitryne',{...w,domena:'klub.example.test',wersja:0})
  assert.equal((await os('k1','witryna')).telefon,'22 000 00 00');assert.equal((await os('obca','witryna')).telefon,'')
  const d={rodzaj:'regulamin',tresc:'Wchodzimy w czystych butach i odkładamy ciężary.',od:DZIS,nr:0}
  await os('wiola','opublikujDokument',d);await odmowa(409,'wiola','opublikujDokument',d)
  await os('k1','akceptujDokument',{rodzaj:'regulamin',nr:1})
  await os('wiola','opublikujDokument',{...d,tresc:d.tresc+' Ręcznik jest obowiązkowy.',od:dzien(3),nr:1})
  assert.ok((await os('k1','mojeDokumenty'))[0].zaakceptowano,'nowa wersja jeszcze nie obowiązuje')
  await x.czas(dzien(3))
  assert.deepEqual((await os('rita','dokumentyKlienta',{konto:'k1'}))[0],{nazwa:'Regulamin obiektu',nr:2,zaakceptowano:null})
  await odmowa(409,'k1','akceptujDokument',{rodzaj:'regulamin',nr:1})
  const id=klucz();await os('max','zapiszWydarzenie',{klucz:id,nazwa:'Bieg nad jeziorem',opis:'',lokalizacja:'a',dzien:dzien(9),godzina:'09:00',miejsc:1})
  await os('k1','udzialWWydarzeniu',{id,tak:true});await odmowa(409,'k2','udzialWWydarzeniu',{id,tak:true},/miejsc/)
})
test('chmura: operator widzi liczby, dostęp wsparcia otwiera właściciel na czas, każde spojrzenie ma ślad, a limit zatrzymuje tylko dodawanie',async t=>{
  const x=await swiat(t,{drugie:true,nazwy:{k1:'Zenobia Tajna'}}),{os,odmowa}=x;await x.operator()
  const c=await os('nadzor','chmura');assert.deepEqual(c.organizacje.map(o=>o.nazwa).filter(n=>/Studio (Las|Bór)/.test(n)).length,2)
  await odmowa(400,'wiola','zglosDoPlatformy',{klucz:klucz(),tytul:'Problem',tekst:'Zenobia Tajna nie może wejść',pilnosc:'pilna'},/nazwisk/)
  const b=klucz();await os('wiola','zglosDoPlatformy',{klucz:b,tytul:'Czytnik',tekst:'Czytnik milczy od rana',pilnosc:'pilna'})
  await os('nadzor','odpowiedzNaBilet',{org:'las',id:b,tekst:'Sprawdzamy',stan:'w toku'})
  assert.equal((await os('wiola','mojeBilety'))[0].wpisy.length,2);assert.equal((await os('wera','mojeBilety')).length,0)
  const id=klucz();await os('nadzor','poprosODostep',{klucz:id,org:'las',powod:'Czytnik milczy',minuty:30})
  await odmowa(403,'nadzor','podgladWsparcia',{org:'las',id})
  await odmowa(404,'wera','decyzjaODostepie',{id,zgoda:true});await odmowa(403,'max','decyzjaODostepie',{id,zgoda:true})
  await os('wiola','decyzjaODostepie',{id,zgoda:true})
  const p=await os('nadzor','podgladWsparcia',{org:'las',id})
  assert.ok(!JSON.stringify(p).includes('Zenobia')&&p.stanowiska);await odmowa(403,'nadzor','podgladWsparcia',{org:'bor',id})
  assert.equal((await os('wiola','dostepWsparcia'))[0].slad.length,1)
  await x.czas(DZIS,'10:31');await odmowa(403,'nadzor','podgladWsparcia',{org:'las',id},/nie jest otwarty/)
  const id2=klucz();await os('nadzor','poprosODostep',{klucz:id2,org:'las',powod:'Drugi raz',minuty:30});await os('wiola','decyzjaODostepie',{id:id2,zgoda:true});await os('wiola','decyzjaODostepie',{id:id2,zgoda:false})
  await odmowa(409,'wiola','decyzjaODostepie',{id:id2,zgoda:true})
  await odmowa(403,'nadzor','podgladWsparcia',{org:'las',id:id2})
  await x.stanowisko('Bieżnia 1')
  await os('nadzor','zapiszGranice',{pakiet:'studio-start',probaDni:14,wersja:1,stanowisk:1,lokalizacji:1,urzadzen:1,klientow:10})
  await os('nadzor','przydzielPakiet',{org:'las',pakiet:'studio-start',wersja:0});x.odNowa()
  await odmowa(409,'wiola','stanowisko',{sala:'a-1',nazwa:'Bieżnia 2',rodzaj:'bieznia'},/Pakiet obejmuje/)
  assert.equal((await os('wiola','obiekt')).stanowiska.length,1);await odmowa(403,'wiola','areny')
  await os('nadzor','zapiszAbonament',{org:'las',stan:'proba',od:DZIS,do:dzien(14),etap:'konfiguracja',uwaga:'',wersja:0})
  assert.equal((await os('nadzor','chmura')).organizacje.find(o=>o.id==='las').abonament.dniProby,14)
})
test('sieć: liczby bez osób, mała grupa milczy, pieniądze za zgodą klubu, a wyjście zamyka wgląd',async t=>{
  const x=await swiat(t,{drugie:true}),{os,odmowa}=x,{id,kod}=await os('wiola','zalozSiec',{klucz:klucz(),nazwa:'Sieć Jezioro'})
  await odmowa(404,'wera','dolaczDoSieci',{kod:'0'.repeat(20),finanse:false})
  await os('wera','dolaczDoSieci',{kod,finanse:false})
  for(let i=1;i<6;i++){await x.karnet('k'+i);await x.wejdz('k'+i)}
  let s=(await os('wiola','sieci'))[0]
  assert.deepEqual(s.kluby.map(k=>[k.nazwa,k.wizyt]).sort(),[['Studio Bór',null],['Studio Las',5]])
  s=(await os('wera','sieci'))[0];assert.deepEqual([s.kod,Object.keys(s.kluby.find(k=>!k.my))],[undefined,['nazwa','my']],'klub nie widzi liczb innych')
  await os('wera','opuscSiec',{id});assert.equal((await os('wiola','sieci'))[0].kluby.length,1)
})
test('wdrożenie: wzór dokłada raz, próby mówią czego brakuje, import przyjmuje tylko zmyślone adresy',async t=>{
  const x=await swiat(t),{os,odmowa}=x
  let w=await os('wiola','wdrozenie');assert.equal(w.kroki.length,15);const przed=w.gotowe
  await odmowa(400,'wiola','zapiszFirmeKlubu',{nazwa:'Las',nip:'111',adres:'',rodzaj:'siłownia',wersja:0},/NIP/)
  await os('wiola','zapiszFirmeKlubu',{nazwa:'Las',nip:'5260001246',adres:'Leśna 1',rodzaj:'siłownia',wersja:0})
  const {dodano}=await os('wiola','wzorKlubu',{id:'klub',lokalizacja:'a'});assert.ok(dodano>30);assert.equal((await os('wiola','wzorKlubu',{id:'klub',lokalizacja:'a'})).dodano,0)
  let p=await os('wiola','probaWdrozenia',{co:'wejscie',lokalizacja:'a'});assert.equal(p.wynik,false);assert.ok(p.punkty.some(q=>!q.ok&&q.rada))
  await x.karnet('k1');p=await os('wiola','probaWdrozenia',{co:'wejscie',lokalizacja:'a'});assert.equal(p.wynik,true)
  assert.equal((await os('rita','rejestr',{dzien:DZIS})).length,0,'próba niczego nie zapisuje')
  const csv=e=>'klucz;nazwa;email\n'+klucz()+';Jan Próbny;'+e
  assert.equal((await os('wiola','importProbny',{csv:csv('jan@gmail.com'),sprawdz:false})).zapisano,0)
  const c=csv('jan@example.test');assert.equal((await os('wiola','importProbny',{csv:c})).zapisano,0)
  assert.equal((await os('wiola','importProbny',{csv:c,sprawdz:false})).zapisano,1);assert.equal((await os('wiola','importProbny',{csv:c,sprawdz:false})).zapisano,0)
  w=await os('wiola','wdrozenie');assert.ok(w.gotowe>przed+3)
})
test('asystent: każdy temat dla swojej roli, bez nazwisk, przychód tylko dla właściciela i księgowości',async t=>{
  const x=await swiat(t,{nazwy:{k1:'Zenobia Tajna'}}),{os,odmowa}=x,p=await x.produkt()
  await x.sprzedaj('k1',p);await x.wejdz('k1')
  for(const temat of ['dzien','godziny','karnety','serwis','zajecia','trenerzy','przychod','wolne']){const a=await os('wiola','asystent',{temat});assert.ok(Array.isArray(a.fakty));assert.ok(!JSON.stringify(a).includes('Zenobia'))}
  assert.equal((await os('wiola','asystent',{temat:'dzien'})).fakty[0].wartosc,'1')
  await odmowa(403,'max','asystent',{temat:'przychod'});await odmowa(403,'k1','asystent',{temat:'dzien'});await odmowa(403,'tomek','asystent',{temat:'karnety'})
  await os('k1','asystent',{temat:'wolne'})
})
test('poza laboratorium: polityka bez zapowiedzi zamyka nową część, a dawne Studio OS działa dalej',async t=>{
  const {dopuszczenia}=await import('./moduly.mjs')
  assert.equal(dopuszczenia([],{polityka:'Studio, które prowadzi klientów w One'}).polecenie('studioOs:silownia'),true)
  assert.equal(dopuszczenia().polecenie('studioOs:silownia'),false)
  const x=await swiat(t,{serwer:{wylaczone:['studio-os-silownia']}}),{os,odmowa}=x
  if((await x.proba('wiola','cennik')).s===503){
    assert.equal((await os('wiola','obiekt')).silownia,undefined)
    assert.ok(!(await os('wiola','funkcje')).funkcje.some(f=>f.id==='kasa'))
    await odmowa(400,'wiola','dodajUrzadzenie',{rola:'czujnik',nazwa:'Czujnik',lokalizacja:'a'})
  }else assert.fail('moduł wyłączony, a odpowiada')
  assert.equal(opisPlanu({typ:'Interwały',kroki:krokiZPlanu({typ:'Interwały',odcinki:[{rodzaj:'Rozgrzewka',metry:2000},{rodzaj:'Interwał',powtorzenia:6,metry:800,tempo:270,truchtSek:90}]})}),'interwały 6 × 800 m')
})
