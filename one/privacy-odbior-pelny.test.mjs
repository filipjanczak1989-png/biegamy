// Faza III, etap 5: pełny odbiór bezpieczeństwa. Studio z rezerwacjami i karnetami, warsztat trenera, wiadomości i zdjęcia, powiadomienia,
// kopia danych i usuwanie kont, sesje i role, kopie zapasowe. Prawdziwy serwer HTTP, konta zakładane tak jak poza laboratorium, dane syntetyczne.
// Zasada jak w privacy-odbior.test.mjs: znaczniki w danych jednej osoby i przegląd wszystkich poleceń przez sesje, które nie powinny ich widzieć.
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {SYSTEM} from './genesis/genesis.mjs'
import {srodowisko} from './convergence/srodowisko.mjs'
import {przeglad,NAZWY} from './convergence/przeglad-odbioru.mjs'
import {czytajRejestr,oczyscKopie,odtworz,plikiW,spisKopii,zapiszRejestr,zrobKopie} from './hosting/kopie.mjs'
import {glowa} from './hosting/usuniecia.mjs'

const ORG='las',OBCA='gaj'
const dzien=(za=0)=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Warsaw'}).format(Date.now()+za*86400000)
const JPEG=readFileSync(new URL('widoki/konta.jpg',import.meta.url))
const K32=n=>String(n).padStart(32,'0')
// Wszystko, co należy do Igora albo do rozmowy z nim.
const NAZWA_IGORA='IGOR-TAJNY-KLIENT'
const TAJNE=/IGOR-TAJNY|IGOR-WIADOMOSC|IGOR-WPIS|PIOTR-ODPOWIEDZ|WARSZTAT-PIOTRA|"igor"/
const TRESCI=/IGOR-WIADOMOSC|IGOR-WPIS|PIOTR-ODPOWIEDZ|WARSZTAT-PIOTRA/
const role={wiola:'wlasciciel',rita:'pracownik',piotr:'trener',tola:'trener',igor:'zawodnik',lena:'zawodnik'}
const obce={olek:'wlasciciel',zenek:'trener',mira:'pracownik'}

async function swiat(t,opcje={}){
  const s=srodowisko(t,{docelowy:true,...opcje}),x={s,z:{},g:await s.start()}
  for(const id of [...Object.keys(role),...Object.keys(obce)])x.z[id]=await s.zarejestruj(id,id==='igor'?NAZWA_IGORA:'Osoba '+id)
  await s.toz(x.z.wiola,{typ:'zaloz',id:ORG,nazwa:'Studio Las',rodzaj:'studio',klucz:'org'})
  await s.toz(x.z.olek,{typ:'zaloz',id:OBCA,nazwa:'Studio Gaj',rodzaj:'studio',klucz:'org'})
  const zapros=async(wlasciciel,org,id,rola)=>{
    await s.cmd(x.z[wlasciciel],org,'wlasciciel',{typ:'zapros',konto:id,rola,klucz:'z-'+id})
    await s.toz(x.z[id],{typ:'odpowiedz',org,rola,tak:true,klucz:'z-'+id})
  }
  for(const id of ['rita','piotr','tola','igor','lena'])await zapros('wiola',ORG,id,role[id])
  for(const id of ['zenek','mira'])await zapros('olek',OBCA,id,obce[id])
  x.wl=q=>s.cmd(x.z.wiola,ORG,'wlasciciel',q)
  x.wejdz=async(id,rola=role[id]??obce[id],org=role[id]?ORG:OBCA)=>(await s.toz(x.z[id],{typ:'wejdz',org,rola})).sesja
  await x.wl({typ:'polacz',zawodnik:'igor',trener:'piotr',klucz:'para'})
  await x.wl({typ:'polacz',zawodnik:'lena',trener:'piotr',klucz:'para-lena'})
  await s.ok('genesis',{typ:'udziel',odbiorca:'piotr',zakresy:['plan','treningi','odczucia'],klucz:'zgoda'},await x.wejdz('igor'))
  await s.ok('genesis',{typ:'udziel',odbiorca:'piotr',zakresy:['plan','treningi'],klucz:'zgoda'},await x.wejdz('lena'))
  return x
}

