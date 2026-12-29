# Release Doctor • RC VI • kontrola historycznych akcji

Oddzielna dostawa dla Klaudiusza i Janusza. Wyłącznie narzędzia kontrolne. Kod bazowy Doctor 9d0e9a386317c3d594f40c6c29995c28f1da1c65. Dane syntetyczne. Stara akcja Dla Fabianka rozlicza dystans w metrach. Nie badamy wpłat ani Ulicy Fabianka.

## Odtworzenie

Potrzebne są Node 24.12.0, PostgreSQL 15–17 z psql, initdb i pg_ctl oraz czysty osobny katalog badanego wydania. BM_PG_BIN może wskazywać katalog bin. W katalogu głównym badanego wydania uruchom poniższe polecenie z bezwzględną ścieżką do narzędzi.

    node /sciezka/rc6/seria.mjs "$(git rev-parse HEAD)" > /tmp/wyniki-rc6.jsonl

Plik przekierowania umieść poza badanym repozytorium, np. w /tmp. Poszczególne próby uruchamia akcje.mjs z tym samym SHA i drugim argumentem trzy, decyzje, zmiana, usunięcie lub zamknięta. Wyjście 1 oznacza wykrytą niezgodność, 2 brak kompletnej serii. Każda próba buduje odrębne lokalne bazy, porównuje przed i po, otwiera ponownie One, powtarza SQL i sprawdza ponowny import. Nie przyjmuje adresu bazy z zewnątrz. To regresja na syntetycznej migracji, nie polecenie wykonania SQL na danych członków.

## Wynik • wymaga decyzji integratora

Dowody t dotyczą 0b7b19c182ebc90972280793eb5a30a73c1f9093, u dotyczą e46f13ae0e5ebf5f99c7102df5c9304a5df502f3. Obie próby dały te same wartości. Sprawdzana jest rzeczywista funkcja PostgreSQL akcja_km_okna, indywidualny wkład, przyrost ogólny, inne akcje i oddzielnie dziennik One. Cel jest z góry znany dla każdej sekwencji. Pole blad obejmuje również rozjazdy przejściowe, w tym świadome oczekiwanie na decyzję. Liczba zdarzeń nie jest liczbą niezależnych usterek.

| Stan | Cel w m | One w m | Stara akcja w m |
|---|---:|---:|---:|
| Trzy źródła, decyzja i domyślne wyrównanie | 4257 | 4257 | 12771 |
| Jawne wyłączenie kopii i ponowne otwarcie | 4257 | 4257 | 4257 |
| Cofnięcie przez przywrócenie wszystkich trzech po wyłączeniu | 12771 | 12771 | 4257 |
| Ponownie dwa wpisy | 8514 | 8514 | 4257 |
| Następnie ręczny, wyrównanie i import | 4257 | 4257 | 0 |
| Powrót do zegarka i powtórzenie | 4257 | 4257 | 0 |
| Korekta jednego źródła | 5021 | 5021 | 5020 |
| Wycofanie w One po korekcie | 0 | 0 | 5020 |
| Przywrócenie w One | 5021 | 5021 | 5020 |
| Usunięcie w starym systemie i dwa importy | 0 | 4257 | 0 |

Domyślny tryb zostaw celowo nie usuwa potwierdzonych kopii. Raport podaje 8,52 km, bo zaokrągla składniki osobno. Nadwyżka całkowita wynosi 8514 m. W zamkniętej akcji odmowa obu trybów jest prawidłowa, historyczne 12771 m pozostaje zamrożone mimo rozbieżności. Usunięcie u źródła i wycofanie w One wymagają ustalenia polityki, nie wolno wnioskować zgody na kasowanie. Dla aktywnej akcji zalecam sprawdzenie odwracalności znaczników po każdej zmianie wyboru, dokładności do metra oraz jawnej kolejki rozbieżności. Próba odtwarza ponowne otwarcie baz One, nie restart systemu operacyjnego.

## Wzorzec sportowy

W katalogu rc6 uruchom node --test kalkulator.test.mjs oraz node kalkulator.mjs przyklad.json. Wzorcowy wynik znajduje się w dowody/wzorzec.json. Wejście ma obejmować jedną osobę, jawnie rozstrzygnięte aktywności, unikalne ID i źródła. Nie podawaj surowych duplikatów pod różnymi ID. Przy braku dystansu nie wpisuj zera jako pomiaru. Przykład spaceru pokazuje wysiłek bez doliczenia metrów. Początek wymaga offsetu lub Z. Strefa domyślna Europe/Warsaw, tydzień od poniedziałku, okna z dzisiejszym dniem, zakresy domknięte. Bieżące okresy do chwili odniesienia. Metry i czas w sekundach, osobno ruch i biegi. Automatycznie miesiące i lata obecne w danych, dowolne inne okresy przez zakresy.

Wyniki są osobnym zbiorem kwalifikowanych rezultatów. Nie zwiększają dystansu. Czas w setnych sekundy, klasy zawodów, treningu, bieżni i World. Zachowane źródła, daty i remisy. Akceptacja od pełnych metrów nominalnego dystansu do +2%, półmaraton od 21097 m. Bez interpolacji z GPS, szacowania braków lub prognoz. Wzorzec ma sprawdzać odpowiedzi na zdefiniowanych danych. Nie jest podłączony do produktu.

🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE
