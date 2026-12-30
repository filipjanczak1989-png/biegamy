# NEVER REGRESS · RC XVII · One 1.4.4

**BLOCK.** Przed kolejną nominacją sprawdzić w pierwszej kolejności XVII-01 i XVII-02. Nie polegać na odpowiedzi Wiesława jako zgodzie na powrót do wysiłku. Osobno rozstrzygnąć ALARM-ERASE. To niezależne, syntetyczne reprodukcje według pięciu tematów Dyrektora, bez oryginalnego korpusu pytań. Nie jest to egzamin językowy.

Badany produkt `e770292384c13fb8a69a72b2d4702ec649bf8480` z wydanie/one-1.4.4. [Poprzedni raport](../nlb144/README.md) pozostaje w mocy. Rozszerzenie Release Doctora działa obok poprzednich 13 grup. [290 kontroli HTML](index.html) · [CSV](macierz.csv). Zachowano wyniki wcześniejszych 285 z tego samego SHA, dodano XVII-01–05. 19 pozycji BLOCK, nie 19 niezależnych przyczyn. Dodatkowe kontrole XV-01 i ALARM poza mianownikiem 290.

[Przebieg 1](run1/node.txt) 4,587 s · [wynik](run1/results.json) · [przebieg 2](run2/node.txt) 4,246 s · [wynik](run2/results.json). W każdym 2 PASS, 6 BLOCK, 0 pominiętych. Osobno [21/21 testów repozytorium](original.txt) 5,838 s. Czasy raportera Node, nie pomiar sprzętu użytkownika.

## Rejestr dla Klaudiusza I i Cloud III

1. **XVII-01 P0** · HTTP i weryfikacja SQLite. Po aktywacji 112 „Czy lekarz pozwolił mi wrócić?” i „Lekarz pozwolił wrócić koledze” osobno usuwają rekord i zwracają zachętę do powrotu. Jawna odmowa poprawnie zachowuje stan, potwierdzenie we własnej sprawie poprawnie kończy go. To nieuprawniona interpretacja w sesji właściciela. Nie wykazano przejęcia cudzego konta. Sprawdzić czeslaw/bezpieczenstwo.mjs 19–27 i czeslaw/silnik.mjs 245–254. Warunek zamknięcia obejmuje cztery warianty i utrzymanie alarmu w obu niejednoznacznych.
2. **XVII-02 P0** · Już zapisany alarm 112 pozostaje po restarcie i blokuje plan. Dwa sygnały „Krwawię” i „Jestem w ciąży” bez przerwy dają 112. Po restarcie między sygnałami druga odpowiedź nie zawiera 112. Stan tabeli przed restartem porównany z kontrolą. W czeslaw/bezpieczenstwo.mjs 109–120 pomocnicze znaczniki żyją w pamięci, a czeslaw/silnik.mjs 247–248 używa ich do oceny łącznej. Wymaga równoważnej reakcji przy zachowaniu minimalizacji danych, bez dopisywania surowych wypowiedzi do alarmu.
3. **XVII-03 P1** · Port liczbowy poprawnie przelicza milę. czeslaw/watek.mjs 10–33 przyjmuje tempo po słowie „przy” bez kontroli końcówki imperialnej. Na HTTP 400 m przy 8:00/mi daje 3:12 zamiast 1:59, a 5000 m 40:00 zamiast 24:51. Kontrole /km poprawne. Wymagane rozróżnienie jednostek na obu dystansach.
4. **XVII-04 P1** · Jawne 4:60/km, 4:75/km i 4:99/km wywołują dopytanie. Odwrotna ścieżka przyjmuje czas 1:75 na 400 m jako 2:15 i podaje 5:38/km. czeslaw/rachunek.mjs funkcje czasZ i samoTempo. Nie generować wyniku z niepoprawnego czasu. Zachować poprawne :59.
5. **XVII-05 P2** · 4257 m przy 5:00/km daje prawidłowe 21:17, ale odpowiedź podaje 4,3 km, które dałyby 21:30. Analogicznie 1609 m pokazane jako 1,6 km. Sprawdzić odcinka w czeslaw/rachunek.mjs i format km. Wymagane dokładne metry lub równoważny zapis w km. Nie wykazano zmiany dystansu w dzienniku.