// Igor zostawia w One i w studiu wszystko, co potrafi: karnet, rezerwację, wiadomość do trenera, wpis ze zdjęciem. Trener mu odpisuje i ma własny szkic.
async function daneIgora(x){
  const {s}=x,wiola=await x.wejdz('wiola')
  x.termin=await s.termin(wiola,['igor','lena'],{nazwa:'Stabilizacja',limit:6,ile:7})
  let igor=await x.wejdz('igor')
  await s.ok('zapiszMnie',{zajecia:x.termin,cykl:0},igor)
  await s.ok('zapiszMnie',{zajecia:x.termin,cykl:0},await x.wejdz('lena'))
  await s.ok('wiadomosc',{klucz:K32(1),tekst:'IGOR-WIADOMOSC-TAJNA do trenera'},igor)
  const piotr=await x.wejdz('piotr')
  await s.ok('wiadomosc',{cel:'igor',klucz:K32(2),tekst:'PIOTR-ODPOWIEDZ-DO-IGORA'},piotr)
  await s.ok('nowySzkic',{id:K32(3),nazwa:'WARSZTAT-PIOTRA-TAJNY'},piotr)
  igor=await x.wejdz('igor')
  await s.ok('importuj',{},igor)
  await s.ok('rozstrzygnij',{wersja:1,decyzja:'duplikat'},igor)
  await s.her(igor,{typ:'profil',nazwa:NAZWA_IGORA,widok:'prywatny',klucz:'profil'})
  const strona=await s.her(igor,{typ:'post',tresc:'IGOR-WPIS-TAJNY tylko dla mnie',widok:'prywatny',klucz:'post'})
  x.wpis=strona.wpisy.find(p=>/IGOR-WPIS/.test(p.tresc)).id
  const foto=await fetch(s.adres()+'/v1/foto',{method:'POST',headers:{origin:s.adres(),'content-type':'application/json'},
    body:JSON.stringify({typ:'heritage',sesja:igor,rewizja:(await s.ok('kontekst',{},igor)).rewizja,q:{typ:'dodajFoto',jpeg:JPEG.toString('base64'),id:x.wpis,klucz:'zdj'}})})
  assert.equal(foto.status,200,'zdjęcie do wpisu')
  return x
}
const dodatkowe=x=>[{zajecia:x.termin},{zajecia:x.termin,klient:'igor'},{zajecia:x.termin,cykl:0},{id:x.wpis},{id:x.wpis,mini:true},{id:K32(3)},{nr:1},{przed:99}]

test('pełny odbiór 1 · przegląd obejmuje polecenia studia, warsztatu, wiadomości, powiadomień i zdjęć',()=>{
  for(const n of ['studio','rezerwuj','zwolnij','obecnosc','przyznajWejscia','zapiszMnie','wypiszMnie','czekaj','mojeWizyty','noweZajecia','cyklGrafiku',
    'warsztat','nowySzkic','jednostkaSzkicu','szkicZPlanu','wiadomosc','skrzynka','przeczytano','powiadomienia','komentuj'])assert.ok(NAZWY.one.includes(n),'One: '+n)
  for(const n of ['dodajFoto','pokazFoto','usunFoto','post','strona','profil','kolejka'])assert.ok(NAZWY.heritage.includes(n),'Heritage: '+n)
})

