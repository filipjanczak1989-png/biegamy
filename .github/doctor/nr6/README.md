# Never Regress VI · decyzja dla Klaudiusza I

**BLOCK na przejście. Oficjalny AFTER 1.4.6 — NOT TESTED.** [Rejestr](evidence/registry.log) na 422f8df87290f3bdb258cf93d67a8966fa6dc8e3 wskazuje kandydata 1.4.5 `9ed3b0cbcf952614b4c6026b0c611b89d56666ab`. Robocze 1.4.6 `6a4315e289ae2a9e2dde44dfd549f31049bbfd1f` nie ma nominacji. [Odmowa AFTER](evidence/refused.log). Narzędzia i dowody `65b14a2d2c68b200b2e6d9c765ce98f433ab73f7`. Wcześniejszy stan `91231fcc79e9ec7fce7fff330966a343e17e0256`.

[Panel lokalny](index.html) · [Macierz CSV](evidence/matrix.csv) · [Historia V](../nr5/README.md) · [Źródła i drzewa Git](evidence/sources.json) · [Gałęzie](evidence/final-refs.log)

596 wierszy, w tym 493 zachowane z V. Kolumny VI dotyczą tylko nowych wykonań. 108 PASS, 14 BLOCK, 2 INCOMPLETE, 472 NOT TESTED. To liczba kontroli, które miejscami badają tę samą przyczynę. Wśród PASS jest 70 prób samej nawigacji. Dowody obce, archiwalne oraz demonstratory nie zwiększają liczby PASS. Odpowiedzialni są proponowani, decyzje należą do integratora. Zakres w macierzy rozróżnia kontrole produktu i odniesienia. Dla archiwum zachowano oryginalne ścieżki z [macierzy V](../nr5/evidence/matrix.csv). Dla źródeł zewnętrznych użyć SHA i folderu z sources.json oraz nazwy pliku z kolumny reprodukcji.

|Bramka|PASS|BLOCK|INCOMPLETE|Dowód i granice|
|---|---:|---:|---:|---|
|RC XXVII, XXVIII i synchronizacja|12|4|1|[Robocze](evidence/replay6/decision.json), [osobny BEFORE](evidence/before6/decision.json) miał 10/6/1|
|Daty, zapis i dostęp|3|0|0|[Rok, offset, DST, 200/409 i 4258 m, stare sesje 401, następca bez dawnego bólu, właściciel widzi wpis, po restarcie 403](evidence/edges6.log)|
|RC XXIX|2|0|0|[Dwa urządzenia, utrata odpowiedzi](evidence/devices.log)|
|Praca trenera i odbiorca|1|1|1|[Chromium](evidence/active6b.log)|
|Szkice i komunikaty|9|9|0|[16 scenariuszy](evidence/readyUI6) plus 2 oceny komunikatu|
|Aktualizacja i powrót z kopii|11|0|0|[Rozszerzone](evidence/migrationPlus.log), [pierwszy przebieg](evidence/migration.log) bez sumowania|
|Wejścia UI|70|0|0|[Lista](paths.json), [kontrole uzupełniające](evidence/back146.log)|

## Blokady i decyzje

