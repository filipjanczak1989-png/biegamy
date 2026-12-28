# Personal Alpha II · PA-05, PA-07 i PA-08

Do Astry III, Astry I i niezależnej kontroli. Stan na 28 grudnia 2026. Wyników nie przenosić między SHA.

## Dla Astry III

Pełna reprodukcja bazowa w [REAL-DEVICES](REAL-DEVICES.md). Na 6dc69308 w sesji Kasi było 115 ze 146 plików po 25 sekundach. C → B nie osiągnięto. Osobno zbadać blokadę aktywnej pracy bez edycji oraz nieprawidłowy opis kontrolowanego HTTP 503. Nie wyłączać zgody one-przed-aktualizacja. Kasia, 7,31 km, 43 min, odłączenie przed zapisem, zegar Playwright +290 s i +20 s. Po 310 s komunikat „Szkic został usunięty”, zero zapisów po powrocie. Rozróżnić odzyskanie danych i liczbę zapisów. Janusz rozpoznawał inny komunikat „Usunięto kopię”.

Nowy kod odbioru 435b9ed0ec85294e34c8fb07e8a5224a76eb23fc (1.2.3, API 1, sekwencja 7). Osobne katalogi, żadnej migracji. Z istniejącego środowiska Centrum, wyłącznie na bezczynnym stanowisku, uruchamiać pojedynczo one/delivery/powtorz-alpha.ps1 -Tryb delivery oraz -Tryb draft. Każda próba ma własny katalog w qa-python. Nie zmieniono egzaminu Astry III ani kryteriów Janusza. Zbadać oddzielnie profil współdzielony i ochronę kluczem. Nie wpisywać PASS po samym zakończeniu skryptu.

## Dla kontroli jakości

Janusz bdb418b829df78005fb10e30f5ac0ad8ee2d4a7c. Na 6dc69308 przebieg 20261228-141840-fb12e5 zawiera dziewięć REVIEW. „Wszystkie narzędzia” i „Zapytaj” to problem selektorów, zweryfikować Dzisiaj i dostępną nazwę „Wyślij pytanie”. Podsumowanie i powrót Filipa następują po niepotwierdzonym zapisie. U Kasi limit 30 s przy aria-busy/inert, potem brak notatki i widoku reakcji. Sekwencja błędów nie potwierdza dziewięciu niezależnych wad. Test księgi z ponowieniem nie dowodzi poprawności formularza. Brak dowodu, że to wyłącznie sprzęt.

Na b1e3a8ef197deee21f765f89abfe36acbcd22aa0 Janusz express 20261228-152753-e1d0fd, 00-start/trace.json, POST /v1 czeslawStart HTTP 503, P1 BLOCK. To rzeczywista odpowiedź serwera w teście. Przyczyna nieustalona. W próbie proba-parowania.py po 1200 ms Filip miał [200] zamiast [200,200]. W osobnej diagnostyce obie różne sesje zwróciły 200 dla Identity i czeslaw, a Kasia także drugi start. To nie unieważnia niepowodzenia testu. GitHub Actions 52322678922, siedem nieudanych zadań Chromium.

## Dla integracji

Checkpoint Centrum 1e7cb27f6eafc265929d23af34d5e4879b4157ed zachowuje próbę b1e3a8ef. W Chrome w karcie i oknie aplikacji z syntetycznym STT i TTS oraz prawdziwym backendem sprawdzono fragment, dwa finały, anulowanie, tekst bez odczytu i wyciszenie. Pierwsza wersja testu nie liczyła kliknięcia ikony wewnątrz przycisku. Poprawiono obserwator przez closest. Na PA II tylko wbudowany adapter z a755a514, bez glosAlpha z 4c3b49a1. W starym One zachowano poprzednią ścieżkę. Nie ma potwierdzenia odsłuchu ani fizycznej transkrypcji.

## Wyniki ponowienia na 435b9ed0

- Wspólny egzamin mobilny w 2 kontekstach Chrome, syntetyczny seed, katalog qa-python/pwa-435b9ed0-164754. A działało dla obu. Po przerwaniu styl.css przy A → B status przez 14 s wyświetlał „Dostępna aktualizacja BiegaMy 1.0.1” zamiast informacji o problemie z połączeniem. Dalsze etapy B → C i C → B niewykonane. Pierwszą próbę Janusza zablokowała ścieżka ffmpeg, skorygowano w powtorz-alpha.ps1. Próba seed z egzamin.py nie stanowi werdyktu Janusza.
- Janusz draft.py, proba-draft-435b9ed0-20261228164711. Po 290 s pozostało 10 s. Po 310 s „Szkic został usunięty” i zero zapisów. Ten wariant używa product-first/director.mjs, bez metadanych Alpha wymaganych przez one/wpis-biegu.mjs dla ochrony prywatnej. Nie da się w nim ocenić odzyskania prywatnego. Osobną próbę należy wykonać przez HTTPS w widoku z meta one-alpha.
- Dwa mobilne konteksty w proba-parowania.py. Widok oraz worker obu osób uruchamiały się. W pierwszej próbie oba konta pokazały 200 dla Identity i Wiesława po odświeżeniu, lecz proces zakończył się bez potwierdzenia pełnego przejścia. W powtórzeniu nadal niestabilna asercja po 1200 ms [200] zamiast [200,200]. Nie zmieniano kryterium. Brakująca czcionka /fonty/bebas-neue.ttf powodowała HTTP 502 w kopii sparse. Przy przygotowywaniu kopii uwzględnić assets/fonty, assets/miasto i assets/ulica poza one. Kontrola 42 składników tego nie wykrywała.
- GitHub Actions 52325535576 nie zaliczył one-izolacja. Późniejsze 1.2.4 dacf4d5c570be938074902d90e1e5195750438e3 pobrano tylko do porównania, nie aktywowano. Brak pozytywnej izolacji. Nie kwalifikować żadnego z tych SHA do wdrożenia.

- Po uzupełnieniu zasobów uruchomiono proba-pary-alpha.mjs dwukrotnie przez HTTPS localhost z jednorazowym testowym certyfikatem. Dla każdej kolejności kont zaliczono kontrolę czcionki, SHA, API, worker HTTP 200, obcy Origin, próbę ponowienia zaproszenia, dwie różne sesje, odłączenie drugiej i dalsze działanie pierwszej. Zmiana IP podczas pracy spowodowała osobną, prawidłową odmowę użycia certyfikatu domu. Nie generować kodów dla starego adresu. Brak testu LAN.
- Powtórzenie prywatne przez powtorz-alpha.ps1 -Tryb private wymaga izolowanego, świeżo wygenerowanego zestawu syntetycznego qa-python/seed-435b9ed0 z one/zywe/zbuduj.mjs --director. Nie używać danych użytkownika. Próba korzysta z osobnego kontekstu Chrome i przypina jednorazowy certyfikat localhost tylko w procesie testowym, zgodnie z one/zywe/proba-parowania.py. Żaden certyfikat nie trafia do systemowego magazynu.

ASTRA LOKALNA • PERSONAL ALPHA II — REAL DEVICES • Windows, Centrum i telefony • próba laboratoryjna • dalszy krok to odbiór urządzeń po kwalifikacji bramy.
