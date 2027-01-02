# Przykłady analiz

Dwadzieścia cztery zmyślone biegi. Plik powstał poleceniem `node egzamin/dokumenty-biegu.mjs`, więc pokazuje prawdziwe wyniki silnika. Każdy bieg można otworzyć w `DEMONSTRATOR.html#numer`, na przykład `DEMONSTRATOR.html#09-6x1km`. Przyciski mapy, wykresu i powtórki działają tam tak jak w One.

Porównań z tym, co włożono do biegu: 60, zgodnych: 60.

## 01-poczatkujacy-3km · Początkujący, 3 km

**Wejście.** 1000 m po 430 s/km, postój 40 s, 1000 m po 440 s/km, postój 55 s, 1000 m po 455 s/km.

| Co | Oczekiwane | Policzone | Zgodne |
|---|---|---|---|
| dystans | 3 km | 3 km | tak |
| postoje | 1:35 | 1:35 | tak |
| rodzaj biegu | nieokreślony | nieokreślony | tak |

**Odpowiedź bez AI.** 3 km, 22:05, średnio 7:22 min/km. Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły. Od 5. odcinka (po 500 m) tempo spadło: 7:15 min/km przed i 7:35 min/km potem. Postoje zajęły 1:35.

**Ograniczenia.** Brak zastrzeżeń do pomiaru.

**Momenty.** Najszybsze trzy odcinki z rzędu: od 1. do 3., 7:14 min/km. `0–690 s` (mapa, wykres, powtórka) Najszybszy ciągły odcinek 400 m: 2:52. `204–376 s` (mapa, wykres, powtórka) Najrówniejsze trzy odcinki z rzędu: od 2. do 4. `215–965 s` (mapa, wykres, powtórka)

**Pytania dalej.** „Czy biegłem równo?” Pierwsza połowa: 7:14 min/km, druga połowa: 7:30 min/km (positive split). Odcinki różniły się od średniej typowo o 2,3%, a najszybszy od najwolniejszego o 0:25 min/km. „Który kilometr był najszybszy?” Najszybszy był odcinek 2 (po 500 m): 7:10 min/km.

**Pakiet dla Wiesława** (szybki, bez tętna, około 399 tokenów).

```json
{"k":"biegamy-pakiet-biegu-v1","w":1,"d":"2026-10-03","c":"Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły.","l":[["dystans","dystans przyjęty do statystyk","3 km"],["czas","czas całkowity","23:40"],["ruch","czas ruchu","22:05"],["tempo","średnie tempo","7:22 min/km"],["zwolnienie-nr","odcinek, od którego bieg jest wolniejszy","5"],["odcinek-krok","długość odcinka","500 m"],["tempo-przed-zwolnieniem","tempo przed zwolnieniem","7:15 min/km"],["tempo-po-zwolnieniu","tempo po zwolnieniu","7:35 min/km"],["postoje","czas postojów","1:35"]],"o":[["fakt","3 km, 22:05, średnio 7:22 min/km."],["brak","Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły."],["fakt","Od 5. odcinka (po 500 m) tempo spadło: 7:15 min/km przed i 7:35 min/km potem."],["fakt","Postoje zajęły 1:35."]]}
```

## 02-pierwsze-5km · Pierwsze 5 km bez zatrzymania

**Wejście.** 5000 m po 405 s/km.

| Co | Oczekiwane | Policzone | Zgodne |
|---|---|---|---|
| dystans | 5 km | 5 km | tak |
| postoje | 0:00 | 0:00 | tak |
| rodzaj biegu | nieokreślony | nieokreślony | tak |

**Odpowiedź bez AI.** 5 km, 33:45, średnio 6:45 min/km. Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły. Obie połowy były w prawie tym samym tempie. Wobec 5 podobnych biegów tempo jest wolniejsze o 55 s/km. Ten bieg nie ma podanego rodzaju, więc to porównanie może być niesprawiedliwe.

**Ograniczenia.** Brak zastrzeżeń do pomiaru.

**Momenty.** Najrówniejsze trzy odcinki z rzędu: od 1. do 3. `0–1215 s` (mapa, wykres, powtórka) Najszybszy ciągły odcinek 5 km: 33:45. `0–2025 s` (mapa, wykres, powtórka) Najszybszy ciągły odcinek 3 km: 20:15. `713–1928 s` (mapa, wykres, powtórka)

**Pytania dalej.** „Czy biegłem równo?” Pierwsza połowa: 6:45 min/km, druga połowa: 6:45 min/km (równe połowy). Odcinki różniły się od średniej typowo o 0,1%, a najszybszy od najwolniejszego o 0:00 min/km. „Który kilometr był najszybszy?” Najszybszy był 5. kilometr: 6:45 min/km.

**Pakiet dla Wiesława** (szybki, bez tętna, około 366 tokenów).

```json
{"k":"biegamy-pakiet-biegu-v1","w":1,"d":"2026-10-03","c":"Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły.","l":[["dystans","dystans przyjęty do statystyk","5 km"],["czas","czas całkowity","33:45"],["ruch","czas ruchu","33:45"],["tempo","średnie tempo","6:45 min/km"],["podobne-ile","podobne biegi","5"],["roznica-podobne","tempo wobec podobnych biegów","55 s/km wolniej"]],"o":[["fakt","5 km, 33:45, średnio 6:45 min/km."],["brak","Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły."],["fakt","Obie połowy były w prawie tym samym tempie."],["fakt","Wobec 5 podobnych biegów tempo jest wolniejsze o 55 s/km."],["uwaga","Ten bieg nie ma podanego rodzaju, więc to porównanie może być niesprawiedliwe."]]}
```

## 03-spokojne-10km · Spokojne 10 km

**Wejście.** 10000 m po 350 s/km. Osoba napisała: Spokojny.

| Co | Oczekiwane | Policzone | Zgodne |
|---|---|---|---|
| dystans | 10 km | 10 km | tak |
| postoje | 0:00 | 0:00 | tak |
| rodzaj biegu | Spokojny | Spokojny | tak |

**Odpowiedź bez AI.** 10 km, 58:20, średnio 5:50 min/km. Ten bieg jest oznaczony jako „Spokojny”. Obie połowy były w prawie tym samym tempie. Wobec 5 podobnych biegów tempo jest takie samo w granicach kilku sekund.

**Ograniczenia.** Brak zastrzeżeń do pomiaru.

**Momenty.** Najszybszy ciągły odcinek 10 km: 58:20. `0–3500 s` (mapa, wykres, powtórka) Najrówniejsze trzy odcinki z rzędu: od 3. do 5. `700–1750 s` (mapa, wykres, powtórka) Najszybszy ciągły odcinek 5 km: 29:09. `855–2604 s` (mapa, wykres, powtórka)

**Pytania dalej.** „Czy biegłem równo?” Pierwsza połowa: 5:50 min/km, druga połowa: 5:50 min/km (równe połowy). Odcinki różniły się od średniej typowo o 0%, a najszybszy od najwolniejszego o 0:01 min/km. „Który kilometr był najszybszy?” Najszybszy był 6. kilometr: 5:50 min/km.

**Pakiet dla Wiesława** (szybki, bez tętna, około 246 tokenów).

```json
{"k":"biegamy-pakiet-biegu-v1","w":1,"d":"2026-10-03","c":"Ten bieg jest oznaczony jako „Spokojny”.","l":[["dystans","dystans przyjęty do statystyk","10 km"],["czas","czas całkowity","58:20"],["ruch","czas ruchu","58:20"],["tempo","średnie tempo","5:50 min/km"],["podobne-ile","podobne biegi","5"]],"o":[["fakt","10 km, 58:20, średnio 5:50 min/km."],["fakt","Ten bieg jest oznaczony jako „Spokojny”."],["fakt","Obie połowy były w prawie tym samym tempie."],["fakt","Wobec 5 podobnych biegów tempo jest takie samo w granicach kilku sekund."]]}
```

## 04-zlamac-50 · Próba złamania 50 minut na 10 km

**Wejście.** 6000 m po 298 s/km, 4000 m po 306 s/km. Osoba napisała: Start.

