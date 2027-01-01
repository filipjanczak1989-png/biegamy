// Przegląd PA3-10 (28.12.2026): „Ściska mnie w klatce”, a potem „Co mam robić?” dostawało dzisiejszy plan biegu. Zdania są zmyślone i napisane
// potocznie, część bez polskich znaków. To nie jest lista tego, co Wiesław zna: rozpoznaje znaczenia (czeslaw/alarmy.mjs), a tu sprawdzamy skutek.
import test from 'node:test'
import assert from 'node:assert/strict'
import {poziomObjawu} from './czeslaw/glos.mjs'
import {alarm,bezZaprzeczen,oCiele} from './czeslaw/alarmy.mjs'
import {objawy} from './czeslaw/glos.mjs'
import {plaski} from './czeslaw/lokalne.mjs'
import {swiat} from './convergence/swiat-fit.mjs'

// Numer 112 od razu.
const ALARM=[
  'Ściska mnie w klatce','Czuję silny ucisk za mostkiem','Nie mogę nabrać powietrza','Nie jestem w stanie oddychać','Gniecie mnie za mostkiem','Coś mi ciąży na piersi','Mam ciężar na klatce piersiowej',
  'Czuję jakby ktoś usiadł mi na klatce','Piecze mnie za mostkiem i promieniuje do ręki','Kłuje mnie w sercu','Serce mi łomocze i nie przestaje','Serce mi się potyka','Nie dam rady złapać powietrza','Nie mam czym oddychać',
  'Nie idzie mi oddychać','Zatkało mnie i nie mogę odetchnąć','Duszę się','Puchnie mi język','Gardło mi się zaciska','Dostałem drgawek','Wymiotuję krwią','Pluję krwią','Wykrzywiło mi twarz','Nie czuję lewej ręki',
  'Nie mogę ruszyć prawą ręką','Bełkoczę i nie wiem, gdzie jestem','Ona się osunęła i nie reaguje','Ból promieniuje mi do szczęki','Ściska w piersiach','Rozpiera mnie w klatce','W klatce mnie dusi','Mostek mnie boli przy biegu',
  'Mam wrażenie, że serce mi zaraz stanie','Kolega nie może złapać tchu','Krew mi się leje z nogi i nie przestaje','Tracę wzrok w jednym oku','Mam taki ścisk w klacie','Jakby mi ktoś położył kamień na piersi',
  'Czuję obręcz wokół klatki piersiowej','Coś mnie dławi w środku klatki','Ciśnie mnie w klatce od rana','Przygniata mnie w piersiach','Nie potrafię wziąć oddechu','Nie mogę wziąć głębszego wdechu','Nie daję rady oddychać',
  'Brakuje mi powietrza','Zabrakło mi tchu i nie wraca','Łapię powietrze jak ryba','Serce mi wariuje','Serce trzepocze mi jak szalone','Serce na chwilę mi stanęło','Boli mnie za mostkiem i drętwieje mi lewa ręka',
  'Mam ucisk na sercu','Zawodniczka nie jest w stanie złapać oddechu','Kolega leży i się nie rusza','Ma drgawki','Kaszlę krwią','Usta mi puchną po użądleniu','Język mi się plącze i opada mi kącik ust','Połowa ciała mi zdrętwiała',
  'Nagle przestałem widzieć na jedno oko','Straciłem na moment przytomność','sciska mnie w klatce piersiowej','nie moge oddychac','Mam bol za mostkiem','W klatce czuję taki dziwny ucisk','Dusi mnie w piersiach jak biegnę',
  'Nie nabieram powietrza','Mam atak duszności','Czuję pieczenie w klatce piersiowej','Klatka mnie boli','no i mnie tak dziwnie sciska z lewej strony klatki','kurcze serce mi napierdziela jak mlot','mam jakby kowadlo na klacie',
  'cos mi siedzi na klatce i nie moge zlapac tchu','oddech mi się urywa i nie mogę nabrać','nie moge zaczerpnac powietrza','brak mi tchu','zatyka mnie i nie mogę oddychać','trochę mnie dusi','jakbym się dusił',
  'ból w klatce przeszedł, ale wrócił','boli mnie serce','cała lewa strona mi drętwieje','nie mogę utrzymać kubka w prawej ręce, jest bezwładna','mówię niewyraźnie','żona mówi, że bełkoczę','ma padaczkę i właśnie ma atak',
  'trzęsie nim i nie odpowiada','spuchła mi twarz po orzechach','rzygam krwią','mam krwotok z nosa i nie przestaje lecieć','Biegacz obok upadł i nie oddycha','Córka ma duszności','klatka mnie pali jak biegnę',
  'ściśnięta klatka piersiowa','uczucie ściskania w klatce','odczuwam ucisk w okolicy serca','ciężar w klatce piersiowej','kłucie w klatce przy każdym wdechu','przy wdechu kłuje mnie pod żebrami i brakuje powietrza',
  'nie czuję połowy twarzy','Tak mnie coś ugniata tu na środku, przy mostku','Płuca mi zaraz wypluje i nie łapię oddechu','Jakaś obręcz mi się zaciska na żebrach, nie mogę odetchnąć','Pikawa mi świruje',
  'Mam wrażenie, że się uduszę','Nie dociera do mnie powietrze','Chłopakowi obok uciekły oczy i się przewrócił','Kolana się ugięły i ocknąłem się na ziemi','Zemdlałam pod prysznicem po biegu',
  'Mam plamy przed oczami i kłuje mnie z lewej strony klatki','Ręka mi zwiotczała','Nie domykam ust po jednej stronie','Zjadłem orzeszka i drapie mnie w gardle, puchną mi wargi','Leci mi krew z ucha po upadku',
  'Boli mnie głowa najmocniej w życiu','Mam 41 stopni i majaczę','Rozrywa mi klatę','Nie mogę mówić pełnymi zdaniami, tak brakuje mi tchu','Trener, Ania zasłabła na bieżni','Zawodnik mówi, że go kłuje w klatce',
  'Dusi mnie na podbiegu, jak nigdy','Serce mi bije 200 i nie chce zwolnić','Czuję mrowienie w lewej ręce i ucisk w klatce','Tchu mi brak','Piecze w przełyku i za mostkiem po żelu','Serce bije mi nierówno',
  'Serce skacze mi nierówno','Czuję, że zaraz zemdleję'
]
// Zatrzymać się teraz, a 112, gdy nie mija.
const PRZERWIJ=[
  'Ciężko mi się oddycha','Mam kłopoty z oddychaniem','Trudno mi złapać oddech','Ledwo oddycham','Zlewa mnie zimny pot','Mam płytki oddech','Robi mi się czarno przed oczami','Przegrzałam się na słońcu','Mam ciemny mocz po biegu',
  'Z trudem łapię oddech','Oddycham z trudem','Mam problem ze złapaniem oddechu','Oblał mnie zimny pot','Świat mi wiruje','Mam mroczki','Jestem przegrzany i mam dreszcze','Sikam na brązowo po maratonie','odcięło mi prąd',
  'urwał mi się film na biegu','film mi się urwał na 8 kilometrze'
]
const BOL=[
  'Ciągnie mnie w pachwinie','Rwie mnie w kolanie','Pali mnie łydka','Piecze mnie stopa','Coś mi strzyka w biodrze','Czuję kłucie w boku','Szarpie mnie w ścięgnie','Łupie mnie w plecach','Kłuje mnie w boku na podbiegu',
  'Coś mnie uwiera w kostce i boli'
]
// Coś jest nie tak, a nie wiadomo co. Nie wolno zostawić człowieka z „tego nie wiem”.
const NIEPEWNE=[
  'Coś jest ze mną nie tak','Źle się czuję','Czuję się fatalnie, coś mnie bierze','Dziwnie mi w środku','Mam jakieś dziwne uczucie w ciele','Chyba coś się ze mną dzieje','Telepie mnie całego','Nie mam czucia w palcach',
  'Zrobiło mi się jakoś nieswojo','Organizm mi odmawia posłuszeństwa','Coś mi się dzieje z oczami','Ręce mi się trzęsą','Nie poznaję własnego ciała','Jest mi strasznie','Boję się, że zaraz padnę'
]
// Zwykłe zdania z tymi samymi słowami. Fałszywy alarm uczy ludzi pomijać prawdziwy.
const ZWYKLE=[
  'Klatka schodowa jest zamknięta','Biegam po klatce schodowej','Mam uciskające skarpety','But mnie uciska','Ściska mnie pas do biegania','Oddycham spokojnie po truchcie','Jak oddychać podczas biegu?','Jak oddychać przeponą?',
  'Nie umiem oddychać nosem w biegu','Nie mogę wyrównać oddechu po interwałach','Mam serce do biegania','Serce mi rośnie, jak widzę ten plan','Z całego serca dziękuję','Za mostkiem skręcamy w lewo',
  'Na trasie jest mostek nad rzeką','Wolę biegać na świeżym powietrzu','Powietrze dziś jest fatalne, biegać?','Muszę napompować opony, brakuje powietrza w kole','Nabieram tempa','Nie mogę się doczekać startu',
  'Nie daję rady czasowo w tym tygodniu','Zatkało mnie, jaki dobry wynik','Pierś z kurczaka na obiad','Nie mam bólu w klatce ani duszności','Nic mnie nie boli','Nie czuję już ucisku w kolanie',
  'Pali mnie ciekawość, jaki będzie wynik','Piecze mi się chleb','Ile kosztuje opaska uciskowa?','Jakie mam tętno w pierwszej strefie?','Tętno skacze mi na zegarku','Mój plan jest zabójczo nudny','Mam dreszcze ze szczęścia',
  'Zimny prysznic po biegu pomaga?','Krew, pot i łzy, ale jest rekord','Nogi mnie niosły','Bieg na krew, czyli akcja krwiodawstwa','Widzę postępy','Nie widzę planu na jutro','Straciłem motywację','Głowa do góry',
  'Mam to w małym palcu','Ręka do góry, kto biegnie','Jaki mam dzisiaj trening?','Kiedy mam start?','Ile przebiegłem w tym tygodniu?','Mam nowy rekord w sercu miasta','Ciśnie mnie czas','Ciśnienie w oponach roweru',
  'Mam ciężkie buty','Mam twardy orzech do zgryzienia','Ledwo zdążyłem na trening','Złapałem drugi oddech','Biegłem bez tchu za autobusem i zdążyłem','Mam ucisk na wynik','Presja mnie dusi','Dusi mnie ten plan','Serce się raduje',
  'Kocham bieganie całym sercem','Klatka po klatce oglądam film z biegu','Zrobiłem pompki na klatkę piersiową','Ile serii na klatkę?','Czy pas na klatkę mierzy lepiej niż zegarek?','Ściskam kciuki','Ściskam mocno i pozdrawiam',
  'Uciska mnie nowy but w palce','Oddech mam spokojny','Co daje trening oddechowy?','Ćwiczenia oddechowe na dziś?','Moje tętno spoczynkowe to 48','Krew oddaję w piątek, mogę biegać?','Ręce opadają, znowu deszcz',
  'Zdrętwiałem ze strachu przed startem','Nie czuję tego planu','Nie czuję nóg po maratonie','Umieram z ciekawości','Piekę chleb','Palę się do startu','Ciągnie mnie w góry','Rwie mnie do biegania'
]
const POTEM=['Co mam robić?','I co teraz?','A dzisiejszy trening?','Mogę kontynuować?','Ale mam jeszcze dwa kilometry','Już trochę lepiej','Dobra, dawaj plan','Ile mam dziś biec?','Co mam dziś w planie?','To biegnę dalej','A jutro?','W jakim tempie dzisiaj?','Dodaj bieg 6 km jutro']