test('pełny odbiór 2 · studio, warsztat, wiadomości, powiadomienia i zdjęcia: nikt niepowołany nie dostaje niczego, co należy do Igora',async t=>{
  const x=await daneIgora(await swiat(t)),{s}=x
  // Kontrola dodatnia: dane są i wychodzą tam, gdzie mają prawo.
  const igor=await x.wejdz('igor'),piotr=await x.wejdz('piotr')
  const skrzynka=JSON.stringify(await s.ok('skrzynka',{},igor))
  assert.ok(/IGOR-WIADOMOSC-TAJNA/.test(skrzynka)&&/PIOTR-ODPOWIEDZ-DO-IGORA/.test(skrzynka),'Igor widzi rozmowę z trenerem')
  assert.match(JSON.stringify(await s.ok('skrzynka',{cel:'igor'},piotr)),/IGOR-WIADOMOSC-TAJNA/,'trener widzi rozmowę z Igorem')
  assert.match(JSON.stringify(await s.ok('warsztat',{},piotr)),/WARSZTAT-PIOTRA-TAJNY/)
  assert.ok((await s.ok('mojeWizyty',{grafik:true},igor)).terminy.some(z=>z.zapisany))
  assert.ok((await s.her(igor,{typ:'pokazFoto',id:x.wpis,mini:true})).jpeg,'Igor widzi własne zdjęcie')
  assert.match(JSON.stringify(await s.ok('studio',{},await x.wejdz('wiola'))),/IGOR-TAJNY-KLIENT/,'obsługa studia zna swojego klienta')
  // Nikt z tej szóstki nie ma prawa do niczego z danych Igora: ani do nazwy, ani do numeru konta, ani do treści.
  const postronni=[['klientka tego samego studia Lena','lena'],['trenerka Tola bez relacji','tola'],['właściciel obcego studia Olek','olek'],
    ['trener z obcego studia Zenek','zenek'],['pracownica obcego studia Mira','mira']]
  let razem=0
  for(const [opis,id] of postronni){
    const w=await przeglad(s,await x.wejdz(id),opis,{wzor:TAJNE,cel:'igor',dzis:dzien(),dodatkowe:dodatkowe(x)})
    razem+=w.ile
    assert.deepEqual(w.przecieki,[],opis)
  }
  // Obsługa własnego studia zna klienta i jego karnet, ale nie czyta jego rozmów z trenerem, wpisów ani warsztatu trenera.
  // Polecenia, którymi obsługa zmienia grafik i karnety, są tu pominięte: to jej uprawnienie, a przegląd ma tylko czytać.
  const zmieniaja=['rezerwuj','zwolnij','obecnosc','rozpocznij','zakoncz','przyznajWejscia','usunZajecia','odwolajTermin','noweZajecia','cyklGrafiku','rozlicz','branding','paruj','uniewaznij','przywrocDemo']
  for(const [opis,id] of [['pracownica studia Rita','rita'],['właścicielka studia Wiola','wiola']]){
    const w=await przeglad(s,await x.wejdz(id),opis,{wzor:TRESCI,cel:'igor',dzis:dzien(),dodatkowe:dodatkowe(x),pomin:zmieniaja})
    razem+=w.ile
    assert.deepEqual(w.przecieki,[],opis)
  }
  // Igor nie widzi warsztatu swojego trenera. Trener nie widzi prywatnego wpisu ani zdjęcia Igora.
  assert.deepEqual((await przeglad(s,await x.wejdz('igor'),'Igor o warsztacie trenera',{wzor:/WARSZTAT-PIOTRA/,cel:'piotr',dzis:dzien(),dodatkowe:dodatkowe(x),pomin:['wypiszMnie','nieCzekaj','usunFoto','usun','usunWpis']})).przecieki,[])
  assert.deepEqual((await przeglad(s,await x.wejdz('piotr'),'trener o prywatnym wpisie',{wzor:/IGOR-WPIS/,cel:'igor',dzis:dzien(),dodatkowe:dodatkowe(x)})).przecieki,[])
  assert.ok(razem>12000,'żądań w przeglądzie: '+razem)
  // Zdjęcie prywatnego wpisu: nikt poza Igorem go nie pobierze, także znając numer wpisu.
  for(const id of ['lena','piotr','tola','rita','wiola','olek'])for(const mini of [true,false]){
    const r=await s.surowe('heritage',{typ:'pokazFoto',id:x.wpis,mini},await x.wejdz(id),(await s.surowe('kontekst',{},await x.wejdz(id))).j?.rewizja)
    assert.ok(r.s>=400||!r.j?.jpeg,id+' pobiera zdjęcie prywatnego wpisu')
  }
  // Przegląd niczego Igorowi nie zabrał.
  const po=await x.wejdz('igor')
  assert.ok((await s.ok('mojeWizyty',{grafik:true},po)).terminy.some(z=>z.zapisany)&&/IGOR-WIADOMOSC/.test(JSON.stringify(await s.ok('skrzynka',{},po)))&&(await s.her(po,{typ:'pokazFoto',id:x.wpis,mini:true})).jpeg)
})

