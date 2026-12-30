# Voice Pack PL 2.0

Stan: teksty, dobór, reguły i specyfikacja nagrań. **Żadne nagranie nie istnieje, nie zostało zamówione ani wygenerowane.**

| Element | Plik | Stan |
|---|---|---|
| Bank tekstów | `voicepack/bank.mjs` | 421 tekstów (było 341 w turze 1, 392 w turze 2) |
| Dobór wariantów, priorytety, cisza | `voicepack/wybor.mjs` | działa, deterministyczny, offline |
| Specyfikacja nagrań | `voicepack/pakiet2.mjs`, `voicepack/specyfikacja-nagran.json` | gotowa |
| Cache audio | `voicepack/cache-audio.mjs` (kontrakt, pamięć), `pakiet2.mjs` (indeks na dysku, plan pobierania) | laboratorium |
| Wymowa | `rdzen/mowa.mjs` nad `one/wymowa.mjs` | testy w `egzamin3/kompan.test.mjs` |

## Dobór wariantów

- nigdy ten sam tekst dwa razy z rzędu; wariant użyty w ostatnich 20 minutach wraca dopiero, gdy nie ma innych,
- warianty żartobliwe tylko przy osobowości „z humorem”,
- wariant musi mieć wszystkie potrzebne dane; brak liczby oznacza wariant bez liczby, nie zgadywanie.

## Priorytety i przerywanie

0 bezpieczeństwo (przerywa bieżącą wypowiedź), 1 stan pomiaru, GPS, pauza, tryb, 2 odcinki, 3 tempo, 4 kilometry, 5 marsz, 6 motywacja.
Komunikaty stanu czekają do 8 sekund na swoją kolej; tempo, kilometry i motywacja przepadają, jeśli trwa inna wypowiedź.
Biegacz może przerwać Wiesława („cicho”, „stop”): `dyrygent.przerwij(t)` kończy bieżącą wypowiedź i na 90 sekund zostawia tylko bezpieczeństwo, pomiar, GPS i pauzę.

## Sprzeczne i irytujące polecenia

- „przyspiesz” nie pada w ciągu 45 sekund po „zwolnij” i odwrotnie; nigdy na przerwie, rozgrzewce i schłodzeniu,
- ta sama uwaga o tempie powtarzana bez skutku pada coraz rzadziej (do czterokrotnego odstępu),
- pochwała nie pada tuż po uwadze, motywacja nie pada na szybkim odcinku ani zaraz po innej wypowiedzi,
- bez zatwierdzonego celu nie ma uwag o tempie; przy niepewnym pomiarze też nie.

## Utrata GPS

1. `utrata-gps`: jeden komunikat; od tej chwili milkną uwagi o tempie, a kilometry są zapowiadane jako szacowane,
2. `gps-dlugo`: przypomnienie najwyżej co 4 minuty i tylko dopóki sygnału nie ma,
3. `gps-slaby`: ostrzeżenie bez wyłączania pomiaru,
4. `powrot-gps`: jeden komunikat, tylko jeśli wcześniej była utrata.

Zdarzenia wysyła silnik GPS; Wiesław nie mierzy sygnału i nie liczy dystansu.

## Tryby

| Tryb | Co słychać |
|---|---|
| cichy | bezpieczeństwo, stan pomiaru, GPS, pauza, potwierdzenie zmiany trybu |
| oszczędny | plus start, odcinki, kilometry, uwagi o tempie |
| standardowy | plus motywacja i pochwały (rzadko) |
| rozmowny | to samo częściej |

Po sygnale zdrowotnym w każdym trybie zostają tylko: bezpieczeństwo, pauza, GPS, pomiar, zakończenie.

## Wymowa

Sprawdzone: tempo („pięć minut i siedem sekund na kilometr”), czas z godzinami, daty z rokiem, dystanse z ułamkiem („dziesięć i pół kilometra”, „półtora kilometra”), metry, liczebniki porządkowe przed „kilometr” i „powtórzenie”, uderzenia na minutę z odmianą, „6 × 800 m”. Do syntezatora nie trafia żadna cyfra.
Dwie poprawki z tej tury (porządkowe i odmiana uderzeń) są w warstwie laboratoryjnej i powinny przejść do `one/wymowa.mjs` u właściciela.

## Cache audio

- klucz: tekst do wymówienia + głos + wersja silnika; nagrania wspólne mają klucz wspólny, zdania z danymi osoby klucz z kontem,
- paczki: startowa (114 plików: bezpieczeństwo, pomiar, GPS, pauza, tryby) w instalacji; podstawowa (135) przy pierwszym Wi-Fi; rozszerzona (84: motywacja, pochwały, marsz, warianty żartobliwe) za zgodą,
- `planPobierania()` układa kolejkę: najpierw startowa, potem według priorytetu; bez Wi-Fi tylko startowa,
- indeks uszkodzony albo z inną wersją banku jest odrzucany w całości: wtedy synteza lokalna albo sam tekst, nigdy stare nagranie,
- głos użytkownika nie jest zapisywany; usunięcie konta usuwa jego nagrania.

Kolejność źródeł jednej wypowiedzi: nagranie z paczki, cache, synteza na urządzeniu, tekst na ekranie. Nigdy chmura.

## Specyfikacja nagrań

`specyfikacja-nagran.json` zawiera dla każdego tekstu: identyfikator, tekst, zapis do wymówienia bez cyfr, reżyserię (ton, tempo), najdłuższy dopuszczalny czas, paczkę, nazwę pliku i skrót tekstu. Do tego 157 fragmentów (liczby, jednostki, liczebniki porządkowe) do składania zdań z liczbami bez syntezy.
Format proponowany: Ogg Opus mono 24 kHz, 24 kb/s, −16 LUFS. Szacunek: około 16 minut nagrań, około 2,8 MB. To szacunek z liczby znaków, nie pomiar.

88 tekstów ze zmiennymi liczbami wymaga syntezy lokalnej albo składania z fragmentów: decyzja i odsłuch u właściciela silnika głosu. Jakość brzmienia: **INCOMPLETE**, nie ma czego odsłuchać.

Zwykłe komunikaty sportowe nie wołają modelu: próba trzygodzinna (O04) i `egzamin/bieg.test.mjs` mają licznik wywołań równy zero.
