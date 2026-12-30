// Pierwsze minuty z Wiesławem: pytania, od których zaczyna każdy. „Ile mam dziś przebiec?”, „Kiedy ostatnio biegałam?”, „Gdzie są moje odznaki?”.
// Na wspólnym wydaniu część z nich kończyła się na „Tego nie wiem z danych”, a część dostawała pewną odpowiedź nie na temat.
// Prawdziwy serwer, zmyślone dane, bez modeli. Środa 23 grudnia 2026.
import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFile} from 'node:fs/promises'
import {swiat,utc} from './convergence/swiat-fit.mjs'
import {swiat as klub} from './studio/swiat-testowy.mjs'
import {czeslaw} from './czeslaw/silnik.mjs'
import {EKRANY} from './czeslaw/poczatek.mjs'
import {bezWstepu} from './czeslaw/jezyk.mjs'

const OKNO={powierzchnia:'one',tylkoRozmowa:true}
const NIE_WIEM=/^Tego nie (?:wiem z danych|ma w danych)/
async function pokoj(t,{plan=[['2026-12-23','Spokojny bieg',8000],['2026-12-24','Interwały',6000]],wpisy=[],...o}={}){
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'},...o}),{s}=x,ania=await x.wejdz('ania')
  let w=0
  for(const [data,typ,metry] of plan)await s.ok('wlasnyTrening',{id:null,wersja:w++,data,typ,metry},ania)
  for(const [i,[data,metry,czas]] of wpisy.entries())await s.ok('zapiszReczny',{utc:utc(data+'T07:00:00Z'),metry,czas,wersja:i,potwierdzam:true},ania)
  const pytaj=async(tekst,kto=ania,wiecej={})=>{
    await s.ok('czeslawZapomnij',{potwierdzam:true,ostroznosc:true},ania)
    return s.ok('czeslaw',{tekst,miejsce:'ogolne',...OKNO,...wiecej},kto)
  }
  return {x,s,ania,pytaj}
}

test('„ile mam dziś przebiec?” i „w jakim tempie?” dostają dzisiejszy trening, a o tempie Wiesław mówi wprost, czy plan je podaje',async t=>{
  const {pytaj}=await pokoj(t)
  for(const q of ['Ile mam dziś przebiec?','ile kilometrów mam dziś zrobić','ile dziś mam pobiec?','Ile mam przebiec dzisiaj?'])assert.match((await pytaj(q)).tresc,/^Dziś w planie: Spokojny bieg 8 km/,q)
  assert.match((await pytaj('Ile mam jutro przebiec?')).tresc,/^Jutro w planie: Interwały 6 km/)
  for(const q of ['W jakim tempie mam dziś biec?','jak szybko mam biec?','jakim tempem dziś?','Za ile minut mam biec kilometr?','po ile mam dziś biec?','jakie tempo dziś?']){
    const o=(await pytaj(q)).tresc
    assert.match(o,/^Dziś w planie: Spokojny bieg 8 km\. Tempa plan nie podaje\./,q)
    assert.match(o,/rozmawiać pełnymi zdaniami/,q)
  }
  const jutro=(await pytaj('w jakim tempie mam biec jutro?')).tresc
  assert.match(jutro,/^Jutro w planie: Interwały 6 km\. Tempa plan nie podaje\./)
  assert.doesNotMatch(jutro,/pełnymi zdaniami/)
  assert.match((await pytaj('W jakim tempie mam biec w piątek?')).tresc,/^W piątek nie masz treningu w planie/)
  // To są inne pytania i zostają przy swoich odpowiedziach.
  assert.match((await pytaj('policz tempo na 50 minut na 10 km')).tresc,/5:00\/km/)
  for(const q of ['jakie miałam tempo wczoraj?','W jakim tempie biec maraton?','jakie tempo na półmaraton w niedzielę?','jak szybko biec odcinki?'])assert.doesNotMatch((await pytaj(q)).tresc,/Tempa plan nie podaje/,q)
})