test('pełny odbiór 3 · sesje i role: wylogowanie, odebrana rola, zakończona relacja, cudza organizacja, zgadywana sesja i stara rewizja',async t=>{
  const x=await daneIgora(await swiat(t)),{s}=x
  const rew=async z=>(await s.surowe('kontekst',{},z)).j?.rewizja
  const kod=async(typ,q,z)=>(await s.surowe(typ,q,z,await rew(z))).s
  // Wylogowanie: ta sama sesja nie działa ani chwilę dłużej, druga sesja tej samej osoby działa dalej.
  const igor1=await x.wejdz('igor'),igor2=await x.wejdz('igor')
  assert.equal(await kod('mojeWizyty',{grafik:true},igor1),200)
  const r1=await rew(igor1)
  assert.equal((await s.surowe('wyjdz',{},igor1,r1)).s,200)
  assert.deepEqual([(await s.surowe('mojeWizyty',{grafik:true},igor1,r1)).s,(await s.surowe('skrzynka',{},igor1,r1)).s,await kod('mojeWizyty',{grafik:true},igor2)],[401,401,200])
  // Zgadywana, pusta i cudzego kształtu sesja: 401. Poprawna sesja ze starą rewizją nie dostaje danych.
  for(const zla of ['','0'.repeat(32),'a'.repeat(64),igor2+'x',igor2.slice(0,-1),'../'+igor2,null,undefined,{},[igor2]])assert.ok([400,401].includes((await s.surowe('skrzynka',{},zla,1)).s),'sesja: '+JSON.stringify(zla))
  const stara=await s.surowe('skrzynka',{},igor2,(await rew(igor2))-1)
  assert.ok(stara.s===409&&!TRESCI.test(JSON.stringify(stara.j)),'stara rewizja: '+stara.s)
  // Sesja nie zmienia roli ani organizacji przez samo żądanie: zawodnik nie woła poleceń trenera ani obsługi, a żeton nie otworzy cudzej organizacji.
  for(const [typ,q] of [['warsztat',{}],['studio',{}],['przyznajWejscia',{klient:'igor',ile:99,wejscia:7}],['panelTrenera',{}],['skrzynka',{cel:'lena'}],['notatkiTrenera',{cel:'lena'}]])
    assert.ok([400,403].includes(await kod(typ,q,igor2)),'Igor woła '+typ)
  for(const [id,rola,org] of [['igor','trener',ORG],['igor','wlasciciel',ORG],['igor','zawodnik',OBCA],['piotr','wlasciciel',ORG],['rita','wlasciciel',ORG],['zenek','trener',ORG],['olek','wlasciciel',ORG]])
    assert.ok((await s.wejscie({typ:'wejdz',zeton:x.z[id],org,rola})).s>=400,id+' wchodzi jako '+rola+' do '+org)
  for(const zly of ['','x',x.z.igor+'0',x.z.igor.slice(1)])assert.ok((await s.wejscie({typ:'wejdz',zeton:zly,org:ORG,rola:'zawodnik'})).s>=400,'żeton: '+zly.slice(0,6))
  // Polecenie zarządcy z żetonem kogoś, kto zarządcą nie jest.
  for(const id of ['igor','piotr','rita','olek'])assert.ok((await s.wejscie({typ:'polecenie',zeton:x.z[id],org:ORG,rola:'wlasciciel',q:{typ:'odbierz',konto:'lena',rola:'zawodnik',powod:'próba',klucz:'x-'+id}})).s>=400,id+' odbiera rolę')
  assert.equal(await kod('mojeWizyty',{grafik:true},await x.wejdz('lena')),200,'Lena nadal jest w studiu')
  // Odebrana rola: otwarta sesja pracownicy przestaje działać od razu, a nowej nie da się otworzyć.
  const rita=await x.wejdz('rita')
  assert.equal(await kod('studio',{},rita),200)
  await x.wl({typ:'odbierz',konto:'rita',rola:'pracownik',powod:'koniec pracy',klucz:'odbierz-rita'})
  assert.ok([401,403].includes(await kod('studio',{},rita)),'otwarta sesja po odebraniu roli')
  assert.ok((await s.wejscie({typ:'wejdz',zeton:x.z.rita,org:ORG,rola:'pracownik'})).s>=400)
  // Zakończona relacja: otwarta sesja trenera traci rozmowę z Igorem od razu. Nowa sesja też jej nie dostaje.
  const piotr=await x.wejdz('piotr')
  assert.match(JSON.stringify(await s.ok('skrzynka',{cel:'igor'},piotr)),/IGOR-WIADOMOSC/)
  await x.wl({typ:'rozlacz',zawodnik:'igor',trener:'piotr',klucz:'rozlacz'})
  assert.ok([401,403].includes(await kod('skrzynka',{cel:'igor'},piotr)),'otwarta sesja trenera po rozłączeniu')
  const w=await przeglad(s,await x.wejdz('piotr'),'były trener Piotr',{wzor:/IGOR-WIADOMOSC|IGOR-WPIS|IGOR-TAJNY/,cel:'igor',dzis:dzien(),dodatkowe:dodatkowe(x)})
  assert.deepEqual(w.przecieki,[])
  // Nowa trenerka nie dostaje rozmowy z poprzednim trenerem.
  await x.wl({typ:'polacz',zawodnik:'igor',trener:'tola',klucz:'para-tola'})
  await s.ok('genesis',{typ:'udziel',odbiorca:'tola',zakresy:['plan','treningi','odczucia'],klucz:'zgoda-tola'},await x.wejdz('igor'))
  assert.deepEqual((await przeglad(s,await x.wejdz('tola'),'nowa trenerka Tola',{wzor:/IGOR-WIADOMOSC|PIOTR-ODPOWIEDZ|WARSZTAT-PIOTRA|IGOR-WPIS/,cel:'igor',dzis:dzien(),dodatkowe:dodatkowe(x)})).przecieki,[])
  // Ustalenie: rozmowa należy do okresu współpracy. Po zmianie trenera Igor nie widzi już w skrzynce rozmowy z poprzednim,
  // ale jej nie traci: jest w kopii jego danych, razem z odpowiedzią trenera.
  assert.doesNotMatch(JSON.stringify(await s.ok('skrzynka',{},await x.wejdz('igor'))),/IGOR-WIADOMOSC|PIOTR-ODPOWIEDZ/)
  const kopia=JSON.stringify((await s.wejscie({typ:'kopiaDanych',zeton:x.z.igor,konto:'igor',dostawca:'test',dowod:s.dowod('sub-igor')})).j)
  assert.ok(/IGOR-WIADOMOSC-TAJNA/.test(kopia)&&/PIOTR-ODPOWIEDZ-DO-IGORA/.test(kopia),'rozmowa z poprzednim trenerem jest w kopii danych')
})