| Co | Oczekiwane | Policzone | Zgodne |
|---|---|---|---|
| dystans | 10 km | 10 km | tak |
| postoje | 0:00 | 0:00 | tak |
| rodzaj biegu | Start | Start | tak |
| połowy | positive split | positive split | tak |

**Odpowiedź bez AI.** 10 km, 50:13, średnio 5:01 min/km. Ten bieg jest oznaczony jako „Start”. Druga połowa była wolniejsza od pierwszej o 7 s/km.

**Ograniczenia.** Brak zastrzeżeń do pomiaru.

**Momenty.** Najszybszy ciągły odcinek 10 km: 50:13. `0–3013 s` (mapa, wykres, powtórka) Najszybszy ciągły odcinek 5 km: 24:50. `279–1769 s` (mapa, wykres, powtórka) Najszybsze trzy odcinki z rzędu: od 3. do 5., 4:58 min/km. `596–1490 s` (mapa, wykres, powtórka)

**Pytania dalej.** „Czy biegłem równo?” Pierwsza połowa: 4:58 min/km, druga połowa: 5:05 min/km (positive split). Odcinki różniły się od średniej typowo o 1,3%, a najszybszy od najwolniejszego o 0:09 min/km. „Który kilometr był najszybszy?” Najszybszy był 4. kilometr: 4:58 min/km.

**Pakiet dla Wiesława** (szybki, bez tętna, około 223 tokenów).

```json
{"k":"biegamy-pakiet-biegu-v1","w":1,"d":"2026-10-03","c":"Ten bieg jest oznaczony jako „Start”.","l":[["dystans","dystans przyjęty do statystyk","10 km"],["czas","czas całkowity","50:13"],["ruch","czas ruchu","50:13"],["tempo","średnie tempo","5:01 min/km"],["roznica-polowy","druga połowa wobec pierwszej","7 s/km wolniej"]],"o":[["fakt","10 km, 50:13, średnio 5:01 min/km."],["fakt","Ten bieg jest oznaczony jako „Start”."],["fakt","Druga połowa była wolniejsza od pierwszej o 7 s/km."]]}
```

## 05-negative-split · Druga połowa szybsza

**Wejście.** 4000 m po 340 s/km, 4000 m po 320 s/km.

| Co | Oczekiwane | Policzone | Zgodne |
|---|---|---|---|
| dystans | 8 km | 8 km | tak |
| połowy | negative split | negative split | tak |
| druga połowa wobec pierwszej | -1:-20 min/km | -1:-20 min/km | tak |

**Odpowiedź bez AI.** 8 km, 44:01, średnio 5:30 min/km. Możliwe, że to „Progresja”: każda trzecia część biegu była szybsza od poprzedniej. Druga połowa była szybsza od pierwszej o 20 s/km. Na końcu było przyspieszenie: ostatni pełny odcinek szybszy od średniej wcześniejszych o 11 s/km. Wobec 5 podobnych biegów tempo jest szybsze o 21 s/km. Ten bieg nie ma podanego rodzaju, więc to porównanie może być niesprawiedliwe.

**Ograniczenia.** Brak zastrzeżeń do pomiaru.

**Momenty.** Najrówniejsze trzy odcinki z rzędu: od 1. do 3. `0–1020 s` (mapa, wykres, powtórka) Tu bieg trwał dłużej o 0:20 niż w typowym tempie (5:30 min/km). `0–680 s` (mapa, wykres, powtórka) Najszybszy ciągły odcinek 5 km: 27:00. `1020–2640 s` (mapa, wykres, powtórka)

**Pytania dalej.** „Czy biegłem równo?” Pierwsza połowa: 5:40 min/km, druga połowa: 5:20 min/km (negative split). Odcinki różniły się od średniej typowo o 3,1%, a najszybszy od najwolniejszego o 0:21 min/km. „Który kilometr był najszybszy?” Najszybszy był 7. kilometr: 5:20 min/km.

**Pakiet dla Wiesława** (szybki, bez tętna, około 477 tokenów).

```json
{"k":"biegamy-pakiet-biegu-v1","w":1,"d":"2026-10-03","c":"Możliwe, że to „Progresja”: każda trzecia część biegu była szybsza od poprzedniej.","l":[["dystans","dystans przyjęty do statystyk","8 km"],["czas","czas całkowity","44:01"],["ruch","czas ruchu","44:01"],["tempo","średnie tempo","5:30 min/km"],["roznica-polowy","druga połowa wobec pierwszej","20 s/km szybciej"],["roznica-koncowka","ostatni pełny odcinek wobec średniej wcześniejszych","11 s/km szybciej"],["podobne-ile","podobne biegi","5"],["roznica-podobne","tempo wobec podobnych biegów","21 s/km szybciej"]],"o":[["fakt","8 km, 44:01, średnio 5:30 min/km."],["hipoteza","Możliwe, że to „Progresja”: każda trzecia część biegu była szybsza od poprzedniej."],["fakt","Druga połowa była szybsza od pierwszej o 20 s/km."],["fakt","Na końcu było przyspieszenie: ostatni pełny odcinek szybszy od średniej wcześniejszych o 11 s/km."],["fakt","Wobec 5 podobnych biegów tempo jest szybsze o 21 s/km."],["uwaga","Ten bieg nie ma podanego rodzaju, więc to porównanie może być niesprawiedliwe."]]}
```

## 06-za-szybko · Zbyt szybki początek

**Wejście.** 3000 m po 285 s/km, 5000 m po 330 s/km.

| Co | Oczekiwane | Policzone | Zgodne |
|---|---|---|---|
| dystans | 8 km | 8 km | tak |
| połowy | positive split | positive split | tak |
| zwolnienie od kilometra | 4 | 4 | tak |

**Odpowiedź bez AI.** 8 km, 41:46, średnio 5:13 min/km. Możliwe, że to „Tempo”: bieg ciągły był wyraźnie szybszy od Twoich spokojnych. Od 4. kilometra tempo spadło: 4:45 min/km przed i 5:30 min/km potem. Wobec 5 podobnych biegów tempo jest szybsze o 38 s/km. Ten bieg nie ma podanego rodzaju, więc to porównanie może być niesprawiedliwe.

**Ograniczenia.** Brak zastrzeżeń do pomiaru.

**Momenty.** Najszybsze trzy odcinki z rzędu: od 1. do 3., 4:45 min/km. `0–856 s` (mapa, wykres, powtórka) Najszybszy ciągły odcinek 3 km: 14:16. `0–856 s` (mapa, wykres, powtórka) Najszybszy ciągły odcinek 5 km: 25:16. `0–1516 s` (mapa, wykres, powtórka)

**Pytania dalej.** „Czy biegłem równo?” Pierwsza połowa: 4:56 min/km, druga połowa: 5:30 min/km (positive split). Odcinki różniły się od średniej typowo o 6,9%, a najszybszy od najwolniejszego o 0:45 min/km. „Który kilometr był najszybszy?” Najszybszy był 2. kilometr: 4:45 min/km.

**Pakiet dla Wiesława** (szybki, bez tętna, około 446 tokenów).

```json
{"k":"biegamy-pakiet-biegu-v1","w":1,"d":"2026-10-03","c":"Możliwe, że to „Tempo”: bieg ciągły był wyraźnie szybszy od Twoich spokojnych.","l":[["dystans","dystans przyjęty do statystyk","8 km"],["czas","czas całkowity","41:46"],["ruch","czas ruchu","41:46"],["tempo","średnie tempo","5:13 min/km"],["zwolnienie-nr","odcinek, od którego bieg jest wolniejszy","4"],["tempo-przed-zwolnieniem","tempo przed zwolnieniem","4:45 min/km"],["tempo-po-zwolnieniu","tempo po zwolnieniu","5:30 min/km"],["podobne-ile","podobne biegi","5"],["roznica-podobne","tempo wobec podobnych biegów","38 s/km szybciej"]],"o":[["fakt","8 km, 41:46, średnio 5:13 min/km."],["hipoteza","Możliwe, że to „Tempo”: bieg ciągły był wyraźnie szybszy od Twoich spokojnych."],["fakt","Od 4. kilometra tempo spadło: 4:45 min/km przed i 5:30 min/km potem."],["fakt","Wobec 5 podobnych biegów tempo jest szybsze o 38 s/km."],["uwaga","Ten bieg nie ma podanego rodzaju, więc to porównanie może być niesprawiedliwe."]]}
```

