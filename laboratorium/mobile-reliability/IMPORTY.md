# Import Everything II • dokładność

Wersja One 8298b089ea2d4cc7e4c4f8bb3104ffb1903a3ef7. Porównanie z niezmienionym plikiem propozycji one/mapy/propozycje/przebieg-dystans-sladu.patch z 438744a0ccdc5ced32cf337c0734f46836eca45f. Zastosowano wyłącznie w katalogu tymczasowym z zerową tolerancją niedopasowania. Ten sam bufor trafia do obu czytników.

## GPX BEFORE / AFTER

200 śladów po 480 sekund. Pięć geometrii, błąd na oś 0 / 0,5 / 1,5 / 3 m, próbki co 1 lub 5 s i pięć ziaren. W celu kontroli geometrii generator zadaje położenia dla znanego dystansu. Bezszumowe powtórki są identyczne. Odcinki ruchu mają 1200 m, nawroty co 50 m, koło ma obwód 600 m. Luka pomija punkty między 130 a 180 sekundą na prostej. Błędy niezależne, bez modelu konkretnego odbiornika. MAE w metrach dla zaszumionych wariantów.

| Kształt | n | Oryginał | Propozycja | Największy błąd po |
|---|---:|---:|---:|---:|
| Prosta | 30 | 360,24 | 21,40 | 82,06 |
| Koło | 30 | 359,97 | 22,27 | 78,85 |
| Nawroty | 30 | 369,39 | 102,54 | 197,98 |
| Prosta z luką | 30 | 326,52 | 19,89 | 71,89 |
| Postój, oczekiwane 0 m | 30 | 842,40 | 239,36 | 510,47 |

W ruchu z szumem MAE spadł z 354,03 do 41,53 m. Powyżej pomocniczego progu 3% pozostało 46/120 zamiast 81/120. W pięciu przypadkach błąd wzrósł o ponad centymetr. Dla kontroli bez szumu maksymalny błąd wynosił 0,88 m w obu wariantach. FIT i TCX z dystansem urządzenia po 1200 m przed i po. Proponuję zachować łatkę do dalszego odbioru z nawrotami i postojem. Wyniki nie uzasadniają automatycznego zatwierdzania dystansu ani zmiany zasad rekordów. Minimalna reprodukcja w imports.mjs, wartości wszystkich wariantów w wyniki/gpx.json.

## Pliki i pozostałe źródła

- 1200 m, 460 s całkowitych, 400 s ruchu, przerwa 60 s. FIT i GPX oddały oba czasy. Dla TCX miary dały 399 s ruchu, różnica 1 s. Wymaga porównania granic próbek z regułą urządzenia. Każdy z trzech formatów odrzucił skrócenie o 29 bajtów i wariant 16-bajtowy. Nie jest to dowód wykrycia każdej korupcji.
- Powielenie pierwszego okrążenia w generatorze FIT i TCX dało trzy okrążenia zamiast dwóch. Łączna droga bez zmian. GPX nie zawierał takich okrążeń. FIT multisport rozdzielił bieg i rower. FIT z podsportem 1 bez GPS zwrócił 540 m i status wewnątrz. Brak GPS sam w sobie nie identyfikuje bieżni. Brak tętna i kadencji nie blokował odczytu.
- Półmaraton 21097,5 m w 5712,47 s w próbie pomiar-pliku. FIT i TCX zachowały 21097500 mm i 571247 cs w pomiarze, projekcja zwykłego wpisu dała 21098 m i 5712 s. GPX z geometrii dał 21096 m. Sprawdzono także 21096, 21097, 21098. Pomiar pliku nie dowodzi oficjalnego wyniku.
- Intervals.icu wyłącznie funkcja opisAktywnosci i lokalny symulator. 7315,2 m → 7315 m, całkowity 2700 s, ruch 2580 s. Zero ruchu → null. Ruch 2900 przy całkowitym 2700 → oba 2900, dystans −5 → 0. Niepoprawny UTC i lokalne 02:15 przy zmianie czasu w Warszawie 25.10.2026 dały różnicę godziny względem jawnego UTC. Są to normalizacje adaptera. Proponuję sygnalizować sprzeczności przed potwierdzeniem.
- Ręcznie 7500 m i 330 s/km → 2475 s, czyli 41:15. Regresje obejmują przerwy, źródła OCR, ręczne, zegarek, FIT, Strava i Intervals, kontrolę powtórzeń i restart. Podobieństwo ręcznego wpisu wymaga decyzji.

## OCR • 8 obrazów

Cztery własne karty po polsku i angielsku w dwóch wariantach, jasny PNG i ciemny JPEG 72, fonty 34 i 22. Tesseract.js 7, pol+eng z sumami modeli sprawdzonymi względem One, tryb 6, bez wysyłki. Poniżej wynik ogólnego parsera odczyt na rzeczywistym tekście OCR. Pole czasu oficjalnego ocenione celowo także w zwykłym polu czasu dla pokazania ograniczenia.

| Pole | Poprawne | Brak | Inna wartość | Inna bez uwagi przy pewności obrazu ≥80 |
|---|---:|---:|---:|---:|
| km lub mile | 6 | 0 | 2 | 2 |
| Czas całkowity | 6 | 0 | 0 | 0 |
| Czas oficjalny w zwykłym polu | 0 | 2 | 0 | 0 |
| Ruch | 4 | 0 | 0 | 0 |
| Tempo | 2 | 0 | 0 | 0 |
| Tętno | 0 | 2 | 0 | 0 |

Ogólny parser 18/24. Obie różnice dystansu to zaokrąglenie o 0,5 m. W odrębnym torze sportowym sygnalyOcr oba razy zwrócił poprawne 21097500 mm i 571247 cs. Po uwzględnieniu tych czterech pól dostępnych łącznie 22/24, dwa pominięcia etykiety „Tętno 143 bpm”, bez pozostałych błędnych wartości. W panel.mjs taki wynik sportowy zatrzymuje się w precyzyjnym podglądzie. Nie testowano zapisu z przeglądarki. To mały zestaw diagnostyczny, bez podstaw do szacowania skuteczności populacyjnej. Szczegóły w wyniki/ocr.log.

ASTRA CLOUD III — OPERATION NEVER LOSE A RUN
