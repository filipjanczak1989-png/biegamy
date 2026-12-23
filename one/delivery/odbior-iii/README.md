# Real Athlete III • odbiór laboratoryjny na Windows

Kod [f93149603160838ddf00e5c086bc0d44db98e6d4](https://github.com/filipjanczak1989-png/biegamy/commit/f93149603160838ddf00e5c086bc0d44db98e6d4) pochodzi z f25ef11e8588801380e1c3efa0e6d0565962db58. [Różnica](https://github.com/filipjanczak1989-png/biegamy/compare/f25ef11e8588801380e1c3efa0e6d0565962db58...f93149603160838ddf00e5c086bc0d44db98e6d4). Centrum II bazuje na 489ff1d4552ae8979f2eb7d9faaf2a2e0cf6d746. SHA dostawy odczytasz przez git rev-parse HEAD w centrum-ii. Bez zmian zamrożonego RC2, bez rzeczywistych danych i wdrożeń.

## Odbiór właściciela

Otwórz **BiegaMy Centrum.vbs** w katalogu centrum-ii/one/delivery i wybierz **Uruchom Real Athlete III**. Jeśli panel był otwarty przed aktualizacją, zamknij jego okno i uruchom go ponownie. Dawny skrót pulpitu prowadzi do innego wydania. Nie zmieniano tego skrótu. Po starcie wybierz rolę zawodnika w polu Kontekst. Pracuj wyłącznie na danych próbnych.

1. W Historii wybierz **Dodaj bieg GPX bez planu**. Użyj [syntetycznego śladu](proba.gpx). Sprawdź [podgląd](gpx-bez-planu.png), anuluj i wybierz plik ponownie. Zatwierdź i powtórz. Oczekuj jednego wpisu, ok. 1001 m w 210 s. Czas ruchu nieznany. GPX 1.1 do 4 MiB, wymaga czasu punktów. Przeglądarka przetwarza współrzędne, serwer otrzymuje podsumowania segmentów. Identyczność wyznacza skrót znormalizowanych segmentów w obrębie konta i organizacji. Zmieniony ślad w nakładającym się czasie wymaga wyjaśnienia. Brak automatycznej korekty po podobnym dystansie.
2. W Wiadomościach wpisz własny tekst do 1000 znaków i wybierz **Wyślij tekst**. Przełącz się na trenera i wybierz właściwego podopiecznego. Odpowiedz. Wróć do zawodnika i otwórz skrzynkę. [Odpowiedź po restarcie](tekst.png). Dla nowego tekstu serwer sprawdza rozmówcę i okres zgody. Zachowano dawny mechanizm gotowych odpowiedzi. Odczyt po odświeżeniu, bez push i poczty.
3. [Kalendarz](kalendarz.png) pokazuje zatwierdzone jednostki datowane przez trenera. Test używa 23 grudnia 2026, 3 km + 6 × 1 km po 3:25–3:30, pięciu przerw po 200 m i 2 km na koniec. Widoczny dystans 12 km. Dla przerw czasowych prezentowana jest suma zadanego czasu bez wymyślania dystansu. Bez prywatnych notatek. Nie każdy tydzień danych próbnych zawiera taką jednostkę.
4. [Generator planu](generator.png) używa oryginalnego js/generator-planu.js. Wybierz 10 km, 4 treningi, zawody za 12 tygodni, tempo 5:00, 30 km tygodniowo i określ ból. Sprawdź założenia, ostrzeżenia i eksport JSON. To propozycja do konsultacji. Nie zapisuje cyklu do konta ani nie zastępuje planu trenera. W teście sprawdzono zawartość linku JSON, bez potwierdzenia zapisu przez systemowe okno pobierania.
5. [Jedzenie](ponowienie.png) → Produkty, przepisy i cel. Zapisz produkt i przepis. Dodaj do ulubionych, włącz filtr, sprawdź po restarcie i usuń z ulubionych. W archiwum wybierz datę i **Pokaż posiłki**. **Wstaw na dziś** uzupełnia formularz historyczną etykietą albo energią. Zapis jest oddzielną decyzją. Stary wpis pozostaje niezmieniony.
6. [Wizyta](studio.png) w próbie Chrome obejmuje wybór terminów cyklu, rezerwację, potwierdzenie obecności, rozpoczęcie i zakończenie sesji. Saldo 4 → 3 utrzymało się po ponownym uruchomieniu.

## Zgodność i ograniczenia

Przeniesiono wybrane kontrakty z 10d65d1dc6519211ec317af05275019fc91229f9, w tym bramkę FIT, klub, serwer, uprawnienia, mapę danych i obsługę dawnej historii. Nie wykonano migracji kont. Nowa kopia ma własną bazę i profil, bez zegarka. Nie kopiować baz poprzednich wydań. Mapa danych 5 wymaga osobnego sprawdzenia odtwarzania kopii starszych wersji.

Porównanie z nutrition.html i js/generator-planu.js wykazało pozostałe różnice. Ulubione dotyczą własnych przepisów. Brak pełnego podłączenia biblioteki, zdjęć z magazynu i synchronizacji żywienia BiegaMy.run. Brak zapisu wygenerowanego cyklu w kalendarzu i automatycznej adaptacji na podstawie historii konta. Nie potwierdzono pełnej zgodności całej starszej aplikacji. Bez kwalifikacji Androida, urządzeń, głosu i usług zewnętrznych. Bez podnoszenia statusów 179 wymagań i 15 innowacji.

## Odtworzenie

Windows, Node 24.12.0, Chrome headless. W katalogu czystego kodu Real Athlete III z przypiętymi zasobami Next i Three.js wykonuj kolejno poniższe polecenia. Do nowej kopii testowej przenieś tylko pliki z listy one/kopiuj-zaleznosci.mjs przez funkcję kopiujZaleznosci ze sprawdzonej instalacji. Nie przenoś profili ani baz.

    git rev-parse HEAD
    git status --porcelain
    node one/przygotuj.mjs
    node one/odbior-restart.mjs
    node --test --test-concurrency=1 one/real-iii.test.mjs one/klub.test.mjs one/tydzien.test.mjs one/convergence-fit-kontrakt.test.mjs one/zywienie.test.mjs
    node one/mutacje.mjs
    node one/mutacje-ix.mjs
    node one/mutacje-akcji.mjs
    node one/convergence/real-athlete.mjs --pliki --kalendarz
    node one/convergence/real-athlete.mjs --pliki --gpx
    node one/convergence/real-athlete.mjs --zapis --tekst
    node one/convergence/real-athlete.mjs --zapis --generator
    node one/convergence/real-athlete.mjs --zapis
    node --test --test-reporter=tap --test-timeout=180000 --test-concurrency=2 'tests/*.test.js' 'one/*.test.mjs' one/world/test.mjs one/next/test.mjs

W centrum-ii, z sąsiednim czystym real-athlete-iii, wykonaj node --test --test-name-pattern=atleta3 one/delivery/rc2.test.mjs. Sprawdza przycisk w HTML, wywołanie HTTP, Origin, token, rewizję, aktywne okno, brak uruchomienia pozostałych wydań i trzy role w Chrome. Nie jest to fizyczne kliknięcie skrótu pulpitu.

## Wyniki

- Bazowe 44/44 na f25ef11e. Po przeniesieniu kontraktów 99/99 w drzewie zmian. W próbie 37/38 błędnie oczekiwano odmowy przy silnym bólu. Silnik wyznacza zerową objętość pierwszego tygodnia i ostrzeżenie. Zmieniono asercje zgodnie z kontraktem oraz dodano próbę odmowy dla zbyt bliskich zawodów. Próby Chrome wymagały poprawienia kolejności inicjalizacji sprawdzenia tekstu, odczytu izolowanej ramki i wyboru daty archiwum.
- Pierwsza pełna próba 75b09464 zatrzymała się po 165 wynikach. Po błędzie fsync pozostawał otwarty wydawca próbny. Diagnostyczne wymuszenie wyjścia testu sesji dało cztery błędy i asercję libuv. Poprawiono zamykanie wydawcy oraz kolejność zamykania SQLite po restarcie w teście FIT. Po poprawce testy sesji kończą się samodzielnie, dalej wskazując błędy fsync. Celowane FIT, żywienie i nowe kontrakty 16/16 w drzewie zmian.
- f9314960 • 27 składników zgodnych. Mutacje One 32/32, 140/140 i 10/10. Chrome 5/5 według powyższych pięciu wywołań. Osobna próba Centrum II 1/1 w drzewie zmian. Bez twierdzenia o wykonaniu wszystkich mutacji pozostałych projektów.
- Restart środowiska przerwał przebieg na f9314960 po 184 wynikach. Wznowienie w tym samym klonie od początku pliku convergence-usuwanie.test.mjs. Zestaw tests/*.test.js uruchamiany osobno.

### Wynik po wznowieniu • 23 grudnia 2026

Pełny zakres plików uruchomiono w częściach na f93149603160838ddf00e5c086bc0d44db98e6d4 w izolowanym klonie. Obie części dotyczą tego samego kodu. Nie było jednego nieprzerwanego zielonego przebiegu.

| Zakres | Zaliczone | Błędy | Pominięte |
|---|---:|---:|---:|
| One przed plikiem convergence-usuwanie, TAP 1–182 i cztery podtesty | 164 | 22 | 0 |
| Od convergence-usuwanie do końca One oraz World i Next | 437 | 25 | 3 |
| Oryginalny tests/*.test.js | 4921 | 0 | 2 |
| Łącznie | 5522 | 47 | 5 |

[Wszystkie niezaliczone próby](BLEDY.md). W pierwszym logu pominięto wyniki 183–184, bo te testy ponowiono w drugiej części. Pominięcia środowiskowe obejmują trzy próby PostgreSQL, migrację gry poza commitem i linuksowy rsync. Weryfikacja Centrum II ba1cd6a46eafe5b40c0d9ee624d35571ed9bb9f8 z aplikacją f9314960 przeszła 1/1 także po publikacji gałęzi.

- 31 błędów fsync. Oddzielny pomiar na Windows powtórzył EPERM dla uchwytu pliku otwartego w trybie r oraz dla katalogu. Dla pliku r+ udało się wymusić zapis. Sama zmiana trybu nie rozwiązuje trwałości zmian katalogu. Nie wyłączono zabezpieczenia.
- 12 błędów zamykania baz w sprzątaniu prób. Oddzielna poprawka [234374c34a2b0702e268b54719da7bd76dc205a2](https://github.com/filipjanczak1989-png/biegamy/commit/234374c34a2b0702e268b54719da7bd76dc205a2) zmienia wyłącznie testy. Na tym SHA node --test --test-concurrency=1 one/convergence-migracja.test.mjs one/genesis-usuwanie.test.mjs przeszło 14/14. Nie doliczono ponowień do pierwotnego wyniku.
- Dwie próby nie odnalazły sh w PATH. Testy izolacji procesów korzystają też z semantyki linuksowego /proc. Jedna próba wymaga boot_id z /proc, a jedna zakończyła się odmową symlink. Do ponownego odbioru na docelowym środowisku hostingu.
- Lokalne logi w TEMP mają nazwy ra3-final.tap, ra3-restart-one.tap, ra3-restart-run.tap i ra3-234374c3.tap. Przed przekazaniem logów poza komputer należy usunąć ścieżki lokalne. Stan do odbioru funkcjonalnego na syntetycznych danych. Brak kwalifikacji wdrożeniowej.