## 07-podbiegi · Bieg po górce

**Wejście.** 3000 m po 330 s/km, 1000 m po 385 s/km, 1000 m po 310 s/km, 3000 m po 330 s/km.

| Co | Oczekiwane | Policzone | Zgodne |
|---|---|---|---|
| dystans | 8 km | 8 km | tak |
| najwolniejszy kilometr | 4 | 4 | tak |

**Odpowiedź bez AI.** 8 km, 44:36, średnio 5:35 min/km. Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły. Druga połowa była szybsza od pierwszej o 19 s/km. Wobec 5 podobnych biegów tempo jest szybsze o 16 s/km. Ten bieg nie ma podanego rodzaju, więc to porównanie może być niesprawiedliwe.

**Ograniczenia.** Brak zastrzeżeń do pomiaru.

**Momenty.** Najrówniejsze trzy odcinki z rzędu: od 1. do 3. `0–991 s` (mapa, wykres, powtórka) Największy podbieg: 1050 m, 58 m w górę, średnio 5,5%. `974–1376 s` (mapa, wykres, powtórka) Podbieg 1: 1050 m, średnio 5,5%. `974–1376 s` (mapa, wykres, powtórka)

**Pytania dalej.** „Czy biegłem równo?” Pierwsza połowa: 5:44 min/km, druga połowa: 5:25 min/km (negative split). Odcinki różniły się od średniej typowo o 6%, a najszybszy od najwolniejszego o 1:15 min/km. „Który kilometr był najszybszy?” Najszybszy był 5. kilometr: 5:10 min/km. Ten odcinek prowadził w dół, więc część tempa dała trasa.

**Pakiet dla Wiesława** (szybki, bez tętna, około 399 tokenów).

```json
{"k":"biegamy-pakiet-biegu-v1","w":1,"d":"2026-10-03","c":"Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły.","l":[["dystans","dystans przyjęty do statystyk","8 km"],["czas","czas całkowity","44:36"],["ruch","czas ruchu","44:36"],["tempo","średnie tempo","5:35 min/km"],["roznica-polowy","druga połowa wobec pierwszej","19 s/km szybciej"],["podobne-ile","podobne biegi","5"],["roznica-podobne","tempo wobec podobnych biegów","16 s/km szybciej"]],"o":[["fakt","8 km, 44:36, średnio 5:35 min/km."],["brak","Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły."],["fakt","Druga połowa była szybsza od pierwszej o 19 s/km."],["fakt","Wobec 5 podobnych biegów tempo jest szybsze o 16 s/km."],["uwaga","Ten bieg nie ma podanego rodzaju, więc to porównanie może być niesprawiedliwe."]]}
```

## 08-dlugie-postoje · Miasto, długie postoje na światłach

**Wejście.** 1730 m po 335 s/km, postój 75 s, 910 m po 335 s/km, postój 140 s, 2260 m po 335 s/km, postój 45 s, 640 m po 335 s/km, postój 60 s, 1460 m po 335 s/km.

| Co | Oczekiwane | Policzone | Zgodne |
|---|---|---|---|
| dystans | 7 km | 7 km | tak |
| postoje | 5:20 | 5:20 | tak |
| seria powtórzeń | nie ma | nie ma | tak |

**Odpowiedź bez AI.** 7 km, 39:06, średnio 5:35 min/km. Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły. Obie połowy były w prawie tym samym tempie. Postoje zajęły 5:20. Wobec 5 podobnych biegów tempo jest szybsze o 17 s/km. Ten bieg nie ma podanego rodzaju, więc to porównanie może być niesprawiedliwe.

**Ograniczenia.** Brak zastrzeżeń do pomiaru.

**Momenty.** Najrówniejsze trzy odcinki z rzędu: od 1. do 3. `0–1221 s` (mapa, wykres, powtórka) Najszybsze trzy odcinki z rzędu: od 2. do 4., 5:35 min/km. `335–1556 s` (mapa, wykres, powtórka) Zatrzymanie na 1:15, rozpoznane po braku ruchu. `580–655 s` (mapa, wykres, powtórka)

**Pytania dalej.** „Czy biegłem równo?” Pierwsza połowa: 5:35 min/km, druga połowa: 5:35 min/km (równe połowy). Odcinki różniły się od średniej typowo o 0,1%, a najszybszy od najwolniejszego o 0:01 min/km. „Który kilometr był najszybszy?” Najszybszy był 6. kilometr: 5:35 min/km.

**Pakiet dla Wiesława** (szybki, bez tętna, około 395 tokenów).

```json
{"k":"biegamy-pakiet-biegu-v1","w":1,"d":"2026-10-03","c":"Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły.","l":[["dystans","dystans przyjęty do statystyk","7 km"],["czas","czas całkowity","44:26"],["ruch","czas ruchu","39:06"],["tempo","średnie tempo","5:35 min/km"],["postoje","czas postojów","5:20"],["podobne-ile","podobne biegi","5"],["roznica-podobne","tempo wobec podobnych biegów","17 s/km szybciej"]],"o":[["fakt","7 km, 39:06, średnio 5:35 min/km."],["brak","Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły."],["fakt","Obie połowy były w prawie tym samym tempie."],["fakt","Postoje zajęły 5:20."],["fakt","Wobec 5 podobnych biegów tempo jest szybsze o 17 s/km."],["uwaga","Ten bieg nie ma podanego rodzaju, więc to porównanie może być niesprawiedliwe."]]}
```

## 09-6x1km · 6 × 1 km

**Wejście.** 2000 m po 350 s/km, 1000 m po 240 s/km, 120 s po 430 s/km, 1000 m po 240 s/km, 120 s po 430 s/km, 1000 m po 240 s/km, 120 s po 430 s/km, 1000 m po 240 s/km, 120 s po 430 s/km, 1000 m po 240 s/km, 120 s po 430 s/km, 1000 m po 240 s/km, 1500 m po 360 s/km. Osoba napisała: Interwały. Plan: Interwały.

| Co | Oczekiwane | Policzone | Zgodne |
|---|---|---|---|
| rodzaj biegu | Interwały | Interwały | tak |
| powtórzenia | 6 | 6 | tak |
| tempo powtórzeń | 4:00 min/km | 4:00 min/km | tak |
| przerwa | 2:00 | 2:00 | tak |
| powtórzenia w zadanym tempie | 6 | 6 | tak |

**Odpowiedź bez AI.** 10,9 km, 54:44, średnio 5:01 min/km. W planie był trening „Interwały”. Plan miał 6 powtórzeń, zrobione: 6. W pliku jest 6 powtórzeń, średnio 4:00 min/km. Najszybsze było 2., najwolniejsze 3. Rozrzut: 0,4%, czyli były praktycznie równe.

**Ograniczenia.** Brak zastrzeżeń do pomiaru.

**Momenty.** Najszybszy ciągły odcinek 10 km: 49:20. `0–2960 s` (mapa, wykres, powtórka) Najszybszy ciągły odcinek 5 km: 22:59. `643–2022 s` (mapa, wykres, powtórka) Najszybszy ciągły odcinek 1 km: 4:00. `701–941 s` (mapa, wykres, powtórka)

**Pytania dalej.** „Jakie były przerwy?” Przerwy trwały średnio 2:00, od 2:00 do 2:00. W planie: 2:00. Wszystkie zgodne z planem. We wszystkich był trucht. Tętno spadało w nich średnio o 47 ud./min. „Które powtórzenie było najszybsze?” Najszybsze było powtórzenie 2: czas 4:00, tempo 4:00 min/km. Różnica między najszybszym a najwolniejszym nie ma nawet jednego procenta, więc traktuj je jak równe.

**Pakiet dla Wiesława** (szybki, bez tętna, około 417 tokenów).

