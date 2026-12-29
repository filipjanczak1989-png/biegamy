# Release Doctor • stan laboratorium • bez nominacji

**BLOCK.** Narzędzie badane na GitHubie 4ebd1233ee21d67bb5d7189ebc11302d6a619113. Stan integratora fdf36cc1a31b864748af8bf22c36c0add7f13149, 1.3.1, sekwencja 10. W REJESTR-WYDAN.json kandydat null, bieżące 6dc69308bc083f9a7c6237d6fa47b196776a35fe z wyjątkiem. Nie zmieniono wyboru Centrum. [Jak uruchomić i odtworzyć](README.md) • [Rejestr dla integratora](REALITY.md) • [Reprodukcja offline](OFFLINE.md).

W rejestrze odczytanym przez DAILY na fdf36cc1 są 22 wiersze. 14 ma status zaczynający się od „otwarte” (ALFA-01–05, UX-01–02, PERF-01, DOC-01, LAN-01, JAN-T1, JAN-T2, HOST-01, GC-08), cztery czekają na odbiór po poprawkach, trzy opisano jako naprawione, jednego nie odtworzono na Linux. Nie sumować z dodatkowymi ustaleniami Reality Check.

## Porównanie niezależnych uruchomień

Produkt | Tryb i środowisko | Czas | Wynik
---|---|---|---
ea8fa7f424daedb1ae213eaa5b138ef66a346fa4 (1.3.0) | QUICK lokalnie | 21,448 s | 4/4
2e62810f67c4f9eda99bddf24d446ed650d0fc73 (1.3.1) | QUICK lokalnie | 25,305 s | 4/4
fdf36cc1 (1.3.1) | QUICK lokalnie | 16,533 s | 4/4. Różnica do 1.3.0 −4,915 s, pojedyncze obserwacje
2e62810f | [DAILY Linux](https://github.com/filipjanczak1989-png/biegamy/actions/runs/52417272940/job/162144098855) | 8 min 08 s od zlecenia, 5,28 min zadań | 9/10, offline FAIL, 19 252 B
fdf36cc1 | [DAILY Linux](https://github.com/filipjanczak1989-png/biegamy/actions/runs/52418149836/job/162148270174) | 9 min 02 s od zlecenia, 5,08 min zadań | 9/10, offline FAIL, 19 275 B. [Panel do pobrania](https://github.com/filipjanczak1989-png/biegamy/actions/runs/52418149836/artifacts/18102207615)
fdf36cc1 | DAILY lokalny | 281,304 s | 9/10, to samo niepowodzenie
fdf36cc1 | osobne wybrane próby | poza DAILY | izolacja 72/72, zagnieżdżone 215/215, kontrakty 14/15. FAIL podział Chromium

Dostępna jest nowa obsługa szkicu bez sieci, po drodze doszły próby Chromium. Na 2e62810f osobno przeszły trasa-tydzien i jedna-historia oraz polski i polski-trener. Nie potwierdzono poprawy pełnej regresji ani RAM. Nie wykonano FULL, NIGHT ani RELEASE 1.3.1. Dla DAILY nie zebrano próbek pamięci. Niedostępne oznacza brak pomiaru, nie zero. QUICK nie uruchamia scenariuszy treningowych, migracji celów ani przeglądarki. DAILY również nie łapie S28. Obowiązkowo sprawdzić [cele.mjs](cele.mjs) przed przełączeniem. Dla kolejnego SHA uruchomić DAILY i oddzielnie S28, po nominacji RELEASE. W przypadku ręcznego połączenia dołączyć próby do listy integratora bez zmiany asercji.

## Rzeczywiste koszty historyczne

Przebieg 1.3.0 | Ścienny | Linux / Windows min zadań | Równolegle, najdłuższa kolejka | Artefakty
---|---|---|---|---
[Odbiór integratora](https://github.com/filipjanczak1989-png/biegamy/actions/runs/52380623157) | 129 min 14 s | 835,87 / 0 | 19, 2118 s | 417 516 B
[PA3-09 pierwsza próba](https://github.com/filipjanczak1989-png/biegamy/actions/runs/52400464615) | 92 min 14 s | 817,97 / 149,72 | 20, 2051 s | 2 628 812 B
[PA3-09 ponowna próba](https://github.com/filipjanczak1989-png/biegamy/actions/runs/52407475075/job/162150763268) | 83 min 16 s | 763,98 / 192,83 | 20, 2640 s | 2 630 967 B

Ostatnia macierz na narzędziu b7fa190262f5fdedce387add5648dd0b362ed20c, 28.12.2026 23:21:39 UTC. 956,82 min z pełnych metadanych API łącznie z zakończonym podsumowaniem. Próbki użycia maszyny Linux do 3778 MiB co 5 s, Windows do 2950 MiB tylko początek i koniec. Nie jest to szczyt pamięci procesu. Różne zakresy i kolejki wykluczają wniosek o przyspieszeniu produktu. Publiczne repozytorium i standardowe hostowane maszyny GitHub, oczekiwane dodatkowe opłaty za wykonywanie Linux oraz Windows 0 USD w tych warunkach, bez wglądu w fakturę. [Zasady GitHub](https://docs.github.com/billing/managing-billing-for-your-products/managing-billing-for-github-actions/about-billing-for-github-actions). Nie ekstrapolować na prywatne repozytorium. Obecna retencja 7 dni dla grup, 14 dla panelu. Właściciel wydania powinien zachować raporty przed wygaśnięciem.

Historia odczytana przez history.mjs z API zadań, adnotacji i list artefaktów. Dla 52380623157 zwrócono 72 rekordy, 35 kopii identycznych zadań z niezmienionym czasem. Liczę 37 wykonań. Pobranie bezpośrednich podpisanych archiwów logów z Cloud było ograniczone. Nie przypisuję niewidzianej zawartości do pobranych dowodów. W próbce 100 uruchomień 39 testy, 39 bramki, 14 one-izolacja i osiem PA. Push dokumentacji 960c7985 uruchomił testy i bramki. To nie jest pomiar częstości pełnej regresji na wszystkich commitach dokumentacji. Nowy PA wyłącznie ręczny. Współdzielić cache pobrań npm i binariów przeglądarki według OS, architektury, wersji i sumy lockfile. Nie współdzielić baz, profili ani wyników. QUICK dla dokumentów na życzenie, DAILY dla produktu, pełna macierz po ustaleniu SHA. Unikać dwóch zleceń tej samej trójki SHA produktu, narzędzia i trybu.

## Pierwsze porażki i przyczyny

- [mutacje-1](https://github.com/filipjanczak1989-png/biegamy/actions/runs/52400464615/job/162087418522), krok Wykonanie, kod 2. Mechanizm bae3407bf8c0a92923a9b7aed112f3ddcefd4b74 używał zestaw.mjs z 10f4ff7260c9be77d9a9b37c138f26fcdf4027f7, MUTACJE[1] badanego ea8fa7f4, Convergence. Na tym SHA polecenie node one/convergence/mutacje.mjs 42 odtwarza wykrytą mutację z cytatem kodu zawierającym „przerwano:”. Własny filtr diagnostyczny traktował go jak awarię. A1 poprawiła rozpoznawanie komunikatu i uwzględniła sygnał oraz sam timeout jako niepełny dowód. [Powtórka grupy](https://github.com/filipjanczak1989-png/biegamy/actions/runs/52407475075/job/162111186735) PASS. To wyjaśnia fałszywy alarm, nie odzyskuje logu pierwszego zadania.
- Pierwsza macierz uruchomiła 45 grup. Rekonstrukcja statusów One 34 PASS, [bramki](https://github.com/filipjanczak1989-png/biegamy/actions/runs/52400464615/job/162087418436) i [mutacje-18](https://github.com/filipjanczak1989-png/biegamy/actions/runs/52400464615/job/162087418983) FAIL, 8 INCOMPLETE (mutacje-1 i siedem zegarów). Osobny Windows Centrum PASS. Liczenie dodatkowej linii PROBA zegarek poprawiono przez dopasowanie nazw. [Pierwszy raport](https://github.com/filipjanczak1989-png/biegamy/actions/runs/52400464615/job/162131671011) nie daje podstaw do PASS.
- Ponowna macierz 42/44 grup One PASS, 2 FAIL, 0 niepełnych. [Bramki](https://github.com/filipjanczak1989-png/biegamy/actions/runs/52407475075/job/162111186671) Node 6660/6663, trzy pominięcia, Chromium 59/59 bez przesunięcia. [Chromium +58 h](https://github.com/filipjanczak1989-png/biegamy/actions/runs/52407475075/job/162111186674) przejscie, przyczyna otwarta K1/A1. [Mutacje Wiesława](https://github.com/filipjanczak1989-png/biegamy/actions/runs/52407475075/job/162111187052) nadal FAIL. Centrum Windows osobno na a4d82287d3015a4d55491b7202efc7c7fbb4bf5f z dca63a2ada247df0494ab4f7a74e023295953299, bez wniosku o sprzęcie Filipa.
- [Błędny krótki SHA](https://github.com/filipjanczak1989-png/biegamy/actions/runs/52400553892/job/162087597843) zatrzymany w planie. [Anulowany przebieg](https://github.com/filipjanczak1989-png/biegamy/actions/runs/52404457412/job/162110623013) 44 niepełne, zero PASS. Samokontrola node --test .github/doctor/self.test.mjs 94/94, brak pominięć, rozbieżności lub fałszywych alarmów w tej próbce. actionlint bez uwag. Sześć lokalnych symulacji podsumowania i pięć prób walidatora nie są wynikami produktu. Panel sprawdzony przy 390, 768 i 1366 px w Chromium przez wstawienie treści HTML, bez testu pobierania ZIP na urządzeniu.

## Stabilność i dalszy odbiór

Na kopii 2f90fa27b03910d5b4f31a9a76145752a083b4e8 w dwóch seriach --pokaz 2/2 (pełny ekran niepotwierdzony), trasa-tydzien 2/2, konta 2/2 i jedna osobna udana próba. Zmiana kolejności argumentów nie zmieniła kolejności narzuconej przez narzędzie. Historia 0/2 od pierwszej próby bez dostępnej ścieżki Postgresa, join(null), 2/2 po ustawieniu BM_PG_BIN dla PostgreSQL 17. To zmiana środowiska. A1 utrzymuje kontrolę zależności. HOST-01 według integratora 1/7 niepowodzeń na starcie, przebieg 52380623157 +106 h, osobno 17/17 prób wybranych, nie zamykam. +145 h anulowanie i porażka w historii nie są sukcesem. Zero potwierdzonych przypadków niestabilności w porównywalnych lokalnych seriach, brak podstaw do globalnego zera.

TEST-01 wg rejestru poprawiony po 1.3.0. Na roboczym 2f90fa27 pełny node one/mutacje-wieslawa.mjs dał 8 niewykrytych z 324 (25, 102, 265, 266, 272–274, 322). Nie utożsamiać wszystkich z czterema historycznymi. --wzorce raportuje 314 przed dołączeniem dalszej listy. K1/K2 powtórzyć na nominacji i ocenić każdą ocalałą zmianę. Bez zaliczania na podstawie limitu.

Na fdf36cc1 kontrolowany zegar clock.mjs 13/13 dla każdej kombinacji LC_ALL pl_PL.UTF-8 lub en_US.UTF-8 i TZ Europe/Warsaw lub UTC. Pierwsze ustawienie wyłącznie LANG zostawiło en-US. Kontrole obejmują siedem dni, północ, miesiąc, rok, luty przestępny i dni 23/25 h. To test funkcji dat, nie siedem pełnych przebiegów interfejsu. Dwa nowe scenariusze poza podziałem kandydat.mjs wykrywa coverage.mjs. Odrębne wykonanie nie naprawia dowodu standardowej bramki.

Janusz III 649aff2abdf08c957ddf92a6ed7abaf88d41079d wydał BLOCK na ea8fa7f4. Dla 1.3.1 stary werdykt nie jest zgodnym dowodem. A4 dostarcza własną decyzję, A1 tylko ją sprawdza. Integracja Centrum gotowa do próby CLI, bez potwierdzenia w Centrum. AL ma zweryfikować instalator, odmowę zapisu, ścieżki, uprawnienia, powrót i urządzenia. Test stacji na Linux nie zamyka Windows. Wycofanie przez zaprzestanie dispatch i odłączenie wywołania CLI. Brak zmian schematu, wdrożenia i konieczności przywracania baz.

🔵 ASTRA CLOUD I — RELEASE ENGINEERING & AUTOMATED QUALITY