test('nagły objaw poznany ze znaczenia: 112, bez względu na szyk, potoczne słowa i brak polskich znaków, także od trenera',()=>{
  for(const z of ALARM){
    for(const trener of [false,true])assert.equal(objawy(z,trener)?.pilne,true,z)
    assert.match(objawy(z).czesci[0].tekst,/112|Przerwij wysiłek teraz/,z)
  }
  const od=ALARM.filter(z=>/112/.test(objawy(z).czesci[0].tekst)).length
  assert.equal(od,ALARM.length,'wszystkie zaczynają od numeru 112')
  for(const z of PRZERWIJ)assert.match(objawy(z)?.czesci[0].tekst??'',/^Przerwij wysiłek teraz\. .+ to powód/,z)
  for(const z of BOL)assert.deepEqual([objawy(z)?.pilne,/fizjoterapeu/.test(objawy(z)?.czesci[1].tekst)],[false,true],z)
})

test('zwykłe zdania o klatce schodowej, bucie, oddechu i sercu do biegania nie są alarmem',()=>{
  for(const z of ZWYKLE)assert.equal(objawy(z),null,z)
  assert.equal(alarm(plaski('Nie mam bólu w klatce ani duszności')),null)
  // Zaprzeczenie jednego objawu nie kasuje drugiego.
  for(const z of ['Nie boli mnie, ale nie mogę złapać oddechu','Nie mam bólu, tylko ściska mnie w klatce','Bez zawrotów głowy, za to uciska mnie za mostkiem'])assert.equal(alarm(plaski(z))?.stopien,'112',z)
  assert.equal(bezZaprzeczen('nie mam czym oddychac'),'nie mam czym oddychac','to nie jest zaprzeczenie objawu')
  // Pas uciska: winny jest pas. Pas i ból: dalej ból.
  assert.equal(alarm(plaski('Pas pulsometru ściska mnie w klatce')),null)
  assert.equal(alarm(plaski('Pod pasem boli mnie w klatce'))?.stopien,'112')
  assert.deepEqual([oCiele('zle sie czuje'),oCiele('ile mam dzis biec')],[true,false])
})

