# Jeden plik, jedno wczytanie

Od 1.4.8. Kod: `jeden-plik.mjs` (odczyt), `widok-przebiegu.mjs` (podgląd), `widok-fit.mjs` (zapis), `slad-lokalny.mjs` (trasa na urządzeniu). Próba w przeglądarce: `convergence/proba-map.py`.

## Droga

Dziennik → „Wczytaj plik treningu” → „Wybierz pliki” → podgląd → „Zapisz trening” → karta treningu. Plik wybiera się **raz**. Próba liczy wybory pliku w przeglądarce i wymaga wyniku 1.

Ten sam odczyt daje liczby do dziennika i próbki do mapy. Liczby muszą być takie jak w dawnym czytniku, bo po nich serwer poznaje powtórkę. Pilnuje tego próba.

## Co gdzie leży

| Dane | Gdzie | Kto je widzi |
|---|---|---|
| Dzień, czas, dystans, okrążenia | dziennik na serwerze, po „Zapisz trening” | osoba, a trener według zgody |
| Oryginalny plik | u osoby. W przeglądarce tylko po „Zapamiętaj trasę na tym urządzeniu” | ta osoba na tym urządzeniu |
| Ślad GPS | wyłącznie w tym pliku | jak wyżej. Na serwer nie idzie |
| Próbki do wykresów | pamięć otwartej strony, liczone z pliku za każdym razem | znikają po zamknięciu |
| Dane pochodne (odcinki, powtórzenia, przewyższenie) | tak samo, nie są zapisywane | znikają po zamknięciu |
| Spis zapamiętanych tras | przeglądarka: konto, numer wpisu, dzień i rozmiar. Bez miejsca, a nazwa pliku jest zaszyfrowana | to urządzenie |

Zapamiętana trasa to plik spakowany i zaszyfrowany kluczem, którego strona nie umie wyjąć. Znika po „Usuń trasę z tego urządzenia”, po oznaczeniu urządzenia jako wspólnego i po usunięciu konta na tym urządzeniu.

## Czego to nie daje

- Przeglądarka może takie dane skasować: gdy brakuje miejsca albo gdy ktoś wyczyści dane strony. Dlatego jest „Pobierz oryginalny plik” i prośba o zachowanie oryginału.
- Nie ma ich na drugim telefonie. Przenoszenie trasy między urządzeniami wymaga osobnej zgody i osobnej decyzji.
- Kto ma odblokowane urządzenie i otwarte konto, zobaczy trasę. Szyfr chroni pliki na dysku, a nie otwartą stronę.

## Skąd co widać

| Źródło | Podsumowanie | Trasa | Wykresy | Odtwarzanie |
|---|---|---|---|---|
| FIT, TCX z zegarka | tak | gdy zegarek ją zapisał | tak | gdy jest trasa |
| GPX | tak, dystans ze śladu | tak | tempo, wysokość, tętno, jeśli są | tak |
| Plik z telefonu „Z trasą” | tak | tak | tempo i wysokość | tak |
| Plik z telefonu „Bez trasy”, FIT z samymi okrążeniami | tak | nie, ekran mówi dlaczego | nie | nie |
| Bieżnia, trenażer | tak | nie, mapy nie pokazujemy | tak | nie |
| intervals.icu | tak | nie: przychodzi samo podsumowanie, można wskazać plik | po wskazaniu pliku | po wskazaniu pliku |
| Wpis ręczny | tak | nie | nie | nie |

## Gdy dystanse się różnią

Liczy się dystans z dziennika. Przy otwartym pliku ekran podaje obie liczby i powód: ręczna poprawka, pomiar z innego urządzenia albo wybór między dwiema liczbami w pliku. Poprawka dystansu nie zmienia trasy na mapie.

## Szybkość

`python3 one/convergence/pomiar-pliku.py`. Biegi zmyślone, zapis co sekundę, Chrome na tym samym komputerze co serwer, dwa rdzenie. „4 razy wolniejszy” to spowolnienie procesora w Chrome. Nie jest to pomiar prawdziwego telefonu.

| Plik | Rozmiar | Procesor | Podsumowanie | Mapa i wykresy | Wszystko | Start odtwarzania | Najdłuższe zacięcie | Pamięć strony |
|---|---|---|---|---|---|---|---|---|
| 5-km.fit | 0,0 MB | pełny | 83 ms | 184 ms | 255 ms | 523 ms | 61 ms | 6 MB |
| 10-km.fit | 0,1 MB | pełny | 90 ms | 160 ms | 227 ms | 572 ms | 64 ms | 7 MB |
| polmaraton.fit | 0,2 MB | pełny | 151 ms | 254 ms | 341 ms | 564 ms | 130 ms | 9 MB |
| maraton.fit | 0,3 MB | pełny | 246 ms | 346 ms | 519 ms | 557 ms | 225 ms | 13 MB |
| 8-godzin.fit | 0,7 MB | pełny | 371 ms | 509 ms | 854 ms | 556 ms | 345 ms | 20 MB |
| 100-km.fit | 0,9 MB | pełny | 462 ms | 600 ms | 1,0 s | 638 ms | 434 ms | 25 MB |
| 100-km.gpx | 8,6 MB | pełny | 562 ms | 701 ms | 1,2 s | 533 ms | 518 ms | 39 MB |
| 5-km.fit | 0,0 MB | 4 razy wolniejszy | 276 ms | 492 ms | 687 ms | 643 ms | 276 ms | 6 MB |
| 10-km.fit | 0,1 MB | 4 razy wolniejszy | 257 ms | 465 ms | 691 ms | 622 ms | 243 ms | 7 MB |
| polmaraton.fit | 0,2 MB | 4 razy wolniejszy | 461 ms | 735 ms | 1,1 s | 751 ms | 431 ms | 9 MB |
| maraton.fit | 0,3 MB | 4 razy wolniejszy | 683 ms | 1,0 s | 1,7 s | 760 ms | 651 ms | 13 MB |
| 8-godzin.fit | 0,7 MB | 4 razy wolniejszy | 1,1 s | 1,5 s | 3,0 s | 642 ms | 1,3 s | 20 MB |
| 100-km.fit | 0,9 MB | 4 razy wolniejszy | 1,6 s | 2,1 s | 4,1 s | 800 ms | 1,8 s | 25 MB |
| 100-km.gpx | 8,6 MB | 4 razy wolniejszy | 2,2 s | 2,7 s | 4,7 s | 793 ms | 2,2 s | 39 MB |

Podsumowanie pokazuje się pierwsze, a mapa i wykresy liczą się po nim. Granica pliku to 25 MB.
