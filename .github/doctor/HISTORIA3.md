# Reality Check III • raport przejścia dla Klaudiusza I

**BLOCK dla bezstratnego przejścia.** Dotyczy sumy przed odpowiedzią oraz niezamkniętego rozliczenia akcji. Rekomendacja własna, oddzielna od decyzji Janusza. Bez zmian mechanizmu migracji.

- Produkt 1.3.3 `50cdf1ccb0f2f9414a4f47531252896050dcc9ca`, rejestr `c26bd6a19c52c076313f540836af1a1dce5f6a26`.
- Narzędzia `5bc562ea4eee6ca7664936eede6087677a60f9f2`. [Obserwacje](DOWODY3.txt) · [Macierz](MACIERZ133.md) · [Wcześniejszy stan](ODBIOR133.md).
- [Raport Janusza V](https://github.com/filipjanczak1989-png/biegamy/blob/4f9ee11fe47d7f5e9c1bd36d2159068da08dca7a/janusz/odbior-1.3.3/USTALENIA.md). Odczytałam scenariusz i pola próby. Własne skrypty korzystają z bibliotek One i niezależnej kontroli sum. Bez uruchamiania bramki Janusza.

## Dwa rozliczenia dla tej samej historii

| Próba | Kontrola jednego biegu | Po dodaniu kopii | Różnica |
|---|---:|---:|---:|
| Ala, od 14.12.2026 | 45 164 m | 49 421 m | +4257 m |
| Bartek, po odmowie udostępnienia trenerowi | 36 684 m | 40 941 m | +4257 m |
| Henryk, tylko badana para | 4257 m | 8514 m | +4257 m |
| Henryk, odwrócona kolejność wstawienia | 4257 m | 8514 m | +4257 m |
| Trzy zapisy, Strava tylko w historii | 4257 m | 8514 m | +4257 m |
| Trzy zapisy, Strava prywatna | 4257 m | 12 771 m | +8514 m |

Pary mają datę 18.12.2026 08:00 UTC, 4257 m, 1337 s, Tempo. Ręczny i Intervals mają różne klucze, reprezentują ten sam wysiłek. Kontrola tygodnia zawiera również inne treningi z bazy próbnej. W logach raw oznacza sumę dodanych rekordów ze wszystkich dni przed kwalifikacją. target pochodzi z oczekiwanej historii sportowej, sprawdzonej także pojedynczym źródłem. m pokazuje importowane odległości. q liczy pytania zawierające 4257 m. Podwójne przetworzenie paczki po zamknięciu baz dało identyczne odczyty. We wszystkich 21 obserwacjach formalne rozliczenie zwróciło zgodność, a 11 nie spełniło kryterium sportowego. Wiersze scenariuszy nie są niezależnymi usterkami.

**RC1-DUP • K1 • P1, blokada przełączenia.** przeklad.mjs 202–232 scala pewny identyfikator zegarka. Różne źródła mogą wejść do dziennika przed rozstrzygnięciem. wczytaj.mjs 209–220 tworzy pytania także o pary już widoczne. Ostrzeżenie istnieje. Przyczyną rozbieżności jest zaliczanie obu przed odpowiedzią. Zbieżność parametrów sama nie przesądza o tożsamości. Kryterium odbioru to zachowanie dowodów obu źródeł, bez podwójnego wkładu do potwierdzonego wyniku. Stan nierozstrzygnięty należy oznaczyć osobno, bez arbitralnego usunięcia jednego biegu.

**Decyzja i cofnięcie.** W decision3 przed odpowiedzią jedno pytanie i 8514 m. Wybór jednego zapisu daje 4257 m, zmiana na dwa przywraca 8514 m, ponowny wybór jednego daje 4257 m. Każdy wybór przetrwał restart i ponowne wczytanie. Końcowa czerwona asercja dotyczy pierwotnego salda. Jeśli kolejna wersja zmieni kontrakt pytań, zweryfikować przyczynę przerwania zamiast uznawać ją za wynik produktu.

**RC3-AKCJA • K1 i właściciel licznika • P0 przed przełączeniem.** Osobna próba city3, tylko Ala i próbna akcja Dla Fabianka. Początkowo tydzień 13 480 m i akcja 1186,850 km. Ręczny bieg daje 17 737 m i 1191,107 km. Kopia zegarka daje 21 994 m i 1195,364 km. Po wyborze zegarka dziennik wraca do 17 737 m. Źródłowy licznik po dwukrotnym wykonaniu pliku wyrównawczego w jednorazowym PostgreSQL nadal pokazuje 1195,364 km. Oczekiwane po zamknięciu sprawy 1191,107 km.

Nadwyżka jest już w paczce. Funkcja supabase/schema/funkcje/akcja_km_okna.sql sumuje oba kwalifikowane wiersze. One raportuje dopisaneKm=0. Ukryty ręczny zapis trafił do doDecyzji.ukryteWOne, a nie do automatycznych wyłączeń. To realna różnica między systemami wymagająca uzgodnienia z właścicielem licznika. Nie ma podstaw do tezy, że One stworzyło dodatkowy wiersz w źródle albo doszło do podwójnej wpłaty. Nie zmieniać zamkniętych akcji. Test wstawia syntetyczne rekordy wprost, nie sprawdza czy bieżący formularz pozwala je wytworzyć.

## Odwrotny błąd i zakres źródeł

- Dwa ręczne lub ręczny i zegarek oddalone o 12 h zachowały 8514 m, choć system pyta. Dwa zegarki oddalone o 12 h także 8514 m. Rozgrzewka 2 km i zawody 10 km zachowały 12 km. Nie wykazałam nieodwracalnego sklejenia w tych próbach.
- Start 23:52, wpis 00:15 w Polsce daje +4257 m. W niedzielę 20.12 i poniedziałek 21.12 oba tygodnie otrzymały po 4257 m zamiast 4257 i 0. Dlatego sprawdzamy też next. Osobne biegi 22:30 i 00:15 pozostały dwa.
- To samo 03:00 −05:00 i 11:00 +03:00 daje ponowne naliczenie. Dwa starty o 08:00 w tych strefach pozostały dwa. Test normalizuje przesunięcie do UTC przed zapisem. Nie weryfikuje dekodowania zegara urządzenia.
- cross3 zestawia stare Intervals, zapis ręczny i prywatną Stravę z FIT, GPX, OCR i wpisem ręcznym istniejącym już w One. W tymczasowym SQLite wstawiamy zatwierdzony kształt rekordu, OCR jako reczny ze znacznikiem. Nie sprawdzamy tu aparatu, dekodera ani zgody urządzenia. Każda para występuje jako ten sam bieg oraz jako osobne starty 12 h od siebie. 6 zgodnych od razu, 18 po obsłudze pytania. Po decyzji i ponowieniu 24/24 salda zgodne. Dodatkowo 12 porównań sześciu par źródeł One w obu kierunkach przez ten-sam-bieg.mjs, bez pełnej migracji tych par. W pierwszej wersji pomiaru liczba pytań była globalna. Wyniki w dowodach pochodzą z odczytu konta i faktycznych decyzji.
- Kontrole produktu uruchomione oddzielnie, 144/144 bez pominięć w 191,692 s. Release Doctor 127/127 własnych prób. Nie sumować wyników. Początkowy wariant rozszerzenia city3 nie rozpoznał etykiety źródła. Powtórzenie używa trwałego klucza syntetycznego wiersza. Pierwszą nadwyżkę i końcowy stan odtworzono, błąd selektora nie jest błędem aplikacji.

## Macierz i decyzje

Po uzupełnieniu R15 zaktualizowano 16 ze 161 wierszy bez zmiany identyfikatorów. 103 częściowe, 22 braki, 27 niesprawdzonych porównań, 4 gorzej, 4 równoważne, 1 lepiej. D06 eskaluje **V-01 P0** do K1 i K2 z powodu priorytetu pilnej pomocy w rozmowie. Nie przeprowadzałam ponownie audytu medycznego. V-02 i V-03 dotyczą negacji oraz utraty kontekstu. A3 otrzymuje V-04, a A2 rozróżnienie między natychmiastowym F5 i ponownym otwarciem PWA oraz problem widoczności. RC2-08 do K3, ograniczenie skalowania interwałów wymaga jawnego opisu. Ustalenia Wicedyrektora uwzględniono z dotychczasowych przekazań, TASKS i omówienia Janusza. Nie miałam osobnego nowego dokumentu Reality Check III Wicedyrektora. Nie przypisuję mu własnych odkryć ani nie zamykam sporu o próg półmaratonu.

## Uruchomienie

Z czystego katalogu badanego One. D to absolutna ścieżka do .github/doctor z gałęzi astra-cloud-i/PA3-09-proby. Node 24.12.0, Git, lokalny PostgreSQL 17 bez połączenia do istniejącej bazy. Polecenia czerwone uruchamiać oddzielnie.

```bash
S=50cdf1ccb0f2f9414a4f47531252896050dcc9ca
export TZ=Europe/Warsaw BM_FILM=0
node "$D/decision3.mjs" "$S"
node "$D/history3.mjs" "$S" --minimal
node "$D/history3.mjs" "$S"
node "$D/city3.mjs" "$S"
node "$D/cross3.mjs" "$S"
node --test --test-concurrency=2 one/{rc3-kilometry,rc3-dziennik,rc3-wspolne,convergence-fit,convergence-intervals,ten-sam-bieg,migracja-licznik,migracja-porownanie,skan/zegarek,lapy}.test.mjs
```

**Release Doctor dla kolejnej nominacji.** W czystej kopii gałęzi narzędzia, środowisko DAILY według README, prywatny katalog raportów poza repozytorium.

```bash
node .github/doctor/next.mjs --check
node .github/doctor/next.mjs --wait /tmp/one-reality-next
```

--check odpytuje tylko Git i weryfikuje rejestr. --wait co pięć minut szuka nowego kandydata z sekwencją ponad 12. --once wykonuje pojedyncze sprawdzenie z uruchomieniem przy nowym SHA. Automat weryfikuje pochodzenie, sekwencję i manifest, zakłada osobną kopię detached, uruchamia instalację, DAILY, cztery dotychczasowe próby migracyjne i cztery warianty ledger3, zapisuje summary.json i logi według SHA. Nie nadpisuje wcześniejszego katalogu. Zatrzymanie procesu kończy obserwację. Brak harmonogramu w GitHub Actions. Nie pozostawiono działającego obserwatora. Test wykrywania bieżącego rejestru dał „Brak następnej nominacji”. Nie wykonano przebiegu na przyszłym SHA. Zmiany danych bazowych, nazw źródeł lub kontraktu mogą wymagać analizy testów. Automat ocenia tylko wybrany zakres, nie zastępuje Janusza ani decyzji integratora.

## R15 • P1 • K1 • zgodność czasu i tygodni

Rozszerzenie narzędzia `a4603228b10d3883c1d9b4e74e61fdd255e1226a`. [Wejścia i wyniki](CZAS3.txt) zawierają też ponowienie minimalnego history3, decyzji i akcji. Przed decyzją ponownie 8514 zamiast 4257 m. Na tym samym SHA produktu powtórzono poniższe warianty w osobnych bazach. Zmienne D i S jak wyżej.

```bash
node "$D/ledger3.mjs" "$S" late --no-copy
node "$D/ledger3.mjs" "$S" mixed --no-copy
node "$D/ledger3.mjs" "$S" legacy --no-copy
node "$D/ledger3.mjs" "$S" late
```

| Wariant | Oczekiwane tygodnie od 19 i 26 X w m | Analiza po ponownym imporcie | Wynik |
|---|---|---|---|
| late, opóźniona synchronizacja prawidłowych UTC | 6000 / 3200 | 6000 / 3200 | PASS |
| mixed, poprawne UTC wśród dawnych przesuniętych godzin | 6000 / 3200 | 9200 / 0 | FAIL |
| legacy, dwa lokalne 02:15 bez przesunięcia strefy | 6000 / 3200 | 6000 / 3200 | FAIL zgodności chwil, brak informacji w źródle |
| late z kopią ręczną w grudniu | 6000 / 3200 | 6000 / 3200 | FAIL przed decyzją, zgodność po wyborze zegarka |

Dziewięć wysiłków obejmuje dwie jesienne 02:15 w Warszawie, przekroczenie granicy tygodnia, rozgrzewkę i start oraz rano i wieczorem identyczne parametry. Wszystkie dziewięć identyfikatorów pozostało oddzielnych, łącznie 37 734 m. Wariant z kopią zachował dziesięć zapisów źródłowych. W dzienniku przed odpowiedzią 41 991 m, po niej 37 734 m. Kontrola porównuje również dzień, UTC, dystans i czas każdego wykonania. Pole weeks pochodzi z analizy One. Brak wiersza daje null. Restart obejmuje zamknięcie i otwarcie baz oraz ponowienie importu w tym samym procesie.

**Przyczyna i warunki naprawy.** one/migracja/przeklad.mjs 72–101 kwalifikuje próbkę i stosuje granicę według created_at. W mixed 232 z 236 dawnych wpisów wskazuje przesunięcie. Trzy poprawne wpisy testowe też podlegają korekcie bez pytania. Obie niedzielne godziny cofnięto o 120 min, poniedziałek 00:15 o 60 min do niedzieli 23:15. Zachować udokumentowane UTC, a przy braku pewności wymagać rozstrzygnięcia zamiast milczącej zmiany tygodnia. To ryzyko próbki mieszanej, bez oszacowania częstości w rzeczywistych danych.

W legacy obie 02:15 zapisano identycznie. Nawet wskazanie dwóch różnych treningów nie odtwarza przesunięcia drugiego o godzinę. Źródło zgubiło rozróżnienie jeszcze przed importem. Oznaczyć niepewność lub umożliwić wskazanie strefy. Czerwona asercja pokazuje utratę zgodności z wykonaniem, nie dowodzi scalenia dwóch rekordów.

127/127 testów narzędzia, bez pominięć. Sprawdzenie --once na rejestrze wskazanym wyżej nie znalazło nowej nominacji. Bez pełnego ponowienia bramek produktu.

🔵 ASTRA CLOUD I
