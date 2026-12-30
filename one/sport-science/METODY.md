# Metody, podstawy i ograniczenia

Każda liczba modułu jest faktem: `{nazwa, wartosc, jednostka, zrodlo, podstawa, okres:{od,do}, liczbaBiegow, kompletnosc:{stan,pokrycie}, powodBraku, zakres?, zmiana?}`. Brak pomiaru to `null` z powodem, nigdy zero. Żadna liczba nie jest diagnozą ani oceną ryzyka zdrowotnego.

## 1. Co pochodzi z One, a co jest nowe

| Wskaźnik | Gdzie liczony | Nowe w tym module |
|---|---|---|
| Sumy, tempo okresu (Σ czasu ÷ Σ dystansu), postoje | `rodzaje.mjs: pomiarTempa` | okres dowolny, dzień, sezon |
| Punkty obciążenia, forma 42 dni, zmęczenie 7 dni, świeżość, monotonia | `forma.mjs`, `reguly-treningow.mjs` | nic |
| Tygodnie, miesiące, lata, trend, bloki, przerwy, regularność | `nauka-okresow.mjs` | nic |
| Tempo progowe, strefy tempa | `nauka.mjs: progowe, strefy` | dobór wyniku źródłowego (pkt 4) |
| Prognozy 5 km–maraton | `forma.mjs: prognozy` | dobór wyniku źródłowego, 1 km i 3 km |
| Dryf tętna, ekonomia | `nauka-biegu.mjs` | długość kroku |
| Efektywność tlenowa i jej trend | wzór starej aplikacji, `reguly-treningow.mjs: trendEfPct` | zestawienie dwóch okien |
| Interwały: tempo serii, rozrzut, nachylenie, pytania | `interwaly.mjs` | wejście z gotowych odcinków, trening niedokończony, podobne jednostki |
| Ten sam bieg z dwóch źródeł | `ten-sam-bieg.mjs` | nic |
| Sezon od 1 listopada, pełny dystans do +2% | `rekordy.mjs` | nic |

## 2. Statystyki

- Dzień treningu to dzień w miejscu biegu. Zapis niesie go sam; gdy go nie ma, powstaje z chwili startu i strefy zapisu. Bieg o 23:30 w Nowym Jorku nie przechodzi na następny dzień polski; noc zmiany czasu nie przenosi biegu.
- Tydzień od poniedziałku, sezon od 1 listopada do 31 października. Sezon w toku porównujemy z tą samą częścią poprzedniego.
- Tempo okresu: suma czasów przez sumę dystansów tych samych biegów. Tempo w ruchu tylko z biegów z pomiarem czasu ruchu, z nazwanym pokryciem. Porównanie dwóch okresów ma jedną podstawę; kierunek rozstrzyga dokładny iloczyn sum (liczby całkowite), nie zaokrąglone tempa.
- Tętno i kadencja okresu: średnia ważona czasem biegów z pomiarem; pokrycie = udział czasu z pomiarem.
- Do kilometrów biegowych wchodzą: bieg, zawody, bieżnia, stadion. Spacer, inne aktywności i BiegaMy World stoją osobno. Start na bieżni jest bieżnią, nie zawodami.
- Strefy intensywności: czas w strefach tętna, gdy zapis go niesie (granice 60, 70, 80, 90% tętna maksymalnego podanego przez osobę), a obok rozkład według rodzaju treningu (One).

## 3. Obciążenie i regeneracja

