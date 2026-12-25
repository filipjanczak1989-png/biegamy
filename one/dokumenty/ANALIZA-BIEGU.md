# Analiza treningu z pliku

Kod: `przebieg.mjs` (czytnik i miary), `interwaly.mjs` (powtórzenia), `widok-przebiegu.mjs` (ekran). Pliki FIT, GPX i TCX do 25 MB, kilka naraz.

**Prywatność.** Plik czyta przeglądarka. Trasa, tętno, moc i pozostałe próbki nie są wysyłane. Na serwer trafia tylko to, co osoba sama zapisze: słowny komentarz do fragmentu (bez pomiarów) i wynik wybranego odcinka.

| Miara | Jak | Granica |
| --- | --- | --- |
| Średnie | ważone czasem, próbka trwa najwyżej 10 s | dziura w zapisie nie udaje pomiaru |
| Czas ruchu i całkowity | bez zatrzymanego stopera i bez postojów | skąd wiadomo o postoju: stoper albo brak ruchu |
| Podejścia | zmiana wysokości od 2 m | bez wysokości: brak, nie zero |
| Dystans | z urządzenia, a bez niego ze śladu GPS | ślad myli się zwykle o 1–2%, ekran to mówi |
| Najszybsze odcinki | przesuwane okno, z postojami | fragment ze skokiem GPS odpada |
| Okrążenia | z urządzenia, kilometry liczone osobno | |

## Interwały

Podział na powtórzenia pochodzi kolejno z: kroków treningu w pliku FIT, okrążeń, zmian tempa. Wynik zawsze mówi, z czego powstał, a każde powtórzenie można wyłączyć. Dla powtórzenia: czas, dystans, tempo, tętno średnie i największe, spadek tętna w przerwie, różnica do założenia i do poprzedniego.

Ekran odpowiada na sześć pytań: czy początek był za szybki, czy tempo było równe, czy końcówka zwolniła, czy tętno rosło, czy cel był zrobiony, jak wypada wobec poprzedniego razu. **Obserwacja to zdanie z liczb. Hipoteza stoi osobno** i nie dotyczy zdrowia. Progi są w `PROGI`: równość 3%, końcówka 3%, początek 2%, cel 2%.

Porównujemy tylko serie o podobnej długości. Moc biegowa i kadencja pojawiają się wtedy, gdy plik je ma.

## Czego nie ma

Podkładu mapowego (wymagałby zewnętrznego dostawcy), dynamiki biegu poza oscylacją i kontaktem, wykrywania interwałów na rowerze. Pliki sprawdzono na danych syntetycznych i niezależnym dekoderze `garmin-fit-sdk`, nie na plikach z prawdziwych zegarków.
