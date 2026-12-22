# BLACK BOX · niezależna kwalifikacja Bety

**BLOCK dla 49e5fcff864a40f5f4745a5d3f44ba10b9a6a832.** To raport FINAL TWELVE dla 76ff891a na codex/biegamy-convergence-lab. Brak nowej nominacji RC2. Po nominacji trzeba powtórzyć odbiór na czystym, potwierdzonym SHA. Nie przenosić wyniku na późniejsze wydanie.

Genesis 67c159acb65672be0cecb2bf6923610f675b8130, One 8e84fd28, Cloud Lab ec70b66c, Preview 1434f10e. Odczytano CONVERGENCE.md i KANDYDAT-BETA.md. Wszystkie próby na syntetycznych kontach w chmurze. Node 24.12.0, Europe/Warsaw, limit 4 CPU i 32 GiB. Bez połączenia z produkcją, płatności, zmian w bazach zewnętrznych i wdrożeń.

## Co blokuje wydanie

1. **B10/C13 · wysoki · usunięcie zatrzymuje się po naliczeniu odznak.** Na czystym SHA uruchomić usuwanie.mjs. Dwie osoby z importem, plan trenera, zgoda, rezerwacja, profile, wpisy, komentarze, zdjęcie po moderacji, skrzynka, medale i dwie sesje. Eksport daje 503, usunięcie HTTP 200 z gotowe=false, poprzednia sesja 401. Po restarcie w bazie nadal jest jedno zdjęcie z bajtami i cztery medale. Eksport drugiej osoby też odrzuca schemat. Dowód w log/usuwanie-final. Zwykła próba B10 bez inicjalizacji galerii przechodzi i nie wykrywa problemu.
   - Przyczyna to leniwe utworzenie heritage_decyzje, heritage_podstawy, heritage_oceny, heritage_medale. Pakiet dla Klaudiusza obejmuje zmiany Heritage z Preview a63a5f5f oraz mapa.patch. Uruchamiać razem. Wersja mapy 2 pozwala ponowić czyszczenie, usuwa podstawy przed decyzjami i dodaje eksport odznak, zdjęć oraz odwołań bez identyfikatorów moderatorów. Rozszerzenie danych testowych sprawdza każdą regułę, również wiersze bez numeru osoby. Pierwsza próba samej mapy miała 6 błędów na 100 testów, bo schematu brakowało przed pierwszym odczytem i brakowało danych w próbkach. Po inicjalizacji schematu na starcie i uzupełnieniu próbek testy przeszły.
   - Po zmianach eksport, usunięcie, odmowa powtórzenia i logowania, obie sesje, restart, brak treści i dostępu do pliku, integralność wpisu i odznak drugiej osoby oraz odtworzenie z aktualnym rejestrem działają. Nadal obowiązuje poniższa blokada.
2. **B10 · krytyczny · odtworzenie wskrzesza konto.** W kopii z poprawką C13 uruchomić usuwanie.mjs. Skopiować stan sprzed usunięcia poza zasięg rotacji i odtworzyć do pustych katalogów. Aktualny rejestr daje jedno ponowione usunięcie i zero śladów. Pominięty rejestr oraz stary pusty rejestr dają aktywne konto i 16 śladów w każdym wariancie. Dwa czerwone podtesty w log/restore-final. To status konta Genesis w odtworzonej bazie. Nie wykonywano logowania do zewnętrznego dostawcy. W hosting/kopie.mjs czytajRejestr dla brakującego pliku zwraca pustą listę, a odtworz domyślnie przyjmuje pustą listę. Sam obowiązkowy argument CLI tego nie rozwiązuje.
   - Przed otwarciem usługi wymagać niezależnego, aktualnego i uwierzytelnionego rejestru z numerem ostatniej decyzji sprawdzanym względem niezależnie przechowanego stanu. Przy braku dowodu świeżości zatrzymać odtworzenie w kwarantannie. Zastosować usunięcia, sprawdzić zaległości i dane, dopiero potem udostępnić bazy. Przetestować utratę obu lokalizacji i przerwanie synchronizacji. Nie poświadcza się prawnej zgodności retencji, usuwania konta u wydawcy ani kompletności wszystkich możliwych dróg odzyskania. Potrzebna decyzja o retencji kopii, wpisów w rejestrze, identyfikatorów autora decyzji i archiwów odłączonych.
