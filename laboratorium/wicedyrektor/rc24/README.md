# RC XXIV · 365 dni z BiegaMy

**Integralność badanego sezonu zaliczona. Widoczność historii po zmianie trenera wymaga decyzji przed pilotem na prawdziwych danych.** Wersja robocza One 1.4.6 [2c75ea0228281b50945840052cdc92f9949fb25f](https://github.com/filipjanczak1989-png/biegamy/commit/2c75ea0228281b50945840052cdc92f9949fb25f) z codex/claudius-stabilizacja-133. Przy wyborze wersji gałąź wydania 1.4.6 nie była dostępna. [Rejestr integratora](https://github.com/filipjanczak1989-png/biegamy/blob/422f8df87290f3bdb258cf93d67a8966fa6dc8e3/one/koordynacja/REJESTR-WYDAN.json) wskazywał kandydata 1.4.5. Ten raport nie zastępuje odbioru nominowanego wydania.

## XXIV-01 · Spóźniony bieg sprzed zmiany trenera

**Proponuję P1 do rozstrzygnięcia przez właściciela.** Rozszerzenie [RC15-04](../../../one/koordynacja/KNOWN-ISSUES.md). Obecna zasada opiera widoczność na chwili zapisu. Nie stwierdzam złamania zatwierdzonego kontraktu ani ujawnienia prawdziwych danych. Nowe ustalenie dotyczy braku ostrzeżenia w dwóch wariantach.

Najkrótsza reprodukcja używa lokalnego serwera i syntetycznych profili. Bieg 5 lipca, zgoda dla odbiorcy 10 lipca, wpis 11 lipca, restart, odczyt obu dzienników.

| Historia relacji | Trener widzi | Pole sprzedZgody u zawodnika |
|---|---:|---|
| Pierwsza zgoda | 4 444 m | brak |
| Ponowna zgoda temu samemu trenerowi | 4 444 m | tak |
| Pierwsza zgoda nowemu trenerowi po transferze | 4 444 m | brak |

[Reprodukcja](transfer.mjs) · [Odpowiedzi po restarcie](transfer.json) · [Próba 10 zmian trenerów](year.json)

W 10/10 transferów raport nowego trenera przed dopisaniem starego biegu zawierał 0 m, po dopisaniu 4 444 m. Po nowym treningu 9 km i restarcie widział 13 444 m. Stary trener dostawał 403. U właściciela pozostało pełne 39 444 m. Ponowna zgoda temu samemu trenerowi dawała ostrzeżenie w 10/10 przypadków, a zmiana trenera w 0/10. Weryfikacja dotyczy danych dla widoku.

[most-one.mjs](../../../one/genesis/most-one.mjs) w ponowneTreningi wymaga wersji zgody większej od jednego dla konkretnego odbiorcy. [rozmowa-treningu.mjs](../../../one/rozmowa-treningu.mjs) ustala pole sprzedZgody. [widok-treningow.mjs](../../../one/widok-treningow.mjs) wiąże z nim komunikat.

**Rekomendacja dla Klaudiusza I** — przy pierwszej zgodzie i transferze pokazywać odbiorcę i okres już przed zatwierdzeniem historycznego importu. Domyślnie pozostawić starsze biegi prywatne, a udostępnienie historii uzależnić od wyraźnego wyboru właściciela. Decyzję zapisać w kontrakcie i testach. Uwzględnić wpis ręczny, FIT, import z zegarka, poprawkę daty oraz zapis offline. W tej próbie wyłącznie wpis ręczny.

## Wyniki sezonu 2026

| Kontrola | Wynik |
|---|---:|
| Zawodnicy i trenerzy | 500 w 10 zespołach po 50 |
| Jednostki planu | 53 575 |
| Celowe braki wykonania | 3 412 |
| Wpisy w dzienniku | 50 163 |
| Wpisy opóźnione o dwie doby | 4 367 |
| Rozpoznane ponowienia | 3 884 / 3 884 |
| Suma w niezależnym dzienniku i raportach zespołów | 400 250 981 m |
| Porównania strony progów 70, 100, 130 procent | 150 489 zgodnych |
| Wyniki testowych zawodów na 5 km | 2 000, poprawny rekord dla 500/500 |
| Raporty kwartalne | 40/40, zgodne dane 2 000 zawodnik–kwartał |
| Raport roczny zawodnika i trenera | 20 par zgodnych, po dwie na zespół |
| Przerwa w kalendarzu indywidualnym i grupowym | 10/10 |
| Pozostałe składy po 10 transferach i 10 usunięciach kont | 490/490, bez obcych osób |
| Zmiana czasu i granica roku | 5 chwil × Warszawa i Nowy Jork |

[Agregaty](season.json) · [Dziennik kontrolny CSV](ledger.csv) · [Raporty HTTP](club.json) · [Regresja autorów RC XV i XIX, 6/6](rc15.log)

**XIX-01** — trzy oddzielne procesy Node. Każdy z 10 trenerów otworzył pierwszą stronę. Drugi proces zapisał silny ból u osoby z końca każdej listy. Po zamknięciu serwera i odtworzeniu kopii pięciu baz trzeci proces kontynuował od zapisanej strony po 901 sekundach zegara symulowanego. Wszystkie listy zawierały 50/50 unikalnych osób bez powrotu do początku. Przy świeżym odczycie zgłaszający był pierwszy w 10/10. [Dowody](cold.json).

**Przerwy i awarie.** Na osobnej kopii SQLite proces potomny zakończył się wewnątrz niezatwierdzonej transakcji usuwającej zawartość obu tabel. Po otwarciu zgodne liczności, skróty wszystkich wierszy i kontrola integralności. [Dowód](crash.json). Osobno po udanym zapisie, zatrzymaniu serwera i nieudanym połączeniu ponowiono to samo żądanie po starcie. Wynik to jeden bieg 5 555 m. Nie symulowano awarii sieci operatora ani przerwania transmisji w połowie pakietu.

## Metoda i granice

- [season.mjs](season.mjs) przechodzi 365 dni osobno dla każdego zawodnika. Masowe zapisy przez rzeczywiste klub.terminy i klub.importy do jednej bazy SQLite. Uproszczony adapter roli, okresu zgody i odczytu historii bez korekt. W pierwszej próbie technicznej błędny format odbiorcy dawał zerowe raporty trenerów. Po sprawdzeniu formatu w One bazę wygenerowano od początku. Tester potwierdza zgodność oznaczenia z sesjami wszystkich 500 osób. Oczekiwania wynikają z harmonogramu syntetycznego, bez użycia sum produktu. Rekordy to osobny test funkcji skrot, bez zapisu zawodów do modułu imprez.
- [club.mjs](club.mjs) wykorzystuje kopię bazy sezonu, pełne konta testowe Genesis, serwer na localhost i odczyty przez HTTP. Zmiany relacji i usunięcie kont przez Genesis. Kontrola składu nie jest audytem fizycznego usunięcia wszystkich danych. [year.mjs](year.mjs) odtwarza osobną oś czasu dla 10 zawodników na tle 500 kont. [cold.mjs](cold.mjs) ponownie korzysta z osobnej kopii sezonu.
- W tym przebiegu sama baza klub.sqlite miała 32 731 136 bajtów. Punkty RSS i czas w season.json dotyczą procesu generatora i testów modułów na Linuksie w pamięciowym systemie plików. Nie są prognozą kosztu serwera. Nie mierzono 500 równoczesnych logowań, wzrostu pamięci przez rzeczywisty rok, urządzeń, UI, Haiku, produkcji ani Maszyny3. Dane syntetyczne. API 0 USD.

## Powtórzenie

W czystej kopii gałęzi wicedyrektor/rc24, Node 24.22.3 i Bash. Polecenia z katalogu raportu. Uruchomienie zapisuje nowe lokalne dowody. Pomiar czasu i RSS jest zmienny.

```bash
sha256sum -c SHA256SUMS
node --test transfer.mjs
bash run.sh
node --test ../../../one/rc15-wykonanie.test.mjs
```

[verify.mjs](verify.mjs) rozlicza mechanikę, sumy i relacje. Obserwacje dotyczące polityki widoczności są wypisywane osobno, bez wymuszenia obecnego zachowania jako obowiązującego. Do odbioru kolejnej wersji skopiować wyłącznie tester do odizolowanej kopii źródeł i jawnie ustawić nowe SHA w run.sh. Nie nadpisywać dowodów historycznych na gałęzi raportu.
