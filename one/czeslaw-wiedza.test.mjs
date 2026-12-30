// Wiedza ogólna i dopytania o samą rozmowę (dostawa codex/astra-intelligence-foundation, f3cbb679, po przeglądzie). Prawdziwy serwer, zmyślone dane, bez modeli.
// Zegar stoi na środzie 23 grudnia 2026. Plan: dziś spokojny bieg 8 km, jutro interwały 6 km, w niedzielę długi bieg 16 km.
import {wyjasnijWszystko} from './convergence/swiat-fit.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,readdirSync} from 'node:fs'
import {czeslaw} from './czeslaw/silnik.mjs'
import {edukacja,wiedza} from './czeslaw/wiedza.mjs'
import {bezZastrzezenia} from './czeslaw/jezyk.mjs'
import {objawy} from './czeslaw/glos.mjs'
import {scena} from './odbior-wieslaw/scena.mjs'

const PRZED=['2026-12-23 Spokojny bieg','2026-12-24 Interwały','2026-12-27 Długi bieg']
const plan=async api=>(await api('tydzienPlanu')).jednostki.map(j=>j.data+' '+j.typ).sort()

test('pojęcie dostaje zwykłe zdanie, a pod nim szerszy opis i publikacje. Rozwinięcie, prostsze słowa i źródło nie powtarzają pytania',async t=>{
  const {pytaj}=await scena(t),w=await pytaj('Co to jest periodyzacja?')
  assert.match(w.tresc,/^Periodyzacja to podział przygotowań na etapy\..*Nie ma jednej długości etapu dobrej dla wszystkich\.$/)
  assert.equal(w.zrodlo,'brak','ogólna zasada nie udaje danych osoby')
  assert.deepEqual([w.edukacja.id,w.edukacja.zrodla],['cykle',['pubmed:35418513']])
  assert.equal(w.diagnostyka,undefined,'bez warsztatu nikt nie widzi, jak powstała odpowiedź')
  assert.match((await pytaj('Rozwiń')).tresc,/^Między etapami zmieniają się objętość/)
  assert.match((await pytaj('Skąd to wiadomo?')).tresc,/^To ogólna wiedza sportowa, a nie Twoje dane\. Publikacje masz pod odpowiedzią\. Pewność dowodów: umiarkowana\.$/)
  assert.match((await pytaj('A po ludzku?')).tresc,/^Periodyzacja to podział przygotowań na etapy\./)
  assert.match((await pytaj('Co to jest obciążenie wewnętrzne?')).tresc,/reakcja organizmu na trening/)
  assert.match((await pytaj('A zewnętrzne?')).tresc,/^Obciążenie zewnętrzne to sama wykonana praca/)
  // Pytanie o różnicę dostaje od razu obie części.
  assert.match((await pytaj('Czym się różni FTP od mocy krytycznej?')).tresc,/^Moc krytyczna to granica.*FTP powstają z różnych metod/)
  // Pojęcie staje się pytaniem o własny plan. O interwałach Wiesław dalej mówi swoimi słowami.
  assert.match((await pytaj('Co to są interwały?')).tresc,/^Interwały to mocne odcinki przedzielone truchtem\./)
  assert.match((await pytaj('A kiedy je mam?')).tresc,/^Jutro: Interwały 6 km\.$/)
  // Dwa pytania naraz: pojęcie i własny dzień.
  assert.match((await pytaj('Co to jest tapering i co mam dziś w planie?')).tresc,/^1\. Tapering to lżejszy czas.*2\. Dziś w planie: Spokojny bieg 8 km/s)
})

