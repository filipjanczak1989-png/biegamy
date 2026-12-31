# Sports Brain VI: zdobyte zostaje zdobyte

Dostawa dla 1.4.7, sprawdzona na kopii gałęzi Klaudiusza I (`0a7266d7`). Wspólny produkt nie został zmieniony. Wszystkie dane są zmyślone. Bez modelu językowego.

## Decyzja Dyrektora z 31.12.2026

26 odznak liczy się według daty treningu, z całej dostępnej i uprawnionej historii. Osiem zasad jest w `kontrakt-odznaki.json`.

## Wynik

1. **Obie łatki są gotowe** na aktualnym stanie gałęzi Klaudiusza I (`0a7266d7`).
2. **Z dziewięciu odznak działa pięć, a cztery są wstrzymane** do odbioru prywatności. Czwarta to „Pierwszy komentarz”, bo w One komentarz jest częścią oceny treningu.
3. **Samo wgranie nic nie przelicza.** Włącza to osobne polecenie, po próbie na kopii.
4. **Cztery propozycje z biegów** nadal są wyłączone.

## Dlaczego 26 odznak dziś przepada

Aplikacja sprawdza bieżący tydzień i miesiąc tylko przy otwarciu. Kto przebiegnie 60 km i otworzy ją dopiero w poniedziałek, nie dostanie odznaki. Późny import z zegarka działa tak samo. Pełna tabela: `ODZNAKI-OKRESOWE.md`.

Nowy silnik sprawdza te same warunki po każdej aktywności, według jej daty.

| Sytuacja | Co się dzieje |
|---|---|
| Późny import, praca offline | odznaka z datą treningu |
| Otwarcie po końcu miesiąca | nic nie przepada |
| Zmiana roku | tydzień od 28 grudnia do 3 stycznia liczy się w całości, miesiące osobno |
| Zmiana telefonu, ponowny import | bez drugiej odznaki |
| Korekta treningu | kilometry się zmieniają, odznaka zostaje |
| Przejście z BiegaMy.run | stare odznaki zostają z dawną datą, brakujące dochodzą |

## Symulacja: 500 osób, pięć lat

| Co sprawdzono | Wynik |
|---|---:|
| Pomiary z urządzeń | 722 433 |
| Pytania do oryginalnej funkcji starej aplikacji | 440 369 |
| Różnice między silnikiem a oryginałem | 0 |
| Zgubione, podwójne lub zmienione wpisy | 0 |
| Odznaki zdobyte dziś, tylko przy otwarciu | 9 726 |
| Odznaki według daty aktywności | 11 063 |
| Odznaki, które dziś przepadają | 1 333, u 347 osób |
| Najwięcej brakujących odznak u jednej osoby | 14 |
| Przeliczenie pięciu lat jednej osoby, najwolniejsze | 21 ms |

Druga próba (100 innych osób) też nie dała różnic ani błędów.

Liczba przepadających odznak zależy od założeń, jak często ludzie otwierają aplikację. To nie jest prognoza dla prawdziwych osób.

## 32 niezasłużone i 23 pominięte

**Sprostowanie.** Wcześniej napisałem, że to drobne różnice między urządzeniami. To była tylko część prawdy. Dla każdego przypadku podmieniłem jedną rzecz na prawdziwą i sprawdziłem, czy błąd znika.

| Niezasłużone: przyczyna | Było | Jest |
|---|---:|---:|
| Telefon zapisał jazdę na rowerze jako bieg | 18 | 3 |
| Ten sam bieg drugi raz, z zegarem przesuniętym o równe godziny | 9 | 9 |
| Urządzenie zmierzyło za dużo | 4 | 3 |
| Kilka rzeczy naraz | 1 | 1 |
| **Razem** | **32** | **16** |

- **Rower naprawiłem.** Gdy zegarek w tym samym czasie zapisał jazdę, bieg z telefonu się nie liczy. Zostały trzy jazdy, które zapisał tylko telefon: nie ma dowodu, że to rower.
- **Przesunięty zegar zostawiłem.** One słusznie nie zgaduje, że dwa podobne biegi to jeden. Propozycja: gdy czas i dystans się zgadzają, a starty dzielą równe godziny, zapytać osobę. Gdyby zawsze odpowiadała, zostałoby 7 niezasłużonych.

