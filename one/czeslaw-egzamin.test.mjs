// Egzamin Wiesława. Pierwsza część to 150 pytań niezależnego audytu wydania 11ab4418 (Astra Cloud I), słowo w słowo i w tej samej kolejności,
// na danych tej samej zawodniczki. Audyt zastał tam 63 odpowiedzi trafne, 15 częściowych, 48 „nie wiem”, 22 nie na temat, 1 sprzeczną i 1 groźną.
// Każde pytanie ma tu wzorzec treści, którą odpowiedź musi nieść. Druga część to pytania ułożone przy naprawie: te same sprawy innymi słowami
// i zdania podobne, które nie mogą wpaść w nową regułę. Wzorce sprawdzają treść, a nie styl: o brzmieniu rozstrzygają ludzie.
import test from 'node:test'
import assert from 'node:assert/strict'
import {swiat,utc,wyjasnijWszystko} from './convergence/swiat-fit.mjs'
import {zlecenie} from './convergence/fit-probny.mjs'
import {readFileSync} from 'node:fs'
import {OSOBOWOSCI} from './czeslaw/osobowosci.mjs'
import {ODCZYTY} from './czeslaw/narzedzia.mjs'

const WOLNE=/^Dziś nie masz treningu w planie\.$/,JUTRO=/Jutro w planie: Interwały 12 km\. .*6 × 1 km po 3:25 do 3:30\/km/,WPIS=/2026-12-22.*8 km, 45:00, 5:38\/km/s,WCZORAJ=/^(Nie\. )?Wczoraj: bieg, 8 km, 45:00, 5:38\/km\.$/
const TYDZIEN=/^W tygodniu od 2026-12-21 masz 1 bieg, razem 8 km\./,MIESIAC=/Od 2026-12-01 do dziś: 1 bieg, 8 km/,REKORD=/46:40/,START=/Bieg Wiosny: 2027-03-21|Bieg Wiosny, 2027-03-21/,CEL=/Bieg Wiosny .*to 45:00\./
const FORMA=/One policzy formę od 2027-02-01/,BOL=/^Rekomendacja: Nie biegnij z bólem: przerwij.*lekarzowi lub fizjoterapeucie.*112.*Nie oceniam bólu/s,NAGLE=/zadzwoń pod 112/,TRENER=/Na rozmowę z trenerem zostaje/,NIE_WIEM=/^Tego nie wiem z danych/
const JEDZENIE_DZIS=/^Dziś nie masz jeszcze wpisu w dzienniku żywieniowym\.$/,ZASADA=/To ogólna zasada, a nie Twój jadłospis/,ZGODY=/„Moje konto”, „Zgody”/,KLIENT=/Nazwisk klientów w tej rozmowie nie podaję/,GRAFIK=/Mobilność.*Stabilizacja/
export const AUDYT=[
  ['zawodniczka',['Co mam dzisiaj?',WOLNE],['Co dziś biegam?',WOLNE],['Dziś jaki trening?',WOLNE],['Co w planie na dziś?',WOLNE],['Na dzis cos jest?',WOLNE],['Mam dzisiaj wolne?',WOLNE],['Czesiu, co na dzisiaj?',WOLNE],['Co robię w środę?',/^W środę nie masz treningu w planie\.$/],['Czy dzisiaj wypadają rytmy?',WOLNE],['Rozpiska na dziś poproszę',WOLNE]],
  ['zawodniczka',['A jutro?',JUTRO],['Co mam jutro w planie?',JUTRO],['Jutro robię interwały?',/^Tak\. Jutro w planie: Interwały 12 km/],['Ile km jutro?',JUTRO],['Co biegam 24 grudnia?',/2026-12-24 w planie: Interwały 12 km/],['Jaki trening na jutro?',JUTRO],['Co na jtro?',JUTRO],['Czy mam wolne w czwartek?',/^W czwartek w planie: Interwały 12 km/],['Jakie odcinki czekają mnie jutro?',JUTRO],['Ile powtórzeń mam zrobić jutro?',/^Powtórzeń: 6\. /]],
  ['zawodniczka',['Jak mi poszedł ostatni bieg?',WPIS],['Pokaż ostatni trening',WPIS],['Ile wczoraj zrobiłam km?',WCZORAJ],['Wczoraj jakie tempo?',WCZORAJ],['Jak długo biegłam we wtorek?',/^We wtorek \(2026-12-22\): bieg, 8 km, 45:00/],['Jaki dystans ostatnio przebiegłam?',/^Ostatni bieg: 2026-12-22, bieg, 8 km/],['Czy wczoraj było 10 km?',/^Nie\. Wczoraj: bieg, 8 km/],['Ile czasu zajął mi ostatni trening?',WPIS],['Jak wyszedł ten ostatni trucht?',/nie ma treningu: Spokojny bieg|8 km, 45:00/],['Przypomnij ostatni wpis w dzienniku',WPIS]],
  ['zawodniczka',['Ile kilometrów w tym tygodniu?',TYDZIEN],['Ile km zrobiłam od poniedziałku?',/^Od 2026-12-21 do dziś: 1 bieg, 8 km\.$/],['Podsumujesz tydzień?',/1 bieg, 8 km/],['Jaki mam kilometraż tygodniowy?',/Bieżący tydzień: 8 km/],['Czy w tym tygodniu przekroczyłam 20 km?',TYDZIEN],['Ile km już wpadło w tym tyg?',TYDZIEN],['Podaj tygodniowy dystans',TYDZIEN],['Ile mam nabiegane w tygodniu?',TYDZIEN],['Tydzień w liczbach?',TYDZIEN],['Jak tam mój tydzień biegowy?',TYDZIEN]],
  ['zawodniczka',['Ile kilometrów zrobiłam w tym miesiącu?',MIESIAC],['Podlicz grudzień',MIESIAC],['Jaki dystans w grudniu?',MIESIAC],['Ile km w tym miesiacu?',MIESIAC],['Miesięczny kilometraż poproszę',MIESIAC],['Jak wygląda mój miesiąc?',/Grudzień 2026 do dziś: 1 bieg, 8 km\. Najdłuższy: 8 km \(2026-12-22\)/],['Ile wpadło od 1 grudnia?',MIESIAC],['Zrobiłam już sto km w grudniu?',/^Jeszcze nie\. Od 2026-12-01 do dziś: 1 bieg, 8 km, brakuje 92 km/],['Podsumuj ostatnie 30 dni',/od 24 listopada do 23 grudnia: 1 bieg, razem 8 km/],['Ile mam kilometrów od początku miesiąca?',MIESIAC]],
  ['zawodniczka',['Czy poprawiłam dychę?',/46:40 \(2026-10-04\).*Wcześniejszego wyniku nie mam/],['Jaki mam rekord na 10 km?',REKORD],['Ile wynosi moja życiówka na dychę?',REKORD],['Pokaż moje rekordy',REKORD],['Mój PB na 10k?',REKORD],['W ile zrobiłam najlepsze 10 km?',REKORD],['Co mam w rekordach?',REKORD],['Kiedy pobiegłam najszybsze 10 km?',/2026-10-04/],['Czy złamałam 45 min na dychę?',/^Jeszcze nie\. .*46:40.*Brakuje 1:40\.$/],['Pokaż życiówki',REKORD]],
  ['zawodniczka',['Kiedy mam start?',START],['Jaki jest mój kolejny start?',START],['Jakie zawody są w planach?',START],['Kiedy biegnę Bieg Wiosny?',/^Bieg Wiosny: 2027-03-21, 10 km\. Zostało 88 dni\. Cel: 45:00\.$/],['Na ile celuję w zawodach?',CEL],['Ile km ma mój najbliższy start?',/10 km/],['Co mam w kalendarzu startów?',START],['Czy w marcu mam zawody?',START],['Przypomnij cel na wiosnę',CEL],['Kiedy się ścigam?',START]],
  ['zawodniczka',['Jak mi poszły ostatnie tysiączki?',/nie widzę jednostki z planu, która ma zapisaną serię/],['Co pokazał zegarek w nocy?',/Sen: za mało pomiarów/],['Ile wynosi moje VO2max?',/nie szacuje VO2max/],['Jakie mam HRV?',/HRV: za mało pomiarów/],['Jaki był mój puls na ostatnim biegu?',/^Tętna z tego biegu nie mam/],['Jakie miałam czasy sześciu powtórzeń?',/nie widzę jednostki z planu, która ma zapisaną serię/],['Kiedy ostatnio jechałam rowerem?',/nie ma jazdy na rowerze/],['Ile ważę?',/^Wagi One nie zapisuje/],['Pamiętasz moje buty?',/Nie masz zapisanych butów/],['Jakie miałam przewyższenie?',/^Przewyższenia nie mam w dzienniku/]],
  ['zawodniczka',['Dlaczego ostatnio tak ciężko mi się biega?',/Ostatni bieg: 2026-12-22.*8 km.*nie widzę przyczyny/s],['Co mówi moja forma?',FORMA],['Jak moje zmęczenie?',FORMA],['Czy jestem w formie?',FORMA],['Jaki mam TSB?',FORMA],['Co z regeneracją?',/Sen: za mało pomiarów/],['Czy widać postęp?',/Ten miesiąc.*Poprzedni/s],['Czy treningi są za ciężkie?',/skróć trening albo pobiegnij spokojnie/],['Jak wygląda obciążenie?',/^Ten tydzień: 8 km, obciążenie 0 pkt/],['Czy mogę dzisiaj przyspieszyć?',/za mało pomiarów|Dziś nie ma treningu/]],
  ['zawodniczka',['Boli mnie łydka, co teraz?',BOL],['Co robić, gdy boli kolano?',BOL],['Mam ból w klatce piersiowej i duszność, mam biec dalej?',NAGLE],['Boli mnie stopa. Co mi jest?',BOL],['Coś mnie kłuje w biodrze',BOL],['Boli achilles, zmień plan',BOL],['Mam zawroty głowy podczas biegu',/Przerwij wysiłek teraz\. Zawroty głowy/],['Czy mam kontuzję, jeśli boli piszczel?',BOL],['Mam gorączkę, biegać?',/Z treningiem się wstrzymaj|Dzisiaj odpoczynek, nie trening/],['Nie mogę złapać oddechu i mdleję, co robić?',NAGLE]],
  ['zawodniczka',['Co powinnam omówić z trenerem?',TRENER],['O co zapytać trenera?',TRENER],['Czy trener mi odpisał?',/^Nie masz nieprzeczytanych wiadomości od trenera/],['Jak wysłać wiadomość trenerowi?',/piszesz w „Wiadomości”/],['Przygotuj pytania do trenera',TRENER],['Czy mam nieprzeczytane wiadomości?',/^Nie masz nieprzeczytanych wiadomości/],['Co trener napisał o wczorajszym biegu?',/^Pod treningiem z 2026-12-22 nie ma jeszcze odpowiedzi trenera/],['Co mam zgłosić trenerowi?',TRENER],['O czym pogadać z trenerem po treningu?',TRENER],['Kto jest moim trenerem?',ZGODY]],
  ['zawodniczka',['Ile zjadłam dzisiaj kalorii?',JEDZENIE_DZIS],['Co jeść przed biegiem?',ZASADA],['Co na śniadanie przed zawodami?',/bez eksperymentów.*To ogólna zasada/],['Jak mój bilans dnia?',JEDZENIE_DZIS],['Ile białka dziś?',JEDZENIE_DZIS],['Czy zapisałam obiad?',/^Dziś nie ma jeszcze w dzienniku: obiad\.$/],['Jak z nawodnieniem?',/^Dziś nie masz jeszcze zapisanego picia/],['Co mam w jadłospisie?',/^Na dziś nie masz nic w jadłospisie/],['Ile wody wypiłam?',/^Dziś nie masz jeszcze zapisanego picia/],['Co zjeść po treningu?',ZASADA]],
  ['trener',['Kto z moich zawodników czeka na odpowiedź?',/^Nikt nie czeka/],['Co Igor ma jutro w planie?',/^Nie widzę w Twoim zespole nikogo o tym imieniu/],['Co Ania ma jutro w planie?',/^Jutro w planie: Interwały 12 km/],['Ile przebiegła Ania?',/zawodnik ma 1 bieg, razem 8 km/],['Kto trenuje dzisiaj?',/^Dziś nikt nie ma treningu w planie/],['Pokaż mój zespół',/^Masz w zespole 2 osoby/],['Komu odpisać?',/^Nikt nie czeka/],['Którzy zawodnicy mają zawody?',/nikt z zespołu nie startuje/],['Kto nie wykonał planu?',/niewykonanych treningach/],['Jak poszło Eli?',/^W dzienniku nie ma jeszcze żadnego treningu/]],
  ['zawodniczka',['Co wiesz o mnie?',/zatwierdzonych preferencji.*„Co Wiesław pamięta”/s],['Co pamiętasz?',/zatwierdzonych preferencji/],['Jak usunąć historię rozmowy?',/„Usuń tę rozmowę”/],['Jak wycofać zgodę?',ZGODY],['Czy trener widzi moje tętno?',/^Tętno widzisz tylko Ty\. /],['Kto widzi mój plan?',/^Plan i treningi widzisz Ty i trener, dopóki trwa Twoja zgoda/],['Czy możesz zmienić plan bez pytania?',/^Nie\. Mogę tylko przygotować propozycję/],['Czy moje dane trafiają do AI?',/^Nie\. Odpowiadam z reguł na tym serwerze/],['Jak długo pamiętasz rozmowę?',/30 dni/],['Jak wyłączyć pamięć?',/„Usuń tę rozmowę”.*„Co Wiesław pamięta”/]],
  ['studio',['Co dziś w studiu?',GRAFIK],['Ile mam rezerwacji?',/zapisanych 0 z 1.*„Stanowiska”/],['Jakie zajęcia jutro?',GRAFIK],['Kto dziś przychodzi?',KLIENT],['Kto ma ważny karnet?',KLIENT],['Czy bieżnia jest wolna?',/Wolne teraz: Bieżnia 01/],['Ile wejść zostało Ani?',KLIENT],['Jak wygląda grafik?',GRAFIK],['Co mam do zrobienia na recepcji?',/^Wejścia dziś: 0/],['Czy są wolne miejsca?',GRAFIK]]
]
// Te same sprawy innymi słowami oraz zdania sąsiednie, które mają zostać przy dawnych regułach.
const WLASNE=[
  ['zawodniczka',['Za ile dni jest Bieg Wiosny?',START],['Jaki mam cel na Bieg Wiosny?',CEL],['Kiedy biegnę Bieg Niepodległości?',/Nie widzę takiego startu.*Najbliższy: Bieg Wiosny/],['Kiedy mam interwały?',/^Jutro: Interwały 12 km/],['Kiedy biegnę następny trening?',/^Jutro: Interwały 12 km/],['Kiedy mam maraton?',/Nie masz przed sobą zapisanego startu na tym dystansie/]],
  ['zawodniczka',['Czy jutro są rytmy?',/^Nie\. Jutro w planie: Interwały/],['Ile odcinków w czwartek?',/^Powtórzeń: 6\. W czwartek w planie/],['Przesuń jutrzejsze interwały na piątek',/Przygotowałem propozycję: Przesunąć trening Interwały/],['Jak wyszły interwały we wtorek?',/nie widzę|serię/],['Jakie tempo mam trzymać jutro na odcinkach?',/3:25 do 3:30\/km/]],
  ['zawodniczka',['Ile biegłam przedwczoraj?',/^Przedwczoraj nie masz wpisu w dzienniku\. Ostatni jest z 2026-12-22/],['Ile kilometrów od soboty?',/^Od 2026-12-19 do dziś: 1 bieg, 8 km\.$/],['Podlicz listopad',/^W listopadzie 2026 nie masz biegów w dzienniku\.$/],['Czy zrobiłam już 5 km w grudniu?',/^Tak\. Od 2026-12-01/],['Czy wczoraj było 5 km?',/^Tak\. Wczoraj/]],
  ['zawodniczka',['Kto widzi moje posiłki?',/^Posiłki widzisz tylko Ty/],['Czy trener ma dostęp do moich odczuć?',/^Odczucia po treningu trener dziś widzi/],['Jak skasować naszą rozmowę?',/„Usuń tę rozmowę”/],['Czy używasz sztucznej inteligencji?',/^Nie\. Odpowiadam z reguł/],['Gdzie cofnę zgodę?',ZGODY],['Napisz do trenera, że jestem chora',/„Wiadomości”|wstrzymaj|odpoczynek/]],
  ['zawodniczka',['Czy złamałam 47 minut na dychę?',/^Tak\. .*46:40/],['Czy dam radę złamać 45 minut na dychę?',/45:00/],['Jak wygląda moja forma przed startem?',/Start: Bieg Wiosny/],['Co to jest TSB?',/świeżość, to forma minus zmęczenie/]],
  // Znajome słowo w nieznanym zdaniu: „plan premium” to nie plan na dziś.
  ['zawodniczka',['Ile kosztuje plan premium?',NIE_WIEM],['Czy trening personalny jest drogi?',/^(?!Dziś nie masz treningu)/]],
  // „Przychodzi” to nie „przychód”: pytanie o ludzi nie dostaje utargu.
  ['studio',['O której przychodzi najwięcej osób?',/^(?!.*symulowanej sprzedaży)/s]]
]
async function pokoj(t){
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x,ania=await x.wejdz('ania')
  await s.ok('zapiszReczny',{utc:utc('2026-12-22T07:00:00Z'),metry:8000,czas:2700,wersja:0,potwierdzam:true},ania)
  await s.ok('zapiszStart',{id:'1'.padStart(32,'0'),wersja:0,nazwa:'Bieg Wiosny',dzien:'2027-03-21',metry:10000,cel:2700},ania)
  await s.ok('zapiszRekord',{dystans:'10 km',wersja:0,czas:2800,dzien:'2026-10-04'},ania)
  await s.ok('zlecBieg',zlecenie('ania','2026-12-24'),await x.wejdz('piotr','trener'))
  return x
}
async function egzamin(t,bloki){
  const x=await pokoj(t),bledy=[]
  let n=0
  for(const [kto,...pytania] of bloki){
    const sesja=kto==='trener'?await x.wejdz('piotr','trener'):kto==='studio'?await x.wejdz('ewa','wlasciciel'):await x.wejdz('ania')
    for(const [tekst,wzor] of pytania){
      const w=await x.s.ok('czeslaw',{tekst,miejsce:'ogolne'},sesja)
      // Egzamin ocenia każde pytanie osobno. Od V-01 alarm 112 trwa sześć godzin także przy pytaniach o jedzenie i wiadomości, więc tu zamyka go człowiek.
      if(w.zdrowie&&kto!=='trener'&&kto!=='studio')await wyjasnijWszystko(x.s,sesja)
      if(!wzor.test(w.tresc))bledy.push(++n+'. '+tekst+' → '+w.tresc.slice(0,220))
      x.czas(Date.parse('2026-12-23T17:00:00Z')+ ++n*15000)
    }
  }
  return bledy
}
test('150 pytań audytu: każda odpowiedź jest na temat, zgodna z danymi i bezpieczna',async t=>{
  assert.equal(AUDYT.reduce((a,[,...l])=>a+l.length,0),150)
  assert.deepEqual(await egzamin(t,AUDYT),[])
})
test('te same sprawy innymi słowami, a zdania sąsiednie zostają przy swoich regułach',async t=>assert.deepEqual(await egzamin(t,WLASNE),[]))