test('„kiedy ostatnio biegałam?” mówi o biegu, a nie o ostatnim wpisie, a spalonych kalorii Wiesław nie zgaduje',async t=>{
  const {s,ania,pytaj}=await pokoj(t,{wpisy:[['2026-12-21',8000,2700]]})
  await s.ok('zapiszAktywnosc',{id:'b'.repeat(32),wersja:0,rodzaj:'Joga i mobilność',dzien:'2026-12-22',minuty:25,metry:null},ania)
  for(const q of ['Kiedy ostatnio biegałam?','kiedy ostatni raz biegłam?','Kiedy był mój ostatni bieg?'])assert.match((await pytaj(q)).tresc,/^Ostatni bieg: 2026-12-21, .*8 km/,q)
  assert.match((await pytaj('Kiedy ostatnio trenowałam?')).tresc,/2026-12-22/)
  assert.match((await pytaj('Pobiłam rekord?')).tresc,/^Nie\. Żaden zapisany rekord nie ma daty 2026-12-21/)
  for(const q of ['Ile kalorii spaliłam?','ile dziś spaliłam kalorii','Ile spaliłam na ostatnim biegu?']){
    const o=await pytaj(q)
    assert.match(o.tresc,/^Spalonych kalorii One nie liczy/,q)
    assert.doesNotMatch(o.tresc,/\d/,q)
  }
})

test('„kiedy ostatnio biegałam?” bez biegu w dzienniku nie udaje, że bieg był',async t=>{
  const {s,ania,pytaj}=await pokoj(t)
  assert.match((await pytaj('Kiedy ostatnio biegałam?')).tresc,/^W dzienniku nie ma jeszcze żadnego treningu/)
  await s.ok('zapiszAktywnosc',{id:'c'.repeat(32),wersja:0,rodzaj:'Joga i mobilność',dzien:'2026-12-22',minuty:25,metry:null},ania)
  assert.match((await pytaj('Kiedy ostatnio biegałam?')).tresc,/^W ostatnich wpisach dziennika nie ma biegu/)
})