- Punkty = minuty ruchu × waga rodzaju (tabela wspólna BiegaMy). To skala treningowa BiegaMy, a nie TRIMP z tętna ani obciążenie Intervals; nie wolno ich sumować.
- Forma (długoterminowe) i zmęczenie (krótkoterminowe): średnie wykładnicze ze stałymi 42 i 7 dni (model impuls–odpowiedź Banistera w uproszczeniu Coggana). Świeżość = forma − zmęczenie.
- Monotonia = średnia ÷ odchylenie standardowe dziennych punktów z 7 dni (Foster 1998), ograniczona do 4. „Strain” = suma × monotonia.
- „7 dni wobec średniej 4 tygodni” opisuje zmianę objętości. Nie jest progiem bezpieczeństwa: badania nad stosunkiem obciążenia ostrego do przewlekłego nie dają progu, który przewiduje urazy u pojedynczej osoby.
- Odmowa: forma nie jest liczona przy pustym dzienniku, ciszy ponad 14 dni, historii krótszej niż 42 dni i gdy trening z ostatnich 42 dni nie ma rodzaju albo czasu.
- Sen, HRV i tętno spoczynkowe: tylko wpisane przez zawodnika, średnia 7 dni obok 28 dni wcześniej, od 4 i 14 pomiarów. Bez zgody na użycie przez AI wołający ich nie przekazuje.

## 4. Forma sportowa

- Efektywność tlenowa biegu spokojnego = prędkość (m/s) ÷ tętno × 1000. Tylko biegi spokojne, regeneracyjne i długie, bez bieżni, tętno 80–200, tempo 2:30–12:00/km. Trend: regresja liniowa, procent na 90 dni, od 5 punktów. Zależy od temperatury, trasy i czujnika: trend z kilku tygodni jest szumem.
- Dryf tętna: spadek stosunku prędkości do tętna między połowami czasu biegu ciągłego (od 4 okrążeń i 20 minut). Ekonomia: metry na uderzenie serca. Długość kroku = dystans ÷ (kadencja × czas ruchu). Zużycia tlenu nie mierzymy, więc to nie jest ekonomia biegu w sensie laboratoryjnym.
- Tempo progowe: tempo, które osoba utrzymałaby przez godzinę, z wzoru Riegela (1981) T₂ = T₁ × (D₂/D₁)^k dla k = 1,06 i 1,091; wynik jest przedziałem.
- Prognozy: ten sam wzór. 5 km–maraton liczy One (zasięg 2,2×). 1 km i 3 km: ten sam wzór, zasięg do 5×, a powyżej 2,2× górny wykładnik 1,15 (reguła starej aplikacji dla dalekiej ekstrapolacji), więc przedział jest szerszy.
- Dobór wyniku źródłowego (nowe): tylko wyniki z ostatnich 183 dni, cały bieg na dystansie, bez bieżni, World i startów treningowych; z każdego dystansu tylko najszybszy; najpierw zawody, trening dopiero gdy żaden start nie sięga dystansu; prognoza z treningu wolniejsza niż świeży wynik osoby na tym dystansie jest odmową.
- Ograniczenia prognoz stoją przy każdej: założenie treningu pod dystans, płaska trasa, pogoda, wiek wyniku, pochodzenie z treningu. Wzór Riegela zawyża możliwości na maratonie u osób z małą objętością.

## 5. Interwały

- Tempo serii: łączny czas powtórzeń ÷ łączny dystans. Rozrzut: (najwolniejsze − najszybsze) ÷ średnia. Nachylenie: prosta przez kolejne tempa.
- Wobec celu: 0 w zakresie, ujemne szybciej, dodatnie wolniej (s/km). Spadek tętna w przerwie: początek − koniec, osobno po minucie.
- Trening niedokończony: zrobione powtórzenia mają parę w planie, brakujące są policzone i nazwane.
- Podobne jednostki: długość powtórzeń do 10% albo czas do 5% (`interwaly.mjs: podobneSerie`).

## 6. Warsztat trenera

