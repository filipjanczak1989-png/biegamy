# Stan na 28 grudnia 2026, wieczór

Jedyna strona, którą Dyrektor musi czytać. Szczegóły: `KNOWN-ISSUES.md`, `AUDYT.md`, `DROGA.md`, `ALFA-SERWER.md`. Zadania: `TASKS.md`, gotowe polecenia: `ZLECENIA.md`.

## Gdzie jesteśmy

- **Kandydat:** Personal Alpha III, wersja 1.3.0, sekwencja 9, numer `ea8fa7f424daedb1ae213eaa5b138ef66a346fa4`. Czeka na niezależny odbiór Astry Cloud IV. Nie jest dopuszczony.
- **Dziś w Centrum:** 1.0.2 (`6dc69308`). Ma błąd w rozmowie o zdrowiu, więc służy tylko do danych przykładowych.
- **Codzienne używanie:** jeszcze nie. Telefon działa tylko w domowej sieci, a na serwer nie trafia ten sam produkt. Droga: PA3-04a, PA3-05, potem decyzja o serwerze.
- **Pierwsza aplikacja BiegaMy.run:** bez zmian.

## Wyniki dokładnie tego numeru

| Co | Wynik |
|---|---|
| Testy, zwykły zegar i siedem przesuniętych godzin | 6660 zaliczonych, 0 błędów, przy jednej godzinie (+106 h) 1 błąd: HOST-01 |
| 59 prób w prawdziwym oknie, Linux | wszystkie czyste przy zwykłym zegarze i przy sześciu przesuniętych godzinach. Przy siódmej (+145 h) zatrzymałem je po 56 czystych, bo trwały za długo. Puszczone ponownie |
| Celowe usterki | 19 z 20 grup wykrytych w całości, w jednej 4 niewykryte: TEST-01 |
| Windows | 10 z 10 zadań zielonych |
| Janusz uruchomiony przeze mnie, bez zmian w jego kodzie | 9 PASS, 9 REVIEW, 3 BLOCKED. Zatrzymane próby szukają ekranów, których już nie ma: JAN-T1, JAN-T2. To nie jest niezależny odbiór |

Dowody: GitHub Actions 52380623157 (Linux) i 52380629784 (Windows).

## Otwarte

| Waga | Ile | Które |
|---|---|---|
| P0 | 0 otwartych, 1 naprawiony czeka na odbiór | GC2-01, plan biegu po „Boli mnie w klatce” |
| P1 | 6 otwartych, 2 naprawione czekają na odbiór | ALFA-01 do 05, LAN-01. Naprawione: JAN-003, UPD-01 |
| P2 | 8 otwartych, 1 niepotwierdzony, 3 naprawione czekają na odbiór, 2 naprawione już po kandydacie | UX-01, UX-02, PERF-01, DOC-01, HOST-01, GC-08, JAN-T1, JAN-T2, a JAN-001 nie odtwarza się na Linuksie |

Po zamrożeniu kandydata na tej gałęzi są już poprawki do 1.3.1: WIE-01 i TEST-01. Odbiór dotyczy numeru kandydata, a nie czubka gałęzi.

## Niesprawdzone

Dwa fizyczne telefony. Dźwięk na Windows. Automatyczna odpowiedź głosowa. Prawdziwy serwer. Janusz na Windows i jego wznawianie po awarii. Zdania o zdrowiu przez lekarza i psychologa. Dokumenty przez prawnika.

## Następny krok

1. Astra Cloud IV odbiera kandydata, Astra Lokalna podłącza Centrum do rejestru.
2. Równolegle: ja robię jeden produkt dla laboratorium i serwera, Astra Cloud III plan bez sieci, Astra Cloud II prostszy Trening, Astra Cloud I próby po jednym kliknięciu.
3. Dyrektor decyduje o serwerze, gdy spełnią się cztery warunki z `ALFA-SERWER.md`.
