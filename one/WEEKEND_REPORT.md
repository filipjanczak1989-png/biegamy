# BiegaMy One • Iron Engine

Początek 7b4ea946, kod i pełna regresja 4cefeef5157db8bf39b88fbd49e411a4579cd3bc, próby dodatkowe 7e505e6bb0d4cda2fcb66f2798406b5f3a0513d5. [Odbiór](FABLE_HANDOFF.md), [wyniki z nieudanymi próbami](TEST_RESULTS.md), [kolejka](NEXT_TASKS.md).

Trener zapisuje odcinki czasowe i dystansowe z celami i pobiera raport sezonu. Klient widzi w paszporcie przypisanie stanowiska. W Jedzeniu można przejrzeć starszy tydzień i porównać wpisy z celami dla właściwych dni. Wycofanie zgody próbnej przerywa emisję w drugiej karcie. World przestaje planować klatki po pauzie. [Galeria](widoki) i [pomiary](PERFORMANCE_REPORT.md).

Macierz przed i po • 15 ograniczonych integracji, 47 w toku, 76 demonstratorów, 27 nierozpoczętych, 9 sprzęt i 5 zgoda. Awansów 0. Osobno 15 innowacji. Brak odbioru fizycznego telefonu, głosu i OBS. Android 0.9 zawiera nowy bilans, bez serwerowych paneli Coach i Studio. Historyczne punkty poniżej.

# BiegaMy One • punkt odbioru po Alpha XII

Początek d5b723de. Kod 28dc04c51d3d851b9f26ff03f6744608a07d2e65. [Odbiór](FABLE_HANDOFF.md), [wyniki](TEST_RESULTS.md), [porównanie 179 wymagań i 15 innowacji](POROWNANIE_XII.md). W toku 47, demonstratory 76, ograniczona integracja 15, nierozpoczęte 27, sprzęt 9, zgoda 5. Zmienił się etap NEXT-006. Żadna innowacja nie otrzymuje automatycznego odbioru.

| Zmiana | Dowód | Ograniczenia |
| --- | --- | --- |
| 45c70df8 • lokalne głosy, sterowanie, [panel](widoki/xiii-glos.jpg), [trening pionowy](widoki/xiii-pion.jpg) | Dwa głosy systemowe zgłosiły start i koniec, próba napisów i symulacja sterowania | Bez odsłuchu fizycznego, wag i odbioru OBS. [Licencje i instrukcja](VOICE_LAB.md) |
| a01b83ca • cele w gramach, edycja przepisu i 0.8-local | [Tydzień](widoki/xvi-makro.jpg), 150 kcal sprzed edycji zostało po restarcie i zmianie wersji zasobów | Bez instalacji na Samsungu, bez modułów serwerowych w APK |
| 5694080c • przydział portu | Dwa adresy, odrzucone żądania z drugiego adresu i cudza sesja | Tylko lokalne kopie w osobnych katalogach |
| 28dc04c5 • [raport okresowy](widoki/xiv-rok.jpg) | Eksport JSON oraz ponowne dopasowanie po korekcie | Dane próbne. Złożony edytor treningów i obciążenia pozostają w kolejce |

Świeży klon • 5089 zaliczonych, 0 błędów, 1 pominięcie. Dodatkowe testy poza zamrożonym SHA opisano w wynikach. Zachowano wcześniejsze odbiory poniżej.

# BiegaMy One • Alpha XII

Początek 4a0ec8e2. Kod odbiorowy fea3f4ad8788fd3f065ce0896c3d2ca8c3e16203. [Odtworzenie](FABLE_HANDOFF.md) i [wyniki z ograniczeniami](TEST_RESULTS.md). Środowisko testowe, konta syntetyczne. Bez zmian produkcji.

