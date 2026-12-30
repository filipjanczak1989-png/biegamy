# Mapy offline z PMTiles (laboratorium, RC XVI)

Podkład wektorowy małego regionu leży w jednym pliku PMTiles w prywatnym magazynie przeglądarki (OPFS). MapLibre GL 5.24.0 czyta go własnym protokołem `mapa-offline://`. Style BiegaMy Night, Day i Minimal są te same co dla mapy online (`podklad.mjs: styl`), zmienia się tylko źródło.

## Uruchomienie

```bash
cd one/mapy && npm ci
node one/mapy/offline/demo/serwer.mjs 4795
```

Strona: `http://127.0.0.1:4795/`. Polityka strony to `connect-src 'self'`: laboratorium nie zna żadnego dostawcy map.

## Co jest zrobione

| Wymaganie | Jak |
|---|---|
| Prawdziwy legalny podkład małego regionu | Dwa regiony (Poznań, Jezioro Maltańskie; Wrocław, Stadion Olimpijski), dane OpenStreetMap w schemacie OpenMapTiles |
| BiegaMy Day, Night i Minimal | Te same style co online, źródło z urządzenia |
| Wybór regionu i kontrola rozmiaru | Katalog regionów, dwa rozmiary (lekki: poziomy 10–12; pełny: 10–14), budżet na mapy, odmowa przed pobraniem |
| Działanie po restarcie bez internetu | Odbiór zamyka przeglądarkę, wyłącza serwer i otwiera ten sam profil: mapa, trzy style i karta działają, zero żądań |
| Uszkodzone i niekompletne archiwum | Kontrola nagłówka, rozmiaru i sumy SHA-256; urwane pobieranie zostaje jako plik `.czesc` i nie jest używane |
| Usuwanie map | Pojedynczy region albo wszystko; magazyn wraca do 0 B |
| Prywatny ślad bez podkładu | Bez regionu mapa trasy, liczby, karta i Replay działają jak dotąd |
| Zgodność z Replay i kartami | `podkladKarty` dostaje opis podkładu offline bez zmian w `sports-story`; Replay nie używa podkładu, więc działa identycznie |

## Pochodzenie i prawa

| Składnik | Źródło | Licencja | Obowiązek |
|---|---|---|---|
| Dane mapy | OpenStreetMap | ODbL 1.0 | podpis „dane © OpenStreetMap” |
| Schemat kafli | OpenMapTiles | CC-BY 4.0 | podpis „© OpenMapTiles” |
| Kafle | oficjalny plik planety OpenFreeMap, wydanie z katalogu | usługa bezpłatna, kod MIT | podpis OpenFreeMap mile widziany, nieobowiązkowy |
| Czcionki napisów | Noto Sans (zakresy 0–511) | SIL OFL 1.1 | zachować notę przy redystrybucji |
| Czytnik archiwum | `pmtiles` 4.5.0 z npm | BSD-3-Clause | nota licencyjna |
| Mapa | `maplibre-gl` 5.24.0 z npm | BSD-3-Clause | nota licencyjna |

Podpis praw jest na mapie także offline (`katalog.json: podpis`).

**Skąd archiwa.** `narzedzia/zbuduj-region.py` czyta oficjalny tygodniowy plik planety OpenFreeMap (PMTiles, wydanie z `katalog.json`) zakresami bajtów: nagłówek, katalogi i same kafle regionu. Cztery regiony to 127 odczytów i 9,4 MB z pliku liczącego dziesiątki gigabajtów. Publiczna instancja kafli nie jest do tego używana; z usługi pochodzą tylko 4 pliki czcionek.

Historia, bez upiększeń: pierwsze archiwa zbudowałem z kafli publicznej instancji (około 260 żądań), bo host pliku planety był wtedy niedostępny. Po dopuszczeniu hosta przebudowałem je z pliku planety. Porównanie: 118 z 118 kafli identycznych bajt w bajt, więc oba źródła podają to samo wydanie.

## Wielkość danych

| Region | Rozmiar | Kafli | Poziom 10 | 11 | 12 | 13 | 14 |
|---|---|---|---|---|---|---|---|
| Poznań, lekki | 0,54 MB | 9 | 108 kB | 134 kB | 306 kB | – | – |
| Poznań, pełny (10 × 6 km) | 4,89 MB | 67 | 108 kB | 134 kB | 306 kB | 719 kB | 3742 kB |
| Wrocław, lekki | 0,55 MB | 9 | 114 kB | 151 kB | 301 kB | – | – |
| Wrocław, pełny (8 × 7 km) | 3,84 MB | 51 | 114 kB | 151 kB | 301 kB | 541 kB | 2824 kB |
| Czcionki (raz, wspólne) | 0,41 MB | 4 pliki | | | | | |

Wnioski z pomiaru:

1. Poziom 14 to trzy czwarte regionu pełnego: około 90 kB na kafel w mieście (1,5 × 1,5 km).
2. Poziomy 0–9 nie nadają się do regionu: pierwsza budowa z poziomami 0–12 dała 3,4 MB na 19 kafli, bo niskie poziomy obejmują pół kraju albo świat. Region zaczyna się od poziomu 10; poniżej widać samą trasę na tle.
3. Rząd wielkości dla miasta 30 × 30 km w rozmiarze pełnym: 400 kafli poziomu 14, czyli około 35–45 MB. To szacunek z tych dwóch regionów, nie pomiar.
4. Magazyn przeglądarki zajmuje tyle, ile pliki: 8,73 MB plików to 9,14 MB według przeglądarki; po usunięciu 0 MB.

## Pamięć

