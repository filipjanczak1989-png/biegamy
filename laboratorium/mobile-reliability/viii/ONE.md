# A · One 1.4.6 · niezależny odbiór zakresowy

Nominacja `db5785954e252a2d7feb81374f271eba37c54613` zgodna z origin/wydanie/one-1.4.6 i centralnym rejestrem na [0e238c27](https://github.com/filipjanczak1989-png/biegamy/blob/0e238c274fb0aeb5de69ba3fc8b09de04668524f/one/koordynacja/ODBIOR-1.4.6.md). Porównanie z [dbecb9a3 Wicedyrektora](https://github.com/filipjanczak1989-png/biegamy/tree/dbecb9a3259edb95dc622fa1bd61ac51830f97d3/laboratorium/wicedyrektor) i [własnym BEFORE](../vii/README.md). Wersja narzędzi 1edda1db1a1ef71d01f7e112470ea01d02ece400. Oddzielne, odłączone drzewa Git. Linux, Node 24.12.0, Chromium, serwer lokalny i próbne Intervals, syntetyczne konta.

## XXXIV-01

[Pełna macierz](logs/qa-health.jsonl) oraz [50 dodatkowych porównań](logs/review.log). Każdy z poziomów 112, kryzys, przerwij, choroba i odzywianie sprawdzono dla zlecenia trenera i planu własnego. Wywołania HTTP obejmują rzeczywisty port laboratoryjny rozmowy One. Oceniono dane komunikatu Zegarka z API, nie wygląd interfejsu.

- Nowy plan i alarm przed eksportem. Poprzednio 20/20 wpisów u pośrednika, obecnie 0/20. Trening ma pozostać lokalnie. Brak eksportu nie oznacza skasowania planu.
- Wcześniejszy eksport, POST już w drodze i opóźniona odpowiedź. Plan może pozostać u pośrednika. Przy utracie odpowiedzi po zapisie 10/10 list właściciela zawierało jeden wpis „niepewne”, przy jednym rzeczywistym wpisie. Nie wydawać zgody na start na podstawie widoku kalendarza.
- W dodatkowych próbach zmiany trenera sprawdzono zgodność listy z pośrednikiem także po restarcie. Liczba ostrzeżeń była zgodna z liczbą własnych wpisów w 50/50 porównań. Przy próbie wznowienia w trakcie alarmu 409. Po wyjaśnieniu bez decyzji nadal zero wysyłek. Błędny odcisk planu dał 409, poprawny po przeglądzie 200 i jeden wpis w 10/10 prób. Niezależnie potwierdzono zasadę opisaną przez Wicedyrektora. Brak potwierdzenia producenta i zegarka.

## Synchronizacja

- [S01–24](logs/db578595-sync.log) 23/24. **P2 S14 / INT-03**. Zleć 5 km z godzina=06:15. HTTP 400, nic u pośrednika. Po uzgodnieniu treści zgody oczekiwane 06:15, do tego czasu bez rozszerzania ujawnienia. S13 odróżnia dwa plany numerami, godzina obu 00:00. Kadencja 174 w opisie S15, brak dowodu natywnego celu.
- [INT-08](logs/db578595-legacy.log) 6/6. Przy starych ID i niepewnym właścicielu nie usunięto obcego wpisu. W pięciu przypadkach po restarcie licznik tymczasowo wyniósł zero, sprawdzamy=true. Liczba ostrzeżeń wraca po synchronizacji.
- [Pobieranie](logs/inbound.log) 19/19. Korekty do 7411 m zachowane po edycji zdalnej i ponowieniach. Zmiana startu i strefy powoduje ostrzeżenie „inny start”. [N1–7 i 42 dni](logs/db578595-life.log) 8/8. N2 i N7 bez fałszywego sukcesu przy pustym HTTP 200, po restarcie 2/2 wpisów. Na końcu 38/38 zgodnych zleceń.
- [Porównania kalendarzy i wysyłka](logs/qa-sync.jsonl), [zdalne usunięcie](logs/qa-stale.jsonl). Ręcznie ustaw 19 km zamiast 5 u pośrednika, równolegle 6 w One. Wymagane zachowanie obu liczb i konfliktu. [Wyniki porównań](logs/check.txt) obejmują też godzinę, strefę, przeniesienie dnia i wyścig edycji z usunięciem.

INT-09 zachował różnice 6 i 19 km oraz zgłosił konflikt. Po zdalnym usunięciu pierwszy pusty odczyt wyzerował potwierdzenie, także po restarcie. Bez restartu pierwszy odczyt w tej próbie nastąpił po 732 minutach symulacji.
## FIT

[15 zamrożonych](logs/db578595-fit.log) i [8 rozszerzeń](logs/db578595-extra.log) przeszło. F07 cofa licznik z 1660 do 10 m, F12 ma lukę od 360 do 660 s. Obydwa ostrzeżenia zgodne z [próbkami](logs/db578595-records.log). Jesienne 02:30 dało dwa odrębne starty UTC po czterech zapisach.

[Oryginalny tester F15–20](logs/extended.log) **4/6**, F16 i F20 FAIL. Wczytaj plik ze stałą pozycją GPS albo podwojonym śladem i licznikiem 3 km. Stara asercja wymaga pustego dziennika. Podgląd wyraźnie wskazuje odpowiednio 0 lub 6 km GPS i 3 km licznika. Po potwierdzeniu zapisuje 3 km. To rozbieżność z dawnym warunkiem testu, brak dowodu cichego zapisu. Nie zmieniano asercji. F15 ostrzega o 496 krokach/min i odrzuca tę kadencję. F17 zachowuje 1020/900 s. F19 nie dał wpisu.

[Próby graniczne](logs/bounds.log) używają własnej numeracji, czytać label. We wszystkich 20 wariantach licznik 5 km trafił do tygodnia, miesiąca i listy wyników 5 km także przy GPS 0 lub 10 km. Ostrzeżenie nie wyklucza wyniku. Nie oznacza to oficjalnego rekordu zawodów. Brak rodzaju pozostawił obciążenie bez punktów. Przekazać właścicielowi reguł sportowych do decyzji, czy oznaczenie rozbieżności powinno towarzyszyć wynikowi w analizie. [Korekta F07, F12, F15, F16, F20](logs/correct.log) 5/5. Po zmianie 3000 na 3041 m, dwóch restartach i ponowieniu tego samego importu pozostał jeden skorygowany wpis, 3041 m w tygodniu i miesiącu.

## PWA i odtworzenie

[PASS na dwóch profilach Chromium](logs/pwa.log). 1.4.5 (9ed3b0cbcf952614b4c6026b0c611b89d56666ab) → 1.4.6 → 1.4.5, sekwencje 22 → 23 → 24. Dawne i nowe wpisy zgodne po ponownym otwarciu, aktualny worker po pierwszym otwarciu offline w obu profilach. To osobna próba od wcześniejszego cyklu 76 dystansów.

Pierwsza instalacja w niepełnej kopii nie znalazła CSS [INCOMPLETE](logs/install.log). Dodano katalog css z tego samego SHA, dokończono przygotowanie [42 składniki, 0 błędów](logs/prep.log). Brak roboczego katalogu dla trzech uruchomień [INCOMPLETE](logs/first) naprawiono przed startem ich przypadków. [Kody](logs/exit.txt) zachowują kolejność. Zestaw sport.py zwrócił 1 z powodu S14. Dwa niezaliczone warunki pierwotnego testera FIT pozostają w wynikach.

Odtwarzanie w osobnej kopii katalogu viii z pustym logs. Ustawić zmienne sha na pełną nominację, d na nowy bezwzględny katalog tymczasowy, Node 24.12.0 w PATH, BM_CHROMIUM=/usr/bin/chromium, npm_config_offline=true oraz npm_config_cache na przygotowany cache. Potrzebne Git z pełną historią, Playwright Python i Node, Bash i port 8191.

```bash
bash start.sh
bash suite.sh
python3 extend.py
node --test --test-reporter=spec "$d/qa/laboratorium/mobile-reliability/vii/review.mjs" >logs/review.log 2>&1
python3 correct.py
dest=$PWD/logs
(cd "$d/qa" && node --test --test-reporter=spec --test-name-pattern='^F(07|12|15|16|20)' laboratorium/mobile-reliability/v/correction.mjs) >"$dest/correct.log" 2>&1
python3 ../check145/pwa.py 9ed3b0cbcf952614b4c6026b0c611b89d56666ab "$sha" >logs/pwa.log 2>&1
python3 verify.py
```

ASTRA CLOUD III
