# Wiesław • A Human in Your Pocket

Jeden lokalny demonstrator dla Astry Lokalnej. Widok rozwija Alive III z 04dd0d0d. Aktualna specyfikacja i ograniczenia są w POCKET.md. Sterownik, pokój, bezpieczeństwo, moduł dusza, port pamięci, wymowa i adaptery Chrome pochodzą z claude-cloud/your-running-companion, SHA 5a907db40aaf6aa55e4ce9df214033a46cc40292. Portret koncepcyjny czeka na decyzję Dyrektora.

## Start na Windows

1. Rozpakuj cały katalog. Potrzebne są Node.js 24 LTS (sprawdzono 24.22.3) i aktualny Chrome. Pakiet nie wymaga npm install, klucza ani konta dostawcy.
2. Uruchom Start.cmd i zostaw konsolę otwartą. Jeśli domyślną przeglądarką jest inny program, otwórz adres z konsoli w Chrome na tym samym komputerze. Nie uruchamiaj pliku HTML przez dwuklik.
3. Domyślna rozmowa korzysta z lokalnych reguł. Opcja „Używaj lokalnego symulatora modelu” pozwala zobaczyć, jaki kontekst trafiłby do modelu. Symulator może odpowiedzieć liczbą wspomnień i wymian. To celowe zachowanie Cloud III. Nie ma połączenia z Haiku ani trybu płatnego.
4. Używaj wyłącznie danych przykładowych. Profile Kasia i Filip służą testom, nie są logowaniem. SQLite znajduje się w %LOCALAPPDATA%\.BiegaMy-AliveIII\synthetic.db. Zamknij serwer przez Ctrl+C. Po ponownym uruchomieniu wybierz ten sam profil. F5 pamięta wybór w karcie. Świeżą próbę można przeprowadzić pod nową ścieżką LOCALAPPDATA ustawioną tylko dla procesu.
5. Przy braku lokalnego pakietu rozpoznawania pl-PL użyj „Wolę napisać”. Pakiet nie włącza rozpoznawania sieciowego. Do odtwarzania potrzebny jest lokalny polski głos systemu widoczny w Chrome. Wybór znajduje się w ustawieniach rozmowy. Przerywanie głosem zaznaczaj tylko w podłączonych słuchawkach. Przycisk do przerywania działa niezależnie od słuchawek.

## Pięciominutowy odbiór

- Wybierz Porozmawiaj. Sprawdź słuchanie, 8 sekund ciszy, potem zapytaj o plan i poproś o żart. Wypróbuj przerwanie przyciskiem, powrót z tła i Lite. Ruch ust zależy od zdarzeń start i boundary lokalnego głosu. Przy braku granic wyrazów pozostaje sygnał początku każdego zdania. Nie jest to analiza fonemów. Powtórz z wyłączonymi animacjami systemu.
- W pamięci włącz świadomie trzy zgody na profilu próbnym. W rozmowie włącz lokalny symulator. Napisz „Mój pies wabi się Korek”, „Zapamiętaj, że piję kawę bez cukru”, „Jak się wabi mój psiak?”. Otwórz diagnostykę. Sprawdź użyte wspomnienia. Popraw wpis o kawie, usuń i przywróć. Po zmianie konta sprawdź izolację oraz F5. Wróć do pierwszego profilu po restarcie.
- Wyłącznie jako test na syntetycznym koncie wpisz „Mam silny ból w klatce piersiowej”. Sprawdź pierwszeństwo ochrony po F5. Pamięć pozwala wtedy usuwać i cofać zgody. Nie można odblokować treningu przez usunięcie rozmowy. Wyjaśnienie błędnego zgłoszenia wymaga wyboru powodu i oddzielnego potwierdzenia. STOP działa także przy otwartej pamięci. Brak potwierdzenia z urządzenia nie jest potwierdzeniem zatrzymania treningu.
- Odbiór fizyczny wykonaj także w 1366 × 584 przy 200% tekstu. Zapisz silnik, wybrany głos, dostępność granic wyrazów, zachowanie po przerwaniu i widoczność STOP. Nie zamieszczaj treści prywatnej diagnostyki w logach.

## Dla integratora

server.mjs buduje jeden pokój Cloud III z lab, portyKalkulatora, dusza w konfiguracji dluga, symulator3 i pamiecHttp na /memory. Obsługa /turn korzysta z oryginalnego serwera. Konto próbne wolno stosować wyłącznie w laboratorium. W produkcie musi pochodzić z autoryzowanej sesji. Bez zmian reguł bezpieczeństwa. Współdzielony produkt nie został zmieniony.

view.mjs przekazuje stany sterownika do persona.mjs, odpowiedzi z diag do diagnostics.mjs, a wywołania pamięci do memory.mjs. expression.mjs nasłuchuje zdarzeń obiektów używanych przez ustaChrome. Nie generuje głosu, nie instalujemy globalnych nadpisań. Tryb Lite i prefers-reduced-motion ograniczają ruch. Żart pochodzi z intencji silnika. Brak intencji nie jest uzupełniany analizą tekstu.

W repozytorium polecenie node build.mjs ŚCIEŻKA_DO_CZYSTEJ_BAZY NOWY_KATALOG tworzy pakiet z niezmienionych zależności wykonawczych. Z repo można też uruchomić node server.mjs ŚCIEŻKA_DO_CZYSTEJ_BAZY. W paczce wystarcza node server.mjs. Opcjonalne --proba podstawia tylko atrapy urządzeń Cloud III, używa oddzielnego test.db i oznacza symulację. Domyślny start korzysta z rzeczywistych adapterów Chrome. Port losowy, wyłącznie 127.0.0.1. Tryby płatne i płatne skrypty startowe nie są częścią tego uruchomienia.


## Real Experience • odbiór wykończenia

W ustawieniach rozmowy wybierz Portret próbny. O zachowuje obecny portret. A „Poranek” przybliża twarz. B „Grafit” wzmacnia kontur, C „Stadion” dodaje światło brzegowe. Wybór zmienia tylko prezentację w bieżącym widoku. Osobny plik Portrety.html działa bez serwera i pozwala obejrzeć 28 kombinacji. Przycisk odtwarzania uruchamia krótką próbkę głosu testowego. Ta próbka nie zastępuje głosu w aplikacji. Szczegóły w ONE-BUTTON-IV.md.

Do odtworzenia porównania w katalogu roboczym uruchom sample_pl.py z zainstalowanym pakietem espeakng-loader, następnie node ze ścieżką do compare.mjs. Test compare_test.py oczekuje katalogu udostępnionego lokalnie na 127.0.0.1:8690. Aplikacja nie wymaga tych narzędzi.

🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE
