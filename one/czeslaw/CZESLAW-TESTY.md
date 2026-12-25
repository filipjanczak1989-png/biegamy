# Czesław Next: próby

Każdy etap kończy się tym samym zestawem: próby etapu, wszystkie próby One, próby Chromium i mutacje. Błąd środowiska nie jest
zaliczeniem: przed każdym przebiegiem `node one/odbior-srodowisko.mjs` musi zakończyć się kodem 0.

```bash
export PATH=/tmp/n24/node_modules/.bin:/tmp/narz:$PATH TZ=Europe/Warsaw BM_CHROMIUM=/usr/bin/google-chrome
node one/odbior-srodowisko.mjs
node --test --test-concurrency=2 "one/*.test.mjs"
node one/convergence/proby.mjs
```

## Stan wyjściowy

| Drzewo | Próby One | Wynik |
|---|---|---|
| Grand Convergence `11ab4418` (nietknięte) | 1213 | 1212 zaliczonych, 0 niezaliczonych, 1 pominięta (tylko Windows) |

## Etap 7

| Zestaw | Wynik |
|---|---|
| `czeslaw-jezyk.test.mjs` | 10 z 10 |
| Mutacje (język, rozmowa, silnik, reguły) | 35 z 35 wykrytych po uzupełnieniu prób; pierwszy przebieg 25 z 30 |
| Wszystkie próby One | 1223: 1222 zaliczone, 0 niezaliczonych, 1 pominięta (tylko Windows) |
| Chromium | 40 prób: 39 zaliczonych w pełnym przebiegu; `offline` nie przeszła w pełnym przebiegu (przekroczony czas powrotu po przerwie serwera, gdy na tej samej maszynie szły równolegle inne próby) i przeszła uruchomiona osobno na tym samym drzewie. Próba `czeslaw` zaliczona. |

Mutacje, które pierwszy przebieg przepuścił, i próby, które je teraz łapią: poprawianie zwykłych słów („stara” na „start”),
polecenie z samym dniem jako dopytanie, pełne pytanie „dlaczego” jako dopytanie, zdanie z dniem i własnym tematem,
zestawienie tempa serii o różnej długości odcinków, dwa przestawienia liter w krótkim słowie.

Pierwszy pełny przebieg prób One na etapie 7 dał 1219 z 1223 (3 niezaliczone w `trasa.test.mjs`, 1 pominięta). Przyczyny i poprawki
są opisane w `CZESLAW-NEXT.md`. Wynik w tabeli pochodzi z przebiegu po poprawkach.

## Etap 8

| Zestaw | Wynik |
|---|---|
| `czeslaw-pamiec.test.mjs` | 11 z 11 |
| Mutacje (preferencje, narzędzie propozycji, silnik, most, mapa danych) | 31: 29 wykrytych, 2 równoważne dziś; pierwszy przebieg 26 z 29 |
| Wszystkie próby One | 1234: 1233 zaliczone, 0 niezaliczonych, 1 pominięta (tylko Windows) |
| Chromium | 40 z 40 w pełnym przebiegu na nieobciążonej maszynie, w tym `offline` i rozszerzona próba `czeslaw` (panel pamięci) |

Bramki One, które zatrzymały pierwszą wersję etapu i wymusiły uzupełnienia: rejestr izolacji poleceń, rejestr uprawnień ról
(rola musi być sprawdzana przed treścią żądania), spis modułów, próba usuwania konta dla każdej tabeli z mapy danych.

## Etap 9

| Zestaw | Wynik |
|---|---|
| `czeslaw-sportpro.test.mjs` | 9 z 9 |
| Mutacje (analizy Pro, kierowanie, koperta, odczyty) | 28 z 28 wykrytych; pierwszy przebieg 27 z 28 |
| Wszystkie próby One | 1243: 1242 zaliczone, 0 niezaliczonych, 1 pominięta (tylko Windows) |
| Chromium | 40 z 40 w pełnym przebiegu na nieobciążonej maszynie |

## Etap 10

| Zestaw | Wynik |
|---|---|
| `czeslaw-proaktywny.test.mjs` | 7 z 7 |
| Mutacje (wykrywanie, magazyn decyzji, silnik, most, mapa danych) | 30: 28 wykrytych, 2 wskazały zbędny kod, usunięty |
| Wszystkie próby One | 1250: 1249 zaliczonych, 0 niezaliczonych, 1 pominięta (tylko Windows) |
| Chromium | 40 z 40 w pełnym przebiegu na nieobciążonej maszynie |

## Wielki Egzamin (etap 21)

Zestaw co najmniej 1000 przypadków powstaje w etapie 21. Reguły nie są dopasowywane do pytań z niezależnego zestawu
odbiorowego Astry Cloud I: ten zestaw nie jest czytany przy pracy nad silnikiem.

## Operacja „Wiesław”: osobowość, pierwszy checkpoint

| Zestaw | Wynik |
|---|---|
| `wieslaw.test.mjs` | 10 z 10 |
| `wieslaw-galeria.test.mjs` (galeria równa odpowiedziom silnika znak po znaku) | 1 z 1 |
| Mutacje (humor, tryby, prośby o styl, emocja, koperta, silnik) | 22: 21 wykrytych, 1 równoważna dziś (blokada docinków w rozmowie trenera: reguły nie wystawiają trenerowi sygnałów z treningu zawodnika, więc żart i tak nie pada; próba pilnuje, że nie pada wcale) |
| Wszystkie próby One | 1261: 1260 zaliczonych, 0 niezaliczonych, 1 pominięta (tylko Windows) |
| Chromium | NIEZALICZONE W PEŁNYM PRZEBIEGU: 39 z 40 w dwóch pełnych przebiegach na nieobciążonej maszynie. W obu nie przeszła próba `konta` (krok „nadaj rolę, przeładuj”: raz przerwane przeładowanie strony, raz brak listy „Kontekst” po przeładowaniu). Uruchomiona osobno: 2 razy zaliczona, 1 raz uruchamiacz przerwał się błędem połączenia. Próba `czeslaw` zaliczona. Plików tej próby ani ekranu kont nie zmieniałem; w etapach 8 do 10 ta sama próba przechodziła w pełnym przebiegu. Przyczyna nieustalona, do sprawdzenia z Klaudiuszem I (jego próba, opisany w niej wyścig z samoczynnym przeładowaniem). Nie liczę tego jako zaliczenia |

Egzamin osobowości na co najmniej 1000 przypadków nie jest jeszcze zrobiony. Naturalność i śmieszność ocenia człowiek.