* **P0 przed migracją historii, K1 i Dyrektor**. Odziedziczone [METRY](../nr5/evidence/vtrust/undo.log) na tym samym SHA. Dla Fabianka 12 771 zamiast 4257 m, różnica 8514 m. Po zmianie decyzji możliwy niedobór. [Korekta](../nr5/evidence/vtrust/edit.log), [data](../nr5/evidence/vtrust/date.log), [usunięcie](../nr5/evidence/vtrust/remove.log), [kolejność](../nr5/evidence/orderv.log). Wymagane uzgodnienie każdego źródła, okresu i decyzji. [Nowa Ulica](../nr5/evidence/vtrust/deletion4.log) ma oddzielny dowód. Bez korekt liczników i bez wniosków o wpłatach.
* **P1 K1**, VI-M09 i VI-M10. [Eksport](evidence/replay6/outbound.log). Po zmianie opisu 5 na 19 km między POST i GET One zgłasza dwa potwierdzenia. W osobnej próbie edycja 6 km nadpisuje zdalne 19 km. Sprawdzić treść i wersję przed zapisem oraz po nim. one/convergence/plan-zegarka.mjs 189–191 porównuje ID, external_id i dzień. Poprawa względem 145 dla phantom i partial. Utrata odpowiedzi i ponowienie pozostawiają dwa wpisy.
* **P1 K1**, VI-M11 i VI-M12. [Import](evidence/replay6/inbound.log). Zmiana ruchu 2580 → 2530 s zapisana, UTC pozostaje 1767351600000 zamiast +120000 ms. Osobno pozostaje Europe/Warsaw mimo America/New_York. Obie próby źródłowe zielone. Doctor ujawnia brak aktualizacji lub ostrzeżenia. Decyzja potrzebna w razie lokalnej korekty.
* **P1 Astra II i K1**, XXV-01 / XXVI-01 / XXVIII-02. Po cofnięciu lub wygaśnięciu ginie treść wiadomości, bólu i planu. Także dwie karty wiadomości. W biegu wraca 5427 m, ale odmowa porównania przed wysłaniem sugeruje sprawdzenie zapisu. Cztery utraty odpowiedzi po zapisie bez kopii po powtórzeniu. [Próba trenera](evidence/active6b.log) zatrzymuje żądanie planu Eli, cofa zgodę Ani, wznawia i otrzymuje 401. Po zalogowaniu Ania nie widzi danych, Ela nie odzyskuje tekstu. Zachować unieważnienie sesji. Tylko właściciel i właściwy odbiorca, odzyskanie na żądanie, bez samoczynnego zapisu. [Kontrpróba lokalna](evidence/overlay6b.log) z [diff V](../nr5/XXV-01.patch) odzyskuje tekst Eli. To nakładka na odpowiedzi w laboratorium, bez poprawki produktu. Obowiązują zastrzeżenia V dotyczące zmiany relacji, TTL i tożsamości.
* **Do decyzji**. XXIV-01 / XXVIII-01 przy wpisie sprzed obecnej zgody informacja o widoczności u trenera pojawia się po zapisie. Ustalić zakres wsteczny i pokazać odbiorcę przed zapisem. XXVII-01 [kolejność źródeł](evidence/replay6/marathon.json) 42 195 m z zegarka daje rekord w analizie, 42 192 m z telefonu nie. Zawodnik i trener widzą spójne metry. Potrzeba świadomego wyboru przy progu, bez automatycznego wydłużenia biegu. Nie jest to weryfikacja oficjalnego wyniku zawodów.
* **Zewnętrzne, bez własnego PASS**. RC XXIX na podstawie requests.csv p95 w ms 65 bez raportów, 1571 przy równoległych, 80 przy kolejnych. Po 30 próbek, 29. obserwacja po sortowaniu, stała kolejność, bez ustalonego SLA. Po 20 odmów przed i po restarcie. Zimna kopia poprzedza cofnięcia. Wymaga ręcznego uzgodnienia przed otwarciem, to ryzyko P0 odtwarzania. Astra III 72b24873f2f7586197be94e9df54e886839aca4e wskazuje F15/16/20 oraz odrębne P0 W4-02 w demonstratorze Alive 1106241dba1abaae9c9e369143dc29b7fe3f0d0b. Druga karta umożliwia wywołanie atrapy po STOP. Bez egzaminów głosu, Janusza i bez pełnych obciążeń. Pobrano RC XVIII, XIX, XXI–XXIX. RC XX nie występuje w gałęziach wicedyrektor/rc*.

## Czy każda funkcja pozostała dostępna?

**INCOMPLETE.** [Pliki](evidence/files.csv), [pary](evidence/interfaces.csv), [liczby](evidence/static.log). Wszystkie śledzone JS/MJS/CJS pod one, 935 → 945 plików, także testy. Brak osieroconych par w wybranych konstrukcjach. 11 877 nazwanych funkcji, 160 zmian lub przesunięć. 18 504 anonimowe, 35 zmian lub przesunięć. 689 literałów API, 561 przycisków, jedna zmiana „Połącz”. Dopasowanie po pliku, zakresie, nazwie, skrócie i dopiero potem kolejności. Nie dowodzi równoważności logiki ani dostępności dynamicznych akcji.