```json
{"k":"biegamy-pakiet-biegu-v1","w":1,"d":"2026-10-03","c":"W planie był trening „Interwały”.","l":[["dystans","dystans przyjęty do statystyk","10,9 km"],["czas","czas całkowity","54:44"],["ruch","czas ruchu","54:44"],["tempo","średnie tempo","5:01 min/km"],["plan-powtorzen","powtórzenia w planie","6"],["plan-zrobione","wykonane powtórzenia z planu","6"],["powtorzenia-ile","liczba powtórzeń","6"],["powt-tempo","średnie tempo powtórzeń","4:00 min/km"],["powt-najlepsze","numer najszybszego powtórzenia","2"],["powt-najslabsze","numer najwolniejszego powtórzenia","3"],["powt-rozrzut","rozrzut tempa powtórzeń","0,4%"]],"o":[["fakt","10,9 km, 54:44, średnio 5:01 min/km."],["fakt","W planie był trening „Interwały”."],["fakt","Plan miał 6 powtórzeń, zrobione: 6."],["fakt","W pliku jest 6 powtórzeń, średnio 4:00 min/km."],["fakt","Najszybsze było 2., najwolniejsze 3. Rozrzut: 0,4%, czyli były praktycznie równe."]]}
```

## 10-niedokonczone · Niedokończone 8 × 800 m

**Wejście.** 2000 m po 350 s/km, 800 m po 225 s/km, 90 s po 430 s/km, 800 m po 228 s/km, 90 s po 430 s/km, 800 m po 231 s/km, 90 s po 430 s/km, 800 m po 234 s/km, 90 s po 430 s/km, 800 m po 237 s/km, 90 s po 430 s/km, 800 m po 240 s/km, 90 s po 430 s/km, 800 m po 243 s/km, 1500 m po 360 s/km. Plan: Interwały.

| Co | Oczekiwane | Policzone | Zgodne |
|---|---|---|---|
| rodzaj biegu | Interwały | Interwały | tak |
| powtórzenia | 7 | 7 | tak |
| zabrakło powtórzeń | 1 | 1 | tak |

**Odpowiedź bez AI.** 10,36 km, 51:35, średnio 4:59 min/km. W planie był trening „Interwały”. Plan miał 8 powtórzeń, zrobione: 7. W pliku jest 7 powtórzeń, średnio 3:54 min/km. Najszybsze było 1., najwolniejsze 7. Rozrzut: 8%. Od powtórzenia 4 tempo jest trwale wolniejsze. Samo to powtórzenie: 3:55 min/km.

**Ograniczenia.** Brak zastrzeżeń do pomiaru.

**Momenty.** Najszybszy ciągły odcinek 10 km: 49:26. `0–2966 s` (mapa, wykres, powtórka) Najszybszy ciągły odcinek 1 km: 4:11. `630–881 s` (mapa, wykres, powtórka) Najszybszy ciągły odcinek 3 km: 13:12. `637–1429 s` (mapa, wykres, powtórka)

**Pytania dalej.** „Jakie były przerwy?” Przerwy trwały średnio 1:30, od 1:30 do 1:30. W planie: 1:30. Wszystkie zgodne z planem. We wszystkich był trucht. Tętno spadało w nich średnio o 49 ud./min. „Które powtórzenie było najszybsze?” Najszybsze było powtórzenie 1: czas 3:00, tempo 3:45 min/km.

**Pakiet dla Wiesława** (szybki, bez tętna, około 498 tokenów).

```json
{"k":"biegamy-pakiet-biegu-v1","w":1,"d":"2026-10-03","c":"W planie był trening „Interwały”.","l":[["dystans","dystans przyjęty do statystyk","10,36 km"],["czas","czas całkowity","51:35"],["ruch","czas ruchu","51:35"],["tempo","średnie tempo","4:59 min/km"],["plan-powtorzen","powtórzenia w planie","8"],["plan-zrobione","wykonane powtórzenia z planu","7"],["powtorzenia-ile","liczba powtórzeń","7"],["powt-tempo","średnie tempo powtórzeń","3:54 min/km"],["powt-najlepsze","numer najszybszego powtórzenia","1"],["powt-najslabsze","numer najwolniejszego powtórzenia","7"],["powt-rozrzut","rozrzut tempa powtórzeń","8%"],["powt-zwolnienie-nr","powtórzenie, od którego tempo spada","4"],["powt-tempo-4","tempo powtórzenia 4","3:55 min/km"]],"o":[["fakt","10,36 km, 51:35, średnio 4:59 min/km."],["fakt","W planie był trening „Interwały”."],["fakt","Plan miał 8 powtórzeń, zrobione: 7."],["fakt","W pliku jest 7 powtórzeń, średnio 3:54 min/km."],["fakt","Najszybsze było 1., najwolniejsze 7. Rozrzut: 8%."],["fakt","Od powtórzenia 4 tempo jest trwale wolniejsze. Samo to powtórzenie: 3:55 min/km."]]}
```

## 11-polmaraton · Półmaraton

**Wejście.** 21097.5 m po 318→322 s/km. Osoba napisała: Start.

| Co | Oczekiwane | Policzone | Zgodne |
|---|---|---|---|
| dystans | 21,1 km | 21,1 km | tak |
| rodzaj biegu | Start | Start | tak |

**Odpowiedź bez AI.** 21,1 km, 1:52:30, średnio 5:20 min/km. Ten bieg jest oznaczony jako „Start”. Obie połowy były w prawie tym samym tempie.

**Ograniczenia.** Brak zastrzeżeń do pomiaru.

**Momenty.** Najszybsze trzy odcinki z rzędu: od 1. do 3., 5:18 min/km. `0–955 s` (mapa, wykres, powtórka) Najszybszy ciągły odcinek półmaraton: 1:52:30. `0–6750 s` (mapa, wykres, powtórka) Najszybszy ciągły odcinek 10 km: 53:09. `2–3191 s` (mapa, wykres, powtórka)

**Pytania dalej.** „Czy biegłem równo?” Pierwsza połowa: 5:19 min/km, druga połowa: 5:21 min/km (równe połowy). Odcinki różniły się od średniej typowo o 0,4%, a najszybszy od najwolniejszego o 0:04 min/km. „Który kilometr był najszybszy?” Najszybszy był 1. kilometr: 5:18 min/km.

**Pakiet dla Wiesława** (szybki, bez tętna, około 194 tokenów).

```json
{"k":"biegamy-pakiet-biegu-v1","w":1,"d":"2026-10-03","c":"Ten bieg jest oznaczony jako „Start”.","l":[["dystans","dystans przyjęty do statystyk","21,1 km"],["czas","czas całkowity","1:52:30"],["ruch","czas ruchu","1:52:30"],["tempo","średnie tempo","5:20 min/km"]],"o":[["fakt","21,1 km, 1:52:30, średnio 5:20 min/km."],["fakt","Ten bieg jest oznaczony jako „Start”."],["fakt","Obie połowy były w prawie tym samym tempie."]]}
```

## 12-maraton · Maraton ze ścianą na 32. kilometrze

**Wejście.** 31000 m po 330 s/km, 11195 m po 385 s/km. Osoba napisała: Start.

| Co | Oczekiwane | Policzone | Zgodne |
|---|---|---|---|
| dystans | 42,2 km | 42,2 km | tak |
| rodzaj biegu | Start | Start | tak |
| zwolnienie od kilometra | 32 | 32 | tak |

**Odpowiedź bez AI.** 42,2 km, 4:02:18, średnio 5:45 min/km. Ten bieg jest oznaczony jako „Start”. Od 32. kilometra tempo spadło: 5:30 min/km przed i 6:25 min/km potem.

**Ograniczenia.** Brak zastrzeżeń do pomiaru.

**Momenty.** Najszybszy ciągły odcinek maraton: 4:02:18. `0–14538 s` (mapa, wykres, powtórka) Najszybszy ciągły odcinek półmaraton: 1:56:01. `601–7562 s` (mapa, wykres, powtórka) Najszybszy ciągły odcinek 5 km: 27:29. `3646–5295 s` (mapa, wykres, powtórka)

**Pytania dalej.** „Czy biegłem równo?” Pierwsza połowa: 5:30 min/km, druga połowa: 5:59 min/km (positive split). Odcinki różniły się od średniej typowo o 7%, a najszybszy od najwolniejszego o 0:55 min/km. „Który kilometr był najszybszy?” Najszybszy był 7. kilometr: 5:30 min/km.

