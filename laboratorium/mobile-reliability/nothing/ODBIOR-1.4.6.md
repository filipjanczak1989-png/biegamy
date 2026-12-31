# NOTHING LEFT BEHIND · odbiór One 1.4.6

**Warunkowe GO do dalszych prób Personal Alpha na danych syntetycznych.** Brak podstaw do potwierdzenia zgodności fizycznego zegarka. Zgoda na wysyłanie dokładnej godziny pozostaje otwarta.

Nominowany produkt `db5785954e252a2d7feb81374f271eba37c54613` na `wydanie/one-1.4.6`. [Dwa rejestry Klaudiusza I i gałąź wydania](logs/db578595-registry.log) zgodne, sekwencja 23. Rejestr nominacji powstał osobno po zamrożeniu. Starszy wpis wewnątrz samego pakietu jest spodziewany. Baza PWA 1.4.5 `9ed3b0cbcf952614b4c6026b0c611b89d56666ab`. [BEFORE](README.md) na `d5eb1ea28f8f457931920e81742554c06f4506f9` zachowany. Narzędzia z `35670dd8e982b164ae42c22d9f883839e60f8ffe`. Linux, Node 24.12.0, Chromium, Playwright, SQLite i lokalny symulator. Nie uruchamiano głosu, modeli, rzeczywistych kont, urządzeń ani usług sportowych.

## One · GO warunkowe

W [17 uzupełniających scenariuszach](logs/db578595-health.jsonl) z portem laboratoryjnym alarm 112 przed utworzeniem albo wysłaniem treningu skutecznie zatrzymał eksport dla trenera i zawodnika. Cztery przypadki z wpisem u pośrednika w [poprzedniej próbie](../vii/logs/one-health.jsonl) dały teraz 0 wpisów i 0 POST. Kontrola bez alarmu dała jeden wpis. Plan pozostaje w kalendarzu One. Zakres ograniczono do 112. Przy pierwszej próbie przygotowania kopii zabrakło icon-192.png. Po uzupełnieniu oryginalnych ikon z nominowanego SHA wykonano wszystkie scenariusze.

Wysłany już POST może dojść po alarmie. Przy utracie odpowiedzi po zapisie One prawidłowo liczy 0 potwierdzonych, choć u pośrednika pozostaje 1 wpis w obu rolach. Nie ma ponownego POST po alarmie. Obecność wcześniejszych planów wymaga kontroli użytkownika. Nie potwierdzono ich zdjęcia z urządzenia ani bezpieczeństwa rozpoczęcia wysiłku.

## Synchronizacja · PASS w zakresie potwierdzania zapisu, NO GO dla dokładnej godziny

- [S01–24](logs/db578595-sync.log) 23/24. Jedyny błąd [sport.py](logs/db578595-sport.log) to S14. Zleć 5 km z polem godzina równym 06:15. One zwraca 400 i brak eksportu. Dwa biegi jednego dnia zachowują odrębne identyfikatory, oba mają start 00:00:00. INT-03/S14 ma kategorię P2 w SPIS-1.4.6.md, czeka na tekst zgody. Po decyzji wymagać 06:15 u pośrednika i braku ujawnienia bez zgody. Kadencja 174 występuje w opisie, nie wykazano natywnego celu na zegarku.
- [INT-08](logs/db578595-legacy.log) 6/6. W pięciu próbach z ostrzeżeniami po restarcie licznik chwilowo spada do zera przy sprawdzamy=true. Po synchronizacji wraca właściwa liczba. Zachowana informacja o sprawdzaniu, nadal brak trwałości dokładnego licznika.
- [N1–7 i L42](logs/db578595-life.log) 8/8. N2 i N7 wcześniej raportowały dwa potwierdzenia przy pustym kalendarzu. Po 503 i pozornie poprawnym 200 bez zapisu w obu kolejnościach obecnie 0 potwierdzeń na 0 wpisów. Po restarcie i ponowieniu 2 na 2. W cyklu 42 dni po czterech anulowaniach zgodne daty i opisy 38/38, 38 unikalnych identyfikatorów.
- [Zdalne usunięcie](logs/db578595-stale.jsonl) po 14 restartach naprawione względem [VII](../vii/logs/one-stale.jsonl). Po pierwszym pustym odczycie 0 potwierdzeń, po drugim ostrzeżenie, również przy lokalnej edycji. Bez restartu pozostaje okres do pierwszej kontroli. Nie utożsamiać ostatnio potwierdzonego stanu z odczytem na żywo.

## FIT · PASS 23/23

[15 zamrożonych plików](logs/db578595-fit.log) i [8 rozszerzeń](logs/db578595-extra.log). [Próbki](logs/db578595-records.log) potwierdzają w F07 cofnięcie z 1660 do 10 m, w F12 lukę 360–660 s bez oznaczenia postoju. Oba podglądy ostrzegają, oba zapisy po 3 okrążenia i 3000 m. Jesienne 02:30 odpowiadają dwóm startom odległym o 3600 s. Po czterech operacjach i restartach dokładnie dwa wpisy po 3000 m. Próba używa widoku importu i mostu laboratoryjnego.

## PWA · PASS laboratoryjny

[Przejście podstawowe](logs/db578595-pwa.log) i [cykl rozszerzony](logs/db578595-cycle.log) 1.4.5 → 1.4.6 → 1.4.5, sekwencje 22 → 23 → 24, dwa trwałe profile Chromium. Po zamknięciu oraz ponownym uruchomieniu zachowano wersję i dane, strona offline była aktualna przy pierwszym otwarciu obu profili. W cyklu po 36 jazd na konto i po jednej na każdym przejściu. Ponowne logowanie z dwóch świeżych profili i ponowienie pierwszego zapisu zachowały 76/76 dystansów, zero utrat, duplikatów i obcych dystansów. Kontrola obejmuje listy metrów, nie pełną treść aktywności. Urządzenia fizyczne i potwierdzenia producenta pozostają niesprawdzone.

ASTRA CLOUD III