[Goła kopia](evidence/rawmodules) blokuje World, Wiesława Next i prowadzenie ćwiczeń. [Przygotowanie](evidence/prepare6) przywraca [listę](evidence/readymodules) zgodną z [145](evidence/oldmodules). To zależność instalacyjna. Publiczne wydarzenia Miasta Dobra nadal poza zwykłym uruchomieniem w obu wersjach. Nie udało się potwierdzić nowego zniknięcia funkcji. Chromium, cztery role syntetyczne, 63 wejścia ze zmianą treści, zgodnym pierwszym nagłówkiem i do 20 widocznych akcji, siedem osobnych obserwacji. [Pierwsza próba trenera](evidence/nav146/piotr.json) zapamiętywała poprzedni ekran. Porównano świeże karty w [145](evidence/new145/piotr.json) i [146](evidence/new146/piotr.json). Bez urządzeń, realnych kont, pełnego logowania Genesis i testu każdego zapisu.

## Powtarzanie

Linux, Node 24.12.0, Git, Python 3.12 z Playwright, /usr/bin/chromium, age, PostgreSQL 17 z [konfiguracją IV](../nr4/README.md). Czyste oddzielne worktree w jednym repo z obiektami źródeł z sources.json i V. Przygotować przypięte zależności World i obiekt Next 1b1c0a4079d4b92b1abc78d9d117b0dd17b3a47c. W laboratorium użyto kopii zależności World z 145 i node one/przygotuj.mjs. D wskazuje bezwzględną ścieżkę .github/doctor w kopii narzędzi. Polecenia z katalogu produktu. Wyniki poza repo, nowy katalog dla każdej próby. Bez -O i NR5_OVERLAY.

```bash
export BM_FILM=0 PYTHONDONTWRITEBYTECODE=1 TZ=Europe/Warsaw
V="$D/nr6"
S=$(git rev-parse HEAD)
R=$(mktemp -d)
node one/moduly.mjs
python3 "$V/micro.py" "$S" "$R/rc"  # kod 1 oznacza BLOCK, zachowaj decision.json
python3 "$V/validate.py" "$R/rc" "$S"
python3 "$V/references.py" "$S" "$R"
node --no-warnings "$V/edges.mjs" "$S"
python3 "$V/active.py" "$S"
python3 "$D/nr5/ui.py" "$S" "$R/ui"
python3 "$V/tamper.py"
python3 "$V/check_panel.py"
```

[Kontrola kopii](evidence/self2.log) wykrywa 19/19 celowych błędów, fałszywe alarmy 0/16 poprawnych permutacji. Osobno [pliki](evidence/tamper.log) 9/9 i 0/2. To małe zdefiniowane zbiory kontrolne, bez ekstrapolacji. Zachowano [pierwszy parser](evidence/micro6/decision.json) z pięcioma INCOMPLETE przez powtórzone nazwy porażek w podsumowaniu Node, pierwszą [próbę UI](evidence/active6.log), [nakładkę](evidence/overlay6.log) i [ograniczenie otwierania plików](evidence/panel-first.log). [Filtry](evidence/panel.log) sprawdzono w Chromium offline przez set_content. Panel otworzyć lokalnie lub uruchomić python3 -m http.server 8146 --bind 127.0.0.1 --directory "$D" i wejść na /nr6/. Nie udostępniać serwera na zewnątrz.

### Oficjalny AFTER

Po pobraniu aktualnego codex/claudius-master-integration odczytać kandydat z one/koordynacja/REJESTR-WYDAN.json. W czystej kopii dokładnego SHA przygotować zależności. Przygotować 11 czystych ścieżek do baz z [versions.csv](../nr5/evidence/versions.csv) w podanej kolejności.

```bash
python3 -B "$V/after6.py" "$(git rev-parse HEAD)" "$R/after" \
 "$B134" "$B135" "$B136" "$B137" "$B140" "$B130" "$B124" "$B102" "$B123" "$B133" "$B145"
```

Jednorazowe sprawdzenie rejestru na początku i końcu. Bez nominacji następuje odmowa. Na nominacji sprawdzić after/decision.json oraz każdy log. Kod 1 oznacza BLOCK, 2 przy zapisanej decyzji oznacza INCOMPLETE. Wyjątek lub brak końcowej decyzji nie jest wynikiem produktu. Brak ręcznego przeglądu zmian, polityki zgód lub rozstrzygnięcia maratonu wyklucza automatyczną zgodę. Nie uruchomiono całej ścieżki oficjalnego AFTER. Panel.py odbudowuje tylko zamrożony raport roboczy. Nowy wynik archiwizować osobno.

🔵 ASTRA CLOUD I — PRODUCT PARITY & RELEASE DOCTOR
