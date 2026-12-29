# Czy można już wyłączyć pierwsze BiegaMy?

**Nie. Filip i Kasia mogą poznawać One na kontach próbnych. Na dziś straciliby dostęp do części historii z poziomu One.** Zachować pierwszą aplikację z kontrolowanym dostępem do archiwum, obsługą otwartych spraw, eksportem i usuwaniem danych. Nie prowadzić dwóch aktywnych dzienników ani ponownego naliczania akcji. Przed przejściem potrzebne jest rozliczenie strat dla każdej osoby i decyzja o informacjach chronionych. Nie sprawdzałam prywatnych kont Filipa i Kasi.

[Macierz](MACIERZ133.md) · [Pola i wyjątki](POLA133.md) · [Dowody z przebiegów](DOWODY133.txt) · [Lekarz wydania](#release-doctor) · [Obsługa narzędzia](README.md)

| Rola | Zamrożony Git |
|---|---|
| Pierwsze BiegaMy | 51cdcf41e515ffefafd384bf5efecb4c2ace77b0 |
| Personal Alpha 1.3.3, sekwencja 12, API 1 | 50cdf1ccb0f2f9414a4f47531252896050dcc9ca |
| Koordynacja, nominacja z TASKS, KNOWN-ISSUES, STAN i REJESTR-WYDAN | c26bd6a19c52c076313f540836af1a1dce5f6a26 |
| Release Doctor i próby porównawcze | d8d1e596e516bb9b7041fa86586f8ad5d64418ef |
| Wskazanie bieżące w rejestrze Centrum, 1.0.2 | 6dc69308bc083f9a7c6237d6fa47b196776a35fe |

Kandydat i wersja bieżąca są różne zgodnie z polityką wydawania. Nie jest to dowód, że Dyrektor uruchomił starą wersję. Wciąż obowiązuje ograniczenie do danych przykładowych.

## Co będzie wygodniejsze

W układzie dnia jedno naciśnięcie otwiera plan na dziś, jutro, ostatni bieg, analizę, Miasto, Wiesława, społeczność lub Ja. W każdej z tych ośmiu prób zachował się widok po natychmiastowym F5. W dziewiątej próbie otwarcie dodawania też wymagało jednego naciśnięcia, ale sam wybór aktywności zniknął po F5. To nie dowodzi utraty już wpisanych wartości. Starszy układ tygodniowy One przy tych samych wymiarach po odświeżeniu wracał na początek w 20 sprawdzonych wejściach. Nie należy przenosić wyniku jednego układu na drugi.

Kalkulator beta liczy 5 km w 24:59 jako 5:00 min/km. W tej samej próbie stara funkcja zwracała 4:60. W drugą stronę oba obliczają 22:30 przy 4:30/km. One ma też ręczne przerwy i sumowanie odcinków, rozróżnia wykonanie od planu i zachowuje dwa cele w różnych miastach. Zgoda na trening nie ujawnia prywatnego linku trenerowi. Ponowienie migracji i odmowa wskrzeszenia usuniętej osoby przeszły na próbkach.

## Dziesięć najważniejszych kosztów i zadania dla Klaudiusza I

Kolejność według ryzyka utraty informacji, trudności odtworzenia i częstotliwości. Priorytety dotyczą przejścia. Nie są zmianą oficjalnej tablicy. K1 oznacza Klaudiusza I, K2 asystenta, K3 domenę sportową, A2 interfejs, A3 skan i szkice, AL urządzenia, D decyzję Dyrektora. Przydział do potwierdzenia przez integratora.

|Nr i ryzyko|Odpowiedzialność|Próba i obserwacja|Warunek przejścia|
|---|---|---|---|
|1. P0 zdrowie i kontekst biegu|D, K1, A2|R07–13, E21. Do biegu dodaj tętno, kcal, ocenę i komentarz. W POLA133 sprawdź training_logs. W gaps133 ręczne hr i kcal trafiają do niezapisanych. Historyczne feel i oba komentarze nie wchodzą.|Jawny wykaz braków przed migracją. Nowa podstawa i zakres zgody przed jakimkolwiek importem.|
|2. P0 historia jedzenia|D, K1, K3|N07–10. Przenieś dzień z posiłkiem i ulubioną recepturą. nutrition_meals i nutrition_profiles mają los zostaje. Dziennik w One zaczyna inną historię.|Utrzymaj uprawniony dostęp do starych bilansów i informację o granicy historii.|
|3. P0 ciągłość kilometrów|D, K1|U06, S23–24, S29. Porównaj wariant historii i prywatny z migracja-porownanie.test. Trening Strava w historii nie powiększa licznika. Zgoda rankingowa i zamrożony wynik są poza mapą pól.|Przed wyborem pokaż oba bilanse, wynik wydarzenia oraz źródła. Nie naliczaj kopii drugi raz.|
|4. P0 trener i sprawy otwarte|K1, K3|T06–08, T12–13, CN1–8. Załóż prośbę zmiany, uwagę z tagiem i zgłoszenie. Mapa wyłącza sprawy, historię zmian i coach_athlete_notes. Notatka One nie ma sześciu tagów ani dawnego statusu zamknięcia.|Rozlicz sprawy lub utrzymaj ich obsługę. Nie przeklejaj prywatnych treści do pól współdzielonych.|
|5. P1 prywatne pliki|D, K1, A2|R11, S11–12, CM1–2. checks133 podaje nagrania obu stron i zdjęcia do przekładu. Zamiast odtwarzacza jest opis. Załącznik treningu pozostaje przy źródle.|Zachowaj stary magazyn i reguły usunięcia. Przetestuj pobranie przez autora i odmowę osobie postronnej.|
|6. P1 zapis rozszerzony|K1, A2|X01, X02 poniżej. Link z parametrem i czas ruchu mogą zniknąć z wyniku podziału bez ostrzeżenia.|Każde pole ma trafić do właściwego zapisu albo na listę pominiętych z przyczyną.|
|7. P1 skan i odporność na przerwę|A3, A2|R01–05, X03. Porównaj podgląd zdjęcia z formularzem, dodaj dwa odcinki i przerwij. Skan wymaga BM_OCR_LAB. Formularz nie przekazuje całego zestawu do szkicu.|Potwierdź odtworzenie edytowanych pól, anulowanie, brak drugiego zapisu i brak podglądu z innego konta.|
|8. P1 raport trenera|K3, A2|CP1–3, S15–17. Ustaw biegi 29 i 30 dni wstecz. Okno 28 dni różni się od ruchomego 30. Minimum tempa i średnia po wpisach nie są tempem spokojnym ważonym dystansem.|Nazwij okres i wzór, porównaj 7/30/90, zweryfikuj wysłanie raportu do skrzynki testowej.|
|9. P1 rutyna dnia|A2, K1, AL|R14, S13–14. Poprzedni widok wyświetla pogodę, w pierwsze.mjs:456 jawny komunikat niedostępności. Próba sygnału nie potwierdza push na telefonie.|Zachowaj działające przypomnienia do odbioru na urządzeniu, unikaj podwójnego wysłania.|
|10. P1 wyszukiwanie jedzenia|K3, A2, K2|N01–05. W starym nutrition.html wyszukaj po EAN, OFF, zdjęciu i składnikach. W One znalazłam bibliotekę i ręczny przepis. Nie udowodniłam równoważności wyszukiwania ani zdjęcia.|Porównać kod, brak wyniku, porcję i zatwierdzenie rozpoznania na atrapach usług. To ryzyko, nie potwierdzony błąd.|

Do decyzji pozostają także Radio, Wyzwanie, konkursy, Cegiełki, Wieża i szkolne drużyny. Nie uznawać pustej trasy za czynną grę. W starym kodzie biegus.html:16 odsyła do zawodnika, mapa-wyprawy.html:13 do akcji. Brak podstaw do odtwarzania usuniętej funkcji.

## Trzy czerwone próby

Uruchom z czystego katalogu One wskazanego SHA polecenie `node "$D/gaps133.mjs"`. Cztery kontrole dodatnie przeszły, trzy nie. Szczegóły w końcówce DOWODY133. X01 i X02 to luka w funkcji kontraktowej, bez dowodu utraty faktycznie zapisanych biegów. W kodzie 1.3.3 bezpośredni import podziel z tego modułu znalazłam w integralnosc-sportowa.test, a nie w każdym kanale zapisu.

* **X01**. podziel w rozszerzony-trening.mjs odrzuca przykładowy link HTTPS z parametrem i zwraca puste niezapisane. Sam filtr jest potrzebny. Oczekiwane ostrzeżenie bez wartości linku. Próba kontrolna z adresem bez parametrów przechodzi.
* **X02**. Dla czasu całkowitego 1500 i ruchu 1421 funkcja rozpakowuje ruch, ale nie umieszcza go we wpisie ani w niezapisanych. Porównaj KONTRAKT-TRENINGU, wiersz o czasie ruchu. Nie podstawiać z automatu czasu całkowitego.
* **X03**. Kontrola statyczna listy w wpis-biegu.mjs:54. Do szkicu idzie siedem pól bez tempa i odcinków. Komunikat przy kalkulatorze potwierdza ograniczenie odcinków. To nie test fizycznej utraty danych. Tempo można przeliczyć z kompletu liczb. Przed zamknięciem B2B-03 sprawdzić także niekompletną edycję i powrót po zamknięciu procesu.

## Jedna historia w wielu widokach

Próba calendar133 korzysta z dwóch ról i jednej historii. Poniżej zakres obserwacji, wraz z ograniczeniami.

|Odczyt|Źródło i wynik|
|---|---|
|Dziennik, analiza, rekordy, prognozy|21 097 m w 7199 s. forma.zDziennika i rekordy.zestaw uznają półmaraton. checks133 porównuje dziewięć granic, nie dokładność modelu prognozy.|
|Kalendarz osoby i zespołu|kalendarz-osoby:26–29 zapisuje wykonanie w zrobione, zespół w wykonano lub bezpośrednio poza planem. Stara próba szukała metry na wierzchu i wypisała zero. Nowa znalazła dokładnie jedno wykonanie 21 097 m / 7199 s. W planie 8000, wykonanie 8130.|
|Dzisiaj, Wiesław, warsztat, podsumowanie tygodnia|29 227 m, 9500 s, obciążenie 658. Ekran pokazuje 29,23 km, rozmowa 29,2. To różne zaokrąglenia. Warsztat ocenia wykonanie jednej już wymaganej jednostki na 100%, plan podaje 1 z 7 i 6 przyszłych. zespol-trenera:295 wyjaśnia mianownik. Nie zgłaszam błędu rachunku.|
|Profil, odznaki, społeczność|Źródło Heritage, wybór do publikacji i źródło nagród mają 21 097 / 7199. Nie sprawdzono wszystkich opublikowanych wariantów ani dat każdej odznaki.|
|Miasto Dobra|21 097 m przed i po limicie w próbce. To licznik akcji, nie automatycznie suma tygodnia. Korekty i powtórki w testach Heritage i migracji.|
|CSV, komunikat i profil|eksport.mjs dodaje kolumnę ruchu. 1500 s w ruchu przy 1670 s ogółem daje 5:00 na 5 km. forma.punkty 38 wobec 42 w kontrpróbie bez ruchu. 119,98 i 120 minut pozwalają odzyskać 7199 i 7200 s. Konsumenci powinni wybierać po nagłówkach.|

## Zakres pomiarów

**161 pozycji** obejmuje 89 wierszy rozszerzonego rejestru Reality, 15 szczegółów warsztatu i komunikacji, 29 wejść w dwóch układach oraz 28 dodatkowych czynności i kontraktów. Razem 132 pozycje funkcjonalne i techniczne oraz 29 wejść. Pozycje podrzędne i przekrojowe mogą dotyczyć tej samej funkcji. 104 częściowe, 27 niesprawdzonych porównań, 22 braki w określonym zakresie, 6 równoważnych, 1 lepiej, 1 gorzej. Brak dotyczy także dawnego pola lub kontynuacji stanu, nie zawsze całego modułu. To otwarta lista, nie pełne pokrycie wszystkich użytkowników i platform.

Wiersze z wcześniejszego rejestru są przeglądem kodu z aktualizacją względem zmian od 2e62810f, nie ponownym przejściem każdej funkcji. Starsze wskazania numerów linii są pomocnicze. Przy konflikcie [mapa v3](POLA133.md) zastępuje v2. 123 tabele, z tego 22 według mapy dla One, 10 do historii, 51 pozostających, 38 technicznych, 2 sekretne. 251 pozycji kolumn dopuszczonych i 219 wyłączeń w mapowanych tabelach. To liczby pól, nie utraconych rekordów. Samo pole w paczce nie oznacza widoczności. Bez czytania rzeczywistych danych.

Czynność w D i W oznacza kliknięcie po przygotowaniu sesji. Bez przewijania i logowania. R03/R04 liczą dwie wartości wejściowe przy gotowym formularzu, nie klawisze ani końcowy zapis. Pierwsze BiegaMy uruchomiono w częściach, bez prawdziwego backendu. calc133 renderuje dawny trening i izoluje arytmetykę oryginalnych pól bez obsługi pozostałych zdarzeń. One dodatkowo działało z rzeczywistym lokalnym serwerem. W nieinstalowanym Chromium W sprawdza nagłówek po 300 ms po odłączeniu sieci, F5 po 400 ms. Brak nagłówka w tej chwili nie dowodzi trwałej awarii. D porównuje pierwsze nagłówki po F5, nie zawartość formularza. Urządzenia fizyczne, pełne konta starej aplikacji, zewnętrzni dostawcy, kompletność wszystkich grafik i migracja osoby produkcyjnej pozostają niesprawdzone.

## Release Doctor

[Podstawowa instrukcja](README.md). QUICK porównuje Git, rejestr, manifest, API, kontrakt bazy, wersję HTML, numer aktualizacji, wejście PWA, ikony, statyczne lokalne linki z dokumentu, wymagane pliki oraz sumy SHA-256 dla plików serwera. Kontrola importów dotyczy prostych statycznych odwołań. Nie jest pełnym przeszukaniem dynamicznych linków po zalogowaniu ani niezależnym podpisem manifestu.

Z dwóch czystych kopii, w katalogu produktu. D to absolutna ścieżka do .github/doctor na gałęzi narzędzia. L to czysty katalog pierwszego BiegaMy. Potrzebne Node 24.12.0, zależności One, Chromium z Playwright, Python, PostgreSQL dla próby S28. W historii Git musi być również commit nominacji. Katalog raportu i plik obserwacji mają być nowe.

```bash
S=50cdf1ccb0f2f9414a4f47531252896050dcc9ca
export DOCTOR_REGISTRY=c26bd6a19c52c076313f540836af1a1dce5f6a26
export TZ=Europe/Warsaw BM_FILM=0 PYTHONDONTWRITEBYTECODE=1
node "$D/doctor.mjs" QUICK "$S" "$PWD" ../kontrola
node one/convergence/siec.mjs -- python3 "$D/browser133.py" ../klient.json
node "$D/installation.mjs" ../kontrola ../klient.json
```

Ostatnie polecenie zwraca kod 1 przy brakach. Czytelny raport to instalacja.txt, techniczny to instalacja.json z referencją, a index.html i report.json pokazują wyniki prób. browser133 uruchamia drugi serwer w izolacji z tym samym SHA i odczytuje DOM. Nie mierzy prywatnego komputera. AL może przekazać JSON z obserwacjami jednej stacji pod kluczami Centrum, Serwer, Przeglądarka, PWA. Każdy przekazuje sha, version, sequence, api. Poza Centrum wymagany build, dla PWA także files z SHA-256 faktycznie odczytanych bajtów cache według ścieżek manifestu. Bez tokenów i treści użytkownika. Nie kopiować wzorca do obserwacji. Brak odczytu jest jawny. Narzędzie porównuje uruchomienie z wybraną referencją, nie wyszukuje samo instalacji na dysku. Sam raport stacji nie zastępuje niezależnych dowodów RELEASE.

|Przebieg lokalny|Rezultat|
|---|---|
|Doctor d8d1e596|119/119 testów własnych. QUICK 4/4 w 13,715 s. Pierwszy start z niezatwierdzoną macierzą prawidłowo odmówił przed testami, powtórka z czystego drzewa. 150 plików i 23 wejścia. Serwer oraz Chromium zgodne. Fizyczne Centrum i PWA NIE SPRAWDZONO.|
|DAILY na poprzednim narzędziu 020f33bc, ten sam produkt|11/11 grup w 272,273 s. W tym konta, telefony, offline, trasa-tydzien oraz RC2-12 normal STABLE na Linux. Nie potwierdza Windows. 63 to rozmiar listy, nie liczba wykonanych tu prób Chromium.|
|Pierwsze BiegaMy|198/198 w wybranych testach lokalnych, w tym testy DOM na atrapach.|
|One|313/313 w grupie przekrojowej i oddzielnie 107/107 w uzupełniającej.|
|S28|4/4, w tym PostgreSQL → paczka → dwukrotny import i rozliczenie.|
|rules.mjs historyczne|13/19. Cztery odczyty trafiły w kolumnę ruchu zamiast tempa, jeden oczekiwał 5:34, ostatni oczekiwał utraty sekundy. Zachowano oryginał.|
|checks133|19/19 przy odczycie nagłówków i wymaganiu poprawnych sekund. Bez kasowania poprzedniego wyniku.|
|gaps133|4/7, trzy otwarte powyżej.|

Wyników nie sumować. Nie wykonywałam tu pełnej bramki wydania, pracy Janusza ani odbioru produkcyjnego. To rozpoznanie kosztu przejścia i narzędzie techniczne. O integracji decyduje Klaudiusz I.

### Odtworzenie wybranych prób

```bash
node "$D/reality.mjs" "$L" "$PWD" "$S"
node "$D/cele.mjs" "$S"
node "$D/checks133.mjs"
node one/convergence/siec.mjs -- python3 "$D/calc133.py" "$L" "$PWD"
for name in day133 mobile133 calendar133; do
  node one/convergence/siec.mjs -- python3 "$D/$name.py"
done
node --test --test-timeout=180000 --test-concurrency=2 $(ls one/*.test.mjs | grep -E 'integralnosc-sportowa|czeslaw-kontrakty|coach-pro|migracja|heritage-|kalendarz-osoby|forma-analiza|komunikacja|zywienie|dziennik-jedzenia|panel-zespolu|convergence-usuwanie|convergence-intervals|convergence-fit|odznaki|beta-odczucia|profil-porownanie|tydzien')
node --test --test-timeout=180000 --test-concurrency=2 one/{teczka,zawody,plan-na-zegarek,narzedzia-sportowca,operacje-planu,beta-plan-wykonanie,beta-prawda,beta-readiness,czeslaw-wiedza,alpha/mobile/plan-offline,alpha/mobile/szkic,alpha/mobile/mobile}.test.mjs
(cd "$L" && node --test --test-concurrency=2 tests/blizna-{356,357,358,359,360,361,362,363,364,365,366,367,368,369,370,371,374,375,376,377,378,543,87,99,508,520,606d}-*.test.js tests/odznaki.test.js)
node "$D/gaps133.mjs"
```

🔵 ASTRA CLOUD I — PRODUCT PARITY & RELEASE DOCTOR