3. **B6 · wysoki · QA03.** Po jawnym dopuszczeniu polnoc zatwierdzenie FIT zwraca 403 zamiast 200. Organizacja bm działa, odmowa bez dopuszczenia pozostaje obowiązkowa. Użytkownik nowej organizacji nie kończy przepływu. W uruchomionej osobno próbie proba-kontraktu-fit.mjs z proponowaną łatą One przeszły testy bramki 45/45 oraz kontrakty 7/7. Właściciel One musi przyjąć decyzję operatora zamiast stałej listy. Nie wliczać próby łatanej do odbioru.
4. **B13 · wysoki · pojemność.** Przy 100 osobach 5 importów zwróciło 400. Powtórzenie z odczytem przydziałów potwierdziło numery 100–104, przy czterech numerach stałych w convergence/profile.mjs. Dodatkowe logowanie 200, otwarcie 101. sesji One 429. Zmienić walidację i format kluczy profili w całym przepływie z migracją historii, przetestować granice 99/100 i zapewnić jawny limit przyjęć i sesji. Sam limit uczestników nie ogranicza liczby sesji ani numerów nadanych wcześniej.
5. **B11 · niezaliczone próby przeglądarkowe.** W log/chrom przebieg domyślny dochodzi do 27 m i 10 punktów, po wznowieniu nie zwiększa dystansu. Oddzielny --world zatrzymuje się przy 4 m z maksymalną przerwą RAF 516,7 ms i komunikatem o spowolnieniu, bez utraty GPU. Powtórka diagnostyczna 783,2 ms przy 1 m. W Xvfb z menedżerem okien osiągnięto 27 m, potem brak odczytu FPS. To problemy wydajności i pomiaru na programowym rendererze, przyczyna zatrzymania po wznowieniu pozostaje nierozstrzygnięta. Ograniczyć koszt rysowania w module World, zmierzyć klatki na sprzęcie docelowym, zachować pauzę przy 500 ms. Nie stosowano atrapy.
   - --pokaz nie uzyskuje pokazStudia. Ślad kliknięcia i wywołania requestFullscreen jest w log/fs3, brak rozwiązania obietnicy w oknie próby. Dokument widoczny, aktywny, fullscreenEnabled=true, bez fullscreenchange i fullscreenerror. Prawdziwe kliknięcie CDP, wyłączenie emulacji wymiarów, dłuższe oczekiwanie, inna kolejność i Xvfb nie rozwiązały problemu. Pierwsza próba wyboru istniejącej karty wyprzedziła jej utworzenie, po oczekiwaniu nadal brak pełnego ekranu. Nie ustalono jednoznacznie winy automatyzacji lub aplikacji. Właścicielowi One przekazano w repo chromium.patch do obserwacji zdarzeń i przyczyny pauzy bez zmian asercji. Obsłużyć brak odpowiedzi interfejsu przeglądarki komunikatem i bezpiecznym powrotem do okna, sprawdzić spóźnione zdarzenie oraz wyjście na fizycznym urządzeniu.

## Próby niezależne i granice odbioru

| Przebieg | Wynik |
|---|---|
| Czysty SHA, testy repozytorium Convergence, Genesis, hosting | 161/161, zero pominięć, 28,35 s |
| Czysty SHA, niezależne kontrakty Node po C14/C15 | 22/23, zero pominięć, 8,22 s. Błąd polnoc |
| Weryfikacja refu bez kalibracji, odbior.py | BLOCK, drzewo czyste. Błąd w kontraktach, 41 obrazów Chromium w 32,01 s |
| Czysty SHA, login.mjs | 3/3 |
| Czysty SHA, hosting.mjs | 1/1 |
| Lokalny Caddy z loopback.patch | 9/9 kroków |
| Czysty SHA, proby.mjs | 11/14, trzy błędy wymienione powyżej |
| Złożenie w kopii z C13 i Heritage | 256/256, zero pominięć, 44,97 s. Osobny negatywny test odtwarzania pozostaje czerwony |
| Heritage na Cloud Lab i na Preview | osobno 90/90 i 90/90 |
| Rozszerzone ekrany po zmianach | 41 PNG, bez zgłoszonych błędów |

Nie sumować przebiegów. Nie wykonano pełnej wielotysięcznej regresji całego One ani pełnej kampanii mutacji. Weryfikacja konkretnego refu nie zastępuje nominacji.