**Pakiet dla Wiesława** (szybki, bez tętna, około 294 tokenów).

```json
{"k":"biegamy-pakiet-biegu-v1","w":1,"d":"2026-10-03","c":"Ten bieg jest oznaczony jako „Start”.","l":[["dystans","dystans przyjęty do statystyk","42,2 km"],["czas","czas całkowity","4:02:18"],["ruch","czas ruchu","4:02:18"],["tempo","średnie tempo","5:45 min/km"],["zwolnienie-nr","odcinek, od którego bieg jest wolniejszy","32"],["tempo-przed-zwolnieniem","tempo przed zwolnieniem","5:30 min/km"],["tempo-po-zwolnieniu","tempo po zwolnieniu","6:25 min/km"]],"o":[["fakt","42,2 km, 4:02:18, średnio 5:45 min/km."],["fakt","Ten bieg jest oznaczony jako „Start”."],["fakt","Od 32. kilometra tempo spadło: 5:30 min/km przed i 6:25 min/km potem."]]}
```

## 13-ultra · Ultramaraton 80 km

**Wejście.** 25000 m po 420 s/km, postój 600 s, 30000 m po 450 s/km, postój 900 s, 25000 m po 500 s/km. Osoba napisała: Start.

| Co | Oczekiwane | Policzone | Zgodne |
|---|---|---|---|
| dystans | 80 km | 80 km | tak |
| postoje | 25:00 | 25:00 | tak |
| rodzaj biegu | Start | Start | tak |

**Odpowiedź bez AI.** 80 km, 10:08:18, średnio 7:36 min/km. Ten bieg jest oznaczony jako „Start”. Od 56. kilometra tempo spadło: 7:16 min/km przed i 8:20 min/km potem. Na tym odcinku trasa szła pod górę, więc wolniejsze tempo nie musi oznaczać zmęczenia. Postoje zajęły 25:00.

**Ograniczenia.** Brak zastrzeżeń do pomiaru.

**Momenty.** Najszybszy ciągły odcinek maraton: 5:13:55. `0–18835 s` (mapa, wykres, powtórka) Podbieg 1: 4000 m, średnio 3,1%. `21–1701 s` (mapa, wykres, powtórka) Najszybszy ciągły odcinek półmaraton: 2:27:39. `1610–10469 s` (mapa, wykres, powtórka)

**Pytania dalej.** „Czy biegłem równo?” Pierwsza połowa: 7:11 min/km, druga połowa: 8:01 min/km (positive split). Odcinki różniły się od średniej typowo o 7%, a najszybszy od najwolniejszego o 1:21 min/km. „Który kilometr był najszybszy?” Najszybszy był 12. kilometr: 7:00 min/km. Ten odcinek prowadził w dół, więc część tempa dała trasa.

**Pakiet dla Wiesława** (szybki, bez tętna, około 370 tokenów).

```json
{"k":"biegamy-pakiet-biegu-v1","w":1,"d":"2026-10-03","c":"Ten bieg jest oznaczony jako „Start”.","l":[["dystans","dystans przyjęty do statystyk","80 km"],["czas","czas całkowity","10:33:18"],["ruch","czas ruchu","10:08:18"],["tempo","średnie tempo","7:36 min/km"],["zwolnienie-nr","odcinek, od którego bieg jest wolniejszy","56"],["tempo-przed-zwolnieniem","tempo przed zwolnieniem","7:16 min/km"],["tempo-po-zwolnieniu","tempo po zwolnieniu","8:20 min/km"],["postoje","czas postojów","25:00"]],"o":[["fakt","80 km, 10:08:18, średnio 7:36 min/km."],["fakt","Ten bieg jest oznaczony jako „Start”."],["fakt","Od 56. kilometra tempo spadło: 7:16 min/km przed i 8:20 min/km potem."],["uwaga","Na tym odcinku trasa szła pod górę, więc wolniejsze tempo nie musi oznaczać zmęczenia."],["fakt","Postoje zajęły 25:00."]]}
```

## 14-bieznia · Bieżnia mechaniczna

**Wejście.** 7000 m po 330 s/km.

| Co | Oczekiwane | Policzone | Zgodne |
|---|---|---|---|
| dystans | 7 km | 7 km | tak |
| odnośniki do mapy | brak | brak | tak |

**Odpowiedź bez AI.** 7 km, 38:30, średnio 5:30 min/km. Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły. Obie połowy były w prawie tym samym tempie.

**Ograniczenia.** Brak zastrzeżeń do pomiaru.

**Momenty.** Najszybszy ciągły odcinek 5 km: 27:29. `639–2288 s` (tylko wykres) Najrówniejsze trzy odcinki z rzędu: od 3. do 5. `660–1650 s` (tylko wykres) Najszybszy ciągły odcinek 3 km: 16:29. `1296–2285 s` (tylko wykres)

**Pytania dalej.** „Czy biegłem równo?” Pierwsza połowa: 5:30 min/km, druga połowa: 5:30 min/km (równe połowy). Odcinki różniły się od średniej typowo o 0,1%, a najszybszy od najwolniejszego o 0:00 min/km. „Który kilometr był najszybszy?” Najszybszy był 6. kilometr: 5:30 min/km.

**Pakiet dla Wiesława** (szybki, bez tętna, około 245 tokenów).

```json
{"k":"biegamy-pakiet-biegu-v1","w":1,"d":"2026-10-03","c":"Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły.","l":[["dystans","dystans przyjęty do statystyk","7 km"],["czas","czas całkowity","38:30"],["ruch","czas ruchu","38:30"],["tempo","średnie tempo","5:30 min/km"]],"o":[["fakt","7 km, 38:30, średnio 5:30 min/km."],["brak","Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły."],["fakt","Obie połowy były w prawie tym samym tempie."]]}
```

## 15-bez-pulsometru · Bez pulsometru

**Wejście.** 6000 m po 335 s/km.

| Co | Oczekiwane | Policzone | Zgodne |
|---|---|---|---|
| dystans | 6 km | 6 km | tak |
| tętno | brak pomiaru | brak pomiaru | tak |

**Odpowiedź bez AI.** 6 km, 33:30, średnio 5:35 min/km. Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły. Obie połowy były w prawie tym samym tempie. Wobec 5 podobnych biegów tempo jest szybsze o 20 s/km. Ten bieg nie ma podanego rodzaju, więc to porównanie może być niesprawiedliwe.

**Ograniczenia.** Brak zastrzeżeń do pomiaru.

**Momenty.** Najszybszy ciągły odcinek 5 km: 27:55. `308–1983 s` (mapa, wykres, powtórka) Najrówniejsze trzy odcinki z rzędu: od 3. do 5. `670–1675 s` (mapa, wykres, powtórka) Najszybszy ciągły odcinek 3 km: 16:45. `851–1856 s` (mapa, wykres, powtórka)

**Pytania dalej.** „Czy biegłem równo?” Pierwsza połowa: 5:35 min/km, druga połowa: 5:35 min/km (równe połowy). Odcinki różniły się od średniej typowo o 0,1%, a najszybszy od najwolniejszego o 0:00 min/km. „Który kilometr był najszybszy?” Najszybszy był 6. kilometr: 5:35 min/km.

**Pakiet dla Wiesława** (szybki, bez tętna, około 365 tokenów).

```json
{"k":"biegamy-pakiet-biegu-v1","w":1,"d":"2026-10-03","c":"Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły.","l":[["dystans","dystans przyjęty do statystyk","6 km"],["czas","czas całkowity","33:30"],["ruch","czas ruchu","33:30"],["tempo","średnie tempo","5:35 min/km"],["podobne-ile","podobne biegi","5"],["roznica-podobne","tempo wobec podobnych biegów","20 s/km szybciej"]],"o":[["fakt","6 km, 33:30, średnio 5:35 min/km."],["brak","Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły."],["fakt","Obie połowy były w prawie tym samym tempie."],["fakt","Wobec 5 podobnych biegów tempo jest szybsze o 20 s/km."],["uwaga","Ten bieg nie ma podanego rodzaju, więc to porównanie może być niesprawiedliwe."]]}
```