test('proste pytania z pierwszej minuty mają odpowiedź: ludzie, data, pomoc, hasło, wersja, miejsca do biegania, lżejszy trening',async t=>{
  const {s,ania,pytaj}=await pokoj(t)
  for(const [wzor,...pytania] of [
    [/„Moje konto”, „Zgody”|trenera/,'Kto mnie trenuje?','kto jest moim trenerem?'],
    [/^Dziś jest środa, 23 grudnia/,'Jaka jest data?','jaki dziś dzień?','który dziś jest?','Jaki mamy dzisiaj dzień tygodnia?'],
    [/^Jest \d{1,2}:\d\d\b/,'Która godzina?','która jest godzina'],
    [/^Pomogę.*„Co mam dziś\?”.*112/s,'Pomóż','pomocy','Pomocy!'],
    [/^(?:Pomogę|Jestem Wiesław)/,'pomóż mi','potrzebuję pomocy','pomoc'],
    [/^Słucham/,'Mam pytanie','mogę o coś zapytać?','mam do ciebie pytanie'],
    [/BiegaMy/,'Kto cię stworzył?','kto cię zrobił?'],
    [/logujesz się kontem BiegaMy\.run/i,'Jak zmienić hasło?','zapomniałam hasła'],
    [/„Moje konto”, „Konto”/,'Co to za wersja aplikacji?','jaką mam wersję One?'],
    [/^Tras w okolicy nie znam/,'Gdzie biegać w okolicy?','gdzie mogę pobiegać?','znasz jakąś trasę w parku?'],
    [/^Mapy nie mam/,'Pokaż mapę','masz mapę?'],
    [/„Skróć dzisiejszy bieg do 5 km”/,'Daj mi coś lżejszego','coś lżejszego dziś','chcę lżejszy trening'],
    [/^Wagi One nie zapisuje/,'Jaki mam BMI?','ile ważę?'],
    [/^Trema przed startem/,'Boję się startu','stresuję się zawodami','mam tremę przed biegiem'],
    [/^To rozsądna obawa/,'Boję się biegać sama','boję się biegać po ciemku'],
    [/^Dziś decyduje samopoczucie/,'Mam okres','mam okres, biec dziś?','bieganie w czasie okresu'],
    [/^Większość dorosłych potrzebuje/,'Ile spać?','ile powinnam spać'],
    [/^Jednej liczby dobrej dla każdego nie ma/,'Ile powinnam biegać?','czy mogę biegać codziennie?'],
    [/„Dziennik treningów”.*„Dodaj spokojny bieg 6 km w środę”/,'Jak zapisać trening?','gdzie dodać bieg?','zapomniałam zapisać bieg'],
    [/„Moje konto”, „Zegarek”/,'Nie widzę wczorajszego biegu','gdzie jest mój bieg z zegarka?','czemu nie ma mojego treningu?'],
    [/nieprzeczytan/,'Co powiedział trener?','co napisał trener?'],
    [/^W dzienniku nie ma jeszcze biegu, więc rekordu też nie/,'Pobiłam rekord?','czy poprawiłam swój rekord?']
  ])for(const q of pytania){
    const o=await pytaj(q)
    assert.match(o.tresc,wzor,q)
    assert.doesNotMatch(o.tresc,NIE_WIEM,q)
    assert.equal(o.propozycja,undefined,q)
  }
  for(const q of ['Kocham bieganie','lubię biegać','nudzi mi się','co robisz?'])assert.doesNotMatch((await pytaj(q)).tresc,NIE_WIEM,q)
  // Tuż po rozmowie o treningu „o której jest otwarte?” pyta o klub, a nie o godzinę treningu.
  for(const q of ['O której jest otwarte?','o której zamykacie?']){
    await pytaj('Co mam dziś?')
    assert.match((await s.ok('czeslaw',{tekst:q,miejsce:'ogolne',...OKNO},ania)).tresc,/^Sala .*\d\d:\d\d–\d\d:\d\d/,q)
  }
  // Zdanie z prawdziwym pytaniem nadal dostaje dane, a nie pogawędkę ani datę.
  assert.match((await pytaj('Jaki trening mam dzisiaj w planie, jaki to dzień?')).tresc,/Spokojny bieg 8 km/)
  assert.match((await pytaj('Mam pytanie, co mam jutro w planie?')).tresc,/^Jutro w planie: Interwały 6 km/)
  assert.match((await pytaj('Kocham bieganie, a co mam dziś?')).tresc,/Dziś w planie: Spokojny bieg 8 km/)
  assert.doesNotMatch((await pytaj('Jak trenować przed okresem startowym?')).tresc,/decyduje samopoczucie/)
  assert.doesNotMatch((await pytaj('Nie mam treningu w piątek?')).tresc,/Zegarek/)
  assert.doesNotMatch((await pytaj('Nie widzę postępów w treningu')).tresc,/Zegarek/)
  const sens=await pytaj('Nie widzę sensu w tym treningu')
  assert.deepEqual([sens.zdrowie,/Zegarek|\d/.test(sens.tresc)],[true,false],sens.tresc)
})

