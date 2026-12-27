# Director II • odbiór Windows 27.12.2026

Kandydat laboratoryjny, Beta BLOCK. Centrum 4e0afe52ac6c269fd841751d6ec85b428f50b48c, One a968181ff6e692263850999888f982d21c990091, Voice PL 52a93b2047d0eab1980eb9e5522c2156f8099b9b. Poprzednie sekcje poniżej są historyczne. Nie używać obsada-director.mjs w Director II. Kasia ma własne konto.

## Odtworzenie dla integracji

Obok centrum-ii umieścić czyste kopie wskazanych SHA w pf-a968181f i pf-glos-do-integracji. Node 24.12.0, Three 0.180.0. W One wykonać node one/instaluj.mjs i node one/product-first/director.mjs --przygotuj zgodnie z DIRECTOR.md. Używać własnej przestrzeni BiegaMy/Product-First-Director-II/studio w LOCALAPPDATA, bez baz GC IV. Tylko przy pierwszym założeniu, przy wyłączonym serwerze i BM_ZYWE wskazującym ten świeży katalog, z Centrum wykonać node one/delivery/ulica-pf.mjs. Zachowuje kopię konfiguracji przed aktywacją. Powrót przez poprzednie wydanie ffaa4a8f. Starsze katalogi pozostają na dysku.

Centrum sprawdza SHA i 42 składniki, ładuje przypięte skrótami moduły Voice PL wyłącznie w zarządzanym Chrome dla lokalnego origin. Port BM_GLOS_LOKALNY działa w głównym czacie. Zwykłe uruchomienie Director.cmd poza Centrum nie dołącza tego adaptera. Po restarcie świadomie ponowić zgodę na odczyt. Brak trwałego zapisu preferencji urządzenia w zmiennym origin. Bez mikrofonu, bez zdalnego ASR. Pakiet pl-PL wymaga pobrania w ustawieniach głosu i potwierdzenia użytkownika.

## Dowody

- Windows, 42/42, Centrum 11/11 (produkt, start-centrum, centrum), mowa.test.mjs 20/20, product-first.test.mjs 2/2. Testy celowane. Widoczny Chrome ze skrótu BiegaMy Centrum, serwer i klient a968181f, SHA-256 pierwsze.mjs 37705cd71208a99ae522ccc6e96baa38d17d99ed309132e72ccd59c048f4b3b1. Dzisiaj, SW, głos PL i adapter potwierdzone. Chrome headless przy pierwszym odczycie głosów zwrócił pustą listę, dodano oczekiwanie. Po restarcie Microsoft Adam wybrany, Paulina dostępna.
- Osobne konta, syntetyczny bieg 12 grudnia, po 20 km, licznik Świetlików 815170 → 855170 m. Filip dziś 5,5 km, Kasia mobilność. Sprawdzono znajomość, kalendarz, medale, Ulicę Fabianka, zmianę na trenera i właściciela, powrót do zawodnika. Brak odbioru zapisu nowego biegu i pełnego profilu rekordów. Ja u Kasi nadal 403 przy obu flagach. Sprawdzić warunek bm w identity-db.mjs wobec swietlik. Bez obejścia.
- Próba Chrome w głównym czacie. Pierwszy test po powitaniu omyłkowo naciskał Tekst. Powtórka ze Stop według etykiety, po zmianie roli i po wyjściu z czatu brak odtwarzania i kolejki. Poniżej start TTS od zlecenia, bez pomiaru odsłuchu i bez STT dla każdego wiersza. Ocena treści według ekranu, bez pełnej walidacji dziennika. Surowe wyniki syntetyczne tylko lokalnie w Product-First-27.

|Pytanie|Rozumienie i odpowiedź|TTS ms|
|---|---|---:|
|Cześć Wiesiek.|Powitanie trafne|1179|
|Jak mam na imię?|Filip, trafnie|92|
|Co dzisiaj biegam?|5,5 km zgodne|104|
|A jutro?|8 km, zachowany kontekst|205|
|Ile kilometrów zrobiłem wczoraj?|19 km, zgodne z ostatnim wpisem|99|
|Ile przebiegłem w tym tygodniu?|54,3 km, sumy nie przeliczono niezależnie|106|
|Jak mi poszedł ostatni trening?|Rozpoznał bieg, zbędna klasyfikacja jako zdrowie|92|
|Kiedy mam następny mocniejszy trening?|Błąd, spokojny bieg zamiast mocniejszego|94|
|Pokaż mi mój plan.|Do końca tygodnia, 5,5 km|98|
|Czy mogę przesunąć trening na czwartek?|Rozpoznał własny plan, bez zatwierdzenia zmiany|133|
|Co się wtedy zmieni?|Utracony kontekst zmiany, odpowiedział że nie wie|201|
|Pokaż ostatni trening.|26 grudnia 19 km|236|
|Jaki mam rekord na 10 kilometrów?|43:35, bez niezależnej kontroli rekordu|115|
|Co w ogóle potrafisz?|Opis możliwości|95|
|Powiedz jakiś dowcip.|Dowcip na żądanie|204|