Chromium bez ekranu, grafika programowa. Sterta JS mierzona po wymuszonym odśmiecaniu; „procesy” to pamięć rezydentna wszystkich procesów przeglądarki (strona, grafika, sieć), zawyżona przez programowe rysowanie.

| Etap | Sterta JS | Sterta przed odśmiecaniem | Procesy przeglądarki |
|---|---|---|---|
| sama trasa, bez regionu | 6,81 MB | 23,15 MB | 513 MB |
| po pobraniu regionu lekkiego (0,5 MB), mapa prywatna | 7,79 MB | 8,02 MB | 644 MB |
| Night z regionu lekkiego | 11,1 MB | 12,83 MB | 773 MB |
| po Night, Day i Minimal z regionu pełnego (4,9 MB) | 14,63 MB | 29,85 MB | 851 MB |
| po zbudowaniu karty z podkładem | 14,73 MB | 16,43 MB | 852 MB |
| po usunięciu regionów Poznania, sama trasa | 32,49 MB | 40,01 MB | 1269 MB |
| po restarcie bez sieci: Night, Day, Minimal i karta | 12,47 MB | 38,22 MB | 748 MB |

Odczyt jest oszczędny: mapa bierze z pliku tylko potrzebne kafle (w pomiarze 4 kafle, 0,3 MB po rozpakowaniu), a nie całe archiwum. Całe archiwum trafia do pamięci tylko na chwilę przy liczeniu sumy kontrolnej (po pobraniu i na żądanie „Sprawdź”).

Obserwacja do wyjaśnienia: po długiej sesji laboratoryjnej (kilkanaście map tworzonych i niszczonych, cztery pobrania, urwanie, uszkodzenie, kontrole sumy) sterta po odśmiecaniu urosła z 7 do 32 MB, a po restarcie wróciła do 12 MB. Nie ustaliłem, co ją trzyma. Do sprawdzenia przed produktem; w zwykłym użyciu (jedna mapa na trening) nie wystąpiło.

## Pliki

| Plik | Rola |
|---|---|
| `../offline.mjs` | Nagłówek i kontrola archiwum, budżet, dobór regionu, magazyn OPFS, protokół dla MapLibre |
| `../offline.test.mjs` | 5 testów na prawdziwych archiwach |
| `katalog.json` | Regiony: rozmiar, suma, poziomy, ramka, licencje, podpis |
| `regiony/*.pmtiles.gz`, `czcionki/` | Archiwa laboratoryjne i czcionki, spakowane gzip; serwer oddaje je z `content-encoding: gzip`, a rozmiar i suma w katalogu dotyczą treści rozpakowanej |
| `narzedzia/zbuduj-region.py` | Budowa archiwów |
| `demo/` | Laboratorium i jego serwer |
| `odbior/przegladarka.mjs`, `odbior/wynik.json`, `galeria/` | Odbiór (24 punkty), pomiary, 12 zrzutów |

## Instrukcja dla Klaudiusza I

1. **Bez zmian we wspólnych plikach.** Wszystko jest w `one/mapy/`. Zmiany w istniejących plikach modułu: `podklad.mjs` eksportuje `bibliotekaMap` i opisuje podkład z urządzenia innym zdaniem niż mapę online; `package.json` ma zależność `pmtiles` 4.5.0; test modułu dopuszcza `fetch` w `offline.mjs` i pilnuje, że plik nie wymienia żadnego hosta.
2. **Podłączenie w One.** Raz na stronę: `const ml=await bibliotekaMap(BIBLIOTEKA); const sklad=await magazyn(); podlacz(ml, pmtiles, sklad, {naBlad})`. Potem `sterowaniePodkladem(mapa, {dostawca: dostawcaOffline(region, katalog, location.host), zgoda: {czy:()=>true, zapisz(){}}})`. Zgoda na połączenie nie jest potrzebna, bo połączenia nie ma; decyzja, czy mimo to pytać, należy do Ciebie.
3. **Serwer One** musi oddawać `pmtiles/dist/pmtiles.js` obok plików MapLibre (wzór w `offline/demo/serwer.mjs`) oraz typy `.pmtiles` i `.pbf`.
4. **Polityka treści.** Tryb offline nie wymaga wpisu dostawcy w `connect-src`. Własny protokół ma host strony, więc filtr żądań w `tloOnline` przepuszcza go bez wyjątku.
5. **Skąd regiony w produkcie.** Nie z repozytorium kodu. Propozycja: pliki regionów w repozytorium zasobów albo na własnym serwerze, katalog z rozmiarem i sumą; budowa z pliku planety (`narzedzia/zbuduj-region.py` albo `pmtiles extract`), nie z kafli publicznej instancji.
6. **Android.** OPFS działa w WebView od Chromium 102; trwałość danych i limit miejsca w powłoce natywnej wymagają sprawdzenia na telefonie. Nie sprawdzałem.
7. **Czego nie ma.** Wznawiania urwanego pobierania od miejsca przerwania (dziś: pobierz ponownie), aktualizacji regionu do nowszego wydania, łączenia regionów na jednej mapie (dziś: jeden region na trasę, wybierany przez `regionDlaSladu`), poziomów 0–9.
8. **`.gitattributes`.** Test `blizna-420` wymaga reguły `binary` dla każdego rozszerzenia pliku binarnego w repozytorium. `.pmtiles` i `.pbf` jej nie mają, a plik jest wspólny, więc go nie zmieniałem: archiwa leżą jako `.gz` (ta reguła już jest). Jeśli regiony mają kiedyś leżeć w repozytorium wprost, trzeba dopisać `*.pmtiles binary` i `*.pbf binary`.
9. **Testy do listy CI:** `node --test one/mapy/offline.test.mjs`.
