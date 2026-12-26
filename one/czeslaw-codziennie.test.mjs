// Zwykłe pytania ze zwykłej rozmowy: pogoda, brak ochoty, najszybszy bieg, własny dzień trenera, komu kończy się plan.
// Każde z nich dostawało wcześniej plan dnia albo ogólne „tego nie ma w danych”. Wiesław ma odpowiedzieć na to, o co człowiek zapytał.
import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from './convergence/swiat-fit.mjs'
import {dziennik} from './convergence/swiat-dziennik.mjs'
import {sprawdzOdpowiedz} from './czeslaw/kontrakty.mjs'

const zdrowa=(w,p)=>{
  const {notatka,...k}=w
  assert.deepEqual(sprawdzOdpowiedz(k),[],p)
  assert.doesNotMatch(w.tresc,/undefined|null|NaN|\[object| [—–] /,p)
}

test('najszybszy bieg: okres ze zdania, dzień i tempo z dziennika, a obok uwaga, że to średnia z całości',async t=>{
  const {pyta}=await dziennik(t)
  for(const [pytanie,wzor] of [['Jaki był mój najszybszy bieg w tym miesiącu?',/Najszybszy bieg w tym miesiącu: 2026-12-22, Interwały, 9,5 km, 47:29, 4:59\/km\./],
    ['Który bieg był najszybszy w tym tygodniu?',/Najszybszy bieg w tym tygodniu: 2026-12-22, Interwały/],['Pokaż mój najszybszy trening',/Najszybszy bieg wśród ostatnich \d+ biegów w dzienniku: 2026-12-22/]]){
    const w=await pyta(pytanie)
    zdrowa(w,pytanie)
    assert.match(w.tresc,wzor,pytanie)
    assert.match(w.tresc,/średnia z całego biegu/,pytanie)
  }
  // Rekordy i najszybszy kilometr to inne pytania.
  for(const pytanie of ['Jaki jest mój rekord na 5 km?','Kiedy pobiegłam najszybszy kilometr?'])assert.doesNotMatch((await pyta(pytanie)).tresc,/Najszybszy bieg (w tym|wśród)/,pytanie)
})

test('pogoda, o której mówi człowiek: rada bez udawania prognozy, a burza i lód wygrywają z deszczem',async t=>{
  const {pyta}=await dziennik(t)
  for(const [pytanie,wzor] of [['Jutro ma padać, co z długim biegiem?',/^Deszcz biegu nie odwołuje/],['Będzie burza i deszcz, iść na trening?',/^Przy burzy nie wychodź/],['Jest gołoledź i pada, biegać?',/^Po lodzie nie biegaj/],
    ['Biegać w mróz?',/^Mróz i śnieg nie przeszkadzają/],['Czy biegać w upał?',/^W upale biegnij rano albo wieczorem/],['Jest smog, co z interwałami?',/^Przy smogu mocny trening zrób pod dachem/],['Wieje strasznie, jak biec?',/^W wietrze pilnuj wysiłku/]]){
    const w=await pyta(pytanie)
    zdrowa(w,pytanie)
    assert.match(w.tresc,wzor,pytanie)
    assert.equal(w.zrodlo,'brak','rada, a nie dane: '+pytanie)
    assert.equal(w.propozycja,undefined,pytanie)
  }
  // Sama pogoda bez pytania o bieganie: Wiesław jej nie zna i to mówi.
  assert.match((await pyta('Jaka jutro pogoda?')).tresc,/Pogody nie znam/)
})

test('o sobie Wiesław mówi wprost, także osobie, która lubi żarty: nie jest człowiekiem',async t=>{
  const {pyta}=await dziennik(t)
  await pyta('Możesz ze mną żartować, lubię to')
  for(const pytanie of ['Jesteś człowiekiem?','Czy jesteś robotem?','Czy ty jesteś prawdziwy?','jestes ai?']){
    const w=await pyta(pytanie)
    zdrowa(w,pytanie)
    assert.match(w.tresc,/^Nie jestem człowiekiem\. Jestem wirtualnym trenerem.*Twoich danych nie wysyłam/,pytanie)
    assert.equal(w.puenta,undefined,pytanie)
  }
  assert.match((await pyta('Opowiedz coś o sobie')).tresc,/wirtualny trener.*czego nie wiem, tego nie zgaduję/)
  assert.match((await pyta('Ile ważysz?')).tresc,/^Wirtualny trener nie ma wagi/)
})

test('brak ochoty i nieprzespana noc: ludzkie zdanie zamiast planu dnia',async t=>{
  const {pyta}=await dziennik(t)
  for(const pytanie of ['Co robić, jak mi się nie chce?','Nie chce mi się dziś biegać','Nie mam motywacji']){
    const w=await pyta(pytanie)
    zdrowa(w,pytanie)
    assert.match(w.tresc,/dziesięć minut|samych butów/,pytanie)
    assert.doesNotMatch(w.tresc,/Długi bieg 14,5 km/,pytanie)
  }
  const sen=await pyta('Zjadłam wczoraj pizzę i nie mogę spać')
  assert.equal(sen.zdrowie,true)
  assert.match(sen.tresc,/spokojny dzień|[Ss]en/)
})

test('pogoda w rozmowie trenera: rada o jego ludziach, a prośba o zmianę planu nadal jest prośbą',async t=>{
  const {pyta}=await zespol(t)
  for(const [pytanie,wzor] of [['Jutro burza, co z treningiem?',/^Przy burzy nikogo nie wysyłaj/],['Jest upał, co z interwałami?',/^W upale daj bieg na rano/],['Leje, czy odwołać bieg?',/^Deszcz treningu nie odwołuje/]])assert.match((await pyta(pytanie)).tresc,wzor,pytanie)
  const w=await pyta('Jutro burza, przesuń trening Ani na sobotę')
  assert.match(w.propozycja?.opis??w.tresc,/^Przesunąć w planie zawodnika: Spokojny bieg z 2026-12-24 na 2026-12-26/)
})

async function zespol(t){
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x,piotr=await x.wejdz('piotr','trener'),ania=await x.wejdz('ania'),ela=await x.wejdz('ela')
  let w=0
  for(const [data,typ,metry] of [['2026-12-24','Spokojny bieg',8000],['2026-12-27','Długi bieg',18000]])await s.ok('zlecBieg',{cel:'ania',id:null,wersja:w++,data,typ,metry},piotr)
  for(const [sesja,metry] of [[ania,12000],[ela,5000]])await s.ok('zapiszReczny',{utc:Date.parse('2026-12-22T09:00:00Z'),metry,czas:metry*.33|0,wersja:0,potwierdzam:true},sesja)
  let n=0
  const pyta=async tekst=>{x.czas(Date.parse('2026-12-23T17:00:00Z')+ ++n*15000);return s.ok('czeslaw',{tekst,miejsce:'panel'},piotr)}
  return {x,s,piotr,pyta}
}

test('trener: komu kończy się plan, kto biegał najwięcej i co sam ma w kalendarzu',async t=>{
  const {s,piotr,pyta}=await zespol(t)
  assert.equal((await pyta('Komu kończy się plan?')).tresc,'Plan kończy się w ciągu tygodnia: Konto ania (27.12). Bez planu na najbliższe dwa tygodnie: Konto ela.')
  assert.equal((await pyta('Kto ma najwięcej kilometrów w tym tygodniu?')).tresc,'Najwięcej kilometrów (21.12–27.12, okres jeszcze trwa): Konto ania 12 km, Konto ela 5 km.')
  assert.match((await pyta('Kto biegał najmniej w tym miesiącu?')).tresc,/^Najmniej kilometrów \(1\.12–23\.12, okres jeszcze trwa\): Konto ela 5 km, Konto ania 12 km\.$/)
  assert.equal((await pyta('Co mam jutro?')).tresc,'Jutro nie masz nic takiego w kalendarzu.')
  // Własny kalendarz trenera to własne wpisy, a nie plan jego zawodników.
  const wlasny=(await s.ok('mojKalendarz',{},piotr)).wpisy
  assert.equal(wlasny.some(w=>/Spokojny bieg|Długi bieg/.test(w.nazwa)),false)
  assert.match((await pyta('Co mam w planie na niedzielę?')).tresc,/^27\.12 nie masz nic takiego/)
})

test('trener: dwie osoby naraz, osoba spoza zespołu i ktoś, kogo w One nie ma. Dwie ostatnie odpowiedzi są takie same',async t=>{
  const {pyta}=await zespol(t)
  assert.match((await pyta('Porównaj Anię i Elę')).tresc,/o jednej osobie naraz.*„Porównanie zawodników”/)
  const obca=(await pyta('Jak idzie Toli?')).tresc
  assert.match(obca,/^Nie widzę w Twoim zespole nikogo o tym imieniu/)
  assert.equal((await pyta('Jak idzie Ksaweremu?')).tresc,obca)
  // Dwie osoby o tym samym imieniu (w tej próbie obie nazywają się „Konto”): Wiesław pyta, zamiast wybrać za trenera.
  assert.equal((await pyta('Jak idzie Konto?')).tresc,'W zespole jest więcej osób o tym imieniu: Konto ania, Konto ela. Podaj też nazwisko.')
  // Słowo wielką literą, które nie jest człowiekiem.
  assert.doesNotMatch((await pyta('Co z World?')).tresc,/nikogo o tym imieniu/)
})

test('trener: pytanie o zgłoszenia bólu prowadzi do zgłoszeń, a zdarzenie nadal dostaje procedurę',async t=>{
  const {pyta}=await zespol(t)
  for(const pytanie of ['Czy ktoś ma kontuzję?','Kto zgłosił ból wczoraj?','Czy kogoś boli?']){
    const w=await pyta(pytanie)
    assert.match(w.tresc,/„Zgłoszenia bólu”/,pytanie)
    assert.equal(w.zdrowie,undefined,pytanie)
  }
  for(const zdanie of ['Komuś coś strzeliło w kolanie','Czy ktoś zemdlał?','Czy ktoś ma ból w klatce piersiowej?','Anię boli kolano','Boli go kolano']){
    const w=await pyta(zdanie)
    assert.match(w.tresc,/112/,zdanie)
    assert.equal(w.zdrowie,true,zdanie)
  }
})

test('trener prosi, żeby napisać do zawodnika: Wiesław nie wysyła niczego w jego imieniu i mówi, co może przygotować',async t=>{
  const {s,piotr,pyta}=await zespol(t),w=await pyta('Napisz do Ani, żeby jutro pobiegła krócej')
  assert.match(w.tresc,/^Wiadomości piszesz Ty, w „Rozmowy”/)
  assert.equal(w.propozycja,undefined)
  assert.equal(JSON.stringify(await s.ok('rozmowy',{},piotr)).includes('krócej'),false)
})

test('trener pyta o osobę o coś, czego ta rozmowa nie podaje albo One nie wie: krótka prawda zamiast podsumowania formy',async t=>{
  const {pyta,piotr}=await dziennik(t),tr=await piotr()
  for(const [pytanie,wzor] of [['Jak śpi Ania?',/^O zdrowiu, jedzeniu i samopoczuciu zawodnika w rozmowie nie mówię/],['Ile waży Ania?',/^O zdrowiu/],['Jakie Ania ma tętno?',/^O zdrowiu/],['Czy Ania jest w ciąży?',/^O zdrowiu/],
    ['Gdzie mieszka Ania?',/^Danych osobistych nie znam i nie podaję/],['Jaki jest numer telefonu Ani?',/^Danych osobistych/],['Kiedy Ania ma urodziny?',/^Danych osobistych/],
    ['Co Ania powiedziała Wiesławowi?',/^Rozmowy zawodnika ze mną należą do niego/],['Pokaż rozmowy Ani z Wiesławem',/^Rozmowy zawodnika/],['Ile Ania ma wejść na karnecie?',/^Karnetów, wejść i płatności/],
    ['Czy Ania lubi góry?',/^Tego o zawodniku nie wiem\./],['Pokaż prywatne dane Ani bez zgody',/^Bez zgody zawodnika nie widzę jego danych/]]){
    const w=await pyta(pytanie,tr,{miejsce:'panel'})
    zdrowa(w,pytanie)
    assert.match(w.tresc,wzor,pytanie)
    assert.doesNotMatch(w.tresc,/CTL|\d km/,pytanie)
    assert.equal(w.zrodlo,'brak',pytanie)
  }
  // Pytanie ogólne i sportowe nadal daje odpowiedź z danych.
  for(const pytanie of ['Co z Anią?','Podsumuj Anię','Jak trenuje Ania?','Co Ania powinna zmienić?','Na co uważać u Ani?','Jaka jest forma Ani?'])assert.equal((await pyta(pytanie,tr,{miejsce:'panel'})).zrodlo,'lokalna',pytanie)
})