Normalizacja prób sportowych poprawnie rozwija dystanse, tempo, interwały, moc, RPM i bpm. Godzina w czasie trwania bez słowa jedna. Do poprawy forma „o godzina 16 40”. Odsłuch, mikrofon i telefony czekają na osobny odbiór.

🟠 ASTRA LOKALNA
OPERATION PRODUCT FIRST
Wiesław, przemów!
Wersja Centrum: 4e0afe52
Wersja Director II: a968181f
Wersja Voice PL: 52a93b20
Synteza mowy: 15 startów
Rozpoznawanie mowy: pakiet do pobrania
Stan aplikacji: otwarta w Chrome
Następny krok: odsłuch i lokalny pakiet PL.

# Product First Director • 27.12.2026 • Windows

Astra Cloud I i II — odbiór laboratoryjny, BLOCK dla Bety. Poniżej tej sekcji pozostawiono poprzedni odbiór fe62012a. Nowy katalog pf-c673966a, czyste One c673966af5fbdacbf8f79486548adbfb817a76ef. Centrum 969c7589ed142889d189403b7efe4880556ce985. Stabilne ffaa4a8f bez zmian. Powrót przez zwykły start One w Centrum. Nie przenosić baz.

- Przygotowanie jak w one/product-first/DIRECTOR.md z BM_DIRECTOR_HOME ustawionym na LOCALAPPDATA oraz BM_ZYWE na BiegaMy/Product-First-Director/studio wewnątrz tego katalogu. W nowej instalacji przed generowaniem obsady użyć NODE_OPTIONS z --import wskazującym URL pliku one/delivery/obsada-director.mjs w Centrum. Konto ania ma nazwę Kasia, role bez zmian. Konfiguracja ulicy tylko w nowej bazie przez ulica-pf.mjs. Głos z osobnej gałęzi codex/astra-product-first-voice-pl 52a93b2047d0eab1980eb9e5522c2156f8099b9b przez adapter Centrum. Odczyt prywatny tylko lokalny i po włączeniu.
- 11/11 testów Centrum (produkt, start-centrum, centrum) poleceniem node --test --test-concurrency=1 z odpowiednimi plikami .test.mjs w one/delivery. Restart serwera i zgodność panel.mjs, pierwsze.mjs, widok-czeslawa.mjs. Z dotychczasowego skrótu i POST produkt po kontroli sesji, Origin i rewizji widoczny Chrome potwierdził klienta c673966a, moduł 37705cd71208a99ae522ccc6e96baa38d17d99ed309132e72ccd59c048f4b3b1, dzień i głos. SW w pierwszym widocznym starcie false, w ponownym teście Chrome headless true. Nie potwierdzono offline.
- Chrome headless przez laboratorium z rc2.mjs. Filip 5,5 km w planie, Kasia syntetyczny wynik 14,8 km. 12 wpisów, Kasia widzi Filipa jako znajomego, 31/131 widocznych odznak Kasi, kalendarz i Ulica Fabianka otwarte. Widok analizy otwarty. Pierwsze szybkie przejścia w trakcie aktualizacji nie otworzyły Ulicy i okna dodawania. Po odczekaniu Ulica działa, Dodaj z Dzisiaj otwiera dialog. Bez zapisu treningu. Jezioro otwiera panel World, brak potwierdzenia renderowania gry i przejazdu. Wspólne wydarzenia niezweryfikowane.
- Wiesław odczytał plan w czacie. Pierwsza próba jeszcze w przygotowaniu po 3,9 s od pytania. Druga próba potwierdza start syntezy po 3795 ms od zlecenia TTS. Bez fizycznego odsłuchu i bez mikrofonu. Rozpoznawanie lokalne pl-PL wymaga pakietu. Brak odbioru telefonów, bez dostępu LAN.
- Błąd do integracji — Ja z profilu Kasia lub Filip pomimo data-soul i data-identity zwraca komunikat o dostępie, HTTP 403 u Kasi. Sprawdzić ograniczenie bm w one/miasto/identity-db.mjs wobec swietlik w Director. Zachować kontrolę organizacji. Zrzuty lokalne Director-Dzisiaj.png, Director-Ja.png i Director-Wieslaw.png w Product-First-27.

🟠 ASTRA LOKALNA
OPERATION PRODUCT FIRST
One App, One Wiesław
Wersja Centrum: 969c7589
Wersja One: c673966a
Stan głosu: zdarzenie startu
Stan mikrofonu: wyłączony
Stan telefonu: bez odbioru
Status: laboratorium, BLOCK dla Bety
Następny krok: uzgodnić obsługę Identity w organizacji Director.

# Product First • odbiór Windows 27.12.2026

Wspólne One fe62012ae215f28e3bd01ed5c944da86a718389f, status BLOCK dla Bety. Centrum 25abba909d58fda4d46c1a4e60abab91a3362783. Lokalny adapter mowy z c96a0da3, bez publikacji historii konfiguracji sieci domowej. Żadna z tych wersji nie zmienia nominacji ffaa4a8f. Poprzednie wydanie ma własny katalog i dane. Zamknięcie okna PF zwalnia blokadę.

