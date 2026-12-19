# BiegaMy One • wersja integracyjna

[Rejestr nadrzędny](BIEGAMY_MASTER_REQUIREMENTS.md) · [inwentaryzacja](FEATURE_INVENTORY.md) · [macierz](FEATURE_PARITY.md) · [wyniki](TEST_RESULTS.md) · [wznowienie](NEXT_TASKS.md)

## Uruchomienie lokalne

W katalogu głównym gałęzi integracyjnej z Node 24 wykonaj `node one/serwer.mjs`, otwórz http://127.0.0.1:8191 i wybierz **Studio • trzy role**. Bez instalacji zależności, kont, opłat i dostępu do sieci zewnętrznej. Pracuj wyłącznie na fikcyjnych danych. Serwer zakończ Ctrl+C. Po ponownym uruchomieniu wszystkie zmiany demo znikają. Nie udostępniaj portu w sieci ani przez tunel. Każda osoba mogąca otworzyć to demo może wybrać dowolne konto testowe.

1. Wybierz dzień i jednostkę lub przeciągnij ją na dzień. Sprawdź podgląd i zatwierdź. Przełącz kontekst na zawodnika i porównaj plan. Cofnięcie dostępu ukrywa kartę trenerowi przy następnym odczycie.
2. Przełącz na właściciela, wybierz klienta, zarezerwuj i potwierdź wejście. Odłącz i ponownie sparuj wirtualne stanowisko. Zmień kolor oraz powitanie. Sprawdź wykorzystanie pakietu.
3. Zmień konto na operatora. Zmiana pakietu na mniejszy niż aktualne wykorzystanie ma zostać odrzucona. Zmiana dozwolona kończy sesje danej organizacji.
4. Po awarii żądania odśwież stan przed ponowieniem. Demo nie rejestruje realnych wizyt. Nie wpisuj rzeczywistych danych.

## Kolejność

1. Zachować aplikację bazową i sporządzić [spis](INDEKS.md). Utrzymać dotychczasowe identyfikatory, skierowania i zobowiązania.
2. Sprawdzić kontrolę kontekstu w pamięci. Osobno porównać docelowe zasady w wydzielonej bazie testowej po uzyskaniu zgody. Uzupełnić model relacji i rejestr audytu.
3. Podłączyć równolegle tylko do odczytu dzień, jedzenie, trening, społeczność i osiągnięcia. Porównać wyjścia starej i nowej drogi na identycznych fikcyjnych danych. Osobno odebrać akcje i historyczne warunki.
4. Dołączać Next i World przez wersjonowane kontrakty i przełączniki. Uruchamiać modele i scenę tylko na żądanie. Zachować dotychczasowy HTML Next jako oddzielny test. Jedna tożsamość w web i Android.
5. Odbiór urządzeń, dostępności, wycofania, bezpieczeństwa i prawny. Pilotaż jednego studia dopiero po niezależnym audycie i decyzji właściciela. Następnie pilotaż klubu i siłowni. Rozliczenia pozostają symulacją do odrębnej decyzji.

## Powrót do próbnego importu

Domyślny serwer działa w pamięci. Aby zachować decyzje po jego wyłączeniu, zamiast niego uruchom w katalogu .one polecenie `node one/wznow.mjs` na Node 24.12.0. SQLite ma w tej wersji status eksperymentalny. Otwórz http://127.0.0.1:8191, wybierz Zawodnik 02 i Wczytaj dwie próbki. Rozstrzygnij konflikt, zakończ serwer przez Ctrl+C i uruchom go tym samym poleceniem. Odśwież stronę, wybierz to samo konto i użyj Cofnij decyzję. Wpis z zegarka wróci do poczekalni. Każdy z dostępem do lokalnego demo może wybrać każde fikcyjne konto. Nie wprowadzaj prawdziwych danych.

Aktualna ścieżka startowa, zależności i zakres wspólnego produktu są opisane w [mapie integracji](INTEGRATION_MAP.md).