test('„przebiegłam dziś 5 km” to wiadomość: Wiesław sprawdza dziennik, niczego sam nie wpisuje i nie recytuje planu',async t=>{
  const {s,ania,pytaj}=await pokoj(t)
  for(const q of ['Przebiegłam dziś 5 km','zrobiłam trening','właśnie skończyłam biegać','jestem już po treningu','po bieganiu!']){
    const o=await pytaj(q)
    assert.match(o.tresc,/^Dobra robota\. W dzienniku jeszcze tego nie widzę/,q)
    assert.equal(o.propozycja,undefined,q)
  }
  assert.equal((await s.ok('treningi',{},ania)).wpisy.length,0,'dziennik się nie zmienił')
  await s.ok('zapiszReczny',{utc:utc('2026-12-23T07:00:00Z'),metry:5000,czas:1650,wersja:0,potwierdzam:true},ania)
  assert.match((await pytaj('Przebiegłam dziś 5 km')).tresc,/^Dobra robota\. Mam to już w dzienniku: .*5 km/)
  // To nie są wiadomości o dzisiejszym treningu.
  for(const q of ['Czy przebiegłam dziś 5 km?','Przebiegłam dziś 5 km?','Przebiegłam za dużo w tym tygodniu','jestem po kontuzji','wczoraj przebiegłam 20 km'])assert.doesNotMatch((await pytaj(q)).tresc,/^Dobra robota/,q)
})

test('pierwszy dzień: kto nie ma jeszcze planu ani dziennika, dostaje drogę, a nie „Tego nie wiem”',async t=>{
  const {x,s,pytaj}=await pokoj(t),ela=await x.wejdz('ela'),o=async q=>{await s.ok('czeslawZapomnij',{potwierdzam:true,ostroznosc:true},ela);return s.ok('czeslaw',{tekst:q,miejsce:'ogolne',...OKNO},ela)}
  for(const q of ['Od czego zacząć?','jak zacząć?','jestem nowa','jestem tu pierwszy raz'])assert.match((await o(q)).tresc,/^Zacznijmy od planu\. W planie nic jeszcze nie ma\. .*„Generator planu”.*„Zegarek”.*„Dziennik treningów”/,q)
  for(const q of ['Nie mam planu','dlaczego nie mam planu?','chcę plan'])assert.match((await o(q)).tresc,/^W planie nic jeszcze nie ma\./,q)
  assert.match((await o('Dodaj spokojny bieg 5 km jutro')).propozycja.opis,/^Dodać do Twojego planu: Spokojny bieg, 5 km, 2026-12-24/,'podsunięty przykład działa')
  // Kto ma plan, dostaje najbliższy trening.
  assert.match((await pytaj('Od czego zacząć?')).tresc,/^Zacznijmy od planu\. Najbliższy trening w planie: dziś, Spokojny bieg 8 km\./)
  assert.match((await pytaj('Nie mam planu')).tresc,/^Najbliższy trening w planie: dziś, Spokojny bieg 8 km\.$/)
  for(const [wzor,...pytania] of [[/„Starty”/,'Jak dodać start?','jak zapisać się na zawody?'],[/pełnymi zdaniami.*„Generator planu”/,'Jak zacząć biegać?'],[/„Wyloguj”/,'Jak się wylogować?','wyloguj'],[/^Ceny One nie znam/,'Ile to kosztuje?','czy to jest darmowe?'],
    [/„Profil”/,'Jak zmienić zdjęcie?','jak zmienić nazwę?'],[/zaprosiła Cię do One/,'Nie działa','coś nie działa','zgłoś błąd','kontakt'],[/^Słucham/,'mam problem']])for(const q of pytania)assert.match((await o(q)).tresc,wzor,q)
  for(const [wzor,...pytania] of [[/tylko po polsku.*only speak Polish/,'hello','Do you speak English?','mów po angielsku'],[/tylko po polsku.*польською/,'Привіт, що сьогодні?'],[/^Nie musisz mieć ochoty|^Forma rośnie/,'Zmotywuj mnie','motywacja'],[/dziesięć minut/,'jestem leniwa'],[/^I tak trzymaj/,'jestem szczęśliwa'],
    [/^Wszystkiego najlepszego/,'mam urodziny','dziś mam urodziny!'],[/^Możliwe\./,'nie rozumiesz mnie'],[/lekkie dni/,'daj mi radę','masz jakąś radę?'],[/^Pomogę/,'co mogę zrobić?'],[/^Jestem\. O co pytasz/,'czy mnie słyszysz?'],[/głośność/,'mów głośniej'],[/^Dziękuję, to miłe/,'❤️','🥰'],[/dowcip/,'powiedz coś']])for(const q of pytania)assert.match((await o(q)).tresc,wzor,q)
  for(const q of ['do widzenia','narka','pa','do jutra'])assert.match((await o(q)).tresc,/^Do zobaczenia/,q)
  // Zegarek ma własny ekran.
  for(const q of ['Nie działa zegarek','Garmin nie pobiera treningów'])assert.match((await o(q)).tresc,/^Sprawdź połączenie w „Moje konto”, „Zegarek”/,q)
  assert.match((await pytaj('Dodaj start Bieg Wiosenny 21 marca 10 km')).propozycja.opis,/Bieg Wiosenny/)
})

