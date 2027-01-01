# Mission Control IX • decyzja właściciela

**GO tylko dla odłączonego laboratorium na niezależnym sprzęcie. STOP dla prywatnych danych i klubu.** Maszyna3 poza zakresem. Dodatkowe wydatki w trakcie prób 0 zł.

## Trzy warianty

|Wariant|Uruchomienie i koszt|Kopia, aktualizacja i powrót|Ryzyko i warunek|
|---|---|---|---|
|A • dzisiaj|Istniejący niezależny Linux, dwie fikcyjne osoby, jedna karta, bash pilot.sh first. 0 zł dodatkowych usług.|stop, restore do kwarantanny, status. W osobnym katalogu trial. Powrót przez rollback na klonie, usunięcie tylko testu.|Utrata testu dopuszczalna. Bez internetu, AI i udostępniania portu.|
|B • Filip i Kasia|Oddzielny domowy Linux, orientacyjnie 2 rdzenie, 4 GiB RAM, 30 GiB wolnego, prywatny szyfrowany dostęp z uwierzytelnieniem, oddzielne konta i MFA. 0 zł abonamentu przy posiadaniu sprzętu i niezależnego nośnika, plus energia i praca. Wariant wynajmu od 17 USD/mies.|Kopia co 6 h poza hostem i niezależny bieżący świadek. Przed zmianą próba odzysku, test nowego kodu na klonie, zmiana wersji i testy odmów. Cofnięcie kodu tylko z bieżącym stanem.|Dopiero po zamknięciu blokad poniżej. Osobny tryb prywatny produktu, bez testowego wydawcy haseł.|
|C • 500 osób|Próba kwalifikacyjna od 4 vCPU, 8 GiB, SSD 160 GiB, monitoring opóźnień i zaległości. Punkt budżetowy 53 USD/mies. bez AI, 165,38 z AI. Wymaga osobnego zatwierdzenia.|Pełne kopie poza szczytem, dziennik przyrostowy i niezależna replika ograniczeń, odtworzenie na zapasowym hoście. Wdrożenie etapami, jeden aktywny zapisujący, próg przerwania i powrót kodu po próbie zgodności.|Pojedynczy serwer i magazyn kopii nie dają wysokiej dostępności. Redundancja, operacje i niezależny świadek wymagają dodatkowej wyceny. Bez dowodu wydajności i ciągłości nie uruchamiać.|

## Rzeczywiste blokady

1. Cofnięcie całego zaufanego stanu przywróciło uprawnienia. Potrzeba niezależnego dowodu aktualności i testu utraty hosta, także bez usług zewnętrznych. Przy braku dowodu wszystkie wejścia muszą pozostać zamknięte.
2. Niepełna historia może wyglądać poprawnie. Wymagany test ciągłości rejestru dla każdego konta i wspólnej epoki pięciu baz, widoczny STOP również w API, eksporcie i ekranie użytkownika. Zweryfikować utratę zdjęć oraz decyzję po 30 dniach alarmu. Szczegóły w ODZYSK.md.
3. Dwa konta próbne i lokalny HTTP służą wyłącznie badaniu produktu. Przed użyciem faktyczne uwierzytelnienie, szyfrowanie, zarządzanie sekretami, obsługa usunięć również z kopii, test klienta i odtworzenie na wybranym urządzeniu. Fizycznego ARM64 nie odebrano.
4. Dla klubu trzeba uzgodnić mierzalny limit czasu bólu i alarmu, przeprowadzić dłuższe próby z ruchem wielu osób, pełnymi plikami, rotacją i szybszym harmonogramem kopii przyrostowych. Po awarii przećwiczyć powrót na drugim komputerze i zmierzyć pełne RPO/RTO. Proponowany próg próbny p95 bólu poniżej 1 s pod obciążeniem wymaga zatwierdzenia.

## Komputer z 92 MiB dostępnej pamięci

