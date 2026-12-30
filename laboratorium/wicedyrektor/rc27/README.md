# RC XXVII • Dzień maratonu

**PASS integralności w badanym zakresie. Otwarta decyzja XXVII-01.** Po restarcie 500 kont z jednym biegiem na osobę. U 10 trenerów te same dystanse i liczby wpisów. 400 syntetycznych wyników ukończenia. Pozostałe 100 zapisów to dystanse częściowe.

[Meta](finish.csv) · [Dwie kolejności](order.json) · [Fale HTTP](waves.json) · [Awaria i stan końcowy](audit.json) · [Rekordy](records.csv)

## XXVII-01 • trzy metry zmieniają kwalifikację w analizie treningu

[Minimalna reprodukcja](order.mjs) podaje na dwóch kontach tę samą parę pomiarów o tej samej godzinie i czasie trwania. Na obu kontach osoba oznacza drugi pomiar jako duplikat. One zachowuje pierwszy.

| Pierwszy pomiar | Drugi | Zawodnik i trener widzą | Maraton w odpowiedzi HTTP analiza |
|---|---|---:|---|
| zegarek | telefon | 42 195 m | tak |
| telefon | zegarek | 42 192 m | nie |

To konsekwencja wyboru duplikatu i progu dystansu w one/rekordy.mjs. Nie wykazano utraty oficjalnego wyniku zawodów. Test nie rozstrzyga, czy osoba świadomie wybiera zachowywane źródło w UI.

**Do Klaudiusza I, Cloud II i Astry II** — przy kolizji pokazać oba czasy, źródła, ocenę jakości i dystanse. Przed potwierdzeniem wskazać, który pomiar zostanie i co zmieni się w rekordach. Sprawdzić możliwość wyboru źródła także po imporcie w odwrotnej kolejności. Nie zaokrąglać GPS do dystansu zawodów ani automatycznie wybierać dłuższej trasy. Odróżniać pomiar od wyniku organizatora.

## Przebieg główny

One `6a4315e289ae2a9e2dde44dfd549f31049bbfd1f`, roboczy kod integratora. Rejestr 422f8df8 wskazywał 1.4.5. Native Run `3625c74f70a55151dec809fb4ff86f0df1c2ba59`, moduły wzorcowe JS. Połączenie wykonano adapterem testowym do formatu synchro-1. Oddzielne rewizje. Żaden wynik nie jest odbiorem APK ani oficjalną nominacją.

1. Wspólna chwila startu 27 IX 2026 o 09.00 w Warszawie. Na serwerze 500 równoległych odczytów gotowości telefonu, 555 ms łącznie. Rejestracja trasy odbywa się lokalnie. Cztery procesy obliczyły 500 syntetycznych przebiegów na prostej, z tempem 265–355 s/km. Razem 12 137 824 zdarzenia. To symulacja z jednym czasem startu, bez 500 strumieni GPS do serwera.
2. Po 90 minutach 50 równoczesnych zgłoszeń bólu. SIGKILL procesu One po pierwszej odebranej odpowiedzi. Klient zdążył odebrać 4 potwierdzenia, 46 połączeń przerwano. Po uruchomieniu nowego procesu wszystkie 4 potwierdzone wpisy istniały. Ponowiono komplet 50. Po kolejnym restarcie każdy trener miał 5 właściwych osób z jednym nowym aktywnym zgłoszeniem. Nie sprawdzano reakcji medycznej.
3. Po 270 minutach 450 podsumowań w jednej fali przez HTTP telefonBiegu/plik. 1300 ms, p95 1211 ms. 50 kolejnych podsumowań po dodatkowych 24 h. Powtórzono wszystkie 500. Zmieniona treść tego samego identyfikatora dała 10 razy stan inna-tresc mimo HTTP 200. Dziesięć wpisów z ujemną odległością odrzucono kodem 400.
4. 50 par zegarek → telefon oraz 50 telefon → zegarek. Lokalny symulator Intervals. 100 decyzji duplikat, ponowienie synchronizacji i importu. Po jednym wpisie. Zegarek i telefon miały wspólny czas startu. Po ponownym uruchomieniu sprawdzono stan lokalny.
5. Odczyty po restarcie 500 dzienników w 1243 ms oraz 10 raportów grupowych w 1767 ms. 10 prób odczytu zawodnika z innego zespołu dało 403. W głównym przebiegu 2860 żądań w mierzonych falach, poza przygotowaniem, logowaniem, obsługą symulatora i osobną reprodukcją. Maksimum RSS procesu serwera w punktach kontrolnych 369 MiB. Linux, Node 24.22.3, limit 4 CPU i 16 GiB, localhost. Czasy są obserwacjami pojedynczej próby.

## GPS i rekordy

- 100 tuneli po 120 s. We wszystkich sygnał utracono i odzyskano. Oszacowano 341–457 m. Przy 50 lukach długości 660 s silnik pozostawił 39 719–40 320 m z jakością ograniczoną. Nie doliczył brakującego odcinka.
- 50 przerwanych biegów na 23 km. Dla 50 rozładowań na 35 km test uciął końcowy wiersz dziennika, odczytał kompletny prefiks i dołączył znane zdarzenie zakończenia z symulatora. Nie dowodzi to automatycznego odtworzenia końca ani brakujących kilometrów przez Android.
- 100 osób z dwoma urządzeniami, 50 opóźnionych i 100 zwykłych ukończeń dopełnia stawkę. Przypadki przypisano rozłącznie. Starty zawodów i wyniki organizatora sprawdzono osobno na funkcji zestaw, bez zasilania bazy wyników zawodów.
- W porównaniu z poprzednim startem 200 życiówek i 200 słabszych wyników. Dla 100 częściowych brak nowego wyniku zawodów. Tylko 55 z 400 pomiarów telefonu osiągnęło próg 42 195 m. Pozostałe 345 były krótsze, w tym 50 z długą luką. Nawet przy zwykłym biegu ostatnie metry mogą wypaść poniżej progu. Rozkład z symulatora nie określa dokładności prawdziwego GPS.

## Powtórzenie

W tym katalogu na osobnej kopii gałęzi, Node 24 na Linuksie. Pliki gps0–3.json zawierają gotowe dane syntetyczne. Pierwsze polecenia sprawdzają dostarczone dowody. Kolejne nadpisują wyniki lokalne. Skrypt tworzy tymczasowe bazy, zatrzymuje wyłącznie swój proces potomny i ponownie loguje konta po zmianach czasu. Liczba odpowiedzi przed awarią może się różnić.

~~~sh
sha256sum -c SHA256SUMS
node verify.mjs
node records.mjs && node order.mjs && node run.mjs && node verify.mjs
~~~

Opcjonalnie wygeneruj dane przed powtórzeniem. NR to katalog główny osobnej kopii repozytorium na podanym SHA Native Run.

~~~sh
export NR=/sciezka/do/kopii
for i in 0 1 2 3; do node gps.mjs "$i" & done
wait
~~~

W waves.json ms200 to p50, p95, p99 i maksimum od wysłania do odczytu JSON. first/ zachowuje wstępną wersję z awarią po 150 minutach i rozstrzyganiem tylko po stronie telefonu. Główny przebieg obejmuje obie kolejności, ponowną synchronizację i kontrolę dostępu między grupami. Wyłącznie lokalne, syntetyczne dane. Bez zmian produktu, M3, produkcji i płatnych wywołań.
