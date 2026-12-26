// Wiedza ogólna: krótkie objaśnienia pojęć, bez danych osoby i bez ani jednego odczytu. Pod każdą kartą stoją publikacje, z których wynika.
// Karta mówi, co dane pojęcie znaczy, a nigdy, co ma zrobić ta konkretna osoba. Od tego są plan, trener i lekarz.
// Dostawa codex/astra-intelligence-foundation, po przeglądzie. Mapa dla ludzi: fundament/WIEDZA.md (powstaje z tego pliku, fundament/mapy.mjs).
import {plaski,zasadaTreningu} from './lokalne.mjs'
// id, dział, nazwa, kiedy pasuje, prosto, głębiej, kiedy się przydaje, granica, co się mierzy, publikacja, pewność dowodów, kolejne publikacje.
// Publikacja: sama liczba to rekord PubMed. pmc i doi stoją tam, gdzie rekordu PubMed nie dało się potwierdzić, a sam artykuł tak.
const wpisy=[
 ['energia','Fizjologia wysiłku','Systemy energetyczne',/system\w* energet|fizjologi\w* wysil|energia w wysil/,
 'Mięśnie korzystają z kilku źródeł energii naraz. Gdy przyspieszasz, zmienia się udział każdego z nich.',
 'Szlaki tlenowe i beztlenowe pracują razem od początku wysiłku. Ile daje każdy z nich, zależy od tego, jak długo i jak mocno biegniesz.',
 'gdy porównujesz sprint z biegiem ciągłym.','Z samego tempa tych udziałów nie odczytasz.','czas, intensywność, VO₂',11547894,'wysoka'],
 ['baza','Podstawy biegania','Baza tlenowa',/baz\w* tlen|spokojn\w* biegan|rozbiegan/,
 'Baza tlenowa to wytrzymałość, którą budują spokojne kilometry. Taki bieg pozwala zebrać czas na nogach i zostawia siły na trudniejsze dni.',
 'U sportowców z krajowej i światowej czołówki mniej więcej cztery treningi na pięć są spokojne, a jeden jest mocny. Dla początkujących to nie jest norma.',
 'gdy układasz zwykły tydzień biegania.','Ile takich kilometrów potrzeba, zależy od tego, od czego zaczynasz.','czas w strefach, odczuwany wysiłek',20861519,'umiarkowana'],
 ['cykle','Periodyzacja','Periodyzacja treningu',/periodyzac|mikrocykl|makrocykl|mezocykl/,
 'Periodyzacja to podział przygotowań na etapy. Każdy ma inny cel: najpierw na przykład wytrzymałość, a na końcu świeżość przed startem.',
 'Między etapami zmieniają się objętość, liczba mocnych treningów i to, jak bardzo przypominają one start. W samym tygodniu dni mocne przeplatają się z lekkimi.',
 'gdy układasz sezon pod konkretny termin.','Nie ma jednej długości etapu dobrej dla wszystkich.','tygodnie, objętość, rozkład intensywności',35418513,'umiarkowana'],
 ['strefy','Strefy intensywności','Strefy wysiłku',/stref\w* (intensyw|wysil|tetn)/,
 'Strefy to umowne przedziały wysiłku, od bardzo lekkiego do najmocniejszego. Ten sam numer może znaczyć co innego w dwóch zegarkach.',
 'Najprostszy podział ma trzy zakresy i opiera się na dwóch progach. Strefy liczone z tętna, z tempa i z odczucia nie muszą się ze sobą zgadzać.',
 'gdy wiadomo, jak strefy wyznaczono.','Numerów stref nie przenoś z jednej metody do drugiej.','tętno, tempo, odczuwany wysiłek',37462761,'wysoka'],
 ['wewnetrzne','Obciążenia','Obciążenie wewnętrzne',/obciazen\w* wewnetrz/,
 'Obciążenie wewnętrzne to reakcja organizmu na trening. Ten sam bieg jednego dnia bywa łatwy, a innego wyczerpujący.',
 'Mierzy się je na przykład tętnem albo własną oceną trudności. Każda z tych miar mówi o czymś trochę innym.',
 'gdy porównujesz podobne treningi tej samej osoby.','Żaden pojedynczy wskaźnik nie przewidzi urazu.','RPE, tętno',37071283,'umiarkowana',29345524],
 ['zewnetrzne','Obciążenia','Obciążenie zewnętrzne',/obciazen\w* zewnetrz/,
 'Obciążenie zewnętrzne to sama wykonana praca, na przykład dystans i czas biegu.',
 'Na rowerze będą to czas i moc. Jak bardzo trening męczy, widać dopiero obok reakcji organizmu, czyli tętna albo własnej oceny.',
 'gdy porównujesz treningi w tej samej dyscyplinie.','Kilometr na rowerze i kilometr biegu to nie to samo.','metry, sekundy, waty',37071283,'umiarkowana'],
 ['sen','Regeneracja','Sen i regeneracja',/regeneracj|sen sportow|odpoczyn(ek|ku)/,
 'Regeneracja to czas, w którym organizm wraca do gotowości po wysiłku. Pomagają sen, jedzenie i zwykły odpoczynek, a w planie także najlżejszy bieg tygodnia.',
 'Potrzeba snu i tempo odzyskiwania sił różnią się między ludźmi. Więcej niż jeden wynik mówi własny trend, oglądany razem z treningiem.',
 'gdy planujesz odpoczynek między treningami.','Wynik z zegarka nie rozpoznaje zaburzeń snu i nie decyduje o starcie.','czas snu, samopoczucie, RPE',33144349,'wysoka',29345524],
 ['interwaly','Trening interwałowy','Interwały i przerwy',/interwal|przerw\w* (miedzy )?odcink/,
 'W interwałach powtarzasz mocne odcinki rozdzielone odpoczynkiem. Dzięki przerwie następny odcinek może być tak samo dobry.',
 'O tym, co daje taki trening, decydują razem długość i tempo odcinków, długość przerw, liczba powtórzeń i podział na serie.',
 'gdy czytasz rozpiskę treningu odcinkowego.','Średnia z całego treningu nie powie, jak wyszły powtórzenia.','czas odcinka, tempo, przerwy, liczba serii',23539308,'wysoka'],
 ['prog','Trening progowy','Próg mleczanowy',/\bprog(u|iem|i|ow)?\b|prog\w* mleczan|(trening|bieg|temp)\w* progow/,
 'Próg mleczanowy to wysiłek, od którego mleczanu we krwi zaczyna wyraźnie przybywać. Trening progowy to równa, kontrolowana praca w jego okolicy.',
 'Wynik zależy od przebiegu testu i od sposobu liczenia, więc dwie metody mogą wskazać dwa różne tempa.',
 'gdy porównujesz dwa testy zrobione tą samą metodą.','Progu nie wyznaczam z jednego biegu ani z wieku. Do tego potrzebny jest test.','mleczan, tempo lub moc, tętno',30427900,'umiarkowana',37462761],
 ['dlugi','Długie wybiegania','Długi bieg',/dlug\w* (wybiegan|bieg)|wybieganie/,
 'Długi bieg to najdłuższy spokojny trening tygodnia. Jaki jest długi, zależy od tego, ile biegasz na co dzień.',
 'Spokojne tempo pozwala zebrać dużo czasu w ruchu. Ile taki bieg kosztuje, zależy od tempa i od wytrenowania.',
 'gdy szukasz w tygodniu miejsca na długi bieg.','Nie ma jednej liczby kilometrów dobrej dla każdego.','czas, dystans, RPE',20861519,'umiarkowana'],
 ['taper','Przygotowanie do zawodów','Tapering',/taper|redukcj\w* (objetosci|obciazen) przed/,
 'Tapering to lżejszy czas tuż przed zawodami. Biegasz mniej, żeby odzyskać świeżość i nie stracić formy.',
 'W zbiorczej analizie badań najlepiej wypadło zmniejszenie objętości bez rezygnowania z szybszych odcinków i z liczby treningów.',
 'gdy do zawodów zostało kilka tygodni.','Ile i jak długo odpuszczać, zależy od wcześniejszych treningów.','objętość, częstotliwość, intensywność',17762369,'umiarkowana'],
 ['tempo','Strategia startowa','Rozłożenie tempa',/pacing|negative split|strategi\w* start|rozlozeni\w* temp/,
 'Strategia tempa to plan rozłożenia sił na trasie. Negative split znaczy, że druga połowa jest szybsza od pierwszej.',
 'W maratonie i półmaratonie wiedeńskim biegacze na ogół zwalniali z każdym odcinkiem, a lepsi biegli równiej. To obserwacja, a nie dowód, że każdy powinien biec tak samo.',
 'gdy oglądasz międzyczasy po starcie.','Nie ma jednego podziału najlepszego dla wszystkich.','międzyczasy, tempo, przewyższenie','pmc:PMC10771621','umiarkowana'],
 ['sila','Trening siłowy','Progresja siłowa',/trening\w* silow|progresj\w* silow/,
 'Trening siłowy to ćwiczenia z oporem: ciężarem ciała, gumą albo hantlami. Progresja to stopniowe podnoszenie wymagań, na przykład o kilka powtórzeń albo trochę większy ciężar.',
 'Ciężar, liczba serii i powtórzeń oraz przerwy zależą od celu. Siła, moc i wytrzymałość mięśni potrzebują innego ustawienia.',
 'gdy porównujesz tę samą wersję ćwiczenia.','To zasady dla zdrowych dorosłych, a nie plan rehabilitacji.','serie, ciężar, powtórzenia, odpoczynek',19204579,'wysoka'],
 ['uzupelnienie','Trening uzupełniający','Trening uzupełniający',/cross.?training|trening\w* (uzupeln|przekroj)|\brower\w*\b.*\bbiega(cz|ni)|\bbiega(cz|ni)\w*\b.*\brower/,
 'Trening uzupełniający to inna dyscyplina obok biegania. Na rowerze popracujesz nad wydolnością bez uderzania stopami o ziemię.',
 'Część efektów jest wspólna, a część zostaje przy danym ruchu. W małych badaniach bieganie i rower podobnie poprawiały wydolność, ale to słabe dowody.',
 'gdy chcesz urozmaicić tydzień.','Roweru nie przeliczam na kilometry biegu.','czas, moc, RPE, rodzaj aktywności','doi:10.3389/fspor.2026.1843803','ograniczona'],
 ['moc','Rower','Moc krytyczna',/moc\w* krytycz|krytyczn\w* moc/,
 'Moc krytyczna to granica między wysiłkiem, który da się długo utrzymać, a takim, który szybko się kończy. Liczy się ją z kilku prób o różnej długości.',
 'Powyżej tej granicy zapas pracy jest ograniczony. Moc krytyczna i FTP powstają z różnych metod, więc nie zamieniaj jednej na drugą.',
 'gdy masz kilka jazd próbnych z pomiarem mocy.','Jedna zwykła jazda nie wystarczy, żeby ją policzyć.','waty, czas, praca powyżej granicy',32899777,'umiarkowana'],
 ['sala','Trening w pomieszczeniach','Ciepło na trenażerze',/\b(ciepl|gorac|upal|chlodz|wiatrak)\w*\b.*\b(trenazer|biezni|sal[aieą]?\b|pomieszcz)|\btrenazer\w*\b.*\b(ciepl|gorac|chlodz|wiatrak)|trening\w* (w pomieszczeni|w sali|indoor|na trenazer)/,
 'W ciepłym pomieszczeniu ta sama moc kosztuje więcej wysiłku. Zadbaj o wiatrak, picie i możliwość przerwy.',
 'Organizm musi wtedy jednocześnie pracować i się chłodzić. Zanim porównasz dwa treningi przy tej samej mocy, sprawdź, czy warunki były podobne.',
 'gdy trenujesz na trenażerze albo na bieżni.','To ogólne zasady ćwiczenia w cieple, a nie porada medyczna.','temperatura, moc, czas, RPE',26002286,'umiarkowana'],
 ['jedzenie','Żywienie sportowe','Żywienie wokół treningu',/zywieni\w* sport|odzywiani\w* (w sporcie|okolotrening)/,
 'W żywieniu sportowym liczy się to, co jesz i pijesz, ile oraz kiedy względem treningu.',
 'Im dłuższy i mocniejszy wysiłek i im bliżej następny trening, tym ważniejsze jest uzupełnienie energii i płynów.',
 'gdy planujesz posiłki przed treningiem i po nim.','Jadłospis, alergie i choroby omów z dietetykiem albo lekarzem.','czas wysiłku, odstęp między treningami, tolerancja',26891166,'wysoka'],
 ['buty','Sprzęt','Obuwie biegowe',/obuwi|but\w* (do bieg|biegow)|\bbut(y|ow|ami)?\b.*\b(zapobieg|chroni)/,
 'Sam rodzaj buta nie chroni przed urazem. Badania nie wskazują jednego typu, który byłby wyraźnie bezpieczniejszy.',
 'Badania różnie rozumieją uraz i obejmują różnych biegaczy, więc pewność takich porównań jest mała.',
 'gdy czytasz obietnice producentów.','Butów nie dobieram na ból. Z bólem idź do lekarza albo fizjoterapeuty.','rodzaj obuwia, liczba kilometrów',35993829,'ograniczona'],
 ['pomiar','Interpretacja danych','Powtarzalność pomiaru',/powtarzalno|blad pomiar|wiarygodno\w* (zegarka|pomiar)/,
 'Powtarzalność mówi, czy w podobnych warunkach czujnik pokazuje podobny wynik. Czujnik może być powtarzalny i mimo to stale się mylić.',
 'Trafność sprawdza się wobec dokładniejszego przyrządu, a powtarzalność między kolejnymi próbami. Po zmianie czujnika nie porównuj wyników wprost.',
 'gdy dwa zegarki pokazują co innego.','Badanie jednego czujnika nie mówi nic o innych.','błąd względny, zgodność, czas pomiaru',37474743,'wysoka']
]
export const wiedza=Object.freeze(wpisy.map(([id,dzial,nazwa,,prosto,glebiej,kiedy,ograniczenia,metryki,ref,pewnosc,...inne])=>Object.freeze({
 id,dzial,nazwa,prosto,glebiej,kiedy,ograniczenia,metryki,pewnosc,przejrzano:'2026-12-26',
 // Oznaczenie, a nie adres: silnik nie zna adresów sieciowych. Odnośnik z trzech dozwolonych miejsc składa ekran (widok-czeslawa.mjs).
 zrodla:Object.freeze([ref,...inne].map(n=>typeof n==='number'?'pubmed:'+n:n))
})))
// O tych treningach Wiesław od dawna mówi swoimi słowami. Karta dokłada pod spodem szerszy opis i publikacje.
const SWOIMI_SLOWAMI=new Set(['interwaly','dlugi','baza'])
// Pytanie o siebie, o konkretny dzień, o plan albo o zdrowie nie jest pytaniem o pojęcie. Odpowiadają na nie reguły, które widzą dane.
const O_SOBIE=/\b(moj|moje|mam|u mnie|jego\b|jej\b|bol|leczen|uraz|zdiagnoz|leki|chorob|zgod|prywat|zapisz|ustaw|przesun|usun|zapamietaj|zamien|recept|kontuzj)|\b(dzis|jutr|pojutrz|wczoraj|przedwczoraj|poniedzial|wtor|srod|czwart|piat(?=ek|ku|ki|kow)|sobot|niedziel)|\bplan(u|ie|em|y)?\b|\btydzien|\btygodni/
const DOPYTANIE=/^(a |to |i |no )*(mozesz |wyjasnij |opowiedz |powiedz |podaj |pokaz |daj )?(mi )?(jakies )?(jeszcze )?(wyjasnic |o tym )?(dokladniej|szerzej|wiecej|prosciej|zrodl|skad|z czego wynika|rozwin|po ludzku|nie rozumiem)\w*( [\w-]+){0,3}$/
const PYTA=/\b(co (to|oznacza|znaczy|daj)|jak (dziala|wyjasn|rozumiec)|czym (jest|sa)|po co|wyjasnij|wytlumacz|definicj|opowiedz (mi )?o|na czym polega|co kryje|edukacja|czym sie rozni|czy .+ (tym samym|to samo|wazn[yae]|potrzebn[yae])|czy .+ (zapobieg|chroni))/
// kanon: zdanie po normalizacji (jezyk.mjs). swoimi: false dla trenera, bo „szczegóły ustala trener” to nie zdanie do niego.
// Zwraca {id,poziom,tresc} albo null. poprzedni: pojęcie z poprzedniej wiadomości, do „rozwiń” i „skąd to wiadomo”.
export function edukacja(tekst,poprzedni=null,{kanon=tekst,swoimi=true}={}){
 const t=plaski(tekst).replace(/[.,!?…;:„”"]+/g,' ').replace(/\s+/g,' ').trim()
 if(O_SOBIE.test(t)&&!/\b(zapobieg|chroni)\w*\b.*\b(kontuz|uraz)/.test(t))return null
 const dalszy=Boolean(poprzedni)&&DOPYTANIE.test(t)
 const temat=dalszy?poprzedni:/^(a )?zewnetrzn\w*$/.test(t)&&poprzedni==='wewnetrzne'?'zewnetrzne':PYTA.test(t)?wpisy.find(w=>w[3].test(t))?.[0]:null
 const w=temat&&wiedza.find(x=>x.id===temat)
 if(!w)return null
 const poziom=dalszy&&/zrodl|skad|z czego wynika/.test(t)?'zrodla':dalszy&&!/prosciej|po ludzku|nie rozumiem/.test(t)?'glebiej':'prosto'
 const wlasne=!dalszy&&swoimi&&SWOIMI_SLOWAMI.has(w.id)?zasadaTreningu(kanon)?.tresc:null
 return {id:w.id,poziom,tresc:poziom==='zrodla'?'To ogólna wiedza sportowa, a nie Twoje dane. Publikacje masz pod odpowiedzią. Pewność dowodów: '+w.pewnosc+'.'
  // Granicę karta mówi raz, przy pierwszej odpowiedzi. Pytanie o różnicę albo o szczegóły dostaje od razu obie części.
  :wlasne??(dalszy?w[poziom]:w.prosto+(/szczegol|zaawans|\bftp\b|czym sie rozni/.test(t)?' '+w.glebiej:' '+w.ograniczenia))}
}