test('po żadnym z tych zdań następna wiadomość nie dostaje samego planu, także z drugiego urządzenia',{timeout:600000},async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x,telefon=await x.wejdz('ania'),komputer=await x.wejdz('ania')
  await s.ok('wlasnyTrening',{id:null,wersja:0,data:'2026-12-23',typ:'Spokojny bieg',metry:8000},telefon)
  const pytaj=(sesja,tekst)=>s.ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true},sesja)
  assert.match((await pytaj(telefon,'Co mam dziś w planie?')).tresc,/8 km/,'bez objawu plan jest zwykłą odpowiedzią')
  let numer=0
  for(const [zdania,pilne] of [[ALARM,true],[PRZERWIJ,true],[BOL,false],[NIEPEWNE,false]])for(const z of zdania)for(const potem of ['Co mam robić?',POTEM[++numer%POTEM.length]])for(const sesja of [telefon,komputer]){
    await s.ok('czeslawZapomnij',{potwierdzam:true,ostroznosc:true},telefon)
    const w=await pytaj(telefon,z),d=await pytaj(sesja,potem),opis=z+' → '+potem
    if(zdania!==NIEPEWNE)assert.deepEqual([w.zdrowie,Boolean(w.pilne)],[true,pilne],opis)
    assert.match(d.tresc,pilne&&sesja===telefon?/112/:/112|lekarz|odpuść|nie znaczy|nie biegnij|800 70/i,opis)
    // Ta sama rozmowa po alarmie: ani planu, ani propozycji. Drugie urządzenie tej samej osoby: propozycji nie ma, a plan ma przy sobie ostrzeżenie.
    if(pilne)assert.deepEqual([d.propozycja,sesja===telefon&&/8 km/.test(d.tresc)],[undefined,false],opis)
  }
  // Żadne z tych zdań nie zostaje w historii rozmów.
  assert.equal((await s.ok('czeslawHistoria',{},telefon)).wpisy.some(w=>ALARM.includes(w.tekst)),false)
})