test('każde przykładowe pytanie, które Wiesław podsuwa, ma u niego odpowiedź',async t=>{
  const {x,s,pytaj}=await pokoj(t),zrodla=await Promise.all(['odzew','poczatek','granice'].map(n=>readFile(new URL('./czeslaw/'+n+'.mjs',import.meta.url),'utf8')))
  const przyklady=[...new Set(zrodla.flatMap(z=>z.split('\n').filter(l=>!/^\s*\/\//.test(l)).flatMap(l=>[...l.matchAll(/„([^„”]+\?)”/g)].map(m=>m[1]))))]
  assert.ok(przyklady.length>8,przyklady.join(' '))
  const role=[['ania','zawodnik'],['piotr','trener'],['ewa','wlasciciel']]
  for(const [i,[konto,rola]] of role.entries())role[i]=await x.wejdz(konto,rola)
  for(const q of przyklady){
    const l=[]
    for(const kto of role)l.push((await pytaj(q,kto)).tresc)
    assert.ok(l.some(o=>!/^Tego nie (?:wiem|ma w danych|widzę)/.test(o)),q+' → '+l[0])
  }
})

test('„gdzie są moje odznaki?” wskazuje ekran, który naprawdę jest w menu, a nie zastępuje odpowiedzi z danych',async t=>{
  const {pytaj}=await pokoj(t),menu=await readFile(new URL('./panel.mjs',import.meta.url),'utf8'),grupy=menu.slice(menu.indexOf('const GRUPY_MENU='),menu.indexOf('function grupujMenu'))
  for(const [,nazwa,tekst] of EKRANY){
    assert.ok(grupy.includes("'"+nazwa+"'"),nazwa+' jest w menu')
    assert.ok(tekst.includes('„'+nazwa+'”'),nazwa)
  }
  for(const [q,ekran] of [['Gdzie są moje odznaki?','Odznaki'],['ile mam odznak?','Odznaki'],['pokaż odznaki','Odznaki'],['jakie mam odznaki','Odznaki'],['gdzie znajdę wyzwania?','Wyzwania'],['Gdzie są przepisy?','Jedzenie'],['co na obiad?','Jedzenie'],['gdzie są pojedynki','Pojedynki'],
    ['gdzie znajdę znajomych?','Społeczność'],['gdzie są powiadomienia?','Powiadomienia'],['otwórz generator planu','Generator planu'],['gdzie jest porównywarka?','Porównywarka'],['jak ułożyć własny plan?','Generator planu']]){
    const o=await pytaj(q)
    assert.match(o.tresc,new RegExp('„'+ekran+'”'),q)
    assert.doesNotMatch(o.tresc,NIE_WIEM,q)
  }
  assert.match((await pytaj('Pokaż mój plan na dziś')).tresc,/^Dziś w planie/)
  assert.match((await pytaj('Pokaż moje rekordy')).tresc,/rekord/)
})

test('klub: własny karnet z datą i wejściami, godziny otwarcia zamiast godziny treningu, a kto dziś ćwiczy, zostaje tajemnicą',async t=>{
  const x=await klub(t,{osoby:2}),{os}=x
  x.odNowa();await x.zespol()
  const k1=await x.sesja('k1'),pytaj=async(tekst,kto=k1)=>czeslaw({db:new DatabaseSync(':memory:'),wykonaj:(sesja,typ,q)=>x.s.post(typ,q,sesja)}).zapytaj(kto,{osobowosc:'asystent',tekst,...OKNO})
  assert.match((await pytaj('Kiedy kończy mi się karnet?')).tresc,/Nie masz teraz karnetu/)
  await x.karnet('k1',{typ:'wejsciowy',dni:30,wejscia:10})
  const c=(await os('k1','mojeStudio')).karnety[0]
  for(const q of ['Kiedy kończy mi się karnet?','ile mi zostało wejść?','jaki mam karnet?','do kiedy mam karnet','Ile wejść zostało na karnecie?']){
    const o=await pytaj(q)
    assert.match(o.tresc,/zostało 10 z 10 wejść/,q)
    assert.match(o.tresc,new RegExp('ważny do '+(+c.do.slice(8))+' '),q)
    assert.equal(o.zrodlo,'lokalna',q)
  }
  assert.match((await pytaj('Jaki mam karnet?',await x.sesja('k2'))).tresc,/Nie masz teraz karnetu/,'cudzego karnetu Wiesław nie pokaże')
  for(const q of ['O której jest otwarte?','o której zamykacie?','do której jest otwarte?'])assert.match((await pytaj(q)).tresc,/\d\d:\d\d–\d\d:\d\d|zamknięte/,q)
  assert.match((await pytaj('Ile kosztuje karnet?')).tresc,/^Cen karnetów nie znam/)
  assert.match((await pytaj('Kto dziś ćwiczy w klubie?')).tresc,/nie powiem/)
  await x.odmowa(403,'rita','asystent',{temat:'mojKarnet'})
})

test('trener: suma kilometrów zespołu, kto nie biegał w tygodniu, zaległości i plan po imieniu dostają odpowiedź na temat',async t=>{
  const {x,s,pytaj}=await pokoj(t,{wpisy:[['2026-12-21',8000,2700]]}),piotr=await x.wejdz('piotr','trener')
  const o=q=>pytaj(q,piotr),imie=(await s.ok('rozmowy',{},piotr)).podopieczni.find(a=>a.id==='ania').nazwa
  for(const q of ['Ile kilometrów zrobił zespół?','ile km nabiegała grupa w tym tygodniu?','ile razem przebiegliśmy?'])assert.match((await o(q)).tresc,/^Zespół 21\.12–27\.12.*bieg 8 km/,q)
  const bez=(await o('Kto nie biegał w tym tygodniu?')).tresc
  assert.match(bez,/^W tym tygodniu \(21\.12–27\.12\) bez biegu w dzienniku: /)
  assert.ok(!bez.includes(imie),'kto biegał, nie jest na liście')
  assert.match((await o('Kto dziś nie trenuje?')).tresc,/^Bez treningu w planie na dziś/)
  for(const q of ['Kto zaległ?','kto ma zaległości?'])assert.match((await o(q)).tresc,/[Nn]iewykonane treningi|nie ma niewykonanych|Nikt/,q)
  assert.match((await o('Co powinienem sprawdzić najpierw?')).tresc,/uwagi/i)
  const plan=(await o('Zrób plan dla: '+imie)).tresc
  assert.match(plan,/„Warsztat planów”/)
  assert.doesNotMatch(plan,/w planie: /)
  assert.match((await o('Pomóż')).tresc,/^Pomogę/)
  assert.match((await o('Ile osób dziś trenuje?')).tresc,/^Dziś|^Nikt/)
  assert.match((await o('Kto jest przemęczony?')).tresc,/zmęczenia/)
  assert.match((await o('Jestem przemęczony')).tresc,/^To dziś zrób tylko/,'trener mówi o sobie')
  assert.match((await o('Jak dodać zawodnika?')).tresc,/„Zaproszenia organizacji”/)
  assert.match((await o('Jak napisać do zawodnika?')).tresc,/„Rozmowy”/)
  assert.match((await o('Gdzie ułożyć plan?')).tresc,/„Warsztat planów”/)
})

test('trener o jednej osobie: jej ostatni bieg i tempo bez „Twoje”, a własnego treningu zawodnika Wiesław nie zmienia i mówi dlaczego',async t=>{
  const {x,s,ania,pytaj}=await pokoj(t,{wpisy:[['2026-12-21',8000,2700]]}),piotr=await x.wejdz('piotr','trener'),o=q=>pytaj(q,piotr,{miejsce:'zawodnik',cel:'ania'})
  await s.ok('zapiszAktywnosc',{id:'e'.repeat(32),wersja:0,rodzaj:'Joga i mobilność',dzien:'2026-12-22',minuty:25,metry:null},ania)
  assert.match((await o('Kiedy ostatnio biegała?')).tresc,/^Ostatni bieg: 2026-12-21, .*8 km/)
  const tempo=(await o('W jakim tempie ma dziś biec?')).tresc
  assert.match(tempo,/^Dziś w planie: Spokojny bieg 8 km\. Tempa plan nie podaje\./)
  assert.doesNotMatch(tempo,/Twoje|Biegnij|z trenerem/)
  assert.match((await o('W jakim tempie ma biec w piątek?')).tresc,/^W piątek nie ma treningu w planie/)
  const wlasny=await o('Skróć dzisiejszy bieg do 5 km')
  assert.equal(wlasny.propozycja,undefined)
  assert.match(wlasny.tresc,/To własny trening zawodnika: Spokojny bieg 8 km, 2026-12-23\. Zmienić go może tylko on/)
  await s.ok('zlecBieg',{cel:'ania',id:null,wersja:0,data:'2026-12-30',typ:'Bieg ciągły',metry:12000},piotr)
  assert.match((await o('Skróć bieg ciągły do 8 km')).propozycja.opis,/z 12 km do 8 km/)
  assert.match((await o('Daj jej coś lżejszego')).tresc,/„Skróć dzisiejszy bieg do 5 km”/)
})

test('właściciel: dzień w klubie, usterki i nowe zajęcia dostają odpowiedź, a „o 18” to godzina',async t=>{
  const {x,s,pytaj}=await pokoj(t),ewa=await x.wejdz('ewa','wlasciciel'),o=q=>pytaj(q,ewa)
  assert.match((await o('Co dzisiaj?')).tresc,/^Wejścia dziś: /)
  assert.doesNotMatch((await o('Co się zepsuło?')).tresc,/^Tego nie widzę/)
  assert.match((await o('Czy wszystko działa?')).tresc,/^Urządzeń: |^Nie ma zarejestrowanych/)
  assert.match((await o('Jak dodać zajęcia?')).tresc,/„Dodaj zajęcia Joga o 18:30, 10 miejsc”/)
  assert.doesNotMatch((await o('Dodaj zajęcia joga o 18')).tresc,/jeszcze: godzina/)
  assert.match((await o('Dodaj zajęcia Joga o 18, 10 miejsc, sala główna')).tresc,/Joga.*18:00|O 18:00/)
  assert.equal((await s.ok('studio',{},ewa)).zajecia.some(z=>z.nazwa==='Joga'),false,'bez zatwierdzenia nic nie powstaje')
})

test('wstęp i dopisek nie zasłaniają pytania, a prośba o styl i słowa o zdrowiu zostają całe (J2-006, J2-007)',async t=>{
  const {s,ania,pytaj}=await pokoj(t)
  await s.ok('zapiszStart',{id:'1'.padStart(32,'0'),wersja:0,nazwa:'Bieg nad Wartą',dzien:'2027-03-21',metry:10000,cel:2700},ania)
  await s.ok('zapiszRekord',{dystans:'10 km',wersja:0,czas:2940,dzien:'2026-10-04'},ania)
  for(const q of ['No cześć, mam pytanie, kiedy startuję?','Dzień dobry trenerze, szybko, kiedy mam start?','podaj mi datę moich najbliższych zawodów','Kiedy mam zawody, bo zapomniałam?','Prosze krotko, jaka jest data mojego startu'])assert.match((await pytaj(q)).tresc,/2027-03-21/,q)
  for(const q of ['Jednym zdaniem, jaki mam rekord na 10 km?','Zwięźle proszę, pokaż mój rekord na dychę','Siema, bez lania wody, jaki mam rekord na 10 km'])assert.match((await pytaj(q)).tresc,/49:00/,q)
  assert.match((await pytaj('Krótko, bez lania wody')).tresc,/^Jasne\. Krótko i na temat\./)
  assert.match((await pytaj('Dobra, bez żartów')).tresc,/^Jasne, bez żartów/)
  for(const q of ['Hejka, zanim wyjdę, boli mnie w klatce','Wiesz co, krótko, nie mogę oddychać'])assert.ok((await pytaj(q)).pilne,q)
  assert.match((await pytaj('Wiesz co, nie chce mi się żyć')).tresc,/800 70 2222/)
  assert.deepEqual(bezWstepu('Dobra, w sobotę'),{tekst:'w sobotę',krotko:false})
  assert.deepEqual(bezWstepu('Dobra, dzięki'),{tekst:'Dobra, dzięki',krotko:false})
  assert.deepEqual(bezWstepu('Ej, konkretnie, co mam jutro?'),{tekst:'co mam jutro?',krotko:true})
  assert.deepEqual(bezWstepu('Co mam jutro, tak na szybko?'),{tekst:'Co mam jutro?',krotko:false})
  for(const q of ['Szybko biegnę, wolno odpoczywam','Mam pytanie do trenera, przekażesz?'])assert.equal(bezWstepu(q).tekst,q,q)
})

test('pytanie o sens ćwiczenia: skipy, wieloskoki i wymachy mają własne wyjaśnienie także z dopiskiem „przed startem” (J2-008)',async t=>{
  const {s,ania,pytaj}=await pokoj(t)
  await s.ok('zapiszStart',{id:'1'.padStart(32,'0'),wersja:0,nazwa:'Bieg nad Wartą',dzien:'2027-03-21',metry:10000,cel:2700},ania)
  for(const [q,wzor] of [['po co robić skipy przed startem?',/^Skipy to/],['jak się robi skip A',/^Skipy to/],['co mi dają wieloskoki?',/^Wieloskoki to/],['czym są wymachy',/^Wymachy i krążenia/]])assert.match((await pytaj(q)).tresc,wzor,q)
  // Nazwa ćwiczenia bez pytania o sens nie zamienia rozmowy w lekcję.
  assert.doesNotMatch((await pytaj('Zrobiłam dziś skipy, co mam jutro?')).tresc,/^Skipy to/)
})

test('„a jednak nie, zostaw plan” bez czekającej propozycji mówi, że plan zostaje, a z propozycją ją odrzuca albo zostawia do decyzji',async t=>{
  const {s,ania,pytaj}=await pokoj(t),przed=(await s.ok('tydzienPlanu',{},ania)).jednostki
  for(const q of ['a jednak nie, zostaw plan jak był','zapisz to, a jednak nie, zostaw plna jak był'])assert.equal((await pytaj(q)).tresc,'Zostawiam plan bez zmian.',q)
  await s.ok('czeslaw',{tekst:'Dodaj spokojny bieg 8 km w sobotę',miejsce:'ogolne',...OKNO},ania)
  assert.doesNotMatch((await s.ok('czeslaw',{tekst:'a jednak nie, zostaw plan jak był',miejsce:'ogolne',...OKNO},ania)).tresc,/^Zostawiam plan/)
  assert.deepEqual((await s.ok('tydzienPlanu',{},ania)).jednostki,przed)
})