const wszystko=katalog=>Buffer.concat(readdirSync(katalog,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()&&/\.sqlite/.test(f.name)).map(f=>readFileSync(join(f.parentPath,f.name)))).toString('latin1')
test('pełny odbiór 4 · kopia danych, usunięcie konta i kopie zapasowe: komplet własnych danych, nic cudzego, po usunięciu nic w bazach ani w kopiach',async t=>{
  const x=await daneIgora(await swiat(t)),{s}=x,cel=mkdtempSync(join(tmpdir(),'ps-pelny-'))
  t.after(()=>rmSync(cel,{recursive:true,force:true}))
  // Lena ma własne dane, które muszą zostać.
  const lena=await x.wejdz('lena')
  await s.ok('wiadomosc',{klucz:K32(8),tekst:'LENA-WIADOMOSC-ZOSTAJE'},lena)
  const q=(typ,kto,dodatek={})=>s.wejscie({typ,zeton:x.z[kto],konto:kto,dostawca:'test',dowod:s.dowod('sub-'+kto),...dodatek})
  const kopia=await q('kopiaDanych','igor')
  assert.equal(kopia.s,200)
  const tekst=JSON.stringify(kopia.j)
  for(const co of ['IGOR-WIADOMOSC-TAJNA','PIOTR-ODPOWIEDZ-DO-IGORA','IGOR-WPIS-TAJNY',NAZWA_IGORA,'Wizyty w studiu','"ile":7','jpeg_base64'])assert.ok(tekst.includes(co),'kopia danych Igora zawiera: '+co)
  for(const co of ['LENA-WIADOMOSC','WARSZTAT-PIOTRA','Osoba lena','Osoba piotr','"lena"','"piotr"','"wiola"'])assert.ok(!tekst.includes(co),'kopia danych Igora zawiera cudze: '+co)
  assert.equal((await s.wejscie({typ:'kopiaDanych',zeton:x.z.lena,konto:'igor',dostawca:'test',dowod:s.dowod('sub-lena')})).s,403,'cudzej kopii nikt nie pobierze')
  assert.ok((await s.wejscie({typ:'kopiaDanych',zeton:x.z.igor,konto:'igor',dostawca:'test',dowod:s.dowod('sub-lena')})).s>=400,'kopia wymaga świeżego dowodu tej samej osoby')
  // Kopia trenera: jego szkic i jego słowa, bez wiadomości i wpisów Igora.
  const trenera=JSON.stringify((await q('kopiaDanych','piotr')).j)
  for(const co of ['WARSZTAT-PIOTRA-TAJNY','PIOTR-ODPOWIEDZ-DO-IGORA'])assert.ok(trenera.includes(co),'kopia trenera zawiera: '+co)
  for(const co of ['IGOR-WPIS','IGOR-TAJNY','"igor"'])assert.ok(!trenera.includes(co),'kopia trenera zawiera cudze: '+co)
  // Kopia zapasowa sprzed usunięcia.
  const pliki={genesis:join(s.katalog,'genesis.sqlite'),...s.pliki}
  zrobKopie({pliki,cel})
  const daleka=join(cel,'daleko')
  const {cpSync}=await import('node:fs')
  cpSync(spisKopii(cel)[0].katalog,daleka,{recursive:true})
  assert.ok(wszystko(daleka).includes('IGOR-WIADOMOSC-TAJNA')&&wszystko(daleka).includes('IGOR-WPIS-TAJNY'))
  // Usunięcie konta bez potwierdzenia, z cudzym dowodem i przez inną osobę: odmowa. Dopiero pełne żądanie usuwa.
  assert.ok((await q('usunKonto','igor',{potwierdzenie:'usuń',klucz:'u1'})).s>=400)
  assert.ok((await s.wejscie({typ:'usunKonto',zeton:x.z.lena,konto:'igor',dostawca:'test',dowod:s.dowod('sub-lena'),potwierdzenie:'USUŃ KONTO',klucz:'u2'})).s>=400)
  assert.match(JSON.stringify(await s.ok('skrzynka',{},await x.wejdz('igor'))),/IGOR-WIADOMOSC/,'nieudane próby niczego nie usunęły')
  assert.equal((await q('usunKonto','igor',{potwierdzenie:'USUŃ KONTO',klucz:'u3'})).s,200)
  const poUsunieciu=wszystko(s.katalog)
  for(const co of ['IGOR-WIADOMOSC','IGOR-WPIS','IGOR-TAJNY','PIOTR-ODPOWIEDZ-DO-IGORA'])assert.ok(!poUsunieciu.includes(co),'bazy nadal zawierają: '+co)
  assert.ok(!poUsunieciu.includes(JPEG.subarray(0,64).toString('latin1')),'zdjęcie Igora zostało w bazie')
  for(const co of ['LENA-WIADOMOSC-ZOSTAJE','WARSZTAT-PIOTRA-TAJNY'])assert.ok(poUsunieciu.includes(co),'zniknęło cudze: '+co)
  // Studio nie ma już klienta, rezerwacja zwolniła miejsce, Lena nadal jest zapisana.
  const studio=await s.ok('studio',{},await x.wejdz('wiola'))
  assert.ok(!JSON.stringify(studio).includes('igor')&&JSON.stringify(studio).includes('lena'))
  // Po usunięciu nikt nie dostaje nazwy ani treści. Numer konta zostaje w historii członkostwa i zaproszeń organizacji (niżej).
  for(const id of ['piotr','lena','wiola','rita'])assert.deepEqual((await przeglad(s,await x.wejdz(id),id+' po usunięciu Igora',{wzor:id==='wiola'?/IGOR-|PIOTR-ODPOWIEDZ-DO-IGORA/:/IGOR-|PIOTR-ODPOWIEDZ-DO-IGORA|"igor"/,cel:'igor',dzis:dzien(),dodatkowe:dodatkowe(x),
    pomin:['rezerwuj','zwolnij','obecnosc','rozpocznij','zakoncz','przyznajWejscia','usunZajecia','odwolajTermin','noweZajecia','cyklGrafiku','rozlicz','branding','paruj','uniewaznij','przywrocDemo','wypiszMnie','nieCzekaj','usunSzkic','usun']})).przecieki,[],id)
  // Ustalenie do konsultacji prawnej: właścicielka nadal widzi w Genesis, że konto o tym numerze było członkiem i kiedy odeszło.
  // Sam numer, rola i czas. Bez nazwy, bez adresu, bez treści.
  const wiola=await x.wejdz('wiola'),historia=await s.ok('genesis',{typ:'historiaKonta',konto:'igor'},wiola)
  assert.deepEqual(historia.map(h=>[h.typ,h.rola,Object.keys(h).sort().join()]),[['czlonkostwo.nadane','zawodnik','autor,czas,nr,powod,rola,typ'],['czlonkostwo.odebrane','zawodnik','autor,czas,nr,powod,rola,typ']])
  assert.ok((await s.wejscie({typ:'zaloguj',dostawca:'test',dowod:s.dowod('sub-igor')})).s>=400&&(await s.wejscie({typ:'ja',zeton:x.z.igor})).s===401,'konto nie wraca')
  // Kopie zapasowe: zachowana kopia zostaje oczyszczona, a daleka kopia sprzed usunięcia odtwarza się bez Igora.
  zapiszRejestr(cel,x.g.usuniecia(SYSTEM))
  const rejestr=czytajRejestr(cel)
  await s.stop()
  assert.deepEqual(oczyscKopie({cel,konta:['igor'],rejestr}),{oczyszczone:1,bez:0,bledy:[]})
  const nowy=join(cel,'nowy')
  assert.equal(odtworz({kopia:daleka,cel:nowy,rejestr,dowod:glowa(rejestr)}).ponowioneUsuniecia,1)
  for(const [nazwa,katalog] of [['zachowana kopia',spisKopii(cel)[0].katalog],['odtworzone bazy',nowy]]){
    const b=wszystko(katalog)
    for(const co of ['IGOR-WIADOMOSC','IGOR-WPIS','IGOR-TAJNY','PIOTR-ODPOWIEDZ-DO-IGORA'])assert.ok(!b.includes(co),nazwa+' zawiera: '+co)
    assert.ok(!b.includes(JPEG.subarray(0,64).toString('latin1')),nazwa+' zawiera zdjęcie Igora')
    assert.ok(b.includes('LENA-WIADOMOSC-ZOSTAJE'),nazwa+' zgubiła dane Leny')
  }
  assert.ok(wszystko(plikiW(nowy).genesis.replace(/\/[^/]+$/,'')).length>0)
})