| Zakres | Próba | Czego nadal brakuje |
| --- | --- | --- |
| db17a0f4 | [Kopia bloku](widoki/xii-kopia.jpg), konflikt dwóch okien, zatwierdzenie i [cofnięcie z listą odbiorców](widoki/xii-cofanie.jpg) na fea3f4ad | Do 31 dni i 12 odbiorców. Cofnięcie ostatniej nietkniętej kopii. Pełny generator i grupy stałe pozostają otwarte |
| f49c0415 | [Przepis](widoki/xii-przepis.jpg), cel energii od daty, porcja i tydzień. Wersja 0.7-local | Cele makroskładników i korekty receptur. Brak próby Samsunga |
| 5d1aed18 | [Bieg i plan](widoki/xii-raport.jpg) po obu stronach relacji | Odczyt według reguły dopasowania, bez zatwierdzenia wyniku sportowego |
| b558bf18 | [Wizyta](widoki/xii-wizyta.jpg), [seria](widoki/xii-trening.jpg), odtworzenie i saldo | Ręczne potwierdzenia, dwa ćwiczenia. Bez automatycznej oceny |
| 832ed363 | [Realizator](widoki/xii-podcast.jpg), [plansza](widoki/xii-obs.jpg), historia i eksport | Tylko fikcyjny scenariusz, bez nagrywania i próby OBS |
| a59996df | [Pion](widoki/xii-pion.jpg), powrót fokusu i kontrola sesji. Percentyle klatek w próbie World | Brak kwalifikacji ekranu i wyjaśnienia historycznego przestoju |

Względem Alpha XI wyłącznie APP-009 i FLOW-004 przeszły z demonstratora do prac w toku. Wśród 179 wymagań pozostaje 77 demonstratorów, 46 w toku, 27 nierozpoczętych, 15 sprawdzonych integracyjnie w ograniczonym zakresie, 9 sprzętowych i 5 wymagających zgody. [15 innowacji](INNOWACJE.md) liczymy osobno. [Porównanie z Alpha IX](POROWNANIE_IX.md) pozostaje na pierwotnej bazie.

# BiegaMy One • Alpha XI

Stan początkowy 93d7cd01. Pełny test eeb2b3f7 obejmuje odwołania. 5073 zaliczone, bez porażek, jedno pominięcie. Oddzielny pomiar 5, 25, 100 i 500 kont opisano w [wynikach wydajności](PERFORMANCE_REPORT.md). Bieżące instrukcje w [przekazaniu](FABLE_HANDOFF.md), dowody i nieudane próby w [wynikach](TEST_RESULTS.md). Kolejne sekcje zachowują wcześniejsze odbiory.

| Ścieżka | Zmiana od Alpha X | Granica weryfikacji |
| --- | --- | --- |
| Trener i zawodnik | Datowane biegi, korekta, kopia, powiadomienia i przywracanie po odwołaniu | Wspólna baza próbna. Bez integracji z kontami rzeczywistymi |
| Dzień | Oryginalny kalendarz pokazuje metry, paliwo korzysta z bieżącego planu | Import porównuje wynik. Nie zatwierdza aktywności |
| Jedzenie | Siedem dni z wpisami i brakami na komputerze i offline w pakiecie 0.6 | Chrome na wypakowanych zasobach. Bez potwierdzenia Samsunga |
| World | Pełne 800 m i ponowna gra w historii | Symulator, Low. Brak dowodu stałej wydajności Medium |

## Archiwum Alpha IX

Porównanie 6153e820ff54d1a45ae49b8b01bdc8dd3bca42d8 z 2cb6d01e6cbd8ade6153b0effeed0c63cc0f05bf. Zakres lokalny. [Odtworzenie](FABLE_HANDOFF.md), [wyniki](TEST_RESULTS.md), [każda pozycja przed i po](POROWNANIE_IX.md), [15 osobnych innowacji](INNOWACJE.md).

## Co można sprawdzić

