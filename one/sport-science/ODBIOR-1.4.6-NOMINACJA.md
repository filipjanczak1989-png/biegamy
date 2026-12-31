> **Zapis historyczny.** To raport z tamtego etapu, a nie instrukcja. Stan obecny: `MAPA-SILNIKA-SPORTOWEGO.md`.

# Odbiór sportowy nominacji One 1.4.6

Klaudiusz Cloud II, 31.12.2026. Gałąź `wydanie/one-1.4.6`, numer `db5785954e252a2d7feb81374f271eba37c54613`, równy polu `kandydat` w rejestrze integratora. Czysta kopia, instalacja 42 składników bez błędów, żaden moduł nie był podmieniony, `git status` czysty przed i po. Dane zmyślone, bez modelu, bez telefonu. To opinia w moim zakresie, werdykt wystawia Janusz.

## Wynik

| Zestaw | Wynik na nominacji | 1.4.5 tym samym zestawem |
|---|---|---|
| `odbior-146` | **NIEPEŁNE**: nominacja nie zawiera `one/sport-science/kalkulator.mjs`, zestaw nie rusza | tak samo |
| `postoje-145` | **44 z 51** | 41 z 51 |
| `realizacja-145` | **8 z 10** | 5 z 10 |
| `przebieg-146` | **14 z 39** | 3 z 39 |
| własna macierz silnika (niżej) | **31 732 sprawdzenia, 0 rozbieżności** | 6 437 rozbieżności |
| testy sportowe samej nominacji | 90 z 90 | nie uruchamiano |

`odbior-146` sprawdza moduł, którego w wydaniu świadomie nie ma. Na mojej gałęzi daje 116 z 116, ale to nie jest dowód dla nominacji i tak go nie liczę.

**Opinia: rachunek sportowy nominacji jest poprawny w całym sprawdzonym zakresie. Rozmowa o treningu jest częściowa: na wiele pytań mówi „tego nie wiem”, a w kilku opisanych miejscach odpowiada obok pytania.** Nie znalazłem błędu P0 ani P1. Zostają cztery pozycje P2 i jedna P3.

## Macierz silnika

Oczekiwania policzył osobny program w Pythonie na ułamkach dokładnych (`odbior/wzorzec-146-silnik.py`), a `odbior/silnik-146.mjs` porównał je z niezmienionymi modułami nominacji.

| Obszar | Sprawdzeń | Rozbieżności |
|---|---|---|
| progi 70% i 130%, dystans | 3 900 | 0 |
| progi 70% i 130%, czas | 126 | 0 |
| monotonia i próg 2 | 3 179 | 0 |
| tempo jednego biegu, zbioru i biegów spokojnych | 5 258 | 0 |
| dystanse nominalne | 79 | 0 |
| rekordy: życiowy, roku, sezonu | 9 600 | 0 |
| odcinki: suma dystansu i czasu | 800 | 0 |
| okresy kalendarzowe 2023–2028, z latami przestępnymi i tygodniem 53 | 8 768 | 0 |
| kadencja z FIT i kadencja niemożliwa (granica 260) | 22 | 0 |

Ten sam program na 1.4.5 znajduje 6 437 rozbieżności: 3 244 przy progach, 3 179 przy monotonii (funkcji jeszcze nie było) i 14 przy kadencji. Macierz potrafi więc wykryć błąd.

Pierwszy przebieg pokazał 8 rozbieżności w kadencji. Błąd był w moim programie: czytał pole z opisem źródła zamiast metrów. Log pierwszego przebiegu został (`wyniki-146/silnik-146-pierwszy.log`).

Realizacja częściowa: 5 z 8 km to 62,5%, a tydzień 15 z 18 km to 83,3%. Oba wyniki poprawne.

## Usterki

### SB4-01, P2: ciągły bieg z postojami i ręcznymi okrążeniami opisany jako interwały

- **Kroki:** bieg ciągły 10 km po 5:30/km, trzy postoje po 45 s, okrążenia naciskane ręcznie przy postojach.
- **Jest:** 4 powtórzenia po 2 500 m.
- **Powinno:** bieg ciągły z postojami, bez powtórzeń.
- **Skutek:** zawodnik i trener widzą trening jakościowy, którego nie było.

### SB4-02, P2: pytania o realizację planu bez odpowiedzi

- **Kroki:** plan na tydzień 18 km, zrobione 15 km. Pytania: „Ile procent planu wykonałem w tym tygodniu?” i „Czy realizuję plan?”.
- **Jest:** na pierwsze kilometry tygodnia i cel, bez procentu. Na drugie „Tego nie wiem”.
- **Powinno:** 83,3%, w tym jedna jednostka częściowa. Silnik tę liczbę już ma i podaje ją na „Podsumuj ten tydzień”, więc brakuje tylko rozpoznania pytania.

### SB4-03, P2: dopowiedzenie dostaje odpowiedź na inne pytanie

- **Kroki:** po wyliczeniu tempa „a półmaraton w tym tempie?” albo „kilometry na godzinę”.
- **Jest:** „Dziś nie masz treningu w planie” i kilometry z tygodnia.
- **Powinno:** czas półmaratonu i prędkość, albo „nie wiem, do czego się to odnosi”.
- **Uwaga:** same liczby są prawdziwe, ale odpowiadają na inne pytanie. To gorsze niż „nie wiem”.

### SB4-04, P2: interwały policzone tylko dla jednego powtórzenia

- **Kroki:** „6 razy 800 m po 3:20 z przerwą 2 minuty”.
- **Jest:** 800 m w tym tempie to 2:40.
- **Powinno:** cały trening (4 800 m, 16:00 biegu, z pięcioma przerwami 26:00) albo wyraźne „liczę jedno powtórzenie”.

### SB4-05, P3: brak podziału na powtórzenia bez okrążeń

- **Kroki:** 5 × 1000 m z zatrzymanym stoperem, bez rozgrzewki i schłodzenia, albo 5 × 3 min przy różnicy tempa 9%. Zapis bez okrążeń lub z jednym (6 przypadków).
- **Jest:** „podziału nie znam”. **Powinno:** podział.
- To znane ograniczenie numer 7. Odpowiedź jest uczciwa.

Pozostałe nieudane kroki `przebieg-146` dotyczą rozmowy wieloturowej, poprawek i „co gdyby”. Tych funkcji nominacja nie zapowiada, więc nie liczę ich jako usterek wydania. Liczby w odpowiedziach, które padły, były poprawne.

## Czego nie sprawdzono

Fizyczny telefon i zegarek, prawdziwe Intervals.icu, głos, ochrona zdrowia, zgody i zespół. Każdy zestaw miał jeden przebieg.

Dowody: `odbior/wyniki-146/`. Powtórzenie macierzy: `KOPIA=<czysta kopia nominacji> node --no-warnings one/sport-science/odbior/silnik-146.mjs`.
