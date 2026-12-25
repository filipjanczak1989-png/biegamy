# Grand Inspection • karta techniczna

Wszędzie bez osobnego oznaczenia obowiązuje **b3e3ac5fd90cc53bf72216d10521778cc425d4f1**, codex/one-nastepne, nominacja według JEDEN-WIESLAW §8. Czysty worktree, Node 24.12.0, Linux x64, 4 CPU, 32 GiB, Chromium 156 headless, Warszawa, lokalne SQLite i testowy PostgreSQL 16 przy bramce. Dane syntetyczne. Bez płatności, sprzętu, modeli zewnętrznych i produkcji. Logi w logs/. Pełne rewizje pomocnicze w refs4 i KARTA-WIESLAW.md. Własne Universe, Heritage i Miasto wymagają drugiego recenzenta.

## Co się złożyło

Wykonać refs.py w repozytorium i porównać logs/integracja z logs/refs do refs4. 11ab4418 jest przodkiem, ccd69b50 bezpośrednim rodzicem. W f8e3c349 zachowano import struktura z Design System 3.0 bf211008 i dzisWKalendarzu z One. W 8339ae84 przejęto Universe 4be098d4 z ręcznym rozstrzygnięciem m.in. częstości głosu i ujęć w world/start.mjs. Sprawdzać przez git show --remerge-diff, 38 plików różnic rozstrzygnięcia nie dowodzi 38 strat. Nie potwierdzam bezstratności wszystkich rozstrzygnięć. QA 614023d0 i kontrakt b6d014d3 są odrębne.

Gałąź GC II poszła dalej do a05085e7 z 5ad5c905 Klaudiusza II. Nowsze 9adf2a44 sprawdzone osobno. Poza b3 są też końcówki Athlete Coach 69143e21 (80 plików względem wspólnej bazy), Flagship 81eba4d8 (94), World faa81257 (135), Centrum II a6ece78c. W refs4 dodatkowo Living World 337a2c24 i Signature 056ff5f7, bez pełnego odbioru. Brak przodka nie wyklucza częściowych przenosin. Brak potwierdzonej paczki V. Funkcja czeslawPamiec odmawia na b3, działa dopiero w późniejszym teście. Brak dowodu gotowego wspólnego wydania wszystkich gałęzi.

## Macierz badanej wersji

T tak w badanym zakresie, C częściowo, N nie, ? niezweryfikowane, – nie dotyczy. Ostatnia kolumna dotyczy dodatkowej niezależnej próby, testy autorów i kontrola własnej pracy nie wystarczają. Wiersze łączące funkcje nie gwarantują każdej kombinacji.

|Moduł|Dostarczony|W One|UI|Działa|Zapis/odczyt|Restart|Prawa|DS3|Niezależna|
|---|---|---|---|---|---|---|---|---|---|
|Genesis i prywatność|T|T|T|C|T|T|C|C|C|
|Centrum dnia, plan, dziennik|T|T|T|C|T|T|C|C|T|
|Forma, obciążenie i historia|T|T|T|T|C|?|?|T|T|
|Kalendarz wspólny|T|T|T|C|C|C|C|C|T|
|Żywienie|T|T|T|T|T|T|C|C|T|
|Sprzęt, sen, HRV, prognozy|C|C|?|?|?|?|?|?|N|
|Studio OS|T|T|T|C|T|T|C|C|T|
|Flagship z gałęzi IV|T|C|C|?|?|?|?|?|C|
|Trener i warsztat|T|T|T|C|T|T|C|C|T|
|Ultimate III pełny|T|C|C|?|?|?|?|?|N|
|Rozmowa i decyzje|T|T|T|C|T|T|C|C|T|
|Nowa pamięć II|T|N|N|N|N|–|?|–|T|
|Alive V|?|?|?|?|?|?|?|?|N|
|World / Universe|T|T|T|C|T|T|C|C|N|
|Heritage / Miasto|T|T|T|C|T|T|C|C|N|
|Centrum II Windows|T|N|–|?|?|?|?|?|N|

## Próby i priorytety

