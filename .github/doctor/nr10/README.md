# Never Regress X · Czy można przełączyć cały produkt?

**BLOCK · zachować dostęp do dotychczasowej aplikacji i historii.** Priorytetem są alarmy, cofnięte uprawnienia po powrocie do kopii oraz rozliczenie starej akcji. Zamrozić przejście do czasu niezależnego potwierdzenia tych napraw i zapewnienia dostępu do danych wyłączonych z migracji.

[Pobierz panel](evidence/index.html) i otwórz lokalnie. Dane tabel są w HTML. Do otwierania dowodów i pobierania CSV zachowaj obok cały katalog evidence. W zakładce Kontrole użyj filtra „633” i szukaj po ID, właścicielu lub kwalifikacji. [Pełna macierz](evidence/matrix.csv) · [51 obszarów](evidence/modules.csv) · [206 pozycji specyfikacji](evidence/spec.csv) · [decyzja](evidence/decision.json).

## Co zostało sprawdzone

Produkt 1.4.6 db5785954e252a2d7feb81374f271eba37c54613 w czystej oddzielnej kopii. Rejestr Klaudiusza I 0e238c274fb0aeb5de69ba3fc8b09de04668524f, sekwencja 23. Narzędzia analizy 0ab24fb982a70be7685821dddd7e6fca8d3c0be8. Istniejące kolektory i kody zakończenia w [run.json](evidence/run.json). Zestaw 1.4.6 uruchamiano partiami na tym samym SHA. Wyłącznie syntetyczne dane. Stan 1.4.7 **NOT TESTED**.

|Zakres|PASS|FAIL|BLOCK|INCOMPLETE|NOT TESTED|
|---|---:|---:|---:|---:|---:|
|675 kontroli|390|42|33|16|194|
|633 bez powtórki w IX|382|34|10|16|191|
|42 pozostałe|8|8|23|0|3|

Jednostką jest wiersz. Kilka wymagań może opierać się na jednym zdarzeniu. Liczba BLOCK nie jest liczbą niezależnych awarii. Z 390 PASS **50** obejmuje czynność laboratoryjną, **87** tylko wejście, **253** test techniczny bez odbioru użytkownika. Nie ma podstaw do oceny procentu gotowości. Brak przypisanego wykonania zostaje NOT TESTED. Zachowano pierwotne 43 kolumny. [Weryfikacja](evidence/verify.log) sprawdza poprzednie macierze, pliki dowodowe, sumy archiwów oraz panel w Chromium. Ujemna próba niejednoznacznych tytułów i urwanego logu w verify.py. [tests.csv](evidence/tests.csv) 1887 jednoznacznych powiązań z pozytywnym testem, 160 bez jednoznacznego powiązania. Indeks nazw nie mierzy pokrycia użytkowego.

### Co można wykonać

- [Kalendarz i zespół](evidence/calendar133.log) · zapis półmaratonu 21 097 m w 7199 s, prezentacja w widokach. Przy 38 967 m odróżniać zaokrąglenie tygodnia do 38,97 km i 39 km od zmiany salda.
- [OCR i import](evidence/extra/scan6.log) · anulowanie, pojedynczy zapis 7315 m i lokalny TCX. [Kalkulator](evidence/extra/calc133.log) · stary przypadek 4:60 poprawnie normalizowany do 5:00.
- [Sesja i plan](evidence/session.log) · ochrona szkiców, ból przed zatwierdzeniem bez prywatnego opisu. [Dodatkowe moduły](evidence/modules.log) · podcast, siłownia, lustro, zdjęcia wraz z moderacją. Bez oceny jakości rzeczywistego dźwięku i sensorów.
- [Historia](evidence/extra/years6.log) · 1800 pozycji, dwa przebiegi, każdorazowo 2 587 827 m i różnica 0 w badanej projekcji. [Przejście z 11 baz](evidence/transition.log), [most](evidence/bridge.log), [aktualizacja w miejscu](evidence/inplace.log) i [cele](evidence/goals.log) dotyczą różnych operacji. Pozytywny transfer nie rozstrzyga cofnięcia nowszych decyzji przy odtwarzaniu.

### Kolejność zamknięcia

