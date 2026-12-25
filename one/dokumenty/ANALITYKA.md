# Trendy, rekordy i obciążenie planowane

Punkty obciążenia, CTL, ATL, TSB, prognozy i sygnały opisuje `METODOLOGIA-FORMY.md`. Tempo progowe, strefy, dryf i rozkład intensywności opisuje `SPORT-SCIENCE.md`. Tu jest to, co doszło w `nauka-okresow.mjs` i `rekordy.mjs`.

**Zasady.** Brak danych to nie zero. Żaden wskaźnik nie jest diagnozą ani prognozą kontuzji. Metod o różnych skalach nie dodajemy: punkty BiegaMy i TRIMP to dwie różne liczby.

| Wskaźnik | Definicja | Jednostka | Źródło | Minimum danych | Ograniczenia |
| --- | --- | --- | --- | --- | --- |
| Objętość okresu | suma dystansu biegów w tygodniu, miesiącu albo roku | m | dziennik | 1 wpis | bieg bez dystansu jest policzony osobno (`bezDystansu`) |
| Obciążenie wykonane | suma punktów: minuty ruchu × waga rodzaju | pkt | dziennik | rodzaj i czas treningu | trening bez rodzaju nie ma punktów, liczymy go osobno |
| Obciążenie planowane | ta sama formuła dla jednostek planu z czasem | pkt | plan | czas jednostki | czasu nie dopowiadamy z dystansu: `bezCzasu` mówi, ile jednostek pominięto |
| Tempo spokojne | suma czasu ÷ suma dystansu spokojnych biegów okresu | s/km | dziennik | 3 biegi | nie uwzględnia pogody ani terenu |
| Trend | nachylenie prostej najmniejszych kwadratów na okres | jednostka na okres, % średniej | pełne okresy | 4 okresy | opisuje przeszłość, nie prognozuje |
| Blok tygodni | co najmniej 3 pełne tygodnie z objętością w jedną stronę | tygodnie | dziennik | 3 tygodnie | pusty tydzień nie należy do bloku |
| Przerwa i powrót | co najmniej 2 pełne tygodnie bez żadnego treningu między tygodniami z treningiem | tygodnie | dziennik | wpis przed i po | przerwa, która trwa, nie jest powrotem |
| Obciążenie wobec własnej średniej | ostatni pełny tydzień ÷ średnia z najwyżej 8 poprzednich − 1 | % | dziennik | 4 tygodnie | to nie jest wskaźnik ryzyka |
| Regularność okien | średnia dni z treningiem w tygodniu, 4 tygodnie wobec 4 poprzednich | dni/tydz. | dziennik | 8 tygodni | |
| Monotonia | średnia dziennych punktów ÷ odchylenie, 7 dni | brak | dziennik | `METODOLOGIA-FORMY.md` | |
| TRIMP Banistera | minuty × rezerwa tętna × waga wykładnicza | własna skala | plik z tętnem | tętno maks. i spoczynkowe podane przez osobę | liczony tylko w przeglądarce, nie trafia na serwer |

Okres przed pierwszym wpisem nie istnieje. Pusty okres w środku ma zero, bo dziennik był już prowadzony. Okres, który trwa, i pierwszy niepełny nie wchodzą do trendu.

**Czego nie liczymy:** strain (iloczyn obciążenia i monotonii) — nie dokłada informacji ponad dwie składowe; stosunku obciążenia ostrego do przewlekłego jako „ryzyka kontuzji” — badania nie dają na to zgodnej podstawy; VO₂max i wieku biologicznego.

## Rekordy

Dystanse: 100, 200, 400, 800, 1000, 1500 m, mila, 3000 m, 5, 10, 15, 20 km, półmaraton, 30 km, maraton, 50 km, 50 mil, 100 km, 100 mil.

| Klasa | Skąd | Uwaga |
| --- | --- | --- |
| Zawody | ukończone starty i wyniki wpisane ręcznie | atestu trasy One nie sprawdza i mówi to na ekranie |
| Trening | cały trening do 2% dłuższy od dystansu, odcinek z pliku zapisany na wyraźne kliknięcie | dystans z urządzenia |
| Bieżnia mechaniczna | trening oznaczony jako bieżnia | dystans z bieżni |
| BiegaMy World | czasy na trasach treningowych 800 m | widzi tylko właściciel, nigdy obok wyników oficjalnych |

Klasy nie konkurują ze sobą. W każdej: rekord życiowy, poprzedni, najlepszy w roku i w sezonie, progresja, najlepszy wynik każdego sezonu. **Sezon trwa od 1 listopada do 31 października.** To decyzja projektowa (jesienne starty kończą sezon) i można ją zmienić w jednym miejscu: `sezon()` w `rekordy.mjs`. Wynik szybszy niż granica fizyczna dla dystansu jest odrzucany.

## Sprawdzenie

`nauka-okresow.test.mjs` porównuje z liczbami policzonymi na kartce. `laboratorium-sportu.test.mjs` sprawdza na 12 zmyślonych dziennikach (do 3 lat), że suma lat, miesięcy i tygodni jest równa niezależnej sumie z dziennika co do metra.

## Przenoszenie obliczeń Wiesława

`czeslaw/CZESLAW-SPORT.md` wymienia rachunki, które dziś ma `sport-pro.mjs`. Odpowiedniki centralne: bloki → `bloki()`, przerwa i powrót → `przerwy()`, obciążenie tygodnia wobec średniej → `obciazenieWobecSredniej()`, poprzedni rekord → `zestaw().klasy.*.poprzedni`, rozrzut serii i połowy → `nauka-biegu.mjs`. Progi są zgodne z progami Klaudiusza II poza jednym: `sport-pro.mjs` liczy objętość blokami po 4 tygodnie. Zamiana w `sport-pro.mjs` należy do Klaudiusza II. **To propozycja, uzgodnienia jeszcze nie ma.**
