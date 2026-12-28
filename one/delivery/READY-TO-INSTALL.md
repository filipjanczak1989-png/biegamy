# Gotowość instalacji • przekazanie PA3-02

Odczyt stanowiska z 29.12.2026. Rejestr sprawdzony na 2f90fa27b03910d5b4f31a9a76145752a083b4e8. Ten zapis nie zmienia nominacji ani werdyktu.

## Co uruchamia Centrum

Skrót Windows BiegaMy Centrum prowadzi przez WScript do BiegaMy Centrum.vbs w dotychczasowym worktree centrum-ii. Główny przycisk czyta rejestr integratora. Jedyny wyjątek dla 6dc69308bc083f9a7c6237d6fa47b196776a35fe (1.0.2, sekwencja 3, BLOCK) pozwala na próbę syntetyczną. Bez prawdziwych danych. Starszy manifest lokalny podawał 1.0.0 i 1. Zachowano go i przygotowano rejestr.json z metadanych tego samego commita. Aktualny rejestr nie nominuje kandydata. 435b9ed0 i ea8fa7f424daedb1ae213eaa5b138ef66a346fa4 są odrzucone, dacf4d5c zastąpione. W razie różnicy między opisem STAN i rejestrem blokuje rejestr. Wersja robocza 1.3.1, sekwencja 10, ma osobny katalog pa2-2f90fa27, kontrolę 42 składników offline bez błędów. Bez uruchomienia jako domyślna i bez migracji.

Zachować Centrum, pa-6dc69308, przygotowaną kopię, oddzielne katalogi Personal i PersonalII, studio, profile Chrome, kopie i środowiska qa-python i vosk-pl. Katalogi centrum-0227839df1ce, centrum-1ef0d28e6b91, centrum-3024ab445d44, PF, GC, RC, RA, World, HPL, Mobile i wcześniejsze pa2 traktować jako historyczne lub pomocnicze. Nie usuwać bez sprawdzenia zależności, zmian i baz. Przy przeglądzie jeden skrót projektu na pulpicie. Nie potwierdzono zainstalowanej PWA. Katalog przeglądarki nie dowodzi instalacji.

Sprawdź aktualizacje pobiera rejestr bez przełączania sesji. Zakończ pracę i otwórz Centrum ponownie po zmianie rejestru. W szczegółach widać historię, stan odbioru i opis rozwoju. Dostawa wymaga zaufanego źródła, pełnego SHA, zgodności kontraktu, kontroli na dysku, osobnej kopii i profilu, zasobów, miejsca na kopię danych, zgodnego API i bazy. Przed zmianą wyklucz aktywny trening, zapis, synchronizację, rozmowę i niezapisany formularz. Dopuszczenie obsługuje integrator. Nieznany kod dopuszczenie.mjs albo wydanie.mjs wymaga przeglądu. Brak zgody nie pozwala użyć danych. Nie ma automatycznej instalacji 1.3.1 ani przełączania baz.

Powrót po próbie kandydata • zakończ próbę i wybierz URUCHOM BIEGAMY z bieżącego rejestru. Nie otwieraj starszą aplikacją bazy po migracji. Jeśli integrator wycofa bieżące wydanie, poczekaj na zgodną zmianę rejestru i użyj jego wcześniejszej osobnej kopii danych. Cofnięcie samego Centrum przez opiekuna • po zakończeniu sesji zachowaj bieżący commit i konfigurację, przywróć tylko one/delivery z poprzedniego checkpointu dd99d16f9bba67ca989af435d4a84202207dfa0b na czystej gałęzi naprawczej, sprawdź rejestr przed startem. Nie cofaj zatwierdzeń ani profilu Chrome. Przy różnicy zasobów zapisz pracę, skorzystaj z aktualizacji One, zamknij okno i ponownie uruchom. Jeśli nadal brak zgodności, wstrzymaj odbiór. Bez czyszczenia danych.

## Telefony • dopiero po odblokowaniu

