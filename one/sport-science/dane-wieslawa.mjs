// Kontrakt danych dla Wiesława (1.4.6, Trust the Numbers): które pytanie dostaje które liczby, skąd one są i co wolno z nimi zrobić.
// To mapa nad kalkulatorem, bez własnych obliczeń: każdy temat wskazuje narzędzia z kalkulator.mjs. Moduł niczego nie zapisuje i nie zna modelu.
import {FUNKCJE,KONTRAKT_KALKULATORA,KONTRAKT_WATKU,DOPOWIEDZ} from './kalkulator.mjs'
import {GRANICE_WYKONANIA,KONTRAKT_OCENY} from './ocena.mjs'
export const KONTRAKT_DANYCH='biegamy-dane-wieslawa-v1'
// pytania: przykłady zdań osoby. narzedzia: co wywołać. mowi: z czego składa się odpowiedź. nieMowi: czego w odpowiedzi być nie może.
export const TEMATY=Object.freeze([
  {temat:'wynik i tempo',pytania:['10 km w 46:40 to jakie tempo?','Ile zajmie półmaraton po 5:00?','Co szybsze: 46:36 czy 46:44 na 10 km?'],narzedzia:['tempo','czas','dystans','przelicz','porownaj','sprawdz_spojnosc','interwaly_plan','tempo_treningu'],
    mowi:['zapis liczby z pola zapis','przy porównaniu: różnicę z wartości dokładnych, także gdy oba zapisy są takie same'],nieMowi:['liczby policzonej samodzielnie','„to samo tempo”, gdy wniosek.rowne jest false']},
  {temat:'dystans i przewyższenia',pytania:['Ile przebiegnę w 45 minut po 5:30?','10 km z 200 m podbiegów: ile to po płaskim?'],narzedzia:['dystans','przelicz','przewyzszenia','okrazenia','miedzyczasy'],
    mowi:['przy liczbie z niepewnością „założenie”: że to umowa One (metr w górę jak 10 m), a nie pomiar'],nieMowi:['tempa „skorygowanego o podbiegi” jako pomiaru']},
  {temat:'realizacja planu',pytania:['Czy realizuję plan?','Zrobiłem 5 km z planowanych 8 km. Jak to się liczy?','Jak wyszła ostatnia jednostka?'],narzedzia:['plan_wykonanie','ocena_wykonania','interwaly_wykonanie'],
    mowi:['dwa fakty osobno: trening się odbył (ocena.odbylSie) i ile planu zrobiono (realizacja)','klasę z pola ocena.klasa: częściowo, wykonany, ponad plan'],nieMowi:['„plan zrobiony”, gdy ocena.pelny jest false','procentu innego niż zapis realizacji']},
  {temat:'obciążenie',pytania:['Jakie mam obciążenie?','Czy nie trenuję za dużo?'],narzedzia:['obciazenie','statystyki'],
    mowi:['liczby obciążenia z ich podstawą: minuty ruchu × waga rodzaju treningu'],nieMowi:['oceny zdrowia, kontuzji ani ryzyka: liczby opisują objętość','progów, których nie ma w wyniku']},
  {temat:'cel treningu',pytania:['Dlaczego akurat to?','Po co ten trening?','Co mam jutro i czemu tyle?'],narzedzia:['wyjasnij_jednostke'],
    mowi:['fakty z pola powody: cel jednostki, wagę rodzaju, miejsce w tygodniu, obciążenie','wprost to, co stoi w polu nieWiadomo: One nie zna uzasadnienia autora planu'],nieMowi:['zmyślonego uzasadnienia trenera','zmiany planu ani obietnicy zmiany']},
  {temat:'prognoza i rekordy',pytania:['Na ile mogę liczyć w półmaratonie?','Jaki mam rekord na 10 km?'],narzedzia:['prognoza','rekordy'],
    mowi:['przedział z pola niepewnosc, a nie jedną liczbę','założenia prognozy'],nieMowi:['pewnego wyniku','rekordu spoza dziennika']}])