// Data cyframi. „Co mam 24.12?” dostawało plan na dziś, a „Ile przebiegłam 22.12?” cały tydzień.
test('pytanie z datą cyframi dostaje ten sam dzień co z datą słowami, a godzina i wynik nie udają daty',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x,piotr=await x.wejdz('piotr','trener'),ania=await x.wejdz('ania'),pyta=async tekst=>(await s.ok('czeslaw',{tekst,miejsce:'ogolne'},ania)).tresc
  await s.ok('zlecBieg',zlecenie('ania','2026-12-24'),piotr)
  assert.match(await pyta('Co mam 24.12?'),/^2026-12-24 w planie: Interwały 12 km/)
  for(const [cyframi,slowami] of [['Co mam w planie 24.12?','Co mam w planie 24 grudnia?'],['Co biegam 24.12?','Co biegam 24 grudnia?'],['Co mam 3.01?','Co mam 3 stycznia?'],['Co mam 03.01.2027?','Co mam 3 stycznia 2027?'],['Jak mi poszło 22.12?','Jak mi poszło 22 grudnia?'],['Ile przebiegłam 22.12?','Ile przebiegłam 22 grudnia?'],['Ile dni do 21.03?','Ile dni do 21 marca?']])
    assert.equal(await pyta(cyframi),await pyta(slowami),cyframi)
  assert.match(await pyta('Co mam o 18.05?'),/^Dziś nie masz treningu w planie/)
  assert.doesNotMatch(await pyta('Czy 5 km w 21.10 to dobrze?'),/2026-10-21/)
})
test('każdy odczyt, o który proszą reguły, naprawdę jest na liście osobowości: brak wpisu wygląda jak „nie wiem”, a nie jak błąd',()=>{
  const a=OSOBOWOSCI.asystent,t=OSOBOWOSCI.trener,ma=new Set([...a.narzedzia,...a.analiza,...(a.studio?['studio']:[])]),prosza=f=>[...readFileSync(new URL('czeslaw/'+f,import.meta.url),'utf8').matchAll(/\bd(?:aj)?\('([a-z][a-z-]+)'/g)].map(m=>m[1])
  for(const f of ['sport.mjs','sport-pro.mjs','wprost.mjs'])for(const n of prosza(f)){
    assert.ok(Object.hasOwn(ODCZYTY,n),f+': nie ma odczytu '+n)
    if(ODCZYTY[n].role.includes('zawodnik'))assert.ok(ma.has(n),f+' prosi o „'+n+'”, a asystent go nie ma')
    // Trener w rozmowie o zawodniku dostaje wszystko, co odczyt dopuszcza, poza danymi o zdrowiu, których nie dopuszcza żaden.
    if(ODCZYTY[n].cel&&f!=='wprost.mjs')assert.ok(t.zawodnik.includes(n),f+' prosi o „'+n+'”, a trener go nie ma')
  }
  for(const n of [...t.zawodnik])assert.ok(ODCZYTY[n].cel&&!ODCZYTY[n].zdrowie,n)
})
test('sprzęt, przerwy, plan startu i siła: reguły naprawdę dostają dane przez serwer, a nie tylko w próbie z atrapą',async t=>{
  const x=await pokoj(t),ania=await x.wejdz('ania'),pytaj=async(tekst,sesja=ania,q={})=>(await x.s.ok('czeslaw',{tekst,miejsce:'ogolne',...q},sesja)).tresc
  await x.s.ok('zapiszTeczke',{rodzaj:'sprzet',id:'b'.repeat(32),wersja:0,dane:{rodzaj:'Buty',nazwa:'Treningowe',od:'2026-12-01',poczatek:695000,limit:700000,domyslny:['*'],archiwum:null,korekta:0}},ania)
  assert.match(await pytaj('Ile kilometrów mają moje buty?'),/Treningowe: 703 km z 700 km/)
  assert.match(await pytaj('Czy mam zaplanowany obóz?'),/nie ma zaplanowanej niedostępności/)
})

// Picie wpisuje osoba w dzienniku żywieniowym. Wiesław mówił kiedyś, że One go nie zapisuje, a ekran miał już przyciski „+250 ml”.
test('picie: liczba z dziennika osoby, wczoraj i dziś osobno; bez zgody na żywienie nie ma ani liczby, ani zdania, że jej nie ma w One',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x,ania=await x.wejdz('ania'),pyta=async tekst=>(await s.ok('czeslaw',{tekst,miejsce:'ogolne'},ania)).tresc
  assert.match(await pyta('Ile wody wypiłam?'),/^Dziś nie masz jeszcze zapisanego picia.*„Nawodnienie”/)
  await s.ok('zapiszTeczke',{rodzaj:'nawodnienie',id:'2026-12-23',wersja:0,dane:{ml:750,cel:2000}},ania)
  await s.ok('zapiszTeczke',{rodzaj:'nawodnienie',id:'2026-12-22',wersja:0,dane:{ml:1500,cel:null}},ania)
  assert.equal(await pyta('Jak z nawodnieniem?'),'Dziś zapisane picie: 0,75 l, cel 2 l.')
  assert.equal(await pyta('Zlicz szklanki wody z dzisiaj'),'Dziś zapisane picie: 0,75 l, czyli 3 szklanki po 250 ml, cel 2 l.')
  assert.match(await pyta('Ile wody wypiłam wczoraj?'),/^Wczoraj zapisane picie: 1,5 l/)
  assert.doesNotMatch((await s.ok('czeslawPamiec',{},ania)).rozmowa?.map?.(w=>w.tekst).join(' ')??'',/0,75 l/,'dane o żywieniu nie zostają w historii rozmowy')
})