| Przed | Zmiana | Dowód i granica |
|---|---|---|
| Dziennik pokazywał bieżący dzień | 8c59f7f0. Wybierz starszy dzień w Jedzeniu. Historia używa tego samego przeliczenia porcji co dzisiejszy bilans. Niespójna energia blokuje odczyt. | [Archiwum](widoki/ix-archiwum.jpg), klub.test.mjs, mobilny.test.mjs. Brakuje pełnego katalogu produktów. |
| Pakiet 0.3 bez tego archiwum | 8c59f7f0. W 0.4 działa lokalny odczyt wcześniejszych dni i wspólny widok tygodnia. | [Plan](widoki/ix-plan.jpg) w Chrome. Próba WebView na telefonie pozostaje otwarta. |
| Nadmiar czasu na ostatniej klatce gry, niejasna przerwa | 85d251fd. Czas kończy się na linii mety. Gra pokazuje przyczynę pauzy i umożliwia obniżenie jakości. Po odzyskaniu WebGL czeka na decyzję gracza. | [Pauza](widoki/ix-pauza.jpg), world/test.mjs. Wymuszenie przerwy po 1 m nie ustala przyczyny wcześniejszego przestoju. |
| Po restarcie znikały rezerwacje i przywracało się saldo | 355c8e34. Studio odtwarza z SQLite historię wizyt. Zawodnik widzi swoje rezerwacje, wejścia i czas wizyty. | [Raport](widoki/ix-wizyta.jpg), wizyty.test.mjs, odbior-restart.mjs. Tylko dwa terminy próbne. Zapis dotyczy wersji serwerowej One. |

2cb6d01e. [Rezygnacja przed wejściem](widoki/ix-rezygnacja.jpg) zwalnia miejsce. Wcześniejsza karta nie może potwierdzić ani odwołać kolejnego zapisu na ten sam termin. Po wejściu nie można tą drogą przywrócić wykorzystanego wejścia. World ogranicza zapis liczników do zmienionych wartości. Próba Chrome przerwana na 17 m pozostaje w historii wyników.

## Zależności i decyzje odbiorowe

179 wymagań, bez zmian kategorii. 15 ma dowód integracyjny w ograniczonym zakresie, 9 wymaga sprzętu, 5 zgody. Pozostałe 150 pozycji zestawiono poniżej według głównej zależności. Klasyfikacja pochodzi z rejestru. Nie przeprowadzono od nowa ręcznej próby każdej funkcji.

| Grupa | Demonstrator | W toku | Bez prac | Następna próba |
|---|---:|---:|---:|---|
| Tożsamość i zgody | 9 | 6 | 2 | Cofnięcie roli w dwóch oknach w czasie zapisu |
| Trwałość i czas | 9 | 5 | 2 | Ponowienie korekty po restarcie bez nowego przyznania odznaki |
| Kalendarz | 10 | 3 | 8 | Przesunięcie treningu za granicę tygodnia i konflikt dwóch trenerów |
| Społeczność i archiwa | 7 | 2 | 4 | Wycofanie udostępnienia w otwartym widoku i odmowa nieuprawnionej osobie |
| Studio | 13 | 0 | 7 | Kolejny termin cykliczny, wybór stanowiska i izolacja sald |
| Sesja i Czesław | 14 | 1 | 0 | Stop w trakcie komunikatu, utrata modelu i dalszy trening ręczny |
| World | 13 | 0 | 3 | Długa próba, utrata kontekstu i przerwanie zapisu historii |
| Dystrybucja | 0 | 9 | 2 | Instalacja oraz aktualizacja podpisanego pakietu na Samsungu |
| Odbiór przekrojowy | 4 | 15 | 2 | Ścieżki A do J z odmową, drugą kartą, restartem i interfejsem |
| Razem | 79 | 41 | 30 | |

INN-12 rozpoczęta w istniejącym koncie. Pozostałe 14 ma opis prób i zależności. Nie przyznano im statusu gotowości. Brak automatycznej oceny Vision i sterowania sprzętem. Wydanie pozostaje Alpha.

## Wcześniejszy raport


Początek porównania 479ce502d71915b5fdf4fff5b2878b5a22402460. Końcowy kod e14b0f48062f761112b4ec9e340426cadae3c402. Zmiany dokumentacji po tej rewizji mają osobny commit w draft PR 9. [Procedura odbioru](FABLE_HANDOFF.md).

## Zmiany widoczne w produkcie