**Logowanie i uprawnienia.** Lokalny wydawca ES256, obcy podpis, wygaśnięcie, zły odbiorca i wydawca, rotacja A → A+B → B, brak dostawcy w okresie ważności kluczy i po nim, powtórzenie dowodu, wylogowanie i drugi składnik. Przy 14 logowaniach pozostało 10 sesji, cztery starsze odrzucono, inne konto nadal weszło. Genesis G1–G6, dwie organizacje, role, cofnięcie zgody w dwóch kartach, historia migracji oraz test z rzeczywistą wartością tętna przeszły. C14 przyjęto po porównaniu. Numer nadaje serwer. 400 sprawdzamy tylko przy wadliwym kontrakcie, cudze konto przy prawidłowym żądaniu wymaga 403, nieważny dowód 401. Eksport dotyczy całego konta. C15 używa przydziału Genesis. Początkowa asercja 403 na starej sesji dała 401, więc teraz sprawdzamy unieważnienie obu sesji i osobno odmowę po nowym wejściu.

**Hosting.** Oba gniazda w /proc/net/tcp tylko na 127.0.0.1. Sprawdzone tryby baz i kopii pod maską 0077 oraz deklaracje jednostki dotyczące użytkownika, braku dodatkowych uprawnień i ochrony systemu. Prawdziwy Caddy z lokalnym CA i jawnym powiązaniem obu portów z pętlą lokalną. Przekierowanie HTTP, weryfikacja certyfikatu, odrzucenie starego TLS, nagłówki, obcy Origin, rozmiar żądania, ukrycie szczegółów zdrowia, logi pośrednika, szyfrowane lustro age, odtworzenie, usunięcie z lustra i zatrzymanie usługi przeszły. Test repozytorium obejmuje nieudaną aktualizację i cofnięcie kodu. Nie potwierdzono limitowania częstości na publicznym brzegu, usługi uruchomionej przez systemd, zewnętrznego DNS, zapory, publicznego TLS ani fizycznej drugiej lokalizacji. Przestrzeń sieciowa unshare była niedostępna, ponowienie przekroczyło czas zatwierdzenia. Użyto lokalnych adresów i blokady ruchu przeglądarki. Próby połączeń tła Chromium przechwycono. Brak nieoczekiwanych hostów w proby.mjs.

## Obciążenie

Równoległe żądania HTTP po przygotowaniu kont, jedna organizacja. Logowanie, wejście, kontekst, skrzynka, import, decyzja, sport, powiadomienia i stan społeczności. RSS próbkowany dla wspólnego procesu klienta oraz serwera. Opóźnienia w ms. Jeden przebieg na wiersz.

| Osoby | Całość | RSS MiB | Skrzynka p50 / p95 | Import p95 | Maks. opóźnienie pętli | Błędy |
|---:|---:|---:|---:|---:|---:|---|
| 20 | 1374 | 138 | 409 / 892 | 139 | 83 | 0 |
| 50 | 3963 | 164 | 1557 / 3151 | 245 | 207 | 0 |
| 100 | 7562 | 213 | 3769 / 6334 | 182 | 141 | 5 × HTTP 400 |

Po odmowie pominięto cztery zależne kroki u każdej z pięciu osób. Brak jawnych SQLITE_BUSY i SQLITE_LOCKED w odpowiedziach. Wewnętrznego oczekiwania na blokady nie mierzono. P95 skrzynki już przy 50 osobach przekracza 3 s. Profilować odczyty Genesis i Heritage, liczbę zapytań na sesję oraz kolejkę operacji bez utrwalania widoku po cofnięciu uprawnienia. Powtórzyć na docelowym sprzęcie.

## Pozostałe warunki Bety