|Opcja|Ocena|
|---|---|
|Serwer i jedna karta Chrome na tym komputerze|STOP. Nawet przebieg dwóch kont bez historii osiągnął 178 MiB RSS całego procesu próby, bez Chrome. Nie jest to pomiar minimalnego serwera.|
|Inne urządzenie domowe jako serwer|Docelowo jedna karta, bez dodatków, map i importów w tle. 92 MiB nie daje potwierdzenia, że sam klient będzie stabilny. Najpierw próba na fikcyjnych danych i obserwacja pamięci, wymiany i reakcji. Nie wystawiać lokalnego pakietu przez LAN.|
|Niezależny komputer|Preferowany dziś. Klient i serwer na odłączonym urządzeniu testowym, jedno konto naraz w osobnych profilach. Bez obowiązku ciężkiej VM i zmian na komputerze Dyrektora.|
|Prywatny host zewnętrzny|Zdejmuje serwer, pozostawia koszt przeglądarki, dostępność łącza i odpowiedzialność za dane. Nie rozwiązuje samodzielnie blokad.|

## Dowody odbioru

Wydanie 4a26efa24c374c6832dfd71c248f0777e93240ae. 2209/2209 plików z wybranego zbioru git archive zgodnych bajtowo, w pakiecie 2231 plików wraz z dodatkami. Node 24.12.0, 42 składniki, 0 błędów. Zmienione archiwum odrzucone. Linux x86-64 od czystego katalogu, dwa konta i logowanie także w Chromium, restart, STOP i ponowny start, samoczynne zatrzymanie po 10 s, kopie, odzysk kontrolny i sprzątanie. Dwukrotnie sprawdzony cykl 37a8c607 → nominacja → 37a8c607 → nominacja. To cofnięcie do kandydata VIII, nie zmiana z oficjalnego 1.4.6. ARM64 w QEMU przeszedł kontrolę, uruchomienie dwóch kont i czysty STOP. Nie sprawdzono fizycznego ARM ani migracji na nim. 57/57 prób mechanizmu One i 3/3 kolejki bez błędów.

## Wydajność

24 profile po 12 fal, po osiem mierzonych operacji w fali. Każdy profil w osobnym procesie, do trzech profili równolegle, współdzielone zasoby laboratorium. 52 ręczne treningi i 52 plany na zawodnika na rok zasiane w SQLite na podstawie wzorca One. Pusta historia oznacza brak wcześniejszych sezonów, we wszystkich profilach przygotowano relację wiadomości i plan do importu. Aktywne dwie osoby i trener, raport jednej grupy do 50 osób. Liczba kont nie jest równoczesnością. Dzisiaj to cztery równoległe odczyty API bez renderowania, FIT to przyjęcie syntetycznych okrążeń bez późniejszego zatwierdzenia. Kopia wykonywana przez oficjalną funkcję w tej samej pętli zdarzeń co żądania.

|Historia 5 lat|Ból p50 / p95 ms|Raport p95 ms|RSS MiB|Odtworzenie ms|
|---:|---:|---:|---:|---:|
|2|344 / 487|560|199|84|
|500|2141 / 3856|5262|348|1195|
|1000|3672 / 5482|7762|529|4019|

W kontroli 500/5 z jedną kopią po ruchu zamiast kopii w każdej fali mediana bólu wyniosła 146 ms, maksimum 535 ms. Zmieniało się też obciążenie pozostałymi procesami. Kolejka obsłużyła raporty pojedynczo, zwolnienie po rozłączeniu, nasycenie i pierwszeństwo zwykłych poleceń, w tym próbę 10 raportów. Nie izoluje kosztu synchronicznej kopii.

W performance.csv p50/p95/p99 metodą najbliższej rangi, przy 12 obserwacjach p95 i p99 równe maksimum. CPU i /proc/self/io to sumy dla 12 fal, w wierszach powtórzone, nie sumować. syscr/syscw są liczbami wywołań, read_bytes/write_bytes uwzględniają pracę warstwy dyskowej, odczyt z cache może nie generować I/O. RSS to szczyt procesu z generatorem, inicjalizacją i klientami do końca fal. Rozmiary katalogów przed zamknięciem. Pojedynczy pomiar odtworzenia najnowszej kopii z dostępnym źródłem i świadkiem obejmuje odtworzenie baz i kontrolę przed startem, bez odtwarzania sprzętu i czasu przeglądarki.