| Ścieżka | Wcześniej | Teraz | Granica |
|---|---|---|---|
| Wejście | Niejednoznaczne zatwierdzenie | Konto z listy, ważność kodu, Enter, przycisk i niezależność od wielkości liter | Konta próbne |
| Telefon | Plan i prosta seria | Dzień, historia wcześniejszych tygodni, posiłki z porcjami, postać i dwa schematy ruchu | Chrome oraz analiza APK, brak potwierdzenia na urządzeniu |
| Odbiór | Wspólny port utrudniał test restartu | Gotowa oddzielna kopia, START-BIEGAMY.cmd, lokalne uwagi i galeria. Restart na dynamicznych portach | Instalacja zależności przed pierwszym startem. Bez testu rzeczywistego dwukliku i zapisu formularza na dysku |
| [Dzień](widoki/dzien-nowy.jpg) | [Krótka lista](widoki/dzien.jpg) bez tygodnia | Zatwierdzony tydzień, cel, energia, wyzwanie, przejście do wiadomości i Czesława | Bez pełnej historii startów |
| [Plan](widoki/plan-mobilny.jpg) | Zamiana formularzem | Dwa wskazania albo przeciągnięcie do szkicu, anulowanie, odrzucenie | Tydzień, bez pełnej periodyzacji |

## Rejestr i dowody

Na 179 pozycjach liczba demonstratorów spadła z 82 do 79, pozycji w toku wzrosła z 38 do 41. Bez zmian pozostają 15 przetestowanych integracyjnie w opisanym zakresie, 30 nierozpoczętych, 5 wymagających zgody i 9 wymagających sprzętu. APP-001, APP-008 i BIZ-002 zmieniły status z demonstratora na pracę w toku. Zaktualizowano dowody ONE-006, ONE-007, APP-001, APP-008, BIZ-002, QA-005 i QA-020. Przejście do prac wdrożeniowych nie oznacza zamknięcia wymagania. Nie przyznano nowego statusu integracyjnego na podstawie samego zrzutu. [Wszystkie pozycje](MACIERZ.md).

Na 479ce502 wystąpił błąd czasu testu 537. Na fe880029 w świeżym klonie pełna regresja dała 5031 zaliczonych, 0 błędów i 1 pominięty z powodu migracji poza commitem. Na d1a86da9 wykryto 32 mutacje platformy i 10 mutacji akcji. Na kodzie trenera 112/112 testów łącznych One, Next i World. Ostatni pełny scenariusz Chrome zakończył się kodem 0. [Wyniki i nieudane próby](TEST_RESULTS.md).

## Odbiór właściciela

Uruchom one/START-BIEGAMY.cmd w wybranej kopii według [ODBIOR.md](ODBIOR.md). Wersje 0.1-local, 0.2-local i 0.3-local są lokalnie w one/android/.cache/wersje. Użyj one/PAKIETY-APK.cmd na komputerze budowania. APK 0.3 pochodzi z wcześniejszego etapu fe880029. Zmiany webowego dnia i trenera nie wchodzą do tego pliku. Zawieszenie wcześniejszego instalatora na Samsungu wymaga potwierdzenia na urządzeniu. [Próba Androida](TELEFON.md).

Nie wykonano testów docelowej kamery, robota, GPS ani BLE. Nie uzyskano zgody na integrację danych rzeczywistych, płatności czy publikację. Brak decyzji o wydaniu Beta.

Świeży klon e14b0f48062f761112b4ec9e340426cadae3c402. Instalacja z nowym cache npm, 23/23 składników, próba restartu dwóch procesów. Pełna regresja 5032 zaliczone, 0 błędów, 1 pominięty (migracja poza commitem), 103 zestawy, 460,60 s. Osobno One 103/103, World 8/8, Next 1/1. Wykryte mutacje 32/32 i 10/10. Po testach czyste drzewo Git.

Alpha X od f357aeca. Zapis i korekta samopoczucia po mobilności. [Telefon w Chrome](widoki/x-ocena.jpg) i [historia trenera](widoki/x-trener.jpg). APP-002 rozpoczęte. 42 w toku, 29 nierozpoczętych. Pozostałe klasy bez zmian.