| Pominięte: przyczyna | Pełne dane | Dane, które ma One |
|---|---:|---:|
| Urządzenie zmierzyło za mało | 14 | 17 |
| Biegu nikt nie zapisał | 7 | 7 |
| Kilka rzeczy naraz | 2 | 2 |
| **Razem** | **23** | **26** |

One nie zna długości śladu ani przerw w zapisie, stąd trzy więcej. **Tych pominięć nie naprawiam:** trzeba by obniżyć progi albo dopisać kilometry, których nikt nie zmierzył. Osoba może poprawić dystans w dzienniku i odznaka przyjdzie z datą treningu.

Druga próba, inne 500 osób: niezasłużone z 33 na 22, pominięte z 25 na 30. Przyczyny są te same.

## Przeliczenie historyczne

Kroki są w `dostawa-odznaki/PROCEDURA-PRZELICZENIA.md`. Sprawdzone na serwerze One z syntetycznymi kontami:

| Próba | Wynik |
|---|---|
| Przerwanie w połowie i ponowne uruchomienie | bez zgubionych i podwójnych odznak |
| Trzecie przeliczenie z rzędu | nic się nie zmienia |
| Powiadomienia | jedno podsumowanie z listą |
| Wycofanie | znikają tylko odznaki dopisane przez przeliczenie |
| Przerwane wycofanie | nic nie znika |
| Ponowne włączenie po wycofaniu | te same odznaki i daty |
| Baza po przejściu z BiegaMy.run | dawne odznaki i zamknięty Bieg Mikołajkowy bez zmian |

## Cztery propozycje, wyłączone

| Odznaka | Wariant A, zalecany | Wariant B | Osoby w symulacji A / B |
|---|---|---|---:|
| Maratończyk | bieg od 42 km, jak w opisie | od 42,195 km | 457 / 450 |
| Poranek (opis: przed 7:00) | 5 biegów między 4:00 a 6:59 | między 0:00 a 6:59 | 500 / 500 |
| Nocny maratończyk (opis: po 22:00) | 10 biegów między 22:00 a 1:59 | między 22:00 a 23:59 | 466 / 0 |
| Ultra mindset | bieg od 6 godzin | od 6 godzin albo od 50 km | 21 / 21 |

Liczby pokazują tylko, że liczenie działa. Godziny i dystanse w symulacji są sztuczne, więc nie mówią, jak rzadkie byłyby te odznaki. Godzina liczy się tylko z zegarka lub telefonu, a nie z wpisu ręcznego.

## Czego nie sprawdziłem

- Prawdziwych kont, prawdziwej bazy i telefonu.
- Wyglądu podsumowania w przeglądarce. Sprawdziłem treść i przyciski, nie układ.
- Zakresu zgody na oceny treningu. To należy do odbioru prywatności.

## Testy

| Zestaw | Wynik |
|---|---|
| Moduł sportowy | 203 z 203 |
| Nowe testy łatek | 11 z 11 |
| Cały One z obiema łatkami, porównany z One bez łatek | żadnego nowego błędu |

- Pełny przebieg znalazł jedną moją lukę: strażnik usuwania konta nie miał próbnych danych dla nowej tabeli. Dodałem je do łatki 02 i powtórzyłem ten plik: 11 z 11.
- W tym kontenerze One ma 41 błędów i bez łatek. Z łatkami są te same.
- Cztery pliki nie kończą się tu w 5 minut, z łatkami i bez: `convergence-beta23`, `hosting-diagnostyka`, `privacy-odbior`, `rc3-kilometry`. **Trzeba je puścić u Klaudiusza I.**

## Pliki

| Plik | Do czego |
|---|---|
| `dostawa-odznaki/INSTRUKCJA.md` | przyjęcie łatek przez Klaudiusza I |
| `dostawa-odznaki/PROCEDURA-PRZELICZENIA.md` | próba, włączenie, wznowienie, wycofanie |
| `dostawa-odznaki/badanie-progu.json` | każdy z 32 i 23 przypadków z przyczyną |
| `dostawa-odznaki/01-…`, `02-…` | dwie osobne łatki z testami |
| `odznaki-okresy.mjs`, `odznaki-z-biegow.mjs` | silnik 26 odznak; cztery wyłączone propozycje |
| `kontrakt-odznaki.json`, `ODZNAKI-OKRESOWE.md` | kontrakt i tabela, generowane z kodu |
| `odbior/piec-lat.mjs` | symulacja: `TZ=Europe/Warsaw node odbior/piec-lat.mjs 500` |