## Odtworzenie
- Osobny checkout PF w pf-fe62012a obok centrum-ii. Node 24.12.0, Three 0.180.0. Przygotować lokalne zależności zgodnie z one/PRODUCT-FIRST-MAPA.md. Wymagane 39 składników, czysty Git, kontrola manifestu, serwera i klienta.
- W nowym katalogu danych BiegaMy-Delivery/pf-fe62012a w LOCALAPPDATA, jako BM_ZYWE, uruchomić one/zywe/start.mjs --przygotuj z NODE_OPTIONS=--import=<file URL do one/delivery/obsada-pf.mjs w Centrum>. Nie przenosić żadnych baz. Obsada syntetyczna mapuje nazwę konta ania na Kasię. Identyfikator i uprawnienia pozostają te same. Po zbudowaniu pierwszej historii przygotować konfigurację ulicy poleceniem node one/delivery/ulica-pf.mjs z Centrum przy tym samym BM_ZYWE, tylko w świeżym katalogu. Zostawia stan.json.przed-soul. Nie powtarzać na bazie użytkownika.
- Moduły mowa.mjs i wymowa.mjs umieścić w mobile-ffaa4a8f/one obok Centrum zgodnie z glos-pf.mjs. Kontrola SHA-256 przed użyciem. Adapter przez BM_GLOS_LOKALNY działa tylko na głównej stronie lokalnego okna zarządzanego przez Centrum. Nie jest częścią upstreamu ani mobilnego klienta. Rozpoznawanie tylko processLocally, brak pakietu oznacza brak mikrofonu. W Chrome wykryto Adam i Paulina, dostępność rozpoznawania pl-PL downloadable. Nie instalowano pakietu, nie uruchamiano wejść audio lub wideo.
- Testy Centrum: node --test --test-concurrency=1 one/delivery/produkt.test.mjs one/delivery/start-centrum.test.mjs one/delivery/centrum.test.mjs. 11/11. Windows, Chrome. Kilka uruchomień przez laboratorium i jedno z produktem otwartym w zwykłym Chrome przez skrót Centrum i jego chronioną akcję. Nie potwierdzono telefonu. Wi-Fi Public, brak nasłuchu 8443. Bez zmiany zapory ani zaufania certyfikatów.

## Do integracji
- Cloud I • PF-ID-01. Filip lub Kasia, Dzisiaj → Ja. Oczekiwano historii. Otrzymano 403 z /v1 i komunikat o dostępie. HTML ma data-soul i data-identity, stan.ulica ma siec, soul i identity. one/miasto/identity-db.mjs wymaga org bm przy studiu swietlik. Potrzebny zatwierdzony kontrakt organizacji i test izolacji. Nie usunięto kontroli. Świeże tabele, bez opublikowanych profili.
- Cloud II • „Ja” przejściowo wyświetla „Mój tydzień” podczas ładowania. Pierwsze kliknięcie czatu przy przejściu po logowaniu raz nie pokazało głosu. Po rejestracji Page.enable i ponowieniu testu działał. Pierwsza próba wyboru Kasi błędnie szukała etykiety Zawodnik przy jednej roli. Naprawione przez użycie Wejdź. Pierwsza próba sprawdzenia globalnego adaptera zakończyła się błędem Runtime.evaluate, poprawiono odczyt przez globalThis i weryfikację po logowaniu.
- Cloud III • z sekcji narzędzi otwarto Jezioro Świetlik, pokazany ekran FILIP · WORLD. Brak potwierdzenia renderowania pełnej trasy. Ograniczenia urządzeń bez zmian.
- Próbna baza syntetyczna powstała od zera. Generator obsłużył 1077 zdarzeń. Odczyt Heritage 21 relacji, 21 wpisów, 12 komentarzy. Otworzono aktualności i znajomych w obie strony. Brak próby wspólnego wydarzenia. Kasia 31 ze 131 widocznych odznak. Otworzono kalendarz, analizę i formularz Dodaj bez zapisu treningu. Ulica Fabianka otwiera się bez sumy i bez automatycznego zapisu na akcję.
- Próba pytania Co dzisiaj biegam? w głównym czacie Filipa przez Chrome z interfejsem automatyzacji. Odpowiedź wskazała 5,5 km, jutro 8 km. Zdarzenie syntezy po 1208 ms, wymagany odsłuch człowieka. Głos każdego nowego czatu domyślnie wyłączony. Rozmowa testowa może pozostać w historii syntetycznej. Na Windows wcześniej wystąpił błąd generatora innej wersji, bez kopiowania tych danych do PF.

🟠 ASTRA LOKALNA  
OPERATION PRODUCT FIRST  
One App, One Wiesław  
Wersja Centrum: 25abba90  
Wersja One: fe62012a  
Stan głosu: lokalna synteza, bez odsłuchu człowieka  
Stan mikrofonu: wyłączony  
Stan telefonu: brak odbioru  
Status: laboratorium, BLOCK dla Bety  
Następny krok: odbiór Filipa i poprawka Identity