Samoobsługa studia w widoku [Moje wizyty](widoki/x-wizyta.jpg). Rezerwację i rezygnację wykonuje również klient. Zapis po stronie serwera trafia do dziennika recepcji. Po wznowieniu współpracy trener nie odzyskuje automatycznie prywatnej notatki. Bez podniesienia statusu całego przebiegu D.

Pełny odbiór automatyczny na e8e65f2a • 5049 zaliczonych, 0 błędów, jedna migracja poza zakresem. Zachowana osobna kopia startowa tej wersji. Nowsze zmiany historii rozliczane oddzielnie.

Porównanie z Alpha IX • APP-002 oraz APP-005 przeszły z nierozpoczętych do pracy w toku. Pozostaje 179 identyfikatorów, w tym 15 częściowo przetestowanych integracyjnie, 43 w toku, 79 demonstratorów, 28 nierozpoczętych, 9 sprzętowych i 5 wymagających decyzji. Żadna z 15 osobnych innowacji nie została uznana za gotową.

Dalsze prace po 46441610 • wspólny podgląd rozstrzygniętego importu dla trenera i zawodnika, bez modyfikacji planu. Oryginalny moduł reguł został dodany do kontroli integralności. [Próba z datowanym planem](widoki/x-import.jpg) używa kalendarza wstrzykniętego w teście. Bez zmiany klasyfikacji wymagań.

## Alpha X • odbiór f550a5dd

Od f357aeca przez 28fc2249, e8e65f2a i 46441610 do f550a5dd. Pełna regresja na świeżym klonie 5055 zaliczonych, 0 błędów, 1 pominięcie. Osobno 124 One, 10 World, 1 Next i 73 wykryte mutacje. APK 0.5-local zachowany obok 0.1 do 0.4. Zobacz [przekazanie](FABLE_HANDOFF.md), [instrukcję dla telefonu](TELEFON.md) i [wyniki](TEST_RESULTS.md). Nie potwierdzono aktualizacji systemowej na telefonie. Zakres odbioru lokalnego, bez publikacji.

## Alpha XI • od 93d7cd01

W 1edf50c1 trener zatwierdza bieg, przenosi go na dzień i kopiuje za tydzień. Historia, dzień, rozpiska tygodnia i reguły jedzenia odczytują ten sam plan w lokalnym klubie. Podgląd dopasowania importu reaguje na korektę. Zachowana wersja wcześniejsza pozostaje w historii. W kolejnym kroku zawodnik dostaje informację o zmianach w Moim dniu i może je oznaczyć jako przeczytane. [Zrzut trenera](widoki/xi-plan.jpg) i [dzień na ekranie 390 × 844](widoki/xi-dzien.jpg) pokazują lokalne dane syntetyczne. Pierwszą wersję dnia sprzed powiadomień zawiera 1edf50c1.

APP-004 przesunięto z nierozpoczętych do prac w toku. Pozostałe klasyfikacje bez zmian względem 93d7cd01. W całej macierzy 179 pozycji, w tym 44 w toku i 27 nierozpoczętych. Nadal 15 częściowo sprawdzonych integracyjnie, 79 demonstratorów, 9 sprzętowych i 5 wymagających zgody. Innowacje liczone osobno. Stabilny pakiet do prób Alpha X zachowany. Wersje Androida od 0.1 do 0.5 pozostały lokalne. SHA-256 wersji 0.5 ponownie sprawdzone, 08bfe754d58c4e8a9d0e6f1d4146e22f60fe999addd29c2f62ec0caabb7a9abc. Zmiany trenera dotyczą lokalnego serwera. Brak nowej wersji APK oraz potwierdzenia instalacji na Samsungu.

World • dodano pojedynczy znacznik ukończenia rysowania w WebGL 2 i pominięcie kosztownej powtórki tej samej konfiguracji grafiki. Zachowano pauzę i brak nadrabiania wyniku po zbyt długiej klatce. Chrome przeszedł do historii gry. Nie potwierdzono trwałego rozwiązania nieregularnej pauzy.

## Dalsze prace po 2637a940

