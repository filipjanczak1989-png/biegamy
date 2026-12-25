# Wspólne wskaźniki sportowe

Kod: `forma.mjs` (forma, obciążenie, sygnały, przewidywane czasy; opis w `METODOLOGIA-FORMY.md`), `nauka.mjs` i `nauka-biegu.mjs` (reszta). Z tych samych funkcji korzystają ekran zawodnika, karta zawodnika u trenera i Wiesław. Testy na ręcznie policzonych przykładach: `nauka.test.mjs`, `forma-analiza.test.mjs`.

Zasady: brak pomiaru nie jest zerem; każdy wynik ma `stan`; „za mało danych” podaje, ile jest i ile trzeba; różnych metod nie uśredniamy.

| Wskaźnik | Metoda | Źródło | Minimum | Jednostka | Czego nie mówi |
|---|---|---|---|---|---|
| Zmiana między okresami | (teraz − wcześniej) / wcześniej | dziennik | wartość wcześniejsza większa od zera | % | Od zera procentu nie ma |
| Bieg na tle podobnych | tempo biegu minus łączny czas przez łączny dystans najwyżej 3 wcześniejszych biegów tego rodzaju | dziennik | 2 wcześniejsze | s/km | Nie zna trasy, pogody ani zmęczenia |
| Rozrzut serii | (najwolniejsze − najszybsze) / średnia temp | powtórzenia z pliku lub ręczne | 2 powtórzenia | % | Wrażliwy na jedno nieudane powtórzenie |
| Trend serii | (ostatnie − pierwsze) / pierwsze | jw. | 2 | % | Plus to zwolnienie |
| Połowy biegu | czas drugiej połowy dystansu wobec pierwszej; poniżej −1% negative split, powyżej 1% positive | okrążenia | 4 okrążenia, żadne dłuższe niż 1/3 biegu | % | Nie poprawia na podbiegi |
| Zmienność tempa | odchylenie standardowe tempa okrążeń ważone dystansem / średnie tempo | okrążenia | 4 | % | jw. |
| Dryf tętna | spadek stosunku prędkości do tętna między połowami czasu | okrążenia z tętnem | 4 okrążenia, wszystkie z tętnem, 20 min | % | Upał i nawodnienie też go zmieniają. To nie ocena zdrowia |
| Metry na uderzenie | dystans / liczba uderzeń serca | jw. | wszystkie okrążenia z tętnem | m/ud. | Tylko ta sama osoba i podobne biegi |
| Tempo progowe | tempo na godzinę biegu ze wzoru Riegela, wykładniki 1,06 i 1,091 | wynik z 183 dni, najbliższy godzinie | 1 wynik | min/km, przedział | To przeliczenie, a nie test progu mleczanowego |
| Strefy tempa | 5 stref jako % tempa progowego: ponad 129, 114–129, 106–114, 99–106, poniżej 99 (układ Friela, 5a–5c razem) | tempo progowe | jw. | min/km | Teren i zmęczenie przesuwają granice |
| Rozkład intensywności | udział czasu: lekko (waga do 2,5), średnio (3–3,5), mocno (od 4,5) | rodzaje biegów z 28 dni | 8 biegów z rodzajem i czasem | % czasu | Liczy cały trening według rodzaju. Rozgrzewka przed interwałami liczy się jako mocno |
| Regularność | pełne tygodnie z treningiem, dni w tygodniu, najdłuższa przerwa | dziennik, do 12 tygodni | 1 pełny tydzień | — | Brak wpisu to nie zawsze brak treningu |

Połowy, zmienność i dryf liczymy tylko dla biegu ciągłego z jednym odcinkiem w planie. Seria ma własne miary.

## Czego nie liczymy i dlaczego

- **Przewyższenia, tempo wyrównane do nachylenia:** One nie zapisuje profilu wysokości.
- **Obciążenie z tętna albo mocy:** nie ma tętna maksymalnego ani mocy progowej, a mieszanie z punktami z rodzaju treningu dałoby liczbę bez znaczenia.
- **Dynamika tętna co sekundę:** One dostaje okrążenia, a nie pełny przebieg.
- **Sen, HRV, tętno spoczynkowe:** trendy są gotowe w `forma.mjs`, zapis czeka na zatwierdzony tekst zgody.

Tętna trener nie dostaje bez zgody: serwer usuwa je z odpowiedzi, a wskaźnik nie pojawia się wtedy wcale.

**Do zatwierdzenia przez Dyrektora:** progi podziału lekko/średnio/mocno i układ pięciu stref.