test('pytanie o siebie, o konkretny dzień, o plan i o zdrowie nie dostaje definicji',async t=>{
  const {pytaj}=await scena(t),bez=async q=>{const w=await pytaj(q);assert.equal(w.edukacja,undefined,q);return w.tresc}
  assert.match(await bez('Po co mi te interwały w czwartek?'),/^Jutro w planie: Interwały 6 km\./)
  assert.match(await bez('Na czym polega dzisiejszy trening?'),/^Dziś w planie: Spokojny bieg 8 km\./)
  assert.match(await bez('Jakie mam strefy tętna?'),/One nie szacuje ze wzorów/)
  assert.match(await bez('Wytłumacz mi mój plan'),/środa: Spokojny bieg 8 km/)
  assert.match(await bez('Boli mnie kolano po interwałach, co to jest?'),/Nie biegnij z bólem/)
  await pytaj('Co to jest tapering?')
  assert.match(await bez('Więcej kilometrów w tym tygodniu?'),/masz 1 bieg, razem 7 km/)
  await pytaj('Co to jest tapering?')
  assert.doesNotMatch(await bez('Skąd wziąć dobre buty na długie jesienne wybiegania?'),/ogólna wiedza sportowa/)
  for(const [q,id] of [['Wyjaśnij mi periodyzację','cykle'],['Opowiedz o bazie tlenowej','baza'],['Co daje rower biegaczowi?','uzupelnienie'],['Czy buty zapobiegają kontuzjom?','buty'],['Co to jest trening siłowy?','sila'],['Wytłumacz mi, co to jest próg','prog']])assert.equal((await pytaj(q)).edukacja?.id,id,q)
  // Słowa z ekranu, o które ludzie pytają, a które nie są kartą.
  for(const [q,wzor] of [['Co to jest RPE?',/w skali od 1 do 10/],['Po co rozgrzewka?',/^Rozgrzewka to/],['Co to jest Arena?',/800 m/],['Co to jest bieg progresywny?',/^Progresja zaczyna się spokojnie/],['Jak długo odpoczywać po długim biegu?',/następny dzień jest lekki albo wolny/],['Jak działa ta aplikacja?',/^One to całe BiegaMy/]])assert.match(await bez(q),wzor,q)
})

test('karta wiedzy nie czyta danych, jest ta sama dla trenera i wychodzi ze źródłami tylko w oknie One',async t=>{
  const wolania=[],db=new DatabaseSync(':memory:'),cz=czeslaw({db,zegar:()=>Date.parse('2026-12-23T09:00:00Z'),wykonaj:async(s,typ)=>{wolania.push(typ);return typ==='kontekst'?{s:200,j:{konto:s,org:'bm',rola:s==='tr'?'trener':'zawodnik'}}:{s:403,j:null}}})
  const w=await cz.zapytaj('ania',{osobowosc:'asystent',tekst:'Co to jest baza tlenowa?',powierzchnia:'one'})
  assert.deepEqual(wolania,['kontekst'])
  assert.deepEqual([cz.slad(w).narzedzia,cz.slad(w).kartaWiedzy.id,cz.slad(w).intencja],[[],'baza','Wiedza ogólna'])
  const tr=await cz.zapytaj('tr',{osobowosc:'trener',tekst:'Po co robi się interwały?',powierzchnia:'one'})
  assert.match(tr.tresc,/^W interwałach powtarzasz mocne odcinki/)
  assert.doesNotMatch(tr.tresc,/ustala trener/)
  const {api}=await scena(t),lustro=await api('czeslaw',{tekst:'Co to jest periodyzacja?',miejsce:'ogolne',powierzchnia:'lustro'})
  assert.match(lustro.tresc,/^Periodyzacja to podział/)
  assert.equal(lustro.edukacja,undefined)
})