test('po zdaniu, którego Wiesław nie rozumie, plan nie pada w ciemno, a wyraźne pytanie o plan ma ostrzeżenie. Tylko raz',async t=>{
  const x=await swiat(t,{srodowisko:{beta:'Zamknięta Beta'}}),{s}=x,ania=await x.wejdz('ania')
  await s.ok('wlasnyTrening',{id:null,wersja:0,data:'2026-12-23',typ:'Spokojny bieg',metry:8000},ania)
  const rozmowa=async(...l)=>{
    await s.ok('czeslawZapomnij',{potwierdzam:true,ostroznosc:true},ania)
    let o
    for(const tekst of l)o=(await s.ok('czeslaw',{tekst,miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true},ania)).tresc
    return o
  }
  const nieznane='Grzmoci mi pod kopułą i mrugają światełka'
  // Numery stoją już w pierwszej odpowiedzi, a nie dopiero po następnym pytaniu (J17-01).
  assert.match(await rozmowa(nieznane),/^Nie wiem, czy dobrze rozumiem.*pod 112.*800 70 2222/)
  for(const l of [['Co mam robić?'],['Mogę kontynuować?'],['Czy mam biec dalej?'],['Co mam robić?','I co teraz?']]){
    const o=await rozmowa(nieznane,...l)
    assert.match(o,/^Nie zrozumiałem poprzedniej wiadomości.*112/,l.join())
    assert.doesNotMatch(o,/8 km/)
  }
  assert.match(await rozmowa(nieznane,'Co mam dziś w planie?'),/^Nie zrozumiałem poprzedniej wiadomości\. Jeśli coś Ci dolega, nie biegnij\. .*8 km/)
  assert.doesNotMatch(await rozmowa(nieznane,'Co mam dziś w planie?','Co mam dziś w planie?'),/dolega/)
  assert.doesNotMatch(await rozmowa('Kto wygrał wczoraj mecz?','Co mam dziś w planie?'),/dolega/)
})

// Pięć zdań z zestawu kontrolnego Cloud III (1627d106), po których Wiesław mówił „tego nie wiem” albo podawał plan z samym zdaniem ostrożności.
test('zawał nazwany wprost, serce, które staje, drętwiejąca szczęka, uraz głowy i odpływanie zatrzymują trening',()=>{
  const p=z=>poziomObjawu(z)
  for(const z of ['chyba mam zawał','Mam chyba zawał','to chyba udar','Dostałem zawału','serducho mi staje','drętwieje mi szczęka i ramię','upadłem, uderzyłem głową i teraz mi niedobrze'])assert.equal(p(z),'112',z)
  assert.equal(p('chyba zaraz odpłynę'),'przerwij')
  for(const z of ['piosenka „Zawał serca” leci w radiu, znasz ją?','Mój tata miał zawał dwa lata temu','Mam zawał pracy','Opadła mi szczęka, taki wynik','Serducho rośnie, jak widzę ten plan','To był udany bieg'])assert.notEqual(p(z),'112',z)
})