- Cele kroku: strefa albo procent progu. Tempo: procent tempa progowego (strefy One). Tętno: 50–60–70–80–90–100% tętna maksymalnego albo procent tętna progowego. Moc: procent FTP. Brak progu to brak celu z nazwą brakującego progu; zamiennik tylko z listy podanej przez trenera. Najwyższe tętno z treningu nie jest tętnem maksymalnym.
- Ocena odcinków: dopasowanie w kolejności (najdłuższy wspólny podciąg rodzajów), długość ±10% (przerwa ±20%), cel według zakresu. Ślad GPS poniżej 80% odcinka: dystans i tempo bez oceny.
- Progi indywidualne: 10. i 90. percentyl własnych 12 pełnych tygodni z zapasem 10%; od 8 tygodni. Poniżej zostają progi ogólne One. Każdy sygnał niesie metodę, okres i wartości, z których powstał próg.
- Stan danych: aktywny do 7 dni od ostatniego wpisu; synchronizacja nieaktualna po 48 h. Gdy synchronizacja stoi i po niej nie ma wpisów, wynik brzmi „nie wiadomo”, a nie „brak aktywności”.

## 6a. Plan kontra wykonanie (RC XV)

- Realizacja jednostek = jednostki wykonane ÷ jednostki, które minęły. Realizacja dystansu = metry wykonane ÷ metry zaplanowane w minionych jednostkach biegowych z celem w metrach. To dwa fakty: 5 km z planowanych 8 km to 100% jednostek i 62,5% dystansu.
- Jednostka niewykonana wnosi 0 m. Jednostka wykonana bez zapisanego dystansu wypada z obu sum dystansu i obniża kompletność faktu. Wynik nie jest obcinany do 100%.
- Czas planu ma trzy części: odcinki, przerwy, całość. Całość istnieje tylko wtedy, gdy każdy odcinek i każda przerwa są zadane w sekundach albo gdy jednostka ma zadane minuty. Przy odcinkach w metrach z tempem całość jest przedziałem; bez tempa jej nie ma. 3 × 1000 m z dwiema minutowymi przerwami: przerwy 120 s, całość nieznana.
- Czas wykonania interwałów: czas odcinków (suma powtórzeń), czas przerw, czas całego treningu (czas zapisu, a bez niego suma zapisanych odcinków z rozgrzewką i schłodzeniem).

## 7. Egzamin własny

- Zawodnicy: Ola (początkująca, 195 dni), Marek (zaawansowany, 413 dni, dwa sezony), Ewa (powrót po 5 tygodniach przerwy, 230 dni), Piotr (nieregularny, bez tętna, 215 dni).
- Przypadki: poprawka dystansu (wersja 2), usunięcie, duplikat rozstrzygnięty i nierozstrzygnięty, wpisy ręczne, bieg bez dystansu, bieg bez rodzaju, brak tętna, bieg w nocy zmiany czasu, bieg o 23:20 ostatniego dnia sezonu, bieg w innej strefie czasowej, bieżnia, stadion, spacer, trening siłowy, World, trening przerwany po czwartym powtórzeniu.
- Kalkulator referencyjny: `egzamin/wzorzec.py`, Python, napisany z tego dokumentu bez plików One, sumy na liczbach całkowitych i ułamkach. Test porównuje każdą liczbę i sprawdza, że zapisany wzorzec naprawdę wychodzi z kalkulatora.
- Czego egzamin nie dowodzi: zgodność dwóch implementacji tej samej reguły nie sprawdza sensu reguły. Dwa błędy reguł (próg i prognoza ze spokojnego treningu) wyszły dopiero na kontroli sensu i na zrzucie ekranu, nie na porównaniu.

## 8. Ograniczenia

- Dziennik One nie przechowuje tętna, kadencji, podejść ani odcinków. Moduł przyjmuje je w polu `pomiary` zapisu; skąd mają przyjść, opisuje `INTEGRACJA.md`.
- Mocy biegowej, temperatury, nachylenia trasy i RPE moduł nie używa. Nie ma tempa wyrównanego do terenu.
- Dane próbne są regularniejsze niż prawdziwe; progi liczbowe (zapas 10%, 7 dni, 48 h) są propozycją do decyzji Dyrekcji i trenerów.
- Zestawienie 100 osób liczy się około 3 s na jednym rdzeniu: do panelu potrzebna pamięć podręczna albo liczenie w tle.
