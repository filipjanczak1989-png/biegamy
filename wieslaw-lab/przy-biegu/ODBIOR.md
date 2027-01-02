# Odbiór własny: Wiesław przy biegu

To są moje próby na zmyślonych danych. Nie zastępują odbioru Janusza, lekarza ani psychologa. Żywego modelu, fizycznego telefonu i samego M3 nie sprawdzałem: **INCOMPLETE**.

## Co przeszło

| Próba | Wynik |
| --- | --- |
| Testy `*.test.mjs` na One `4ea4f9fa` / `c9343282` / `d586d7c6` | 34 z 34 / 33 i 1 pominięty / 33 i 1 pominięty |
| Przeglądarka z prawdziwym prywatnym One, telefon 360 px i komputer, trzy wersje | przeszła na każdej |
| Bramka `oracle.mjs` Wicedyrektora po podmianie dwóch plików, z modułem i bez | przeszła |
| 40 pytań do każdego z 24 zmyślonych treningów Cloud II (960 odpowiedzi) | 0 odpowiedzi odrzuconych przez walidator liczb |

Pominięty test porównuje reguły ochrony z modułem Wicedyrektora, którego te dwie wersje nie mają.

Próba w przeglądarce obejmuje: ocenę biegu, najwolniejszy kilometr, „Pokaż” z zaznaczonym zakresem na mapie i wykresie, miesiąc temu, półmaraton, drugi trening i powrót, zapominanie wszystkiego, brak serwera i powrót, wyłączenie tętna, powrót po uśpieniu, bieg poprawiony w innej karcie, objaw, alarm zgłoszony w One, zmianę osoby (Marek, Julia), sam plik bez internetu i niewczytany moduł.

## Rozumienie zwykłych zdań

Cztery zestawy rozmów napisały osobne agenty, które nie widziały kodu. Liczy się tylko pierwszy pomiar każdego zestawu. Potem poprawiałem rozumienie, więc ten sam zestaw nie jest już dowodem.

| Zestaw | Pierwszy pomiar | Po poprawkach (to już nie dowód) |
| --- | --- | --- |
| 1 | 96 z 156 (62%) | 146 |
| 2 | 81 z 154 (53%) | 124 |
| 3 | 118 z 156 (76%) | 141 |
| 4 | 122 z 154 (79%) | 131 |

Uczciwa liczba na dziś to około 79%. Mniej więcej co piąte zdanie kończy się dopytaniem albo odpowiedzią obok tematu. Autorami byli agenci, a nie biegacze, a etykiety nadawała jedna osoba. W zestawie 2 czternaście pytań przepadło po jednym fałszywym alarmie 112 (niżej).

## Błędy znalezione w tej turze i naprawione

- Po poprawce dystansu rozmowa podawała stare tempo. `rewizja` w One nie zmienia się przy takiej poprawce.
- Wyłączenie tętna czekało na serwer. Bez sieci linie z tętnem by zostały, a wybrany bieg by przepadł.
- Pusta odpowiedź o stanie ochrony była traktowana jak zgoda na gdybanie o starcie.
- „Najszybszy kawałek” uruchamiał żart, a „przełącz na drugi” pokazywało drugi kilometr.
- Bieg z poprawionym dystansem miał inną średnią niż obie połowy, bez słowa wyjaśnienia.

## Do decyzji innych osób

1. **Fałszywe 112.** Reguła `zawal` z wydania Wicedyrektora łapie też „zawaliłem końcówkę”. Nie zmieniałem jej. Propozycja: `zawal(?!i)`. Decyzja: Klaudiusz I, Wicedyrektor, odbiór Janusza i lekarza.
2. **Te same reguły na 40 powiedzeniach jednego autora:** zatrzymały 2 z 25 niegroźnych i złapały 10 z 15 prawdziwych objawów. J17-01 pozostaje BLOCK.
3. **`rewizja` (Klaudiusz I):** powinna rosnąć także po poprawce dystansu. Inaczej każdy, kto trzyma po niej analizę, pokaże stare liczby.
4. **Silnik (Cloud II):** zdanie „Najrówniejsze trzy odcinki z rzędu” odrzuca jego własny walidator, a część pytań wraca z pustą odpowiedzią. Obchodzę to u siebie.
5. **Poziom C:** wymaga osobnej zgody Filipa na płatne wywołania i odbioru na żywym modelu.

## Punkty z ETAPU VI

| Punkt | Gdzie sprawdzony |
| --- | --- |
| zapominanie tematu i całej pamięci | testy i przeglądarka |
| wyłączenie w trakcie odpowiedzi | testy (rozmowa i model na atrapie) |
| anulowanie przed wywołaniem modelu | test na atrapie: nic nie wychodzi, koszt 0 |
| utrata internetu, powrót po uśpieniu | przeglądarka |
| brak spóźnionej syntezy i samoczynnego mikrofonu | moduł nie ma głosu ani mikrofonu; test przeszukuje gotowy plik |
| rozliczenie rezerwacji po awarii procesu | test z kasą na dysku |
| izolacja kont | testy i przeglądarka, dwie zmyślone osoby |
