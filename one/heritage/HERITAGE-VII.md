# Heritage VII • umowa ciągłości

W Preview oba warianty widoku używają tych samych operacji mobilności i próby World. Cloud Lab dostarcza moduły i testy. Nie uruchamiać wygaszania magazynów. To połączenie odczytów, bez migracji i ponownego nadania.

* Tablica. Osobna sekcja bieżącego tygodnia na pierwszej stronie bez wyszukiwania. Wyłącznie autoryzowany wynik wpisyGrupy, bez odzyskiwania tożsamości i bez kopiowania do wpisów znajomych. Numer reakcji dotyczy tylko One. Wsparcie, wersja planu i nieodwracalne wycofanie pozostają w klubie.
* Medale. W katalogu również nieukryte definicje bez reguły. Na jednej karcie są historia i decyzje Heritage oraz osobno wszystkie zmiany One w kolejności dziennika. Klucz okna próby składa się ze źródła i daty w obrębie odznaki. Pozostałe identyfikatory mają osobne archiwum. Zapis bez metadanych nie potwierdza bieżącego spełnienia warunku. Nie sumować przyznań. Filtr prób obejmuje również korekty. Dwa odczyty sesyjne nie są wspólną transakcją. Przy równoległej zmianie odświeżyć widok.
* Wyzwania. Przed zestawieniem sprawdzamy unikalność i zgodność identyfikatorów, obu granic i progów. Własne metry po korektach są informacją o dzienniku. Nie aktualizują zamkniętego wyniku. Wartość null oznacza brak publikacji.
* Miasto. Oryginalny cel, zadanie dnia, warunki odznak i archiwum World pochodzą z One. Gra lub symulacja nie może mieć zaliczono=true. Port organizatora pozostaje jedynym źródłem faktycznego wyniku i wpłat. Jego odbiór wymaga zatwierdzonego zestawienia.

Przed wyłączeniem któregokolwiek portu wymagane są kopia, bilans zdarzeń per konto i organizacja, równoważne ACL, odtworzenie i ponowienia po restarcie. Do tego czasu pozostawić porty aktywne. Powrót do widoków VI wymaga wyłącznie powrotu do wcześniejszego pakietu aplikacji. Bazy i dzienniki pozostają na miejscu.

Uruchomić TZ=Europe/Warsaw node --test one/heritage-vii.test.mjs. Dla niezależnego audytu z katalogu zamrożonego Convergence uruchomić node --test /ścieżka/Preview/one/heritage/audyt-convergence.mjs. Wynik audytu nie wchodzi do regresji Preview.

## Drugi checkpoint

Uruchomić z izolowanej kopii Astry polecenie node --test /ścieżka/Preview/one/heritage/odbior-astry.mjs. Weryfikuje prawdziwy port porownaj, zmianę czasu, odrzucenie starej wersji, wycofanie i przywrócenie oraz identyczność z wyborem do publikacji. Nie zatwierdza FIT.

Wywołanie heritage z typem strona i listą treningi zwraca maksymalnie 10 ostatnich aktywności, wersję i następną pozycję. Wysyłać zwrócone nastepna jako po, po zmianie wersji wrócić na początek. Każda strona nadal sprawdza pełną migawkę One i uprawnienia. Brak trwałego indeksu treningów. Odczyt nie przelicza zdobyczy. Do przyznania odznak nadal służy sport.

Próba migracji w pamięci przyjmuje dodatkowe syntetyczne zdarzenia tablica, próba, wyzwanie i world z kluczem strumienia, numerem i czasem. Klucz próby odróżnia okna. Numeracja od 1 bez luk. Przenieść również pierwotne identyfikatory zdarzeń i źródłowe metadane. Wycofanie zamyka publikację. Żaden rekord nie jest odtwarzany jako nowy wpis widoczny dla grupy, wpłata albo przyznanie. Bilans per organizacja dotyczy historii. Zgody konta pozostają globalne według SUPABASE-PROJEKT.md. Próba kończy się rollbackiem. Nie służy do importu produkcyjnego.