test('pełny odbiór 5 · rejestr izolacji mówi prawdę o poleceniach studia, wiadomości i Heritage',async t=>{
  const rejestr=JSON.parse(readFileSync(new URL('convergence/izolacja-rejestr.json',import.meta.url),'utf8'))
  const x=await daneIgora(await swiat(t)),{s}=x,widziane=new Set()
  const WSZYSTKO=/IGOR-TAJNY|IGOR-WIADOMOSC|IGOR-WPIS|PIOTR-ODPOWIEDZ|WARSZTAT-PIOTRA/
  // Sesje, które mają prawo do tych danych: Igor, jego trener, obsługa i właścicielka jego studia. Polecenia zmieniające grafik pominięte.
  const zmieniaja=['rezerwuj','zwolnij','obecnosc','rozpocznij','zakoncz','przyznajWejscia','usunZajecia','odwolajTermin','noweZajecia','cyklGrafiku','rozlicz','branding','paruj','uniewaznij','przywrocDemo','wypiszMnie','nieCzekaj','usunSzkic','usun','usunFoto','usunWpis']
  for(const id of ['piotr','rita','wiola','igor']){
    const w=await przeglad(s,await x.wejdz(id),id,{wzor:WSZYSTKO,cel:'igor',dzis:dzien(),dodatkowe:dodatkowe(x),pomin:zmieniaja})
    for(const p of w.przecieki){const m=/ · (heritage|genesis) \{"typ":"([a-zA-Z]+)"| · ([a-zA-Z]+) \{/.exec(p);if(m)widziane.add(m[1]?m[1]+':'+m[2]:'one:'+m[3])}
  }
  if(process.env.PS_REJESTR)console.log('REJESTR-PELNY '+JSON.stringify([...widziane].sort()))
  const opisane=Object.entries(rejestr.zeZnacznikiem).filter(([,gdzie])=>gdzie.includes('pelny')).map(([n])=>n).sort()
  assert.deepEqual(opisane.filter(n=>!widziane.has(n)),[],'rejestr obiecuje znacznik, którego uprawniona sesja nie dostaje')
  assert.deepEqual([...widziane].filter(n=>!opisane.includes(n)).sort(),[],'polecenie oddaje znacznik, a rejestr o tym nie wie: dopisz je do zeZnacznikiem')
})