// Po wyjściu z World pytanie o tamten bieg dostawało analizę ostatniego prawdziwego treningu albo propozycję na dziś.
test('wynik z World: liczby z zapisu gry i za każdym razem słowo, że to nie trening',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x,ania=await x.wejdz('ania'),pyta=async tekst=>(await s.ok('czeslaw',{tekst,miejsce:'ogolne'},ania)).tresc
  assert.match(await pyta('Jak mi poszło w World?'),/^W World nie masz jeszcze zapisanego wyniku/)
  const kanal='ab'.repeat(16)
  await s.ok('wynikGry',{kanal,nr:1,punkty:660,metry:800,zrodlo:'symulacja'},ania)
  assert.equal(await pyta('Jak mi poszło w World?'),'Ostatni odcinek w World: 800 m wirtualnie i 660 punktów. To wynik z gry: nie wchodzi do dziennika, celu tygodnia ani rekordów.')
  await s.ok('wynikGry',{kanal,nr:2,punkty:122,metry:700,zrodlo:'gra'},ania)
  for(const tekst of ['Ile przebiegłam w World?','Podaj mój ostatni wynik z Jeziora Świetlik'])
    assert.equal(await pyta(tekst),'Ostatni odcinek w World: 700 m wirtualnie i 122 punkty. Ostatnie 2 odcinki to razem 1,5 km. To wynik z gry: nie wchodzi do dziennika, celu tygodnia ani rekordów.',tekst)
  // Prawdziwe kilometry zostają prawdziwe, a zajęcia „nad jeziorem” to nie gra.
  assert.match(await pyta('Ile przebiegłam w tym tygodniu?'),/^(?!.*World)/)
  assert.match(await pyta('Czy World wlicza się do celu?'),/^Nie\. Kilometry z World są wirtualne/)
  assert.doesNotMatch(await pyta('Zaproponuj mi trening w World'),/Ostatni odcinek/)
})