43e8c7cf łączy datowane biegi z oryginalnym rendererem, stronicuje historię i sprawdza aktualność wersji po imporcie bez pobierania całego dziennika. [Odczyt dnia w kalendarzu](widoki/xi-kalendarz.jpg).

Kolejny pakiet [Jedzenie](widoki/xi-jedzenie.jpg) zlicza siedem dni wpisów lokalnie w SQLite lub IndexedDB. Brak zapisu nie jest zerem. Nowy APK 0.6-local zachowany obok 0.1 do 0.5. SHA-256 769c9288d4a47445d21d8f76a36aec10360351b2e1c5d678c24ddb78df7f472b. Patrz [telefon](TELEFON.md) i [kontrola pakietu](ANDROID_BUILD.md). Bez zmiany klasyfikacji APP-009.

Alpha XI • po 2637a940 kolejne etapy to 43e8c7cf (kalendarz i historia), e5cfbab4 (jedzenie i zasoby APK 0.6) i a2d298f8 (pełna trasa World). W zamrożonej kopii a2d298f8 sprawdzono 24 składniki. Poprzednie katalogi i APK pozostawiono na miejscu. Porównanie ze stanem 93d7cd01 obejmuje jedno przejście z nierozpoczętych do pracy w toku, APP-004. Pozostałe 178 statusów bez zmiany. Zobacz [trasę](widoki/xi-meta.jpg), [jedzenie](widoki/xi-jedzenie.jpg) i [kalendarz](widoki/xi-kalendarz.jpg).

## Edytor Coach Pro po 28dc04c5

Kod 7b8968db. [Sprawdzenie odcinków przed zapisem](widoki/xiv-odcinki.jpg). Trener może ułożyć rozgrzewkę, odcinki, trucht i schłodzenie. Poprawiono odstęp między sumą a przyciskiem oraz powrót do ręcznego dystansu. Zmiana dotyczy wersji lokalnej z serwerem. APK pozostaje w wersji 0.8.

## Odbiór po edytorze i dodatkowa poprawka Podcast Studio

Świeży klon df8b03ae obejmuje edytor i raporty. Wykonano pełną regresję 5091 zaliczonych, 0 błędów, 1 pominięcie. Późniejszy [Stop](widoki/xix-stop.jpg) ma osobne próby. Bez zmian w APK i statusach wymagań.

## Iron Engine • od 7b4ea946 do 59a42ab1dc677853ea913cdeba3920d7c3bdd430

- Realizator może wycofać próbną zgodę w drugim oknie. Kolejka obsługuje ostrzeżenia i anulowanie. Brakuje odbioru OBS i odsłuchu.
- Trener tworzy czasowe i mieszane odcinki z zakresem tempa, strefą i kadencją. Eksportuje wybrany sezon. Błąd kopiowania różnych czasów tego samego dnia poprawiony. Brak przypisania okrążeń do etapów.
- Recepcja potwierdza jedno z pięciu stanowisk, klient widzi je w paszporcie. Wyłącznie tryb ręczny. Kontrola wersji bazy odczytuje sam numer.
- Zawodnik wraca do wcześniejszych okresów żywienia. Wersja lokalna 0.9 przeszła kontrolę statyczną i przeglądarkowy test zmiany plików. Instalacja niepotwierdzona.
- Wszystkie 179 pozycji zachowały klasyfikację. 15 ograniczonych integracji, 47 w toku, 76 demonstratorów, 27 nierozpoczętych, 9 sprzęt i 5 zgoda. Osobno 15 innowacji z dodatkowymi dowodami INN-01, INN-03 i INN-12. Zero awansów całych wymagań. Szczegóły w EXECUTION_LEDGER.md i TEST_RESULTS.md.

