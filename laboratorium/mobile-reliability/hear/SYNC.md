# N2 i N7 dla Klaudiusza I

Dwie kolejności jednej usterki. Brak dowodu, że prawdziwy Intervals odesłał taką odpowiedź. Użyto lokalnego symulatora i syntetycznych planów.

| One | N2 odwrotnie | N7 kolejność zwykła | Całość |
|---|---|---|---|
| d5eb1ea28f8f457931920e81742554c06f4506f9 | FAIL | FAIL | [5/7](logs/strict-before.log) |
| 6a4315e289ae2a9e2dde44dfd549f31049bbfd1f | PASS | PASS | [7/7](logs/strict.log) |

Zmiana zachowania zgodna z poprawką 5690d05356b91011a242cc8fa16a19f67ae63266. Drugi SHA pochodzi z codex/claudius-stabilizacja-133. To celowana regresja, bez wnioskowania o nominacji wydania.

## Minimalna reprodukcja

W katalogu hear w pełnym repozytorium z Node 24.12.0 uruchom oddzielnie

    python3 sync.py d5eb1ea28f8f457931920e81742554c06f4506f9
    python3 sync.py 6a4315e289ae2a9e2dde44dfd549f31049bbfd1f

1. Aktywuj próbne udostępnianie planów. Dodaj 5 km na dzień +3 i 7 km na +4. Zwróć 503.
2. Po 17 minutach zegara testowego zwróć HTTP 200 z tablicą dwóch elementów o ID 900 i 901, prawidłowych external_id i lokalnych datach. Pomiń zapis w kalendarzu. Dla N2 odwróć tablicę.
3. Porównaj licznik One, flagę błędu i rozmiar kalendarza. Zrestartuj One i przesuń czas o 61 minut. Sprawdź obie długości i liczebność.

Wcześniej dwie próby POST dawały [2, false, 0]. Po restarcie pozostawało 2 w One i 0 w kalendarzu. Teraz GET po POST ujawnia brak wpisów, wynik [0, true, 0]. Po restarcie ponowienie i GET prowadzą do 2/2 z właściwymi opisami. N6 po rzeczywistym zapisie w symulatorze toleruje odwrotną kolejność. N1, N3, N4 i N5 kontrolują brak elementu, zły format ID, powielony element i opóźnienie.

Kryterium odbioru obu reprodukcji spełnione. Utrzymać sprawdzenie kalendarza przed potwierdzeniem oraz ostrzeżenie przy braku pozycji. One i kalendarz symulatora są obserwowane osobno. Producent oraz zegarek pozostają niesprawdzone.

ASTRA CLOUD III
