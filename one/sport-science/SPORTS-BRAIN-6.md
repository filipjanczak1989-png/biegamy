> **Zapis historyczny.** To raport z tamtego etapu, a nie instrukcja. Stan obecny: `MAPA-SILNIKA-SPORTOWEGO.md`.

# Sports Brain VI: zdobyte zostaje zdobyte

Dostawa dla 1.4.7, sprawdzona na kopii gałęzi Klaudiusza I (`62696d5b`). Wspólny produkt nie został zmieniony. Wszystkie dane są zmyślone. Bez modelu językowego.

## Decyzja Dyrektora z 31.12.2026

26 odznak liczy się według daty treningu, z całej dostępnej i uprawnionej historii. Osiem zasad jest w `kontrakt-odznaki.json`.

## Wynik

1. **Łatki 01 i 02 Klaudiusz I już przyjął** na swojej gałęzi (`8a223bf7`). Łatka 03 jest gotowa na `62696d5b`.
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
| Ten sam bieg drugi raz, z zegarem przesuniętym o równe godziny | 9 | 0 |
| Urządzenie zmierzyło za dużo | 4 | 3 |
| Kilka rzeczy naraz | 1 | 1 |
| **Razem** | **32** | **7** |

- **Rower naprawiłem.** Gdy zegarek w tym samym czasie zapisał jazdę, bieg z telefonu się nie liczy. Zostały trzy jazdy, które zapisał tylko telefon: nie ma dowodu, że to rower.
- **O przesunięty zegar One pyta** (decyzja Dyrektora, łatka 03). Samo niczego nie łączy. Kolumna „Jest” zakłada, że osoba zawsze odpowiada zgodnie z prawdą. Bez łatki 03 zostaje 16.
- **Pytań jest mało:** 596 na 500 osób przez pięć lat, czyli średnio jedno na cztery lata. W symulacji wszystkie były słuszne. Prawdziwych biegów godzina po godzinie prawie w niej nie ma, więc w życiu trafi się czasem pytanie niepotrzebne.

| Pominięte: przyczyna | Pełne dane | Dane, które ma One |
|---|---:|---:|
| Urządzenie zmierzyło za mało | 14 | 17 |
| Biegu nikt nie zapisał | 7 | 7 |
| Kilka rzeczy naraz | 2 | 2 |
| **Razem** | **23** | **26** |

One nie zna długości śladu ani przerw w zapisie, stąd trzy więcej. **Tych pominięć nie naprawiam:** trzeba by obniżyć progi albo dopisać kilometry, których nikt nie zmierzył. Osoba może poprawić dystans w dzienniku i odznaka przyjdzie z datą treningu.

Pytanie o zegar dokłada jedną pominiętą odznakę (27 zamiast 26): wcześniej podwójny bieg przypadkiem nadrabiał brakujące kilometry.

Druga próba, inne 500 osób: niezasłużone z 33 na 12, pominięte z 25 na 31. Przyczyny są te same.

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
| Celowe usterki reguły zegara | 9 z 9 wykrytych |
| Cały One po przyjęciu 01 i 02, z łatką 03 i bez niej | żadnego nowego błędu |

- Przebieg z łatką 01 i 02 znalazł jedną lukę: strażnik usuwania konta nie miał próbnych danych dla nowej tabeli. Dodałem je.
- Przebieg z łatką 03 pokazał cztery różnice. Jedna była błędem mojej reguły: pytała o dwa biegi z tego samego telefonu. Poprawiłem regułę, a nie test.
- Trzy pozostałe to jedno nowe pytanie w próbie przejścia ze starej aplikacji: dwa zapisy z zegarka po 5 km w 25 minut, dokładnie godzina po godzinie. Zmieniłem tam oczekiwaną liczbę pytań. Te trzy pliki przechodzą w całości.
- Klaudiusz I dodał w międzyczasie poprawianie godziny startu z zegarka. Moja reguła blokowałaby tam zwykłą poprawkę, więc dostała wyjątek i test.
- W tym kontenerze One ma 33 błędy także bez łatek. Z łatkami są te same.
- Dwa pliki nie kończą się tu wcale, z łatkami i bez: `convergence-beta23` i `hosting-diagnostyka`. **Trzeba je puścić u Klaudiusza I.**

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