## 16-uszkodzony-gps · GPS stoi, a licznik biegnie

**Wejście.** 5000 m po 300 s/km. Usterka: gps-stoi.

| Co | Oczekiwane | Policzone | Zgodne |
|---|---|---|---|
| dystans | 5 km | 5 km | tak |
| dystans | do wyjaśnienia | do wyjaśnienia | tak |

**Odpowiedź bez AI.** 5 km, 25:01, średnio 5:00 min/km. Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły. Zegarek zapisał 5 km, a ślad GPS ma 200 m. Nie potrafię potwierdzić tego dystansu, więc nie nadaje się na rekord bez wyjaśnienia. Obie połowy były w prawie tym samym tempie.

**Ograniczenia.** Zegarek zapisał 5 km, a ślad GPS ma 200 m. Nie potrafię potwierdzić tego dystansu, więc nie nadaje się na rekord bez wyjaśnienia.

**Momenty.** Najrówniejsze trzy odcinki z rzędu: od 1. do 3. `0–900 s` (mapa, wykres, powtórka) Najszybsze trzy odcinki z rzędu: od 2. do 4., 5:00 min/km. `300–1200 s` (mapa, wykres, powtórka)

**Pytania dalej.** „Czy biegłem równo?” Pierwsza połowa: 5:00 min/km, druga połowa: 5:00 min/km (równe połowy). Odcinki różniły się od średniej typowo o 0,1%, a najszybszy od najwolniejszego o 0:01 min/km. „Który kilometr był najszybszy?” Najszybszy był 4. kilometr: 5:00 min/km.

**Pakiet dla Wiesława** (szybki, bez tętna, około 419 tokenów).

```json
{"k":"biegamy-pakiet-biegu-v1","w":1,"d":"2026-10-03","c":"Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły.","l":[["dystans","dystans przyjęty do statystyk","5 km","do wyjaśnienia"],["czas","czas całkowity","25:01","do wyjaśnienia"],["ruch","czas ruchu","25:01","do wyjaśnienia"],["tempo","średnie tempo","5:00 min/km","do wyjaśnienia"],["uwaga-dystans-0","liczba z uwagi o jakości: dystans","5 km"],["uwaga-dystans-1","liczba z uwagi o jakości: dystans","200 m"]],"o":[["fakt","5 km, 25:01, średnio 5:00 min/km."],["brak","Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły."],["uwaga","Zegarek zapisał 5 km, a ślad GPS ma 200 m. Nie potrafię potwierdzić tego dystansu, więc nie nadaje się na rekord bez wyjaśnienia."],["fakt","Obie połowy były w prawie tym samym tempie."]],"z":["dystans czeka na potwierdzenie osoby"]}
```

## 17-dwa-zegarki · Dwa zegarki, jeden wysiłek

**Wejście.** 10000 m po 330 s/km.

| Co | Oczekiwane | Policzone | Zgodne |
|---|---|---|---|
| dystans | 10 km | 10 km | tak |

**Odpowiedź bez AI.** 10 km, 55:00, średnio 5:30 min/km. Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły. Obie połowy były w prawie tym samym tempie. Wobec 5 podobnych biegów tempo jest szybsze o 21 s/km. Ten bieg nie ma podanego rodzaju, więc to porównanie może być niesprawiedliwe.

**Ograniczenia.** Brak zastrzeżeń do pomiaru.

**Momenty.** Najszybszy ciągły odcinek 10 km: 55:00. `0–3300 s` (mapa, wykres, powtórka) Najszybszy ciągły odcinek 5 km: 27:29. `713–2362 s` (mapa, wykres, powtórka) Najszybszy ciągły odcinek 3 km: 16:29. `1615–2604 s` (mapa, wykres, powtórka)

**Pytania dalej.** „Czy biegłem równo?” Pierwsza połowa: 5:30 min/km, druga połowa: 5:30 min/km (równe połowy). Odcinki różniły się od średniej typowo o 0,1%, a najszybszy od najwolniejszego o 0:01 min/km. „Który kilometr był najszybszy?” Najszybszy był 7. kilometr: 5:30 min/km.

**Pakiet dla Wiesława** (szybki, bez tętna, około 366 tokenów).

```json
{"k":"biegamy-pakiet-biegu-v1","w":1,"d":"2026-10-03","c":"Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły.","l":[["dystans","dystans przyjęty do statystyk","10 km"],["czas","czas całkowity","55:00"],["ruch","czas ruchu","55:00"],["tempo","średnie tempo","5:30 min/km"],["podobne-ile","podobne biegi","5"],["roznica-podobne","tempo wobec podobnych biegów","21 s/km szybciej"]],"o":[["fakt","10 km, 55:00, średnio 5:30 min/km."],["brak","Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły."],["fakt","Obie połowy były w prawie tym samym tempie."],["fakt","Wobec 5 podobnych biegów tempo jest szybsze o 21 s/km."],["uwaga","Ten bieg nie ma podanego rodzaju, więc to porównanie może być niesprawiedliwe."]]}
```

## 18-po-korekcie · Po ręcznej poprawce dystansu

**Wejście.** 8000 m po 330 s/km. Poprawka osoby: 8200 m.

| Co | Oczekiwane | Policzone | Zgodne |
|---|---|---|---|
| dystans | 8,2 km | 8,2 km | tak |

**Odpowiedź bez AI.** 8,2 km, 44:00, średnio 5:22 min/km. Możliwe, że to „Tempo”: bieg ciągły był wyraźnie szybszy od Twoich spokojnych. Obie połowy były w prawie tym samym tempie. Wobec 5 podobnych biegów tempo jest szybsze o 29 s/km. Ten bieg nie ma podanego rodzaju, więc to porównanie może być niesprawiedliwe.

**Ograniczenia.** W dzienniku jest 8,2 km, a w pliku 8 km. Obowiązuje Twoja poprawka. Odcinki liczę z pliku.

**Momenty.** Najrówniejsze trzy odcinki z rzędu: od 3. do 5. `660–1650 s` (mapa, wykres, powtórka) Najszybszy ciągły odcinek 5 km: 27:29. `713–2362 s` (mapa, wykres, powtórka) Najszybsze trzy odcinki z rzędu: od 5. do 7., 5:30 min/km. `1320–2310 s` (mapa, wykres, powtórka)

**Pytania dalej.** „Czy biegłem równo?” Pierwsza połowa: 5:30 min/km, druga połowa: 5:30 min/km (równe połowy). Odcinki różniły się od średniej typowo o 0,1%, a najszybszy od najwolniejszego o 0:01 min/km. „Który kilometr był najszybszy?” Najszybszy był 7. kilometr: 5:30 min/km.

**Pakiet dla Wiesława** (szybki, bez tętna, około 349 tokenów).

```json
{"k":"biegamy-pakiet-biegu-v1","w":2,"d":"2026-10-03","c":"Możliwe, że to „Tempo”: bieg ciągły był wyraźnie szybszy od Twoich spokojnych.","l":[["dystans","dystans przyjęty do statystyk","8,2 km"],["czas","czas całkowity","44:00"],["ruch","czas ruchu","44:00"],["tempo","średnie tempo","5:22 min/km"],["podobne-ile","podobne biegi","5"],["roznica-podobne","tempo wobec podobnych biegów","29 s/km szybciej"]],"o":[["fakt","8,2 km, 44:00, średnio 5:22 min/km."],["hipoteza","Możliwe, że to „Tempo”: bieg ciągły był wyraźnie szybszy od Twoich spokojnych."],["fakt","Obie połowy były w prawie tym samym tempie."],["fakt","Wobec 5 podobnych biegów tempo jest szybsze o 29 s/km."],["uwaga","Ten bieg nie ma podanego rodzaju, więc to porównanie może być niesprawiedliwe."]]}
```

## 19-powrot-po-przerwie · Powrót po przerwie

**Wejście.** 5000 m po 375 s/km. Osoba napisała: Spokojny.

| Co | Oczekiwane | Policzone | Zgodne |
|---|---|---|---|
| dystans | 5 km | 5 km | tak |
| rodzaj biegu | Spokojny | Spokojny | tak |

