# Heritage VI • odbiór i warunki przełączenia

## Kopie i próby

Wersja do podłączenia w One jest na gałęzi Preview. W Cloud Lab są te same pliki one/heritage oraz testy. Do czystej, odłączonej kopii Convergence 518171eabe4c1d05ff9cc68d16f654b2f47b6cc2 zastosować wyłącznie różnicę Preview względem f4bdc01f144e289e7aa1f9cba412f2a6da678db6. Nie nakładać obu gałęzi. Nie uruchamiać na danych użytkowników. Wymagane Node 24.12.0, Europe/Warsaw, Python 3 z Pillow. Izolowany proces node one/heritage/proba-foto.mjs jest przeznaczony do prób na wspólnym drzewie. Używa wyłącznie pamięci i adresu pętli zwrotnej.

Z katalogu audytowanego Genesis lub Convergence wykonać node --test /ścieżka/Preview/one/heritage/audyt-genesis.mjs. Dla próby z oryginalnym migratorem ustawić GENESIS_V1 na katalog główny 025ebe6d41388a142e932fd8f22e30343395215a. Bez tej zmiennej G6 odtwarza format starej paczki syntetycznej. Na 08852116 odtworzono G5 i G6, na cb92d1a2 oraz 518171ea oba spełniają warunki odbiorowe po wykonaniu migracji. Samo otwarcie starszego pliku nie usuwa nadmiaru. Przed dopuszczeniem ruchu wykonać migrację i potwierdzić zakresy. Port zgoda wymaga uchwytów dwóch aktualnych sesji, zawodnika i trenera. Identyfikator konta nie zastępuje uchwytu.

Z katalogu Convergence uruchomić node --test /ścieżka/Preview/one/heritage/audyt-convergence.mjs. Dwa testy pulpitu są celowo wymaganiami odbiorowymi. Przy obu zgodach panel wysyła cel równy null i dostaje 403. Przy cofniętym planie wybór domyślny bez celu może zwracać plan w profilu pomimo poprawnej odmowy dla jawnego celu. Właściciel routera powinien sprawdzić zakres dla faktycznie wybranego zawodnika przed wydaniem profilu i raportu, również po filtracji, zmianie strony oraz domyślnym wyborze. Kontrolować też zakresy poszczególnych pól. Preview zachowuje przełącznik roli po odmowie otwarcia pulpitu. Nie ponawia żądania z pominięciem pola. Odbiór bezpieczeństwa Convergence pozostaje wstrzymany.

## Własność i cztery mechanizmy

|Mechanizm|Potwierdzone|Warunek wyłączenia starej ścieżki|
|---|---|---|
|Tablica|Oddzielny zasięg, ponowienie i wycofanie, bez samoczynnego kopiowania|Uzgodnić mapę publikacji grupowych i mobilności, autorów, reakcji, wsparcia i wycofań. Wymagać dowodu zgody na każdego odbiorcę.|
|Medale|Ten sam syntetyczny import daje inną liczbę wpisów historii. Heritage uwzględnia decyzje importu przez uzgodnij.|Zachować pierwotne identyfikatory, źródła, przyznania za mobilność i decyzje korygujące. Rozliczyć różnice per rekord przed zmianą czytnika.|
|Wyzwania|Zgodne identyfikatory, daty i progi archiwalne.|Odebrać licznik celu wspólnego i porównać okna, granice czasu i zamknięte wyniki z zatwierdzonymi danymi.|
|Akcje|Symulacja nie zwiększa faktycznego wyniku.|One zachowuje archiwum próby gry. Wymagany zatwierdzony licznik organizatora i zestawienie uczestników, drużyn, sponsorów oraz wpłat. Nie przenosić prób jako wpłat.|

Wszystkie cztery zachowują dotychczasowe funkcje. Zrobić spójną kopię i spis źródłowych kluczy, dat, liczników, decyzji i ACL per organizacja. Porównywać odczyty bez podwójnego zapisu. Dopiero po rozliczeniu braków i zatwierdzeniu właściciela włączać po jednej domenie tryb tylko-odczyt w wygaszanie. Utrzymać cofanie publikacji. Po próbie restartu, odtwarzania i bilansie zerowych nieuzasadnionych różnic przełączyć czytniki. Przed wyłączeniem zarchiwizować oryginał. Przy regresji zatrzymać zapisy, zachować dziennik zmian, wrócić do aktywnego trybu na kopii i uzgodnić nowsze operacje. Bez usuwania historii.

## Zdjęcia i moderacja

W widoku Społeczność otworzyć Dodaj zdjęcie przy własnym wpisie tekstowym. Jedno zdjęcie na wpis. Oddzielny POST /v1/foto wyłącznie dla dodajFoto, pozostałe polecenia nadal do 4096 znaków. JPEG do 1 MiB i 12 mln pikseli, ponowne kodowanie bez EXIF, miniatura 256 px. Dwa równoległe dekodery na proces. Odczyt przez sesję i ACL wpisu, bez publicznych URL. Usunięcie wpisu czyści oba warianty w tej samej transakcji. Po cofnięciu publikacji autor zachowuje prywatny dostęp. Zdjęcie przed zatwierdzeniem widzą autor i upoważniony moderator. Plików pobranych wcześniej przez odbiorcę nie można zdalnie odzyskać.

Wspólna tożsamość jest wstrzykiwana przez nadzor. Wymagana aktywna rola właściciela lub administratora, odpowiednie prawo organizacji Genesis i jawny przydział serwera w tej organizacji. Bez przydziału również właściciel nie uzyska kolejki. Genesis nie definiuje odrębnego uprawnienia moderatora. Przed rzeczywistym użyciem uzgodnić tę zdolność z właścicielem Genesis i dostarczyć politykę przydziałów. Proces testowy nadaje przydział tylko syntetycznemu właścicielowi bm. Bez Genesis przyjmowane zdjęcia pozostają w oczekiwaniu. Nie udostępniać publicznego magazynu. Wymagane dalsze decyzje o retencji, kopiach zapasowych i kosztach dekodowania.

FIT nadal wymaga polecenia One według HERITAGE-IV.md i próby node one/heritage/odbior.mjs --wymagaj-zatwierdzenia. Czas i dni pozostają edytowalne, dystans wyłącznie z One. Nie tworzyć lokalnej kopii celu. Race Center wymaga zatwierdzonej projekcji. Miasto prezentuje oryginalne grafiki i odrębnie oznaczone przykłady, bez zastępowania danych organizatora.

## APP-003 i APP-011 • uzupełnienie po aktualizacji Astry

Na One 00a782ae sprawdzono port porownaj z nową rewizją opis. Pierwotny pomiar pozostaje kotwicą, każda wersja niesie własny czas. Przy przejściu z wcześniejszego formatu porównujemy dokładnie podpis poprzedniego prefiksu po pominięciu trzech dodanych pól wyłącznie w wersjach bez korekty opisu. Niezgodność czasu bieżącego wpisu z ostatnią wersją, podmiana początku lub starszej rewizji przerywa operację. Przed przełączeniem zabezpieczyć kopię pliku. Starszy adapter nie rozpoznaje nowego podpisu. W razie cofnięcia użyć kopii sprzed aktualizacji i uzgodnić późniejsze zapisy. Zmiana czasu nadal nie jest zatwierdzeniem FIT. Statusy zdjęć są odczytywane jednym zapytaniem na widoczną stronę. Każdy odczyt samych bajtów nadal wymaga osobnego sprawdzenia ACL.