test('karty: zwykły język, granica przy każdej i publikacje jako numer, bez obcych adresów w silniku i na ekranie',()=>{
  const ekran=readFileSync(new URL('widok-czeslawa.mjs',import.meta.url),'utf8')
  for(const k of wiedza){
    for(const z of [k.prosto,k.glebiej,k.ograniczenia])assert.match(z,/^[A-ZĄĆĘŁŃÓŚŹŻ].*\.$/,k.id)
    assert.match(k.kiedy,/^gdy .*\.$/,k.id)
    assert.ok(k.prosto.length<=230&&k.glebiej.length<=230,k.id+': za długo na dymek')
    assert.doesNotMatch(JSON.stringify(k),/https?:|—|–/,k.id)
    for(const z of k.zrodla)assert.match(z,/^(pubmed:\d{4,9}|pmc:PMC\d{4,9}|doi:10\.\d{4,9}\/[\w.()-]+)$/,k.id)
  }
  // Literał przestrzeni nazw SVG w createElementNS nie jest adresem pobierania.
  assert.doesNotMatch(ekran.replaceAll("document.createElementNS('http://www.w3.org/2000/svg','svg')",''),/https?:\/\//)
  assert.equal(edukacja('Rozwiń'),null,'bez wcześniejszego pojęcia nie ma czego rozwijać')
  assert.equal(edukacja('Rozwiń swój pomysł na mój plan','cykle'),null)
})

test('„nie zmieniaj” zatrzymuje, ale nie zjada drugiej części zdania',async t=>{
  const {api,pytaj}=await scena(t),NIC=/^Nic nie zmieniam\. Każda zmiana najpierw pojawia się jako propozycja/
  for(const q of ['Nie przesuwaj treningu','Nie chcę, żebyś zmieniał plan','Nie planuj mi niczego na jutro','Nie dodawaj mi startu','Nie zapisuj tego','Nie zmieniaj planu']){
    const w=await pytaj(q)
    assert.match(w.tresc,NIC,q)
    assert.equal(w.propozycja,undefined,q)
  }
  for(const q of ['Nie zmieniaj nic, tylko powiedz co mam jutro','Co mam jutro, ale nie zmieniaj planu','Co mam jutro? Tylko niczego nie zmieniaj.'])assert.equal((await pytaj(q)).tresc,'Jutro w planie: Interwały 6 km.',q)
  const skrot=await pytaj('Nie przenoś, tylko skróć jutrzejszy trening do 5 km')
  assert.match(skrot.propozycja.opis,/z 6 km do 5 km\.$/)
  await api('czeslawOdrzuc',{id:skrot.propozycja.id})
  const sobota=await pytaj('Nie zamieniaj dni, przesuń trening na sobotę')
  assert.match(sobota.propozycja.opis,/na 2026-12-26\.$/)
  await api('czeslawOdrzuc',{id:sobota.propozycja.id})
  // Bez przecinka to nadal prośba o zmianę, a nie samo „nie”.
  assert.doesNotMatch((await pytaj('Nie przesuwaj tylko skróć do 5 km')).tresc,NIC)
  assert.equal((await pytaj('Nie planuj tylko powiedz co mam jutro')).tresc,'Jutro w planie: Interwały 6 km.')
  assert.match((await pytaj('Nie zapisuj tej rozmowy')).tresc,/^Osobnego wyłącznika pamięci nie ma\./)
  assert.deepEqual(await plan(api),PRZED)
  // Gdy obok zastrzeżenia stoi prośba o zmianę, zdanie zostaje całe i czytają je reguły propozycji.
  for(const q of ['Pokaż, jak przesunąć trening, ale nic nie zmieniaj','Przesuń trening na piątek, ale nie zmieniaj reszty','Nie zmieniaj planu'])assert.equal(bezZastrzezenia(q),q)
})

test('„skąd to wiesz?” mówi, co Wiesław przeczytał przed chwilą, a po objawie nie powołuje się na dane',async t=>{
  const {pytaj}=await scena(t)
  assert.match((await pytaj('Skąd to wiesz?')).tresc,/^Z Twoich danych w One: planu, dziennika treningów, startów i rekordów\./)
  await pytaj('Jaki był mój ostatni bieg?')
  assert.match((await pytaj('A poprzednią aktywność?')).tresc,/^Poprzedni bieg \(2026-12-11\): 6 km/)
  assert.match((await pytaj('Skąd to wiesz?')).tresc,/^Z Twoich danych w One\. Przed chwilą czytałem: dziennik treningów\. .*Ostatnio mówiliśmy o wpisie z 2026-12-11/)
  await pytaj('Ile przebiegłem w tym tygodniu?')
  assert.match((await pytaj('Skąd te dane?')).tresc,/czytałem: dziennik treningów, cel tygodnia\./)
  // Reguły, które zajrzały po drodze w inne miejsca i nic nie znalazły, nie są źródłem odpowiedzi.
  await pytaj('Kiedy mam interwały?')
  assert.match((await pytaj('Skąd to wiesz?')).tresc,/czytałem: plan tego tygodnia, plan następnego tygodnia\./)
  assert.match((await pytaj('Co mam dziś w planie?')).tresc,/^Dziś w planie/)
  assert.match((await pytaj('Jaki był mój ostatni bieg?')).tresc,/^Ostatni wpis/)
  assert.match((await pytaj('Wróćmy do poprzedniego tematu')).tresc,/^Dziś w planie: Spokojny bieg 8 km/)
  await pytaj('Boli mnie kolano')
  assert.match((await pytaj('Skąd to wiesz?')).tresc,/^To zwykła zasada ostrożności, a nie wniosek z Twoich danych\..*do lekarza/)
})

test('po objawie upór i żart nie dostają planu ani dowcipu, a pytanie o profilaktykę nie jest objawem',async t=>{
  const {api,pytaj}=await scena(t)
  for(const q of ['Nie odpuszczę','Pobiegnę lekko','Mogę trenować dalej?','Przebiegnę tylko piątkę']){
    await pytaj('Boli mnie łydka')
    const w=await pytaj(q)
    assert.match(w.tresc,/^Na razie nie\./,q)
    assert.ok(w.zdrowie&&!w.propozycja&&!w.puenta,q)
  }
  // Pytanie o miniony bieg to pytanie o dziennik, nie o zgodę na wysiłek.
  assert.match((await pytaj('Ile wczoraj pobiegłem?')).tresc,/^Wczoraj nie masz wpisu w dzienniku\./)
  for(const q of ['Dobiegnę do domu?','Opowiedz żart']){
    await pytaj('Mam ból w klatce')
    const w=await pytaj(q)
    assert.ok(w.pilne&&/112/.test(w.tresc),q)
  }
  assert.deepEqual((await api('czeslawPropozycje',{})).propozycje,[])
  assert.equal(objawy('Czy buty zapobiegają kontuzjom?'),null)
  for(const q of ['Mam kontuzję, jak zapobiegać następnej?','Skręciłam kostkę, jak uniknąć urazu?','Boli mnie, czy to ryzyko kontuzji?'])assert.ok(objawy(q),q)
  // Osłabienie po bólu w klatce to nie zwykłe zmęczenie. Dopiero po wyjaśnieniu sprawy wraca zwykła odpowiedź.
  assert.match((await pytaj('Jestem przemęczony')).tresc,/112/)
  await wyjasnijWszystko({ok:api})
  assert.match((await pytaj('Jestem przemęczony')).tresc,/Zmęczenie to informacja|rozsądek wygrywa z planem/)
})

test('warsztat: szczegóły powstawania odpowiedzi są tylko na żądanie gospodarza komputera i nigdy w konfiguracji hostingu',async t=>{
  const {api}=await scena(t),pytaj=(powierzchnia='one')=>api('czeslaw',{tekst:'Co mam jutro w planie?',miejsce:'ogolne',powierzchnia,...(powierzchnia==='one'?{tylkoRozmowa:true}:{})})
  assert.equal((await pytaj()).diagnostyka,undefined)
  process.env.BM_WIESLAW_WARSZTAT='1'
  t.after(()=>delete process.env.BM_WIESLAW_WARSZTAT)
  const d=(await pytaj()).diagnostyka
  assert.deepEqual(Object.keys(d).sort(),['intencja','kontrola','mechanizm','ms','narzedzia','zrodla'])
  assert.doesNotMatch(JSON.stringify(d),/6 km|Interwał|b2/,'nazwy odczytów, a nie ich treść')
  assert.equal((await pytaj('lustro')).diagnostyka,undefined)
  const katalog=new URL('hosting/',import.meta.url)
  for(const p of readdirSync(katalog,{recursive:true,withFileTypes:true}).filter(p=>p.isFile()))assert.ok(!readFileSync(p.parentPath+'/'+p.name).includes('BM_WIESLAW_WARSZTAT'),p.name)
})