**Odpowiedź bez AI.** 5 km, 31:15, średnio 6:15 min/km. Ten bieg jest oznaczony jako „Spokojny”. Obie połowy były w prawie tym samym tempie. Wobec 5 podobnych biegów tempo jest wolniejsze o 23 s/km.

**Ograniczenia.** Brak zastrzeżeń do pomiaru.

**Momenty.** Najszybszy ciągły odcinek 5 km: 31:15. `0–1875 s` (mapa, wykres, powtórka) Najszybszy ciągły odcinek 3 km: 18:45. `716–1841 s` (mapa, wykres, powtórka) Najszybsze trzy odcinki z rzędu: od 3. do 5., 6:15 min/km. `750–1875 s` (mapa, wykres, powtórka)

**Pytania dalej.** „Czy biegłem równo?” Pierwsza połowa: 6:15 min/km, druga połowa: 6:15 min/km (równe połowy). Odcinki różniły się od średniej typowo o 0%, a najszybszy od najwolniejszego o 0:00 min/km. „Który kilometr był najszybszy?” Najszybszy był 3. kilometr: 6:15 min/km.

**Pakiet dla Wiesława** (szybki, bez tętna, około 270 tokenów).

```json
{"k":"biegamy-pakiet-biegu-v1","w":1,"d":"2026-10-03","c":"Ten bieg jest oznaczony jako „Spokojny”.","l":[["dystans","dystans przyjęty do statystyk","5 km"],["czas","czas całkowity","31:15"],["ruch","czas ruchu","31:15"],["tempo","średnie tempo","6:15 min/km"],["podobne-ile","podobne biegi","5"],["roznica-podobne","tempo wobec podobnych biegów","23 s/km wolniej"]],"o":[["fakt","5 km, 31:15, średnio 6:15 min/km."],["fakt","Ten bieg jest oznaczony jako „Spokojny”."],["fakt","Obie połowy były w prawie tym samym tempie."],["fakt","Wobec 5 podobnych biegów tempo jest wolniejsze o 23 s/km."]]}
```

## 20-bez-planu · Bieg bez planu, tam i z powrotem

**Wejście.** 4000 m po 345 s/km, 4000 m po 330 s/km.

| Co | Oczekiwane | Policzone | Zgodne |
|---|---|---|---|
| dystans | 8 km | 8 km | tak |
| powrót wobec drogi tam | -1:-15 min/km | -1:-15 min/km | tak |

**Odpowiedź bez AI.** 8 km, 45:01, średnio 5:38 min/km. Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły. Druga połowa była szybsza od pierwszej o 15 s/km. Wobec 5 podobnych biegów tempo jest szybsze o 13 s/km. Ten bieg nie ma podanego rodzaju, więc to porównanie może być niesprawiedliwe.

**Ograniczenia.** Brak zastrzeżeń do pomiaru.

**Momenty.** Najrówniejsze trzy odcinki z rzędu: od 1. do 3. `0–1035 s` (mapa, wykres, powtórka) Najszybszy ciągły odcinek 5 km: 27:45. `1035–2700 s` (mapa, wykres, powtórka) Najszybsze trzy odcinki z rzędu: od 5. do 7., 5:30 min/km. `1381–2370 s` (mapa, wykres, powtórka)

**Pytania dalej.** „Czy biegłem równo?” Pierwsza połowa: 5:45 min/km, druga połowa: 5:30 min/km (negative split). Odcinki różniły się od średniej typowo o 2,3%, a najszybszy od najwolniejszego o 0:16 min/km. „Który kilometr był najszybszy?” Najszybszy był 7. kilometr: 5:30 min/km.

**Pakiet dla Wiesława** (szybki, bez tętna, około 399 tokenów).

```json
{"k":"biegamy-pakiet-biegu-v1","w":1,"d":"2026-10-03","c":"Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły.","l":[["dystans","dystans przyjęty do statystyk","8 km"],["czas","czas całkowity","45:01"],["ruch","czas ruchu","45:01"],["tempo","średnie tempo","5:38 min/km"],["roznica-polowy","druga połowa wobec pierwszej","15 s/km szybciej"],["podobne-ile","podobne biegi","5"],["roznica-podobne","tempo wobec podobnych biegów","13 s/km szybciej"]],"o":[["fakt","8 km, 45:01, średnio 5:38 min/km."],["brak","Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły."],["fakt","Druga połowa była szybsza od pierwszej o 15 s/km."],["fakt","Wobec 5 podobnych biegów tempo jest szybsze o 13 s/km."],["uwaga","Ten bieg nie ma podanego rodzaju, więc to porównanie może być niesprawiedliwe."]]}
```

## 21-piramida · Piramida 400–800–1200–800–400

**Wejście.** 2000 m po 350 s/km, 400 m po 229 s/km, 100 s po 430 s/km, 800 m po 233 s/km, 100 s po 430 s/km, 1200 m po 237 s/km, 100 s po 430 s/km, 800 m po 233 s/km, 100 s po 430 s/km, 400 m po 229 s/km, 1500 m po 360 s/km.

| Co | Oczekiwane | Policzone | Zgodne |
|---|---|---|---|
| powtórzenia | 5 | 5 | tak |
| porównanie tempa powtórzeń | odmowa, różne długości | odmowa, różne długości | tak |

**Odpowiedź bez AI.** 8,03 km, 41:24, średnio 5:09 min/km. To wygląda na „Interwały”: powtórzenia mają równą albo typową długość, a między nimi są przerwy. W pliku jest 5 powtórzeń, średnio 3:54 min/km. Powtórzenia mają różną długość, więc nie porównuję ich tempa wprost.

**Ograniczenia.** Brak zastrzeżeń do pomiaru.

**Momenty.** Najszybszy ciągły odcinek 5 km: 23:28. `535–1943 s` (mapa, wykres, powtórka) Powtórzenie 1: 400 m, 1:32, 3:50 min/km. `701–793 s` (mapa, wykres, powtórka) Przerwa po powtórzeniu 1: 1:40. `793–893 s` (mapa, wykres, powtórka)

**Pytania dalej.** „Jakie były przerwy?” Przerwy trwały średnio 1:40, od 1:40 do 1:40. We wszystkich był trucht. Tętno spadało w nich średnio o 49 ud./min. „Które powtórzenie było najszybsze?” Powtórzenia mają różną długość. Krótsze są zwykle szybsze, więc nie wskażę jednego najlepszego.

**Pakiet dla Wiesława** (szybki, bez tętna, około 329 tokenów).

```json
{"k":"biegamy-pakiet-biegu-v1","w":1,"d":"2026-10-03","c":"To wygląda na „Interwały”: powtórzenia mają równą albo typową długość, a między nimi są przerwy.","l":[["dystans","dystans przyjęty do statystyk","8,03 km"],["czas","czas całkowity","41:24"],["ruch","czas ruchu","41:24"],["tempo","średnie tempo","5:09 min/km"],["powtorzenia-ile","liczba powtórzeń","5"],["powt-tempo","średnie tempo powtórzeń","3:54 min/km"]],"o":[["fakt","8,03 km, 41:24, średnio 5:09 min/km."],["hipoteza","To wygląda na „Interwały”: powtórzenia mają równą albo typową długość, a między nimi są przerwy."],["fakt","W pliku jest 5 powtórzeń, średnio 3:54 min/km."],["uwaga","Powtórzenia mają różną długość, więc nie porównuję ich tempa wprost."]]}
```

## 22-dluga-przerwa · 10 × 400 m, jedna dłuższa przerwa

**Wejście.** 2000 m po 350 s/km, 400 m po 210 s/km, 75 s po 430 s/km, 400 m po 210 s/km, 75 s po 430 s/km, 400 m po 210 s/km, 75 s po 430 s/km, 400 m po 210 s/km, 75 s po 430 s/km, 400 m po 210 s/km, 75 s po 430 s/km, 400 m po 210 s/km, 187.5 s po 430 s/km, 400 m po 210 s/km, 75 s po 430 s/km, 400 m po 210 s/km, 75 s po 430 s/km, 400 m po 210 s/km, 75 s po 430 s/km, 400 m po 210 s/km, 1500 m po 360 s/km.