|Pilność i opiekun|Dowód i wymagany rezultat|
|---|---|
|P0 · K1 i Cloud III|[J17-01](evidence/ix/first.log), [blokada zapisu](evidence/ix/alarms.log). Odpowiedź 200 z ostrzeżeniem lub 500, po restarcie brak trwałej ochrony. Nie dopuścić do zwykłego treningu po nierozwiązanym alarmie. Oba warianty błędu muszą zachować bezpieczny stan.|
|P0 · K1|IX-KOP-consent, relation, raise, clear w [macierzy IX z tego przebiegu](evidence/ix/matrix.csv). W próbie starego obrazu były trener odczytał 4257 m z HTTP 200. Przywrócenie potrafi usunąć nowy alarm lub wskrzesić zamknięty. Po odtworzeniu wymagać 403 i ostatniej ważnej decyzji. Zakres wniosku ograniczony do tej drogi odtworzenia.|
|P1 · Astra II|IX-112-zoom i confirm. Widok 360×800, tekst 32 px, link 112 na wysokości ok. 1377 px. Sprawdzić dostęp do wezwania i potwierdzania pomocy bez utraty treści.|
|P1 · K1 i opiekun migracji|[Cofanie](evidence/ix/trust/undo.log) · jeden bieg 4257 m, stara akcja 12 771 m, nadwyżka 8514 m. Po wyłączeniu kopii 4257 m, po cofnięciu do trzech źródeł nadal 4257 m mimo oczekiwanych 12 771 m w tym wariancie. Sprawdzić zgodność po zmianie decyzji, daty, dystansu, usunięciu i dwóch wyrównaniach. [Ulica](evidence/ix/trust/deletion4.log) ma oddzielną próbę. Kilometry nie oznaczają wpłat.|
|P1 · K1|[Kolejność](evidence/ix/order.log) · 6/6 wariantów zbiorczych, przy etapach 4/6 różnic źródła mimo 4257 m. Wymagać stabilnego ID, źródła oraz okresu. [Wersja 0](evidence/ix/zero.log) · po ponownym logowaniu stary formularz przyjął 12 km. Wymagany konflikt 409. Jest to próba API.|
|P1 · opiekun sprzętu|[Stadion i ulica](evidence/extra/equipment7.log) · 4257 m na bieżni i 40 km na trenażerze przy nieodpowiednim domyślnym powiązaniu. Jawny wybór stanowi kontrpróbę. Wymagać zerowego przyrostu niewłaściwego urządzenia.|
|P1 · K1 i Dyrektor|[Trzy zegarki](evidence/ix/watches.json) · decyzja „osobny” podnosi kredyt z 10 do 30 km, cofnięcie przywraca 10. Ustalić warunek dopuszczenia do nagród. Ustalić też granicę ochrony [po 30 dniach](evidence/rc/powrot.log), VI-M03 i politykę retrospektywną.|
|P1 · K1 i ochrona danych|[H01–30](evidence/extra/coverage6.log) to 30 wyłączeń w mapie migracji, w tym notatki, historia zmian, zdrowie, dieta i załączniki. FAIL dotyczy ciągłości. Wyłączenie może być celowe. Zapewnić dostęp do archiwum lub zatwierdzić zakres wyłączenia. XIV-10 nie może przejść na podstawie zachowania wyłącznie nowych notatek One.|

### Co zniknęło i co jest tylko w laboratorium

[Historia kodu](evidence/code.csv) obejmuje 994 ścieżki wybranych rozszerzeń w One 1.4.0, 1.4.2, 1.4.4, 1.4.5 i 1.4.6. Od 1.4.5 w tym zakresie 872 bez zmiany, 105 zmodyfikowanych, 17 nowych. Nie potwierdzono zniknięcia całego pliku z 1.4.0. Zmiana tekstu przycisku jest poszlaką. Oznaczenie przeczytania występuje kontekstowo w one/widok.mjs, ból w panel.mjs i widok-bol.mjs. Mapa podaje ostatni commit ścieżki referencyjnej i osobno dostawę manifestu. Opiekunowie rdzenia to propozycje przydziału. Cztery obszary bez powiązanej próby pozostają otwarte.

- [43 wejścia pierwszej aplikacji](evidence/routes.csv) z 51cdcf41e515ffefafd384bf5efecb4c2ace77b0 · 20 pozostaje, 23 kierują na start One. Przekierowanie nie zachowuje automatycznie czynności. [Kod kreskowy](evidence/food9.log) wyszukany w starym przepływie z kontrolowanym dostawcą, w One po nazwie tak, po EAN nie. S13 push wyłączony w Becie. D09 po F5 traci otwarty formularz, co samo nie dowodzi utraty wpisanej treści. Do decyzji pozostają także radio, gra Wyzwanie oraz raporty e-mail.
- W manifeście World, Next, rozmowa, siłownia, Arena i Ulica mają ograniczenia laboratoryjne. Wydarzenia publiczne, Live i Android pozostają niedopuszczone. Demonstrator Live poza wspólnym produktem oraz kontrolowane odpowiedzi zegarka i dostawcy żywności nie dowodzą rzeczywistego połączenia. Brak podstaw, by każdy niezweryfikowany moduł nazwać atrapą.
- Osobny odbiór fizyczny obejmuje Android/Samsung, GPS w tle, BLE, rzeczywisty zegarek, bieżnię, trenażer, kamerę, mikrofon, głośnik i Windows. Chromium 390 px nie potwierdza zainstalowanej PWA. Nie wykonano prawdziwego logowania do zewnętrznych usług ani płatnego AI.

