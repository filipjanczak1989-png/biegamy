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

ASTRA LOKALNA • PERSONAL ALPHA II — REAL DEVICES • Windows, Centrum i telefony • próba laboratoryjna • dalszy krok to odbiór urządzeń po kwalifikacji bramy.