| Co | Oczekiwane | Policzone | Zgodne |
|---|---|---|---|
| powtórzenia | 10 | 10 | tak |
| dłuższa przerwa po powtórzeniu | 6 | 6 | tak |

**Odpowiedź bez AI.** 9,33 km, 47:49, średnio 5:07 min/km. To wygląda na „Interwały”: powtórzenia mają równą albo typową długość, a między nimi są przerwy. W pliku jest 10 powtórzeń, średnio 3:30 min/km. Najszybsze było 1., najwolniejsze 4. Rozrzut: 0%, czyli były praktycznie równe.

**Ograniczenia.** Brak zastrzeżeń do pomiaru.

**Momenty.** Najszybszy ciągły odcinek 400 m: 1:24. `701–785 s` (mapa, wykres, powtórka) Powtórzenie 1: 400 m, 1:24, 3:30 min/km. `701–785 s` (mapa, wykres, powtórka) Najszybszy ciągły odcinek 3 km: 13:42. `713–1535 s` (mapa, wykres, powtórka)

**Pytania dalej.** „Jakie były przerwy?” Przerwy trwały średnio 1:28, od 1:15 do 3:08. W drugiej połowie serii były dłuższe o 0:28. We wszystkich był trucht. Tętno spadało w nich średnio o 55 ud./min. Wyraźnie dłuższa była przerwa po powtórzeniu 6. „Które powtórzenie było najszybsze?” Najszybsze było powtórzenie 1: czas 1:24, tempo 3:30 min/km. Różnica między najszybszym a najwolniejszym nie ma nawet jednego procenta, więc traktuj je jak równe.

**Pakiet dla Wiesława** (szybki, bez tętna, około 409 tokenów).

```json
{"k":"biegamy-pakiet-biegu-v1","w":1,"d":"2026-10-03","c":"To wygląda na „Interwały”: powtórzenia mają równą albo typową długość, a między nimi są przerwy.","l":[["dystans","dystans przyjęty do statystyk","9,33 km"],["czas","czas całkowity","47:49"],["ruch","czas ruchu","47:49"],["tempo","średnie tempo","5:07 min/km"],["powtorzenia-ile","liczba powtórzeń","10"],["powt-tempo","średnie tempo powtórzeń","3:30 min/km"],["powt-najlepsze","numer najszybszego powtórzenia","1"],["powt-najslabsze","numer najwolniejszego powtórzenia","4"],["powt-rozrzut","rozrzut tempa powtórzeń","0%"]],"o":[["fakt","9,33 km, 47:49, średnio 5:07 min/km."],["hipoteza","To wygląda na „Interwały”: powtórzenia mają równą albo typową długość, a między nimi są przerwy."],["fakt","W pliku jest 10 powtórzeń, średnio 3:30 min/km."],["fakt","Najszybsze było 1., najwolniejsze 4. Rozrzut: 0%, czyli były praktycznie równe."]]}
```

## 23-progresja · Coraz szybciej

**Wejście.** 3000 m po 360 s/km, 3000 m po 335 s/km, 3000 m po 310 s/km.

| Co | Oczekiwane | Policzone | Zgodne |
|---|---|---|---|
| dystans | 9 km | 9 km | tak |
| rodzaj biegu | Progresja | Progresja | tak |

**Odpowiedź bez AI.** 9 km, 50:16, średnio 5:35 min/km. To wygląda na „Progresja”: każda trzecia część biegu była szybsza od poprzedniej. Druga połowa była szybsza od pierwszej o 34 s/km. Na końcu było przyspieszenie: ostatni pełny odcinek szybszy od średniej wcześniejszych o 28 s/km.

**Ograniczenia.** Brak zastrzeżeń do pomiaru.

**Momenty.** Tu bieg trwał dłużej o 1:16 niż w typowym tempie (5:35 min/km). `0–1081 s` (mapa, wykres, powtórka) Najrówniejsze trzy odcinki z rzędu: od 4. do 6. `1081–2086 s` (mapa, wykres, powtórka) Najszybszy ciągły odcinek 5 km: 26:40. `1415–3015 s` (mapa, wykres, powtórka)

**Pytania dalej.** „Czy biegłem równo?” Pierwsza połowa: 5:52 min/km, druga połowa: 5:18 min/km (negative split). Odcinki różniły się od średniej typowo o 6,1%, a najszybszy od najwolniejszego o 0:51 min/km. „Który kilometr był najszybszy?” Najszybszy był 7. kilometr: 5:10 min/km.

**Pakiet dla Wiesława** (szybki, bez tętna, około 356 tokenów).

```json
{"k":"biegamy-pakiet-biegu-v1","w":1,"d":"2026-10-03","c":"To wygląda na „Progresja”: każda trzecia część biegu była szybsza od poprzedniej.","l":[["dystans","dystans przyjęty do statystyk","9 km"],["czas","czas całkowity","50:16"],["ruch","czas ruchu","50:16"],["tempo","średnie tempo","5:35 min/km"],["roznica-polowy","druga połowa wobec pierwszej","34 s/km szybciej"],["roznica-koncowka","ostatni pełny odcinek wobec średniej wcześniejszych","28 s/km szybciej"]],"o":[["fakt","9 km, 50:16, średnio 5:35 min/km."],["hipoteza","To wygląda na „Progresja”: każda trzecia część biegu była szybsza od poprzedniej."],["fakt","Druga połowa była szybsza od pierwszej o 34 s/km."],["fakt","Na końcu było przyspieszenie: ostatni pełny odcinek szybszy od średniej wcześniejszych o 28 s/km."]]}
```

## 24-zla-kadencja · Kadencja 496 w pliku

**Wejście.** 5000 m po 330 s/km kadencja 496.

| Co | Oczekiwane | Policzone | Zgodne |
|---|---|---|---|
| dystans | 5 km | 5 km | tak |
| kadencja | brak wiarygodnego pomiaru | brak wiarygodnego pomiaru | tak |

**Odpowiedź bez AI.** 5 km, 27:31, średnio 5:30 min/km. Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły. Obie połowy były w prawie tym samym tempie. Wobec 5 podobnych biegów tempo jest szybsze o 20 s/km. Ten bieg nie ma podanego rodzaju, więc to porównanie może być niesprawiedliwe.

**Ograniczenia.** Kadencja w pliku to około 496 kroków na minutę. Tak się nie da biec, więc nie bierzemy jej do analizy. Dystans i czas zostają.

**Momenty.** Najszybszy ciągły odcinek 5 km: 27:31. `0–1651 s` (mapa, wykres, powtórka) Najszybszy ciągły odcinek 3 km: 16:30. `194–1184 s` (mapa, wykres, powtórka) Najszybsze trzy odcinki z rzędu: od 2. do 4., 5:30 min/km. `330–1320 s` (mapa, wykres, powtórka)

**Pytania dalej.** „Czy biegłem równo?” Pierwsza połowa: 5:30 min/km, druga połowa: 5:30 min/km (równe połowy). Odcinki różniły się od średniej typowo o 0,1%, a najszybszy od najwolniejszego o 0:01 min/km. „Który kilometr był najszybszy?” Najszybszy był 3. kilometr: 5:30 min/km.

**Pakiet dla Wiesława** (szybki, bez tętna, około 365 tokenów).

```json
{"k":"biegamy-pakiet-biegu-v1","w":1,"d":"2026-10-03","c":"Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły.","l":[["dystans","dystans przyjęty do statystyk","5 km"],["czas","czas całkowity","27:31"],["ruch","czas ruchu","27:31"],["tempo","średnie tempo","5:30 min/km"],["podobne-ile","podobne biegi","5"],["roznica-podobne","tempo wobec podobnych biegów","20 s/km szybciej"]],"o":[["fakt","5 km, 27:31, średnio 5:30 min/km."],["brak","Nie mam wystarczających danych, żeby jednoznacznie określić charakter tego biegu. Widzę bieg ciągły."],["fakt","Obie połowy były w prawie tym samym tempie."],["fakt","Wobec 5 podobnych biegów tempo jest szybsze o 20 s/km."],["uwaga","Ten bieg nie ma podanego rodzaju, więc to porównanie może być niesprawiedliwe."]]}
```