1. W Centrum wybierz Połącz telefon i swoje konto. Każdy telefon wymaga własnego jednorazowego zaproszenia. Zeskanuj je po potwierdzeniu serwera i HTTPS. Nie akceptuj ostrzeżeń certyfikatu. Potwierdź właściciela.
2. [Android Chrome](https://support.google.com/chrome/answer/9658361?hl=pl&co=GENIE.Platform%3DAndroid) • menu → Dodaj do ekranu głównego → Zainstaluj. Sam skrót nie wystarcza.
3. [iPhone Safari](https://support.apple.com/guide/iphone/open-as-web-app-iphea86e5236/27/ios/27) • Udostępnij → Do ekranu głównego → Otwórz jako aplikację internetową → Dodaj.
4. Android PWA i iPhone PWA oddzielnie • zamknij kartę, uruchom ikonę, sprawdź nazwę, tryb aplikacji, właściciela, wersję, plan i dziennik. Jeśli sesja z Safari nie przeszła, użyj nowego zaproszenia zgodnie z kontraktem integratora. Powtórz po restarcie i bez sieci. Po odzyskaniu łączności zapisz pracę, sprawdź aktualizacje w One i potwierdź wersję oraz oba zapisy bez reinstalacji. Nie usuwaj ikony ani pamięci w celu naprawy.

### Czy komputer musi działać?

Model domowy, przewidywane wymagania do sprawdzenia po kwalifikacji. Żadne z tych pól nie oznacza odbioru telefonu. S wymaga dostępnego serwera, L wymaga uprzednio zapisanej i dopuszczonej kopii offline, – brak drogi do serwera. L nie obiecuje dostępu. Głos dodatkowo wymaga zgodności urządzenia i zgód. Wiersze B–E zakładają brak dostępu do serwera, sam brak internetu przy zachowanej sieci lokalnej może pozostawić wariant A.

|Stan|Logowanie|Plan|Dziennik|Dodanie|Historia|Sync|Tekst|Głos|Społeczność|Aktualizacja|
|---|---|---|---|---|---|---|---|---|---|---|
|A dom, serwer działa|S|S|S|S|S|S|S|S|S|S|
|B uśpiony PC|–|L|L|L|L|–|–|–|–|–|
|C poza domem LTE|–|L|L|L|L|–|–|–|–|–|
|D bez sieci|–|L|L|L|L|–|–|–|–|–|
|E restart bez serwera|–|L|L|L|L|–|–|–|–|–|
|F powrót i potwierdzony serwer|S|S|S|S|S|S|S|S|S|S|
|G restart Windows|jak B do startu bramy, potem A|L→S|L→S|L→S|L→S|S po starcie|S po starcie|S po starcie|S po starcie|S po starcie|

Nie zakładaj trwałości wpisu offline bez potwierdzenia synchronizacji. Sprawdź liczbę zapisów po powrocie.

## Protokół dla Klaudiusza, Astry I i III

- LAN-01 pozostaje BLOCK. Wyłącznie lokalnie po jednorazowym parowaniu zapytanie POST /v1 typu wejscie, q.typ dostawcy zwraca osobyProbne z polami logowania. Bieżące 6dc69308 • potwierdzono ponownie w próbie obu kont. 2f90fa27 • przegląd one/zywe/brama.mjs, bez wykonania przez sieć. Potrzebne serwerowe powiązanie sesji z tożsamością bez przesyłania poświadczeń i bez listy laboratoryjnej. Po dostawie zmienić asercję identyfikacji na uzgodniony endpoint bieżącego profilu. Brak pola laboratoryjnego sam nie wystarczy. Przetestować listę dozwolonych pól, logi również po odmowie, ponowienie zaproszenia, odwołanie, limit czasu, izolację API, PWA i brak sekretów w historii. Obecna próba świadomie oczekuje starego formatu tylko do reprodukcji. W nowym formacie nie odblokuje dostępu automatycznie.
- Próbę lokalną uruchamia Połącz telefon → Sprawdź parowanie po zamknięciu One. Zweryfikowany zestaw nazwy domowej zamiast zależności od adresu IP. Tylko loopback, kontrola hosta i podpisu bez instalacji CA. Test 6dc69308 • Filip 4220 ms, Kasia 3863 ms. Odmowa obcego origin i ponowienia, kontrola cookie Secure, HttpOnly, SameSite Strict, SHA, API, dwa różne cookie i odseparowane wybory kont, odłączenie jednej sesji przy działaniu drugiej, ponowne połączenie i odmowa po cofnięciu. Osobno symulowany zegar parowanie • zaproszenie 120 s, sesja 3600 s. Brak dowodu izolacji całej historii i przeglądu wszystkich logów. Bez kodów dla telefonów.
- Centrum oczekuje od integratora i Astry III autoryzowanego stanu per sparowana sesja, bez identyfikatora sprzętu i danych logowania. Potrzebne konto testowe, SHA klienta, build, API, SHA serwera, czas potwierdzenia po stronie serwera, potwierdzony tryb standalone, stan aktualizacji i powody odroczenia. Propozycja • po 60 s bez sygnału tylko ostatni kontakt z datą, po odwołaniu bez statusu online. Bez aktualnego potwierdzenia nie ma zgody na wymianę. Aktualizację i obsługę szkiców realizuje One. Wymagany test z trybem offline, ponowieniem tego samego zapisu, zachowaniem preferencji i powrotem do poprzedniego zgodnego builda.
- Release Doctor • lokalna kopia report.json w BiegaMy-Delivery/centrum-ii/doctor w profilu systemowym. Odczyt ograniczony do metadanych, do 2 MiB. Pola sha i product.sha muszą być zgodne. Oddzielne tool, started, mode i result. Inny produkt i wiek ponad dobę są oznaczane. Widok informacyjny bez zaufania do pochodzenia ręcznie skopiowanego raportu. Werdykt Janusza niezależny, nie zastępuje nominacji. Doctor 6e27f963c44fe02d023e478520f437d8069a9759 • station.mjs 7 prób środowiska poprawnych (ścieżki, brak katalogu, port, ponowne związanie, Python i plik Chrome). Nie uruchomiono FULL. Janusz III 649aff2abdf08c957ddf92a6ed7abaf88d41079d wymaga weryfikacji z Pythonem 3.12. Dotychczasowego panelu nie traktować jako odbioru III.
- Głos • 30 publicznych tekstów opartych wyłącznie na module wymowa z gałęzi integratora. Dla 8,2 km otrzymano „osiem przecinek dwa kilometra”, oczekiwane „osiem kilometrów i dwieście metrów”. Sprawdzić również 7,31 i 5,05. 21,0975 poprawne tekstowo. Po zmianie kodu zweryfikować nowy moduł przed zmianą przypiętego identyfikatora. Brak lokalnej poprawki wymowy. W Centrum wybierz Zaawansowane → Sprawdź głos Wiesława → głos i próbkę → Odsłuchaj lub Przerwij. Osobno uruchom rozmowę w One, świadomie naciśnij mikrofon, zapytaj o plan i potem o jutro. Porównaj transkrypcję, wysłanie, odpowiedź i rzeczywisty dźwięk. Potwierdź wyłącznie słyszaną odpowiedź. Telefon wymaga własnego głosu i odrębnej próby.
- Windows • próba Chrome bez widocznego okna 1366 × 768. Na 6dc69308 interfejs Centrum pokazał wersję bieżącą, ukrył kandydata i udostępnił panel telefonu oraz 30 próbek. Oba profile syntetyczne osobno, sprawdzono SHA przez wydanie.mjs, metadane, załadowany kod logowania i cztery moduły One, kontroler SW i 5 sum plików zapasowych Cache Storage. Kasia 14989 ms, 116 klatek, Filip 16331 ms, 177 klatek. Dzisiaj i znacznik Identity obecne, brak wykrycia starego panelu w tych próbach. Nie oznacza to zbadania każdego bajtu SW, API Identity ani długiej stabilności. Zdarzał się konflikt pierwszego odczytu. Centrum może raz wybrać Odśwież jedynie przed edycją w syntetycznych profilach, bez ponawiania zapisu. W obu końcowych próbach nie zaszła potrzeba ponowienia. Zgłoszenie backendowe pozostaje otwarte.
- Wcześniejszy egzamin ea8fa7f4 przed wycofaniem • BM_AWARIE=1, egzamin.py wiersz 66 oczekiwanie .pf-view 12 s po wyborze Filipa, przebieg przerwany po 132,28 s. Nie wykonano całego A → B → C → B na manifestach demonstracyjnych. Nie jest to aktualizacja Git. proba-szkicu.py wiersz 72 • Kasia, 7,31 km i 43 min, komunikat o godzinie, brak kliknięcia zapisu, 604,55 s całego przebiegu. Nie potwierdzono trwałości przez 310 s. Nie zakładać przyczyny bez reprodukcji. Powtórzyć na nominacji.

## Decyzje i egzamin po nominacji

A. Wykonane bez zmian sieci • przegląd stanowiska, przygotowanie kopii, diagnostyka, dwie lokalne sesje, instrukcje. Tryb oszczędny • jeden profil na raz, Vosk na żądanie, bez równoległych odbiorów. Ostrzeżenie poniżej 500 MiB nie jest gwarancją powyżej tego progu. Obserwacja po 10, 30 i 60 minutach w osobnym spokojnym oknie, po zgodzie na realną sesję. Nie zamykać procesów użytkownika.

B. Po zdjęciu blokad wybrać jedną drogę. Preferowany prywatny serwer PA3-04b z kontrolą dostępu, odwołaniem sesji, zaufanym HTTPS i odzyskiwaniem. Uniezależnia od PC, wymaga utrzymania i decyzji o lokalizacji danych. Niczego nie zamówiono. Alternatywa domowa wymaga osobnego zatwierdzenia.
1. Rezerwacja DHCP i rekord lokalny w routerze, jeśli obsługiwany. Alternatywa • zarządzany lokalny DNS i stała dzierżawa, dodatkowy punkt awarii. Błędny rekord kieruje na zły host. Cofnięcie przez przywrócenie poprzedniego DNS i usunięcie tylko wpisów projektu.
2. Wyłącznie potwierdzona domowa sieć jako prywatna oraz jedna reguła dla konkretnego programu bramy, TCP 8443, profil prywatny i lokalna podsieć. Ryzyko udostępnienia usługi domownikom oraz aktywacji istniejących reguł prywatnych. Wycofać regułę, przywrócić profil, zatrzymać bramę. Bez przekierowań. Bez zgody wyłącznie próba na komputerze.
3. Jeżeli potrzebny prywatny urząd certyfikacji, przed zaufaniem porównać odcisk poza kanałem instalacji. Zaufanie może obejmować inne strony podpisane przez ten urząd. Cofnięcie na Androidzie przez usunięcie konkretnego certyfikatu użytkownika, na iOS przez wyłączenie pełnego zaufania i usunięcie profilu. Bez zaufania brak instalacji przez tę bramę. Nie ignorować ostrzeżeń.

C. Egzamin 1.3.1 czeka na nominację. Dla każdego kroku zapisać datę, SHA i dowód bez treści prywatnej. Wszystkie poniższe kroki dla 1.3.1 pozostają niezaliczone.
- 01–06 skrót, SHA, start One, wersja klienta i serwera, Filip, Kasia.
- 07–11 Identity, Dzisiaj, rozmowa, HTTPS i ponowna kwalifikacja LAN-01.
- 12–15 dwie zgody na parowanie, instalacja obu aplikacji, restart.
- 16–20 dwa niezależne treningi, izolacja, plan offline, aktualizacja bez reinstalacji, zachowanie danych.
- 21–23 uzgodniony restart Windows, ponowne połączenie i powrót do poprzedniej wersji.

ASTRA LOKALNA • OPERATION READY TO INSTALL • Windows, Centrum i urządzenia fizyczne
