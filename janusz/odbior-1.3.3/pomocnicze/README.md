# Diagnostyka po zamrożeniu

Są to oddzielne procedury, wykonywane po zachowaniu niezmienionych prób. Nigdy nie sumuj powtórek z wynikami zamrożonego testera. Używaj środowiska opisanego w janusz/v/README.md. Po ustawieniu W, ONE, OUT i J użyj bezwzględnych ścieżek, świeżego katalogu wyników i jednorazowych profili. Ustaw PYTHONPATH z katalogiem janusz/pa3 na początku dla continue-draft.py. Dla pozostałych skryptów obowiązuje zwykła kolejność katalogów Janusza V.

- Uruchom provision.py z katalogu janusz/v. Tworzy kopie one i udostępnia pozostałe niezmienione zależności z tego samego checkoutu. Ładuje oryginalną tabelę zamian z controls.py.
- Uruchom confirm.py po zapisaniu wyniku bank.py jako bank.json w katalogu V. Dialogi użytkownika Kasia współdzielą studio. Niezależność poszczególnych dialogów weryfikuje adapter rozmowy.mjs.
- hold.py T133 V/hold wymaga wyłącznie odizolowanego Xvfb. Po zakończeniu użyj recovery.py dla wynikowego katalogu. Zmienione są długości pauz i czas obserwacji.
- continue-draft.py przyjmuje ONE i nowy katalog wyjściowy. Zachowuje różnicę w polach jako BLOCK, ale kontynuuje próbę zapisu.
- activity.py T133 V/walk4 wykonuje tydzień spacerów. Dla innych profili dodaj rodzaj i nazwę osoby. accepted.py T133 V/week-accepted odtwarza tydzień Kasi po stwierdzeniu, że w syntetycznych danych ostrzeżenie dotyczyło innego treningu.
- W katalogu nominowanego produktu uruchom node --test-name-pattern=midnight ze ścieżką do finished.mjs i nową ścieżką JSONL. Realny koniec biegu musi być przed próbą zapisu. week.mjs przyjmuje ścieżkę JSON i dotyczy wyłącznie 1.3.3.