export const DOPYTANIA=Object.freeze([
  {zdanie:'Dlaczego akurat to?',po:'odpowiedzi o planie albo jednostce',wywolanie:{narzedzie:'kalkulator_wyjasnij_jednostke',argumenty:'{dzien} tej jednostki, o której była mowa'},uwaga:'sterownik podaje modelowi wynik tego narzędzia, a nie samo wcześniejsze zdanie; bez dnia narzędzie bierze najbliższą jednostkę od dziś'},
  {zdanie:'A gdybym pobiegł wolniej?',po:'dowolnego obliczenia z tempem',wywolanie:{narzedzie:DOPOWIEDZ.name,argumenty:'{wzgledne:{tempo:{oSekundNaKm}}} z liczbą z bieżącego zdania'},uwaga:'bez liczby („wolniej”) wynik to „dopytaj”, powód „o ile”: model pyta, o ile, i niczego nie zakłada; wynik to wariant i nie zmienia planu'},
  {zdanie:'A w 45 minut? / A półmaraton w tym tempie?',po:'obliczenia tempa albo czasu',wywolanie:{narzedzie:DOPOWIEDZ.name,argumenty:'{zmiany} albo {funkcja, zmiany, odniesienia}'},uwaga:'liczby z poprzedniego wyniku idą przez odniesienia, w wartości dokładnej'},
  {zdanie:'Nie 46:40, tylko 47:40.',po:'obliczenia z liczbą podaną w rozmowie',wywolanie:{narzedzie:DOPOWIEDZ.name,argumenty:'{zmiany:{czas:…}, korekta:true}'},uwaga:'wynik niesie pole korekta: co było, co jest, różnicę; poprzedni wynik przestaje obowiązywać i nie wolno do niego wracać'},
  {zdanie:'Wczoraj było 12 km, nie 10.',po:'odpowiedzi z dziennika albo planu',wywolanie:null,uwaga:'to korekta danych w One, nie obliczenia: kalkulator jej nie wykonuje. Zapis w dzienniku zmienia osoba w One (wpis z numerem wersji); po zmianie sterownik woła narzędzie od nowa'}])
export const ZASADY=Object.freeze([
  'każdą liczbę w wypowiedzi daje silnik: model przepisuje pole zapis i nie liczy, nie zaokrągla ani nie porównuje sam',
  'porównanie z progiem i między wynikami robi silnik na wartościach dokładnych; zaokrągla się dopiero zapis',
  'liczba bez wartości (wartosc: null) znaczy „nie wiem”: model mówi, czego brakuje, z pola niepewnosc.opis',
  'stan „dopytaj” znaczy pytanie do osoby, nie zgadywanie; stan „sprzeczne” znaczy, że podane liczby się wykluczają',
  'narzędzia tylko czytają: żadne nie zmienia planu, dziennika, rekordów ani celu; model nie obiecuje zmiany planu i jej nie ogłasza',
  'dane osoby podaje gospodarz rozmowy dla zalogowanego konta; model nie wpisuje ich do argumentów',
  'wątek obliczeń jest wartością trzymaną przez gospodarza; kalkulator nie pamięta rozmów'])
export const kontraktDanych=()=>({kontrakt:KONTRAKT_DANYCH,kalkulator:KONTRAKT_KALKULATORA,watek:KONTRAKT_WATKU,ocena:KONTRAKT_OCENY,uprawnienia:{odczyt:true,zapis:false,opis:'żadne narzędzie nie zmienia danych; test sprawdza to na zamrożonych danych'},
  liczba:{pola:['nazwa','wartosc','jednostka','zapis','zrodlo','podstawa','niepewnosc'],wartosc:'dokładna, do porównań i dalszych obliczeń',zapis:'jedyna postać, którą wolno wypowiedzieć'},
  progiWykonania:{...GRANICE_WYKONANIA,porownanie:'wykonano × 100 wobec progu × plan, bez zaokrąglania',wlaczne:true},
  tematy:TEMATY.map(t=>({...t,narzedzia:t.narzedzia.map(n=>'kalkulator_'+n)})),dopytania:DOPYTANIA,zasady:ZASADY,
  narzedziaBezTematu:FUNKCJE.map(f=>f.nazwa).filter(n=>!TEMATY.some(t=>t.narzedzia.includes(n)))})
