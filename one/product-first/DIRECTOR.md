# PRODUCT FIRST DIRECTOR II • PERSONAL ALPHA CANDIDATE

Profil lokalny na danych syntetycznych. Nie podłączaj usług, płatności, sprzętu ani kont rzeczywistych. Wymaga Git, Node.js 24.12.0 i kompletnej historii One. Z katalogu repozytorium z GC IV, w PowerShell, po podstawieniu SHA z karty dostawy wykonaj

    git fetch origin refs/heads/codex/astra-product-first
    git worktree add --detach ..\ProductFirst-Director-II $sha
    cd ..\ProductFirst-Director-II
    node one/instaluj.mjs
    .\one\product-first\Director.cmd

Sprawdź kod wyjścia każdego kroku. W Centrum II dodaj jedno oddzielne wydanie z katalogiem roboczym tej kopii. Wskaż polecenie `node one/product-first/director.mjs`, gdy Centrum samo otwiera pierwszy wypisany adres 127.0.0.1. Poza Centrum plik Director.cmd otwiera adres w domyślnej przeglądarce Windows. Jeśli otwieranie zawiedzie, skopiuj adres z konsoli. Nie przypisuj stałego portu. Nie zamykaj wejścia standardowego podczas pracy.

Dane leżą w %LOCALAPPDATA%\BiegaMy\Product-First-Director-II\studio. W Centrum ustaw BM_DIRECTOR_HOME na %LOCALAPPDATA% użytkownika, nie kopiuj tam danych GC IV. Do niezależnej próby w osobnym katalogu ustaw BM_DIRECTOR_HOME przed uruchomieniem wariantu z node. Profil nadpisuje BM_ZYWE. Po pierwszym uruchomieniu poczekaj na utworzenie studia.

Wybierz Filip → Zawodnik lub Kasia → Wejdź. Przy pierwszym logowaniu otwiera się Dzisiaj. „Konto i rola” pozwala wybrać tydzień. Wybór jest osobny dla konta i przeżywa ponowne logowanie oraz restart. W starszym widoku wróć przyciskiem „Układ dnia”. Wspólny trening to sobota 19 dni po otwarciu Ulicy Świetlików, po jednym biegu 20 km na osobę. Na koncie Filipa dostępne są też role Trener i Właściciel.

Wiesław działa tekstowo. Opcjonalny dostawca lokalny w przeglądarce przekazuje globalThis.BM_GLOS_LOKALNY.zamontuj({miejsce,pole,rozmowa,signal,ustawStan}). Port dostaje dostęp do treści rozmowy, więc dopuszczaj tylko zaufany lokalny komponent. Zwolnij mikrofon i wyjście audio po abort. Nie ma tu usługi ASR, TTS ani automatycznego dołączania zewnętrznego skryptu. Stany interfejsu nie dowodzą rozmowy głosowej.

Powrót do GC IV wymaga zatrzymania tylko tego procesu (Ctrl+C), zamknięcia karty Director i uruchomienia dotychczasowej pozycji Centrum z jej własnym katalogiem. Nie przenoś baz między wydaniami. Nie ma migracji GC IV.

Próby uruchom z katalogu głównego. Dla Python Playwright ustaw BM_CHROMIUM na ścieżkę Chromium, DOWODY na nowy katalog, FILM=1 dla WebM, strefę Europe/Warsaw. Uruchom `python -Bu one/product-first/pomiar.py` dla dnia, a z SCENY=CHBDEFG `python -Bu one/product-first/sceny.py` dla dotychczasowego układu (D obejmuje A). Osobno `node --test one/product-first.test.mjs`. Obie próby tworzą nowe studia bez danych Dyrektora.