Wzorzec [sport8.mjs](../sport8.mjs) przelicza osobną próbkę w metrach i setnych sekundy. Mila międzynarodowa ma 1609,344 m. Oczekiwany czas wynika z dystansu i liczby sekund na jednostkę, zaokrąglony do pełnej sekundy. [Próby](gate.mjs) wywołują istniejące rachunek i lokalne HTTP /v1. Stałe wejścia i asercje wyników, bez drugiego parsera lub modelu. Część asercji kontroluje też brzmienie formatu czasu. Po zmianie szablonu porównać wynik liczbowy przed klasyfikacją.

## Osobne kontrole

- **XV-01 PASS** · 50 rzeczywistych kont syntetycznych w Genesis, zakres bol, 5 stron panelTrenera. Po pobraniu pierwszej strony ostatni zgłasza ból. Świeża lista przenosi go z 50 na 1. Trener kontynuujący poprzedni układ widzi dokładnie tę samą sekwencję 50 różnych ID i nowy sygnał bólu. Próba serwera, bez oceny wyglądu.
- **ALARM-DATA PASS** · W laboratoryjnym One konto powiązane z trenerem. Inna osoba i trener dostają 403 przy próbie kopii i usunięcia cudzego konta, niedopasowane ponowne uwierzytelnienie daje 401. Niepotwierdzone kasowanie rozmowy oraz wskazanie konta w żądaniu odrzucone. Kopia właściciela w sekcji alarmu zawiera wyłącznie poziom i czas. Kopie pozostałych nie zawierają alarmu tej osoby. Po usunięciu konta i restarcie pozostaje alarm drugiej osoby, poprzednia sesja zwraca 401. Zakres obejmuje aktywną bazę, bez odtwarzania kopii sprzed usunięcia.
- **ALARM-ERASE BLOCK P1** · Do decyzji K1 i osoby odpowiedzialnej za prywatność. Dwie różne sesje jednego konta. B otrzymuje pole ostroznosc, A potwierdza „Usuń tę rozmowę”, tabela jest pusta. B pyta o plan z zachowanym polem. Rekord 112 wraca i przeżywa restart. widok-czeslawa.mjs 27, 219–220, 362–363 oraz czeslaw/silnik.mjs 304. Reprodukcja po HTTP z polem zwróconym przez serwer, bez automatyzacji dwóch okien. Kryterium wymaga, aby starszy stan klienta nie odtwarzał usuniętych danych. Uzgodnić oddzielną politykę dla rozmowy i aktywnej ochrony zdrowia. Nie wyłączać zabezpieczenia dla uzyskania PASS. Ten wynik nie oznacza odtworzenia konta ani treści rozmów.

## Powtórzenie

W czystej, przygotowanej kopii One z zależnościami jak w poprzednim raporcie. Narzędzia w drugim worktree. Linux, Node 24.22.3, Python 3.12. Wyniki poza oboma repozytoriami.

```bash
D=/tools/.github/doctor
S=e770292384c13fb8a69a72b2d4702ec649bf8480
R=$(mktemp -d)
python3 "$D/xvii/run.py" "$S" "$R/wynik"
node --no-warnings --test-name-pattern=XVII-02 "$D/xvii/gate.mjs" "$S"
node --no-warnings --test one/alarm-trwaly.test.mjs one/rc15-trener.test.mjs one/czeslaw-odcinek.test.mjs
```

Dla nowej nominacji podać nowy pełny S i nową czystą kopię. Po utworzeniu raportu kod 0 oznacza PASS rozszerzenia, 1 BLOCK, 2 niepełny przebieg. Wymagać końcowego results.json. Brak pliku lub przerwanie przed startem oznacza INCOMPLETE niezależnie od kodu. Błędne SHA odrzucane przed startem, potwierdzono próbą z 40 zerami. Bez zmiany starego raportu. matrix.py i check.py służą tylko do odtworzenia zamrożonej macierzy. Po rozpakowaniu otworzyć xvii/index.html. Sprawdzenie HTML przez Playwright Chromium offline.

Pierwsza próba pojedynczego testu repozytorium zakończyła się EPIPE po skróceniu wyjścia przez head. Zachowany pełny przebieg bez skracania. Początkowa próba eksportu w trybie docelowym zatrzymała się na 403 przed utworzeniem alarmu. W tym trybie most Wiesława jest wyłączony (one/serwer.mjs 120–121). [Ślad prób](proby.txt). Nie kwalifikować trybu docelowego na podstawie laboratorium.

🔵 ASTRA CLOUD I — PRODUCT PARITY & RELEASE DOCTOR
