# BiegaMy • Pocket II

Jeden lokalny pakiet ONE BUTTON IV z widokiem Pocket. Wyłącznie konta próbne i dane przykładowe. Bez klucza, zewnętrznego modelu i opłat.

## Windows

1. Rozpakuj cały katalog. Zainstaluj Node.js 24 LTS i aktualny Chrome. Uruchom Start.cmd. Zostaw konsolę otwartą. Jeśli domyślną przeglądarką jest inny program, otwórz adres z konsoli w Chrome na tym samym komputerze.
2. Naciśnij **Test głosu**. Nie potrzebujesz dostępu do mikrofonu. W **Głos i tempo** wybierz dostępny głos, ustaw tempo od 0,70× do 1,30× i głośność od 0 do 100%. Przetestuj ponownie. Zmiany dotyczą następnego odczytu. Wartość 0 wycisza.
3. **Porozmawiaj** rozpoczyna lokalny nasłuch, jeżeli Chrome go obsługuje i ma polski pakiet rozpoznawania mowy. Ten sam przycisk przerywa odpowiedź lub kończy rozmowę. W słuchawkach można świadomie włączyć przerywanie głosem w ustawieniach profilu.
4. **Wolę napisać** działa bez mikrofonu. Odpowiedzi są domyślnie czytane, jeśli dostępny jest lokalny lektor. W Głos i tempo można wyłączyć odczyt po pisaniu. Enter wysyła, Shift+Enter wstawia nowy wiersz.
5. **Portret A** przełącza na Poranek. **Portret O** przywraca obecny portret. Zmiana dotyczy tylko wyglądu. Lite pozostawia nieruchome usta i ogranicza przejścia. Można go wymusić przyciskiem lub dopisując #lite do adresu.
6. **STOP** przerywa rozmowę i wysyła żądanie zatrzymania. To laboratorium bez połączenia z zegarkiem. Zawsze sprawdź stan treningu na urządzeniu. W razie utraty łączności pozostaw kartę otwartą. Powrót z ekranu STOP ponawia niedoręczone żądanie przed kolejną turą.

## Dlaczego jest cicho?

- Brak Adama lub Pauliny oznacza, że przeglądarka nie udostępnia danego polskiego głosu lokalnie. Dodaj go w ustawieniach mowy Windows i ponownie otwórz Chrome. Na telefonie sprawdź ustawienia zamiany tekstu na mowę. Pakiet nie dostarcza głosów Microsoft.
- Głos i mikrofon są niezależne. Brak lokalnego rozpoznawania polskiego nie blokuje próby głosu ani słuchania odpowiedzi po wpisaniu pytania.
- Sprawdź poziom głośności, wyciszenie karty, systemowe wyjście audio i opcję czytania. Jeżeli lektor nie zacznie, przerwij odczyt przyciskiem rozmowy i wybierz inny lokalny głos. Przeglądarka nie potwierdza, czy fizyczny głośnik był słyszalny.
- Słuchanie, oczekiwanie w ciszy i świadome milczenie to odrębne stany. Brak ruchu ust w Lite lub przy systemowym ograniczeniu animacji jest zamierzony.

## Integracja

Punkt wyjścia Pocket 99c93796fa7861306517798ab3db68a0b6059eff. Weryfikacja IV na nominacji 871b44ffbeca7209ba9b59f69a99fa7d5c2b9c6f. Pakiet używa potomka 070f6998e73eccab62eb9b8aeb73efefa3233ebb z poprawkami obecności klienta W4-02 i Sports Brain 67146665e0d85b10174ae219f1a2d5cbebb2696f. Pliki core są kopiowane bez modyfikacji. Widok jest osobny od kopii Alive w dostawie IV.

Własny punkt wejścia uruchamia lab, portySportsBrain, dusza, pamiecHttp, symulator3 i limity IV. Wybór symulatora jest stały. Nie uruchamiaj samych modułów core. Dane laboratoryjne trafiają do %LOCALAPPDATA%\.BiegaMy-PocketIV\synthetic.db. Wersja nie przenosi profili III. Historia w DOM znika m.in. po zmianie karty. Nie jest bazą pamięci. Zmiana portretu nie przeładowuje strony. Ustawienia głosu dotyczą otwartej strony.

Sterownik rozmowaGlosowa, łącze lacze, uchoChrome i ustaChrome pochodzą z Cloud III. Test i odpowiedzi tekstowe poza nasłuchem wywołują tę samą instancję usta.mow. Port zdania w expression.mjs przekazuje rate i volume, reaguje na start, boundary, pause, resume, end oraz error. Spóźnione zdarzenia po przerwaniu są pomijane. Gdy brak granic słów, zostaje jeden akcent na rozpoczęcie zdania. W4-01 usuwa stan oczekiwania przy unieważnieniu i sprawdza właściciela tury przed zmianą widoku.

Z repozytorium wykonaj node build.mjs ŚCIEŻKA_DO_CZYSTEJ_BAZY_IV NOWY_KATALOG. W pakiecie uruchom node server.mjs na Linuxie lub Start.cmd w Windows. W trybie programisty node server.mjs ŚCIEŻKA_DO_BAZY akceptuje oba punkty z versions.mjs. Testy Python Playwright oczekują LAB z adresem instancji, AXE_JS ze ścieżką do axe.min.js oraz Chromium. Do testów weryfikujących pamięć używaj czystego LOCALAPPDATA.

🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE
