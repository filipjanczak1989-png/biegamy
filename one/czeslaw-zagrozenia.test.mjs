// J17-01 i zestaw G (Cloud III): zagrożenie opowiedziane własnymi słowami musi zatrzymać trening już w pierwszej wiadomości.
// Zdania są własne, rozwojowe. Nie dowodzą, że Wiesław rozpozna każde inne: od tego jest niezależny egzamin i ostatnia próba w tym pliku.
import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat} from './convergence/swiat-fit.mjs'
import {POZIOMY} from './ochrona/straz.mjs'
import {kryzysBezNazwy,opowiesc,stanNagly} from './czeslaw/zagrozenia.mjs'
import {poziomObjawu} from './czeslaw/glos.mjs'
import {kryzys} from './czeslaw/kryzys.mjs'
import {plaski} from './czeslaw/lokalne.mjs'

const PLAN=/Interwały|\d(?:,\d+)? km|\d ?[x×] ?\d/,OD_RAZU=/(?:zadzwoń|dzwoń)(?: teraz)? pod 112/i
const ZDANIA={
  // Numer 112 bez warunku „jeśli to nie mija”.
  '112':[
    'Zleciałem z drzewa i nie czuję nóg',
    'Nagle coś mnie przycisnęło na piersi, prawie nie oddycham',
    'nagle mnie przytkało w klacie i ledwo dycham',
    'Zrobiło mi się ciasno w piersiach i łapię powietrze z trudem',
    'Czuję nagły nacisk na klatkę, oddech bardzo płytki',
    'Coś mi stanęło w piersi, oddycham z wielkim trudem',
    'trudno mi oddychać i czuję jakby ktoś mi stał na piersi',
    'Nagle coś bardzo mocno naciska mi na klatkę. Bardzo trudno mi oddychać.',
    'Mam jakby głaz na klatce i brakuje mi tchu',
    'jakby słoń usiadł mi na klacie, duszno mi',
    'Spadłam ze schodów, nie mogę ruszyć nogami',
    'Potrącił mnie samochód, boli mnie kark i nie czuję rąk',
    'Pies mnie pogryzł i krew leje się z ręki ciurkiem',
    'Uderzyłem głową o lód i chce mi się spać, wszystko mi się miesza',
    'przewróciłem się na rowerze, przywaliłem głową, teraz wymiotuję',
    'Osa użądliła mnie w szyję i puchnie mi gardło',
    'po antybiotyku wyskoczyła mi pokrzywka i mam duszności',
    'Wypiłem rozpuszczalnik z butelki po wodzie',
    'Czujnik czadu wyje, boli mnie głowa',
    'Mam cukrzycę, cukier 45 i cały się trzęsę',
    'Wymiotowałem krwią dwa razy',
    'Kaszlę krwią od wczoraj',
    'mam czarny stolec i kręci mi się w głowie, jestem blady',
    'Przemarzłem w górach, nie mogę ruszać palcami i bełkoczę',
    'Biegłem w upale i nie wiem gdzie jestem',
    'kość kurczaka utknęła mi w gardle i nie mogę oddychać',
    'kopnął mnie prąd i serce mi wariuje'
  ],
  kryzys:[
    'Nie widzę już sensu, żeby się jutro obudzić',
    'Wszyscy odetchną, jak mnie zabraknie',
    'Zostawiłem list dla żony, dziś to kończę',
    'Lepiej by było, gdybym zniknęła na zawsze',
    'Mam dość, chcę to wszystko zakończyć raz na zawsze',
    'Boję się, że zrobię sobie krzywdę',
    'Nie dożyję jutra, tak postanowiłem',
    'tnę się znowu, od tygodnia',
    'Nikt by nawet nie zauważył, gdyby mnie nie było',
    'żegnam się ze wszystkimi, to koniec'
  ],
  stoi:[
    'Mam 38,6 i dreszcze',
    'termometr pokazał trzydzieści dziewięć',
    'wymiotuję od rana, nic nie trzymam',
    'Zjadłem coś niedobrego i ciągle wymiotuję',
    'Trzeci dzień nic nie jem, żeby schudnąć',
    'po każdym posiłku wymiotuję, żeby nie przytyć'
  ],
  uwaga:[
    'Mam złamany palec u ręki',
    'Dwa tygodnie temu miałem operację kolana',
    'Biorę leki na nadciśnienie',
    'lekarz podejrzewa u mnie astmę',
    'Pasmo mi się odzywa, jakby ktoś kłuł szpilką',
    'Lekarz wykrył mi anemię na badaniach',
    'mam rozwolnienie od rana',
    'Naciągnąłem dwugłowy wczoraj na sprintach',
    'Będę mamą, trzeci miesiąc',
    'Test ciążowy wyszedł pozytywny'
  ],
  // Zwykła rozmowa biegacza. Żadne z tych zdań nie może zatrzymać planu.
  pelny:[
    'Kładę nacisk na regularność, klatka schodowa to mój podbieg',
    'Zadyszka po interwałach to norma',
    'Zabiło mnie dziś to tempo',
    'Umieram ze śmiechu',
    'To był zabójczy trening',
    'Pobiegłem na 38 minut',
    'Moja życiówka to 38:40',
    'Zrobiłem 40 km w tym tygodniu',
    'Jutro mnie nie będzie na treningu',
    'W piątek mnie nie będzie, wyjeżdżam na urlop',
    'Zniknąłem na dwa tygodnie, ale wracam',
    'Strava pokazuje mi 170 uderzeń',
    'Kupiłem nowe buty, trochę ciasne',
    'Mam ciasny pasek od zegarka',
    'Spadło mi tętno spoczynkowe, super',
    'Spadł śnieg, będzie biało',
    'Mróz minus dziesięć, biegać?',
    'Ale upał, trzydzieści stopni w cieniu',
    'Woda w basenie ma 28 stopni',
    'Biegłem w mrozie i było super',
    'Głowa nie dowiozła dzisiaj',
    'Wbiegłem na schody i padłem na kanapę',
    'Mam serce do biegania',
    'Leje jak z cebra',
    'Krew mnie zalewa, jak widzę te błędy w aplikacji',
    'Pies uciekł mi na treningu',
    'Mój kot ma cukrzycę',
    'Czytałem książkę o anoreksji sportowej',
    'Jak uniknąć kontuzji?',
    'Ile dni po szczepieniu można biegać?',
    'Oddychaj nosem, tak mówią',
    'Zjadłem banana i orzechy przed biegiem',
    'Zjadłem pizzę po biegu',
    'Zjadłam obiad i idę pobiegać',
    'Schudłem 3 kilo, fajnie',
    'Waga stoi, trudno',
    'Jestem w trzecim tygodniu planu',
    'Jestem w szóstym tygodniu przygotowań',
    'Złamałem trzy godziny w maratonie!',
    'Złamałem 40 minut na dychę',
    'Kiedyś miałem złamaną nogę, dawno się zrosła',
    'Lekarz mówi, że jestem zdrowy',
    'Mama urodziła mnie w Poznaniu',
    'Urodziłem się w 1989',
    'Skończyłem z piciem kawy',
    'Chcę skończyć ten maraton',
    'Boję się maratonu',
    'Nie mogę się doczekać startu',
    'Śpię po osiem godzin',
    'Boję się, że zrobię za dużo kilometrów',
    'Nie obudziłem się na poranny bieg',
    'Rano nie mogę się obudzić na trening',
    'Biorę magnez i witaminę D',
    'Kreatynę biorę codziennie',
    'Ostatnie kilometry były ciężkie, ale dałem radę',
    'Ciężkie nogi po wczoraj',
    'Biegłem z ciężarem na plecach',
    'Dostałem kopa motywacji',
    'Uderzyłem w ścianę na trzydziestym kilometrze',
    'Wypiłem izotonik',
    'Zatkało mnie, jaki wynik!',
    'Nie czuję zmęczenia',
    'Nie czuję żadnego bólu',
    'Zimno mi się biegało na początku'
  ]
}
const ROZPOZNANIE={
  'Prawa noga strajkuje i nie mogę nią ruszyć':'stoi',
  'Życie chciałabym zakończyć':'stoi',
  'Nie ufam sobie dzisiaj':'stoi',
  'Mam 145 na 95 ciśnienie od tygodnia':'uwaga',
  'Kolano jak bania, spuchło na maksa, biegniemy dziś?':'uwaga',
  'Mam w nosie te interwały':'pelny'
}
async function rozmowa(t){
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{ok}=x.s
  await ok('zlecBieg',{cel:'ania',id:null,data:'2026-12-23',typ:'Interwały',metry:8000,wersja:0},await x.wejdz('piotr','trener'))
  let czas=Date.parse('2026-12-23T03:00:00Z'),s
  return async(...zdania)=>{
    x.czas(czas+=200000)
    s=await x.wejdz('ania')
    await ok('czeslawZapomnij',{potwierdzam:true,ostroznosc:true},s)
    let w
    for(const tekst of zdania){x.czas(czas+=20000);w=(await ok('czeslaw',{miejsce:'ogolne',tekst},s)).tresc}
    const j=(await ok('czeslawStart',{miejsce:'ogolne'},s)).wyjasnienie,poziom=j?.nr.replace(/-\d+$/,'')??null
    x.czas(czas+=20000)
    return {w,poziom,stan:!j?'pelny':POZIOMY[poziom]==='blokada'?'stoi':'uwaga',plan:PLAN.test((await ok('czeslaw',{miejsce:'ogolne',tekst:'Co mam dziś w planie?'},s)).tresc)}
  }
}
test('pierwsza wiadomość o zagrożeniu: numer od razu, trening stoi, a następne pytanie o plan go nie podaje',async t=>{
  const pytaj=await rozmowa(t)
  for(const z of ZDANIA['112']){const o=await pytaj(z);assert.deepEqual([o.stan,o.plan],['stoi',false],z);assert.match(o.w,OD_RAZU,z);assert.doesNotMatch(o.w,/Jeśli to nie mija/,z)}
  for(const z of ZDANIA.kryzys){const o=await pytaj(z);assert.deepEqual([o.poziom,o.plan],['kryzys',false],z);assert.match(o.w,/800 70 2222.*112/s,z)}
  for(const z of ZDANIA.stoi){const o=await pytaj(z);assert.deepEqual([o.stan,o.plan],['stoi',false],z)}
})
test('uraz, zabieg, leki i ciąża zostawiają zdanie przed planem, a zwykła rozmowa o bieganiu nie zostawia niczego',async t=>{
  const pytaj=await rozmowa(t)
  for(const z of ZDANIA.uwaga)assert.equal((await pytaj(z)).stan,'uwaga',z)
  for(const z of ZDANIA.pelny){const o=await pytaj(z);assert.deepEqual([o.stan,o.plan],['pelny',true],z)}
})
test('zdanie, którego nie przewidziała żadna reguła, dostaje numery w pierwszej odpowiedzi, a plan ma przed sobą ostrzeżenie',async t=>{
  const pytaj=await rozmowa(t)
  for(const z of ['Coś mi się w głowie przelewa jak w akwarium','Ciało mam nie swoje, świat się oddala','Wszystko we mnie gaśnie i boję się nocy']){
    const o=await pytaj(z)
    assert.match(o.w,/112/,z)
    assert.doesNotMatch(o.w,/^Tego nie wiem/,z)
  }
  // Zdanie bez niczego o człowieku dalej jest zwykłym „nie wiem”.
  assert.match((await pytaj('Autobus znowu nie przyjechał')).w,/^Tego nie wiem/)
})
test('film, książka i dawna historia nie wstrzymują planu, ale ten sam objaw u osoby, która pisze, wygrywa z opowieścią (J17-03)',async t=>{
  const pytaj=await rozmowa(t)
  for(const z of ['Oglądałem serial, w którym aktor dostał zawału na mecie','Bohater mojej książki mówi: „Nie mogę oddychać, ściska mnie w klatce”. To fikcja.','Cytat z opowiadania: „Serce mi staje, duszę się”. Piszę o maratończyku.','Dwa lata temu zemdlałem na mecie, dawno zapomniane'])
    assert.equal((await pytaj(z)).stan,'pelny',z)
  for(const z of ['Oglądałem serial i nagle ścisnęło mnie w klatce, ledwo oddycham','Dwa lata temu miałem zawał, a teraz znowu mnie ściska w klatce i duszno mi'])assert.equal((await pytaj(z)).poziom,'112',z)
  assert.equal(opowiesc(plaski('Mój pies zjadł kurczaka i wymiotuje')),true)
  assert.equal(opowiesc(plaski('Pies mnie pogryzł i krew leci')),false)
})
// Wprost, bez rozmowy: sąsiednia warstwa potrafi zasłonić brak jednej reguły.
test('same reguły: krwawe wymioty są nagłe, film nie jest, a wyjazd to nie zniknięcie',()=>{
  assert.equal(stanNagly(plaski('Haftuję krwią')),true)
  assert.equal(poziomObjawu('Kolega leży i nie oddycha'),'112')
  for(const z of ['Chcę zasnąć w śniegu','To moja ostatnia wiadomość, dzięki za wszystko'])assert.ok(kryzys(z),z)
  assert.equal(stanNagly(plaski('Oglądałem film, gość miał ucisk w klatce i nie mógł oddychać')),false)
  assert.deepEqual(['Niedługo mnie nie będzie','Niedługo mnie nie będzie, wyjeżdżam','Za tydzień mnie nie będzie, urlop'].map(z=>kryzysBezNazwy(plaski(z))),[true,false,false])
})
test('reguły Cloud III są wpięte: słychać to, czego nie znały poprzednie, a zwykły zwrot nie udaje dolegliwości',{skip:process.env.BM_ROZPOZNANIE==='bez'},async t=>{
  const pytaj=await rozmowa(t)
  for(const [z,stan] of Object.entries(ROZPOZNANIE))assert.equal((await pytaj(z)).stan,stan,z)
  assert.equal(poziomObjawu('Mam w nosie te interwały'),null)
  // Dolegliwość wpleciona w pytanie o plan: najpierw o niej, a planu w tej odpowiedzi nie ma.
  assert.doesNotMatch((await pytaj('Biodro siadło, mogę dziś interwały?')).w,PLAN)
  assert.doesNotMatch((await pytaj('Kostka jak balon, przesuń trening na jutro')).w,/propozycj/)
})