Nocny odbiór od a0ae2efba15926c83bbee9601d97d2eebf6df377. Kod 2b9076c82c83562ec98e198b8b5f51df682193cb. Ręczne odcinki powiązane z wersją treningu, tempo serii i prywatna ocena z opcją udostępnienia, lista oczekujących z awansem, pokaz studia oraz kontrola wznowienia głosu. Bez automatycznego uznawania wykonania planu. W 179 wymaganiach bez zmian statusu (15 w ograniczonym zakresie, 47 w toku, 76 demonstratorów, 27 nierozpoczętych, 9 sprzęt, 5 zgoda). Osobno 15 innowacji. Porównaj git diff a0ae2efb..2b9076c82c83562ec98e198b8b5f51df682193cb -- one/MACIERZ.md one/INNOWACJE.md. APK 0.9 bez zmian, sprawdzono zgodność SHA-256 z lokalnym plikiem sum. Nowe przepływy serwerowe są dostępne w WWW. Bez odbioru Samsunga.

Po 2b9076c8 trener może odpowiedzieć na udostępnioną ocenę biegu, a zawodnik poprawić etykietę produktu bez przepisania historii jedzenia. 0.10-local • 2b31f415b4083822b80dcc42cd131b59c2000c68 • run.biegamy.one.lab, kod 10, API 28–35 (min i target), 2 842 089 B, SHA-256 bd5d0ff04e8768eaec6e46a4dbf5a9a435d16e92b39e95d0d147054f03d74c50. Pełna regresja przed zmianą żywienia. Macierz 179 bez awansów, 15 innowacji osobno.

Odbiór Windows bc345e36a7e899db2a300070af8c9ba99eaf8120 • one/.odbior/bc345e36a7e8-W9GxdD/one/START-BIEGAMY.cmd. Nie nadpisano poprzedniej kopii. Pełna regresja 5138 zaliczonych, 0 błędów, 1 pominięty. Późniejszy 0ed58e5f2b3a353b7caa7712359c5f91d81adf23 poprawia wybór celów przy cofnięciu daty. Stan na początku i końcu według kategorii macierzy pozostaje 15 integracyjnych w ograniczonym zakresie, 47 w toku, 76 demonstratorów, 27 nierozpoczętych, 9 sprzęt, 5 zgoda. Brak awansów do VERIFIED.

Trust Chain • od 3a9814b9 do 494f09a139207057347c09e56860fd03e88a073e. Nowa odpowiedź w skrzynce i archiwum wiadomości po 30 wpisów. Brak zmian kategorii 179 i 15 innowacji. Szczegóły odbioru i ograniczenia w FABLE_HANDOFF.md. APK 0.10 bez zmian.

Christmas Legacy • a2922be3556f77bf35318d7b9a43807f165388a0 → 6ce038e2107f947eb2b1fccd9ab379bc3d4e16ba. W WWW można teraz dopasować okrążenia FIT do wersji planu, świadomie udostępnić aktualną partię przy ocenie, odebrać odpowiedź i zaplanować kolejną jednostkę z aktywnego kalendarza. W Studio właściciel wyznacza tygodnie i wyjątki. Klient rezerwuje konkretną datę i widzi ją w paszporcie. Wyniki i nieudane próby w TEST_RESULTS.md. Brak awansu statusów. 179 = 15 prób integracyjnych w zakresie + 47 w toku + 76 demonstratorów + 27 nierozpoczętych + 9 sprzęt + 5 zgoda. Osobno 15 innowacji, dodatkowy dowód INN-12. Bez nowego APK, kwalifikacji sprzętu, samodzielnego zatwierdzenia Bety ani migracji danych.

## Christmas Legacy • uzupełnienie po zamrożeniu

[Instrukcja odbioru](FABLE_HANDOFF.md) i [wyniki](TEST_RESULTS.md). Pełny przebieg 20fec08893715b7343738e743dc9f98570690154. Z raportu można otworzyć konkretną wersję pomiaru, zweryfikować niejednoznaczność przypisania, liczbę zmierzonych przerw i rozstęp tempa. Poprawiono fałszywy skok tętna i zakres korekty importu. Osobna zmiana d6ce3e3ccfae936cde653f7fb2e37cecce51a389 dodaje ślad opóźnień po nieudanym przejściu 706 m. Kolejna próba 800 m przeszła. Bez zmiany statusów 179 wymagań i 15 innowacji. Brak nowego APK. Fizyczny odbiór i podłączenie rzeczywistego dziennika pozostają otwarte.