| Blokada | Stan i następny krok |
|---|---|
| B1 | Niezależny audyt odniesienia wykonany. Powtórzyć na nominacji |
| B2 | Pulpit i tętno przechodzą. Cały zestaw czerwony przez B6 |
| B3 | Kontrakt lokalny przeszedł. Brak odbioru zewnętrznego dostawcy |
| B4 | Lokalny hosting działa z opisanymi ograniczeniami. Blokada przywracania |
| B5 | Restart po odejściu z rezerwacją przeszedł tutaj. Potwierdzić przyjęcie zmian przez One |
| B6 | Odmowa FIT dla dopuszczonej nowej organizacji |
| B7 | Test znanego ograniczenia potwierdza brak wycofania po utracie zgody. Zapewnić zawodnikowi samodzielne wycofanie i ponowne przeliczenie bez otwierania dostępu trenerowi |
| B8 | Pięć kolejnych korekt FIT ze spokojnego biegu na interwały zmienia spełnienie reguł przy piątej, historyczny easy_rider zostaje jednokrotnie. Zweryfikować zapis typu w docelowym One |
| B9 | W Preview autor widzi uzasadnienie i historię wpisu, komentarza oraz zdjęcia. Inny moderator rozstrzyga odwołanie. Odrzucony plik znika, uznanie odwołania nie odtwarza bajtów. Wymagany ponowny upload i ocena. Stare wywołania zdjęć mogą nie zawierać powodu. Zatwierdzić regulamin, terminy i obsadę drugiej osoby. Brak automatycznej roli Filipa |
| B10 | Dwa problemy techniczne i brak zatwierdzonej polityki retencji |
| B11 | Brak odbioru Androida, Windows, OBS i zegarka. Chromium nie zastępuje urządzeń |
| B12 | Według KANDYDAT-BETA.md osobna decyzja o PR 10. Nie uruchamiano publikacji ani ponownego odbioru PR |
| B13 | Potwierdzone ograniczenie profili i sesji |
| B14 | Według kandydata brakuje obsługi celu tygodnia, własnych zajęć i wejść. Nie potwierdzono naprawy. Nie udostępniać próbnej oferty studia |
| B15 | Według kandydata dawne plany nie są widoczne po zmianie trenera. Zachowanie danych w bazie nie potwierdza ich widoczności. Wymagany test kalendarza z dawnym i nowym trenerem |

## UX i odtworzenie

W Chromium sprawdzono tydzień, profil, społeczność, cele, odznaki, wyzwania, Miasto Dobra, pojedynki, starty i wiadomości przy 320, 390, 768 i 1280 px oraz pulpit trenera przy 390 px. Zachowano oryginalną paletę, grafiki i identyfikatory. Galeria początkowo tworzyła bardzo długą stronę. Po zmianie ma po 12 kart, licznik zakresu, przyciski co najmniej 44 px, przeniesienie fokusu i reset po filtrowaniu. Próba Enter, powrotu, pustego wyniku i pustej historii decyzji przeszła przy każdej szerokości. Zalecenie dla One to wspólne widoczne stany oczekiwania, odmowy i braku danych, krótsze sekcje tygodnia, czytelne etykiety, fokus po odświeżeniu i spójne odstępy. Brak certyfikacji WCAG i ręcznej próby czytnikiem.

Uruchamiać z katalogu czystej kopii kandydata. D wskazuje bezwzględną ścieżkę do tego katalogu black-box poza kandydatem, A wskazuje sąsiedni qa-rc2. Każda próba z łatą wymaga osobnej kopii. W próbach Chromium ustawić BM_CHROMIUM na lokalny Chromium i zachować izolację sieci. Nie stosować testowej konfiguracji Caddy na serwerze.

```bash
node --test one/convergence-*.test.mjs one/genesis*.test.mjs one/hosting*.test.mjs
node --test "$D"/{login,hosting,korekta}.mjs
node --test "$A"/{genesis,tetno,kontrakty,migracja,kopia,odznaki,b10}.mjs
node --test "$D/usuwanie.mjs"
node one/convergence/proba-kontraktu-fit.mjs --zestaw "$A"
node one/convergence/proby.mjs
for n in 20 50 100; do node "$D/obciazenie.mjs" "$n"; done
python3 "$A/odbior.py" "$SHA" "$NOWY_KATALOG" --rc2 "$PELNY_REF"
```

W kopii zgodności zastosować różnicę Preview a63a5f5f względem rodzica w one/heritage oraz git apply "$D/mapa.patch". Uruchomić node --test one/heritage*.test.mjs one/convergence-*.test.mjs one/genesis*.test.mjs one/hosting*.test.mjs "$D"/{login,moderacja,korekta,hosting}.mjs, osobno usuwanie.mjs oraz python3 "$D/ekrany.py" "$NOWA_GALERIA". W kopii hostingu na dokładnym SHA wykonać git apply --unidiff-zero "$D/loopback.patch", sprawdzić oba bind 127.0.0.1 i wykonać NODE_OPTIONS=--dns-result-order=ipv4first node one/hosting/proba.mjs. W kopii diagnostycznej zastosować chromium.patch i uruchomić node one/convergence/proby.mjs --pokaz --world.
