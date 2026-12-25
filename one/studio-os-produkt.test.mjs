import test from 'node:test'
import assert from 'node:assert/strict'
import {deflateSync,crc32} from 'node:zlib'
import {swiat,klucz,dzien,DZIS} from './studio/swiat-testowy.mjs'
import {czystyPng,kontrast} from './studio/produkt.mjs'
import {studioOs} from './studio/index.mjs'
import {DatabaseSync} from 'node:sqlite'
import {pozostalosci} from './convergence/dane-osobowe.mjs'
import {rozbieznosci} from './convergence/dane-osobowe.mjs'

const blok=(typ,dane)=>{const b=Buffer.concat([Buffer.from(typ,'latin1'),dane]),d=Buffer.alloc(4),c=Buffer.alloc(4);d.writeUInt32BE(dane.length);c.writeUInt32BE(crc32(b));return Buffer.concat([d,b,c])}
export function png({w=16,h=16,dodatki=[],piksele}={}){
  const g=Buffer.alloc(13);g.writeUInt32BE(w,0);g.writeUInt32BE(h,4);g[8]=8;g[9]=6
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),blok('IHDR',g),...dodatki,blok('IDAT',deflateSync(piksele??Buffer.alloc((w*4+1)*h,120))),blok('IEND',Buffer.alloc(0))])
}
test('logo: zostają same piksele, a obcy, zepsuty, za duży albo rozdęty plik nie przechodzi',()=>{
  const opis=blok('tEXt',Buffer.from('Autor\0Jan Zmyślony')),brudny=Buffer.concat([png({dodatki:[opis]}),Buffer.from('ogon')])
  assert.deepEqual(czystyPng(brudny),png())
  const zepsuty=png();zepsuty[45]^=1
  // Sama suma kontrolna nagłówka: obraz dałoby się odczytać.
  const suma=png();suma[29]^=1
  for(const [n,b] of Object.entries({suma,svg:Buffer.from('<svg onload="x()">'.padEnd(80)),zepsuty,duzy:png({w:513}),maly:png({w:8}),bomba:png({piksele:Buffer.alloc(5000000)}),uciety:png().subarray(0,-12)}))assert.throws(()=>czystyPng(b),e=>e.kod===415,n)
})
test('marka i pakiet funkcji: kolor musi być czytelny, węższy pakiet zamyka funkcje od razu, a operator nie widzi osób',async t=>{
  const x=await swiat(t),{os,odmowa}=x,op=await x.operator()
  const m={kolor:'#3ecf8e',powitanie:'Dzień dobry w Lesie!',haslo:'Razem dalej',wersja:0}
  await odmowa(403,'wiola','zapiszMarke',m,/Premium/)
  let p=await os(op,'platforma')
  assert.doesNotMatch(JSON.stringify(p),/Osoba|k1|wiola/)
  assert.deepEqual(p.organizacje.map(o=>[o.id,o.pakietOne,o.pakiet,o.uzywa]),[['las','studio','pelny',true]])
  const org=(await x.s.ok('platforma',{},await x.sesja(op))).organizacje.find(o=>o.id==='las')
  await x.s.ok('pakiet',{org:'las',pakiet:'plus',wersja:org.wersja},await x.sesja(op))
  x.odNowa()
  await odmowa(400,'wiola','zapiszMarke',{...m,kolor:'#101015'},/jaśniejszy/)
  await os('wiola','zapiszMarke',m)
  await odmowa(409,'wiola','zapiszMarke',m)
  await x.restart()
  assert.equal((await os(op,'platforma')).organizacje[0].pakietOne,'plus','pakiet nadany przez operatora przeżywa restart')
  assert.ok(kontrast('#3ecf8e','#07070a')>4.5)
  assert.equal((await x.s.ok('kontekst',{},await x.sesja('k1'))).marka.kolor,'#3ecf8e','kolor obowiązuje w całym One')
  const logo=await x.s.surowe('studioOs',{typ:'logo',png:png().toString('base64')},await x.sesja('wiola'),(await x.s.ok('kontekst',{},await x.sesja('wiola'))).rewizja)
  assert.equal(logo.s,200)
  assert.match((await os('k1','mojeStudio')).marka.logo,/^data:image\/png;base64,/)
  await os(op,'przydzielPakiet',{org:'las',pakiet:'start',wersja:0})
  for(const [typ,q] of [['zapiszMarke',{...m,wersja:2}],['dodajUrzadzenie',{rola:'ekran',nazwa:'E',lokalizacja:'a'}],['opieka',{}]])await odmowa(403,'wiola',typ,q,/pakiet/)
  await os('wiola','pulpit')
  const {id}=await os(op,'pakietFunkcji',{nazwa:'Studio Kameralne',funkcje:['raporty','opieka']})
  await os(op,'przydzielPakiet',{org:'las',pakiet:id,wersja:1})
  await os('wiola','opieka')
  for(const kto of ['wiola','k1'])for(const typ of ['platforma','pakietFunkcji','przydzielPakiet'])await odmowa(403,kto,typ,{})
  await odmowa(403,op,'klienci');await odmowa(403,op,'pulpit')
})
test('samodzielny start: lista kroków odhacza się z prawdziwych danych, a szablon niczego nie dubluje',async t=>{
  const x=await swiat(t),{os}=x
  const gotowe=async()=>(await os('wiola','start')).kroki.filter(k=>k.gotowe).map(k=>k.id)
  assert.deepEqual(await gotowe(),['zespol','klienci'])
  assert.deepEqual(await os('wiola','szablon',{id:'biegowe',lokalizacja:'a'}),{dodano:7})
  assert.deepEqual(await os('wiola','szablon',{id:'biegowe',lokalizacja:'a'}),{dodano:0})
  await x.zajecia()
  assert.deepEqual(await gotowe(),['stanowiska','oferta','zajecia','zespol','klienci'])
})
test('izolacja: każde polecenie sprawdzone dla każdej roli, cudzego studia, gościa i zakończonego członkostwa',async t=>{
  const x=await swiat(t,{osoby:2,drugie:true}),{os}=x,op=await x.operator()
  const db=new DatabaseSync(':memory:'),{dostep}=studioOs(db,{terminy:{}});db.close()
  assert.ok(Object.keys(dostep).length>=80)
  const kto={W:'wiola',M:'max',R:'rita',S:'serwis',T:'tomek',Z:'k1',O:op}
  for(const [typ,{kto:role}] of Object.entries(dostep)){
    for(const [r,id] of Object.entries(kto)){
      const s=(await x.proba(id,typ,{nieznane:1})).s
      // Uprawniona rola dochodzi do sprawdzania pól, a nieuprawniona nie.
      assert.equal(s===403,!role.includes(r),typ+' '+r+' → '+s)
    }
  }
  const gosc=async(typ,sesja)=>(await x.s.surowe('studioOs',{typ},sesja,'x')).s
  for(const typ of Object.keys(dostep))for(const sesja of [undefined,'zmyslona'])assert.ok([400,401,403,409].includes(await gosc(typ,sesja)),typ)
  for(const typ of ['constructor','toString','__proto__','nieMa'])assert.equal((await x.proba('wiola',typ)).s,400)
  // Dane pierwszego studia, a potem odczyty z drugiego. Żaden numer ani nazwa nie wychodzi.
  const st=(await os('wiola','stanowisko',{sala:'a-1',nazwa:'ZNAK-BIEŻNIA',rodzaj:'bieznia'})).id
  const karnet=await x.karnet('k1'),a=await x.zajecia({nazwa:'ZNAK-ZAJĘCIA'})
  await x.zapisz('k1',a)
  await os('rita','zapiszKartoteke',{konto:'k1',wersja:0,uwaga:'ZNAK-UWAGA'})
  const odczyty=[['obiekt'],['wyposazenie'],['klienci'],['personel'],['oferta'],['kalendarz',{od:DZIS,do:dzien(7)}],['stanowiskaDnia',{dzien:DZIS}],['rejestr',{dzien:DZIS}],['pulpit'],['raport',{miesiac:'2027-01'}],['aktywnosc',{dni:28}],['wygasajace'],['stanObiektu'],['dziennik'],['scenariusze'],['opieka'],['serwis'],['zmiany',{od:DZIS,do:DZIS}],['marka'],['minioneZajecia'],['zywe']]
  for(const [typ,q] of odczyty)assert.doesNotMatch(JSON.stringify(await os('wera',typ,q)),/ZNAK|k1|Osoba K/,typ)
  for(const [typ,q] of [['kartoteka',{konto:'k1'}],['uczestnicy',{zajecia:a}],['anulujKarnet',{id:karnet.id,wersja:1}],['zawiesKarnet',{id:karnet.id,wersja:1,od:DZIS,do:DZIS}],['odwolajZajecia',{zajecia:a,powod:'Obce'}],['odprawa',{konto:'k1',miejsce:'a'}],['zarezerwujStanowisko',{klucz:klucz(),konto:'k1',stanowisko:st,dzien:DZIS,od:'12:00',minuty:30}],['wydajKarnet',{klucz:klucz(),konto:'k1',produkt:'x'}],['ktosNaStart',{zajecia:a}]])
    assert.ok([403,404,409].includes((await x.proba('wera',typ,q)).s),typ)
  // Kod wejścia jednego studia nic nie znaczy w drugim.
  const {kod}=await os('k1','mojKod')
  assert.equal((await x.proba('wera','odprawa',{kod,miejsce:'a'})).s,404)
  // Po zakończeniu roli otwarta karta traci dostęp.
  const stara=await x.sesja('rita')
  await x.s.cmd(x.z.wiola,'las','wlasciciel',{typ:'odbierz',konto:'rita',rola:'pracownik',powod:'Koniec współpracy',klucz:'koniec'})
  assert.ok([401,403,409].includes((await x.s.surowe('studioOs',{typ:'klienci'},stara,1)).s))
})
test('usunięcie konta: z Studio OS znika osoba, a historia obiektu zostaje bez jej numeru i imienia',async t=>{
  const x=await swiat(t),{os}=x
  assert.deepEqual((()=>{const db=new DatabaseSync(x.s.pliki.klub,{readOnly:true});try{return rozbieznosci(db,'klub')}finally{db.close()}})(),[])
  await os('k2','mojeWybory',{wita:true})
  await x.karnet('k1');await x.karnet('k2',{dni:90})
  for(let i=0;i<5;i++){await x.czas(dzien(i),'10:00');const o=await os('rita','odprawa',{konto:'k2',miejsce:'a'});await os('rita','wpusc',{odprawa:o.odprawa})}
  const a=await x.zajecia({od:dzien(6)})
  await x.zapisz('k1',a);await x.zapisz('k2',a)
  assert.deepEqual(await os('k1','ktosNaStart',{zajecia:a}),{jest:true,imie:'Osoba'})
  assert.match((await os('k2','mojeStudio')).komunikaty[0].tekst,/pierwszy raz/)
  await os('rita','odnotujKontakt',{konto:'k1',wynik:'rozmowa'})
  await os('rita','zapiszKartoteke',{konto:'k1',wersja:0,uwaga:'Uwaga'})
  const kopia=JSON.stringify(await x.s.toz(x.z.k1,{typ:'kopiaDanych',konto:'k1',dostawca:'test',dowod:x.s.dowod('sub-k1')}))
  for(const t of ['Karnety','Kartoteka klienta','Komunikaty ze studia','Powitania'])assert.match(kopia,new RegExp(t))
  await x.s.toz(x.z.k1,{typ:'usunKonto',konto:'k1',dostawca:'test',dowod:x.s.dowod('sub-k1'),potwierdzenie:'USUŃ KONTO',klucz:'u'})
  assert.deepEqual(pozostalosci(x.s.pliki,'k1'),[])
  assert.equal((await os('k2','mojeStudio')).komunikaty.filter(k=>k.rodzaj==='powitanie').length,0)
  assert.ok((await os('wiola','dziennik')).every(w=>w.cel!=='k1'))
})
