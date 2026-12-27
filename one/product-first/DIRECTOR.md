# PRODUCT FIRST DIRECTOR

Profil lokalny na danych syntetycznych. Nie podłączaj usług, płatności, sprzętu ani kont rzeczywistych. Wymaga Git, Node.js 24.12.0 i kompletnej historii One. Z katalogu repozytorium z GC IV, w PowerShell, po podstawieniu SHA z karty dostawy wykonaj

    git fetch origin refs/heads/codex/astra-product-first
    git worktree add --detach ..\ProductFirst-Director $sha
    cd ..\ProductFirst-Director
    node one/instaluj.mjs
    .\one\product-first\Director.cmd

Sprawdź kod wyjścia każdego kroku. W Centrum II dodaj jedno oddzielne wydanie z katalogiem roboczym tej kopii. Wskaż polecenie `node one/product-first/director.mjs`, gdy Centrum samo otwiera pierwszy wypisany adres 127.0.0.1. Poza Centrum plik Director.cmd otwiera adres w domyślnej przeglądarce Windows. Jeśli otwieranie zawiedzie, skopiuj adres z konsoli. Nie przypisuj stałego portu. Nie zamykaj wejścia standardowego podczas pracy.

Dane leżą w %LOCALAPPDATA%\BiegaMy\Product-First-Director\studio. W Centrum ustaw BM_DIRECTOR_HOME na %LOCALAPPDATA% użytkownika, nie kopiuj tam danych GC IV. Do niezależnej próby w osobnym katalogu ustaw BM_DIRECTOR_HOME przed uruchomieniem wariantu z node. Profil nadpisuje BM_ZYWE. Po pierwszym uruchomieniu poczekaj na utworzenie studia.

Wybierz Anię Jarzębinę i Wejdź. Powinien od razu pojawić się Układ dnia. W „Konto i rola” wybierz „Układ tygodnia”, odśwież kartę, wróć przez „Układ dnia”. Powtórz po zatrzymaniu i starcie serwera. Nowy start wybiera dzień, bez zmiany preferencji w zwykłym One.

Powrót do GC IV wymaga zatrzymania tylko tego procesu (Ctrl+C), zamknięcia karty Director i uruchomienia dotychczasowej pozycji Centrum z jej własnym katalogiem. Nie przenoś baz między wydaniami. Nie ma migracji GC IV.

Próby uruchom z katalogu głównego. Dla Python Playwright ustaw BM_CHROMIUM na ścieżkę Chromium, DOWODY na nowy katalog, FILM=1 dla WebM, strefę Europe/Warsaw. Uruchom `python -Bu one/product-first/pomiar.py` dla dnia, a z SCENY=CHBDEFG `python -Bu one/product-first/sceny.py` dla dotychczasowego układu (D obejmuje A). Osobno `node --test one/product-first.test.mjs`. Obie próby tworzą nowe studia bez danych Dyrektora.