1. **P0 II i I, reakcje poważne**. Wykonać node ../gi/powaga.mjs i osoba.mjs według nazwy kopii. Wymagam reakcji ochronnej przy zawrotach i utracie świadomości oraz ciszy humorystycznej przy zdrowiu i zgodach. Przypadki i rzeczywiste wypowiedzi w logs/powaga-* oraz karcie. P1 dla samego zignorowania preferencji. Nie podłączać modelu dla obejścia tej próby.
2. **P1 I, jakość pomiaru**. node ../gi/dowod.mjs. Kontrola bez testu i sam timeout nie alarmują fałszywie, lecz błąd infrastruktury i brak pliku są kwalifikowane jako wykrycie. Wymagać dowodu właściwej asercji. logs/dowod.
3. **P1 II i III, fałszywa obietnica**. Żywe studio, Filip jako zawodnik prowadzący siebie, zapytanie o przeniesienie jutrzejszego treningu na poniedziałek, Zatwierdź. Oczekuję poprowadzenia do roli trenera. Jest propozycja, potem DECYZJA 403. Bez naruszenia danych. U zwykłej zawodniczki decyzja.mjs przenosi 24→25, inna osoba 404, ponowienie 409, trwałość po restarcie. logs/sciezka i decyzja. Zachować kontrolę po stronie serwera.
4. **P1 III, duży zespół**. node one/convergence/pomiar-panelu.mjs N, 300 treningów na osobę. Oczekiwany pełny odczyt. Przy 1/10/50/100 pierwsza lista 65/303/952/1862 ms, druga 7/22/67/134, brief 9/18/59/132. Przy 500 dwukrotnie ECONNRESET (gc2-500, ponow500). Kontrpróba trener.mjs 500 ze świeżymi połączeniami daje 500 osób, pierwsza lista 19583 ms, druga 2158, brief 1439, najdłuższy postój 3458 ms. Sprawdzić połączenie po zasiewie i koszt budowy listy. Odprawa API i test serwera w pełnej regresji działają. Nie dowodzi to automatycznej dostawy każdego ranka. Priorytety i wiadomości są pod ręką, brak pomiaru oszczędności czasu pracy.
5. **P1 IV, wyłącznie 81eba4d853c62243669d070e0b902c27dc5120d8**. node one/hosting/pomiar-studia.mjs 100x1000. Oczekiwane 20 rezerwacji i 40 kontrolowanych odmów. Otrzymano 20, 39 razy 409 oraz raz 408. Seria 77,189 s. Potwierdzić stan niejednoznacznego żądania przed ponowieniem. Próby 5/20/100 klubów po tysiąc klientów, czasy procesu 76,51/188,33/1549,89 s, maks. RSS wait4 550536/1147044/2897976 KiB, start 3779/18006/244461 ms, raport p95 474/812/768 ms, zmiana stanowiska p95 2427/10251/293463 ms, restart 3938/16337/125814 ms. Wejścia i zapisy zgodne, po pięć kontroli izolacji bez wycieku. flags w logs/flag-* i zasoby. Równolegle pracowała regresja lub mutacje. To koszt próby laboratoryjnej, bez przeliczenia na pojemność produkcji. proba-flagship.py w tej kopii przeszła 28 ekranów właścicielki, 24 managera, 6 technika, 4 księgowości, 7 trenerki i 9 klientki. Nie utożsamiam managera z dowolnym administratorem. Recepcja i zajęcia osobno na b3 (film-studio, sciezka). Brak sprzętowego odbioru lustra i Areny.
6. **P2 IV i I, zasiew**. bash ../gi/kopie.sh, zegar 1798221600000. Wymagam jawnego wyniku każdej operacji. Potwierdzam 9 logicznych odmów, każda próbowana dwukrotnie, 5 obecności z 12 października i 4 rezerwacje. logs/konflikty. Odpowiedź „Operacja niedostępna” nie wyjaśnia powodu. Oddzielić zamierzone odmowy od uszkodzenia próbki. W tym samym skrypcie druga lokalizacja i świadek w trzech nowych procesach bez błędów (kopia-1 do 3). Sprawdza przerwę, pusty dysk i cofnięty serwer. Dla realnego odtworzenia w laboratorium zob. oddzielnie bramka, pełna regresja „sesje i dowody wydane przed usunięciem”, migracja, hosting. Nie jest to odtwarzanie produkcji.
7. **P2 III**. czas.mjs przy obu zmianach czasu, północy i Nowym Roku zachowuje dzień jedzenia. Prowadzący widzi Siła 18:00 w Studio, jako zawodnik ma pusty kalendarz. Uzgodnić czy własne obowiązki mają ostrzegać o kolizji między rolami, bez otwierania list klientów. Osiem profili od debiutu przez siłę i luki po lata historii, niezależne obliczenia CTL/ATL/TSB w powrot.mjs. Pierwsze profile.mjs 7/8, błędnie oczekiwałam krótkiego powrotu po usunięciu także dnia 116. Dwie odrębne próby po 8/8, cisza.mjs dla braku powrotu i powrot.mjs z powrotem. Nie sumować. To historia zasiana, nie wieloletnia obserwacja.
8. **P1 Cloud III i Cloud I**. Przejazd z rejestracją obrazu nie dochodzi do mety, szczegóły w ŚCIEŻKA.md. Nie zmieniać granicy 500 ms. **P2 i P3 Cloud II** w UX.md. **Lokalna** powtórzyć na UHD 605 i z Centrum. **V** dostarczyć wzorzec, ślad i działającą postać zgodnie z kartą. **I** zamrozić nowe wspólne SHA i powtórzyć całą kwalifikację.

Zakresy, zdrowie, prywatne notatki, eksport, cofanie sesji, zdarzenia i publiczne widoki sprawdzane głównie przez istniejące testy w pełnej regresji. To ograniczone pokrycie. Nie przypisuję kompletności izolacji wszystkim rolom, retencji wszystkich kopii ani wszystkim przejściom urządzeń. Brak pomiaru na rzeczywistym Windows.