### Granice prób i pierwsze niepowodzenia

[Node](evidence/node.log) 300 plików, 2066/2069, 0 błędów, 3 pominięcia, 17 min 52 s. Dwa pominięcia Caddy i jedno Windows. [Podkatalogi](evidence/sub.log) 47 plików, 166/166, 19,86 s. [Powtórka z Caddy](evidence/caddy-counter.log) błąd konfiguracji, [izolowane HOME i XDG](evidence/caddy-home.log) 9/9. Wynik pierwotny bez zmian.

[Chromium](evidence/chromium.log) pierwsza seria 7/9. Offline bez Caddy, potem [udana kontrpróba](evidence/offline-counter.log). Wiadomości ECONNRESET także przy [powtórzeniu](evidence/message-counter.log), [próba laboratoryjna](evidence/message-lab.log) przeszła przy zmienionym uruchomieniu Chromium z wyłączoną piaskownicą w odizolowanym środowisku. Przyczyna nierozstrzygnięta. Dwie kolejne próby sesji i cztery dodatkowych modułów przeszły osobno. Chromium 16/16 w zestawie UI, Chrome 15/16, ponowny timeout plan-revoke przy 3200 ms. [Menu](evidence/menu2.log) 59/70 w pierwszym pomiarze. [Natychmiast po zalogowaniu](evidence/settle.log) 7 z 11 problemów nadal widocznych. [Po gotowości](evidence/ready.log) 11/11 nagłówków. Zachowano INCOMPLETE. Awaria startu i zbyt wczesny pomiar pozostają możliwe.

[Próby budowy raportu](evidence/attempts) zachowują błędy narzędzi. Przerwano część targeted podczas poprawiania argumentów, zachowano faults.log bez pierwotnego kodu wyjścia. Starsze oczekiwania wobec wstrzymanego planu i komunikatów sprawdzać z instrument.log, session.log i three/. W publicznym zestawie pominięto zrzuty robocze i zamaskowano klucz syntetycznej kopii w transition.log.

## Procedura AFTER 1.4.7

Linux, Node 24.12.0, Python 3 z Playwright, Chromium pod /usr/bin/chromium, PostgreSQL 17 (BM_PG_BIN), Caddy, rsync i Tesseract. Pełna historia Git z gałęziami RC i wydaniami, oddzielny checkout narzędzi. Ustawić NR10_CHROME na lokalny plik Chrome dla dodatkowej serii. Bez niego Chrome pozostaje niezweryfikowany. Przygotować izolowane katalogi konfiguracji Caddy. Z kopii produktu po nominacji uruchomić poniższe polecenia z pełnym SHA i absolutną ścieżką QA do katalogu nr10.

```bash
git fetch origin
git worktree add --detach /tmp/one147 "$SHA"
cd /tmp/one147
node one/instaluj.mjs
export BM_CHROMIUM=/usr/bin/chromium BM_FILM=0
bash "$QA/after.sh" "$SHA" /tmp/odbior147
```

Wymagany nowy katalog wyników. Skrypt tworzy 11 roboczych kopii historycznych, wskazuje ich katalog, zachowuje logi i ponownie kontroluje nominację. [Próby metadanych](evidence/preflight.log) i [odmowa starszego SHA](evidence/attempts/refusal10). Brak decision.json oznacza brak pełnego wyniku. Kod raportu 1 oznacza BLOCK, 2 INCOMPLETE. Narzędzie celowo nie wydaje automatycznej zgody przy luce pokrycia. Pełny przebieg na przyszłym SHA pozostaje niewykonany. Bez monitorowania i publikowania produktu.

Sprawdzenie pakietu z nr10 poleceniem `sha256sum -c SHA256SUMS`. Do odtworzenia panelu z zapisanych danych z czystej kopii badanego produktu użyj `python3 -B "$QA/verify.py" "$QA/evidence"` do kontroli lub `report.py` na osobnej kopii dowodów do regeneracji.

🔵 ASTRA CLOUD I — PRODUCT PARITY & RELEASE DOCTOR
