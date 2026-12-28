# Tablica zadań

Stany: gotowe do wzięcia, w pracy, czeka na odbiór, zamknięte. Pracę zaczynasz od kolumny „Od numeru”. „Kandydat” to numer z pola `kandydat` w `REJESTR-WYDAN.json`. Gotowe polecenia dla każdej osoby: `ZLECENIA.md`.

| ID | Kto | Waga | Stan | Od numeru | Co ma być prawdą na końcu | Czeka na |
|---|---|---|---|---|---|---|
| PA3-01 | Astra Cloud IV | P1 | gotowe do wzięcia | kandydat | PASS albo BLOCK dla dokładnego numeru. JAN-003 sprawdzone nową ścieżką bez włączania ochrony. JAN-T1 i JAN-T2 poprawione w próbach | |
| PA3-02 | Astra Lokalna | P1 | gotowe do wzięcia | kandydat | Centrum czyta wydanie z rejestru, a `wydanie.mjs sprawdz` daje kod 0 na działającym One | |
| PA3-03 | Astra Lokalna | P1 | czeka | dopuszczone wydanie | Dziesięć czynności Filipa i Kasi na komputerze, odsłuch polskiego głosu, brak mignięcia starego układu | PA3-01, PA3-02 |
| PA3-04a | Klaudiusz I | P1 | następne po raporcie | kandydat | Kod: jeden produkt w laboratorium i na serwerze. Ten sam ekran Dzisiaj, Wiesław i jeden mechanizm aktualizacji (ALFA-02), zamek `ALFA_DOZWOLONA` zamknięty | |
| PA3-04b | Dyrektor, potem Klaudiusz I | P1 | czeka na decyzję | wynik PA3-04a | Prywatna Alfa na serwerze dla dwóch osób. Zakres, koszty i bezpieczeństwo: `ALFA-SERWER.md` | zakup i wdrożenie za zgodą Dyrektora, PA3-01, PA3-04a, PA3-05 |
| PA3-05 | Astra Cloud III | P1 | gotowe do wzięcia | kandydat | Bez sieci otwiera się plan z ostatniego odczytu, tylko dla właściciela konta i z wyłącznikiem dla wspólnego urządzenia (ALFA-03) | |
| PA3-06 | Astra Lokalna | P1 | czeka | dopuszczone wydanie | Dwa fizyczne telefony: instalacja, restart, aktualizacja, powrót, odzyskany bieg (ALFA-04) | PA3-01, PA3-04b |
| PA3-07 | Astra Cloud II | P2 | gotowe do wzięcia | kandydat | Ekran Trening ma najwyżej 12 przycisków na start, Ja ma paletę reszty, każda z pięciu codziennych czynności w najwyżej 3 dotknięciach | |
| PA3-08 | Klaudiusz I | P2 | gotowe do wzięcia | kandydat | Dokumenty w `one/` skrócone do tych, które ktoś czyta. Reszta w historii Git (DOC-01) | PA3-01 |
| PA3-09 | Astra Cloud I | P2 | gotowe do wzięcia | kandydat | Pełne próby po jednym kliknięciu na podanym numerze, wynik jako jedna tabela w podsumowaniu GitHuba | |
| PA3-10 | Wicedyrektor | P2 | w pracy, przyjęte 28.12.2026 | kandydat | Drugie spojrzenie na `AUDYT.md`: co przeceniam, co pomijam | |

Zamknięte w 1.3.0 i oddane do odbioru: JAN-003, GC2-01, UPD-01, J2-006, J2-007, J2-008, CHR-01. Opis w `KNOWN-ISSUES.md`.
Dawne PA-01 do PA-15 (Personal Alpha II) są w historii tego pliku na dacf4d5c. Nadal otwarte z nich: PA-08 jest teraz PA3-06, PA-15 jest PA3-02, PA-07 i PA-09 wchodzą do PA3-01.
