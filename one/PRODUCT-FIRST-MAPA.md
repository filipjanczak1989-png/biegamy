# Product First • wspólna baza

Punkt powrotu GC IV ec48fc2e6bcb4584053f8c8a224d890596abab4d. Oddzielny worktree i BM_ZYWE, bez przenoszenia bazy. Weryfikuj pełny SHA dostawy przed instalacją. Profil bez historii i profil z historią wymagają osobnej próby. Wydanie niezatwierdzone.

## Kontrakt współpracy

- Astra Cloud I utrzymuje integrację, logikę powrotu, łączenie kontekstu i testy w one/product-first. Zmiany punktowe w panel.mjs i widok*.mjs to podłączenia. Przed przyjęciem zmiany wizualnej porównaj te miejsca z bazą. Nie podmieniaj całych plików.
- Astra Cloud II odpowiada za nawigację wizualną, styl, etykiety, Identity i Miasto. Przekazuj nazwę widoku i punkt powrotu bez danych osobowych w adresie. Nie utrwalaj prywatnych danych w historii przeglądarki.
- Astra Cloud III utrzymuje World i Mirror. Tylko potwierdzony wynik, rozdział wirtualnych kilometrów i dziennika. Lustro ma odrębne stanowisko. Brak wejścia bez przypisania. Bez sterowania urządzeniami.
- Astra Lokalna utrzymuje Centrum, Windows i dostępność głosu. Profil bez lokalnego dostawcy głosu pozostaje tekstowy. Nie włączaj nagrywania przez samo pytanie.
- Ponowne otwarcie widoku wymaga bieżącej roli, zgody i odczytu. Wróć nie powtarza zapisu ani wysłania pytania. Po 401, zmianie roli lub cofnięciu uprawnienia usuń kontekst zamiast odtwarzać treść. Błąd odpowiedzi po zapisie wymaga sprawdzenia stanu.
- Gałąź robocza codex/astra-product-first. Każda dostawa przez konkretny SHA. Bez wspólnego zapisu na gałęziach innych osób. Powrót przez zamknięcie nowej instancji i start starej na jej własnej bazie.
