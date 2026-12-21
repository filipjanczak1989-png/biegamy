# Odbiór zamkniętej bety

Node 24.12.0, TZ=Europe/Warsaw. Pracować na wydzielonych kopiach z syntetycznymi kontami. Bez Supabase. Nie zmieniać ustawień wygaszania. Cloud Lab zawiera moduły i testy. Preview łączy je z One. Pełny odbiór wymaga dodatkowo izolowanego złożenia z Convergence III.

## Odtwarzanie

1. Z katalogu głównego uruchomić `node --test one/heritage*.test.mjs`, następnie `node one/heritage/przyklad-archiwum.mjs`. Powstaje wyłącznie tymczasowa baza. Oczekiwane zbiory brak, inne i nadmiar są puste przed wycofaniem. Odtworzenie odbywa się do osobnego pliku.
2. Z katalogu Convergence III wykonać `node --test /ścieżka/Preview/one/heritage/odbior-convergence-iii.mjs`. Po cofnięciu planu dopuszczony jest tylko przycięty profil z zachowaniem dozwolonych treningów. Stary audyt wymagał 403 dla całego profilu. Zachowano tę próbę do porównań historycznych.
3. Na osobnej kopii połączonych modułów uruchomić `node one/heritage/beta.mjs`. Potrzebne Chromium, Python i Playwright. Sprawdzić katalog wypisany przez program, w tym wyniki.json, każdy log i obrazy. Kod 2 blokuje odbiór nawet wtedy, gdy test kontraktu prawidłowo rozpozna brak portu FIT. Scenariusz 20 kroków sprawdza realne moduły One, Genesis i Heritage. Oddzielne próby interfejsu używają nowych baz, sesji zawodników i roli właściciela z syntetycznym przydziałem moderatora. Nie traktować ich jako jednej sesji z próbą HTTP.

## Bezpieczeństwo danych

przeniesienie.mjs służy wyłącznie do uzgodnienia syntetycznych zdarzeń czterech mechanizmów. Nie odtwarza żadnych publikacji, operacji finansowych ani decyzji w aktywnych tabelach. Użyć nowej lokalizacji. Pełne zdarzenie obejmuje autora, zakres, organizację, powiązanie konta z zawodnikiem, datę, klucz i numer zdarzenia. Niezmienna partia obejmuje całe strumienie. Powtórzenie z inną zawartością lub przeniesienie tego samego klucza inną partią jest błędem. Zachować identyczną serializację rekordów.

Przed aktualizacją zatrzymać zapisy, wykonać kopia do nowego pliku i porownaj z pełnym źródłem. Następnie schemat(2), ponowne porównanie i próbne odtworzenie do osobnego pliku. Kontrola obejmuje integralność SQLite, skróty partii oraz skróty rekordów od wersji 2. Skróty nie zastępują zaufanej kopii źródłowej. Po przerwaniu otworzyć plik ponownie i sprawdzić porownaj przed ponowieniem. schemat(1) wycofuje zmianę schematu. cofnij usuwa wyłącznie wskazaną partię z kopii. Przy uszkodzeniu odizolować plik i odtworzyć sprawdzoną kopię. Nie nadpisywać późniejszych zmian.

Odznaki widoczne na publicznym profilu wymagają odrębnego wyboru przy zapisie profilu. Wyłącznie ostatnie trzy jawne nazwy według ostatniej oceny, bez dat, podstaw i wyników, w obrębie organizacji po kontroli blokad. Zmiana widoczności na węższą usuwa wybór. Wymaga ponownego włączenia. Bez pełnego odczytu organizatora Miasto pozostaje podglądem. Race Center wymaga zatwierdzonej migawki zgodnej ze starty.mjs.
