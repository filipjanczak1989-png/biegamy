# Forma i analiza: skąd biorą się liczby

Obliczenia są w `one/forma.mjs`, wspólne wagi i seria w `supabase/functions/_shared/reguly-treningow.mjs`. Testy: `one/forma-analiza.test.mjs`.

## Zasady

- Brak pomiaru to brak liczby. Trening bez rodzaju lub czasu nie dostaje zera, tylko trafia na listę braków.
- Każda liczba ma pokazane źródło, okres i liczbę treningów, których nie dało się policzyć.
- Nic tu nie opisuje zdrowia i nie przewiduje urazu.

## Punkty obciążenia

`punkty = minuty × waga rodzaju`, zaokrąglone do całości. Minuty to czas ruchu, a gdy go nie ma, czas całego treningu.

Wagi pochodzą ze wspólnej tabeli BiegaMy (`FORMA_EFFORT_FACTORS`). Rodzaje, których tabela nie zna, dostały wagę najbliższego rodzaju. **To założenie do zatwierdzenia przez Dyrektora:**

| Rodzaj w One | Liczony jak | Waga |
|---|---|---|
| Rytmy, Podbiegi | interwały | 4,5 |
| Fartlek, Trening mieszany | progresja | 3,0 |
| Inna aktywność | trening zastępczy | 1,5 |

Dwie świadome różnice wobec starej aplikacji:

- Nieznany rodzaj nie dostaje wagi domyślnej 1,5. Wstrzymuje wynik.
- Odczucia nie podnoszą punktów. To dane o zdrowiu, a trener bez zgody mógłby je odczytać z różnicy punktów.

Wagi są umowne, nie pochodzą z pomiaru tętna ani mocy. Punktów nie wolno porównywać między ludźmi.

## CTL, ATL, TSB

- `CTL += (punkty − CTL) / 42`, `ATL += (punkty − ATL) / 7`, raz na dobę. `TSB = CTL − ATL` z tego samego dnia.
- Start: średnia z pierwszych 14 dni ostatniego ciągłego okresu. Przerwa dłuższa niż 21 dni zaczyna nowy okres. Pojedynczy bardzo długi trening nie zawyża startu.
- Liczymy zawsze od początku okresu, więc ta sama data ma dziś i za miesiąc tę samą wartość, o ile dziennik się nie zmienił. Stara aplikacja liczyła od 90 dni wstecz, stąd możliwe różnice.
- Dzień bez wpisu to dzień bez treningu. Aplikacja nie wie, czy ktoś odpoczywał, czy nie zapisał treningu.

Wyniku nie ma, gdy:

| Stan | Warunek |
|---|---|
| brak wpisów | dziennik jest pusty |
| cisza | ostatni wpis jest starszy niż 14 dni |
| za krótko | ciągły okres trwa krócej niż 42 dni |
| braki | w ostatnich 42 dniach jest trening bez rodzaju lub czasu albo trening z planu bez informacji, czy się odbył |

Starsze braki nie wstrzymują wyniku, ale ekran o nich mówi. Trener widzi tylko treningi z okresu swojej zgody, więc jego wynik może być inny niż u zawodnika.

## Profil

Do 12 ostatnich pełnych tygodni, od pierwszego wpisu. Pusty tydzień w środku obniża średnią, tygodnie sprzed pierwszego wpisu nie. Tempo spokojnych biegów pojawia się od trzech biegów.

## Rekordy i przewidywane czasy

- Z dziennika: czas całego biegu na dystansie od pełnego do 2% dłuższego. Nie wycinamy odcinków i nie przeliczamy czasu. Bieg, który zegarek zmierzył krócej niż dystans, nie wejdzie. Można go wpisać ręcznie.
- Przewidywanie: wzór Riegela `T2 = T1 × (D2 / D1)^k`. Dolna granica to `k = 1,06` (`js/riegel.js`), druga `k = 1,091`, czyli mediana zmierzona na wynikach BiegaMy.
- Podstawa: wynik z ostatnich 183 dni, z dystansu najwyżej 2,2 raza krótszego lub dłuższego. Inaczej nie ma przewidywania.

## Sygnały

| Sygnał | Warunek |
|---|---|
| szybki wzrost kilometrów | 7 dni ponad 130% średniej z czterech poprzednich tygodni; w każdym był bieg, średnia co najmniej 10 km |
| nagła przerwa | 10 dni bez wpisu po co najmniej 8 dniach treningowych w czterech wcześniejszych tygodniach |
| kilka ciężkich treningów | co najmniej dwie oceny „Ciężko” w 14 dni, u trenera tylko z ocen pokazanych jemu |
| zmęczenie wyraźnie nad formą | TSB poniżej −30, gdy forma jest policzona |
| mało zróżnicowany tydzień | monotonia ponad 2, gdy forma jest policzona |

Progi są praktyczne, nie medyczne. Służą do rozpoczęcia rozmowy.

## Sen, HRV, tętno spoczynkowe

Średnia z 7 dni wymaga 4 pomiarów, średnia z wcześniejszych 28 dni 14 pomiarów. Pomiary widzi tylko zawodnik. Nie wpływają na formę ani sygnały.

W Becie z prawdziwymi kontami zapis jest zamknięty (428), bo żadna z trzech zgód na dane o zdrowiu nie obejmuje tych danych.
