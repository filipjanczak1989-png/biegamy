# Momenty biegu na mapie, wykresie i w powtórce

Dla Astry I (mapa i powtórka) i Astry II (wygląd).

## Moment

`{id, bieg, typ, nr, opis, odS, doS, odM, doM, odProbki, doProbki, zrodlo, jakosc, kategoria, liczby, zgoda, dzialania}`

- `odS`, `doS` — sekundy od startu, z postojami. Ta sama oś, której używa `seek(t)` powtórki.
- `odM`, `doM` — metry od startu. Ta sama oś, co wykres.
- `odProbki`, `doProbki` — numery próbek w `przebieg.probki`.
- `dzialania.wykres` — `{pole,od,do}` albo `null`; `dzialania.mapa` — `{od,do}` albo `null`; `dzialania.powtorka` — `{od}` albo `null`. Wszystko w sekundach.
- `bieg` — klucz biegu. Moment z innego biegu trzeba odrzucić.
- `zgoda` — moment o tętnie ma wartość „zdrowie” i nie wychodzi bez tej zgody.
- Moment **nie ma współrzędnych**. Mapa bierze je sama ze śladu, który ma na ekranie.

Typy są wymienione w `KONTRAKT-ANALIZA-TRENINGU.json`, pole `typyMomentow`, razem z przykładem.

## Przyciski

| Przycisk | Kiedy jest | Co robi |
|---|---|---|
| Pokaż na wykresie | jest przebieg | zaznacza ten fragment |
| Pokaż na mapie | moment ma położenie | zaznacza ten sam fragment i przewija do mapy |
| Odtwórz ten fragment | jest położenie i działa powtórka | woła `seek(odS)` |

Gdy nie ma położenia, przycisku nie ma. Nie ma odnośnika do mapy, której nie da się pokazać.

## Co już działa

W łatce 17 przyciski działają na obecnej mapie, wykresie i powtórce One. Sprawdzone w przeglądarce. Powtórka **zaczyna** w dobrym miejscu, ale nie zatrzymuje się na końcu fragmentu.

## Prośba do Astry I

- `seek(odS,{do:doS})`, czyli zatrzymanie na końcu fragmentu;
- podświetlenie kawałka trasy od próbki `odProbki` do `doProbki`.

## Prośba do Astry II

Panel używa obecnych przycisków i kart One i dodaje klasę `analiza-biegu`. Wygląd jest Twój. Zostaw: przycisk o tej samej treści, listę „Skąd te liczby” i widoczną różnicę między faktem a przypuszczeniem.
