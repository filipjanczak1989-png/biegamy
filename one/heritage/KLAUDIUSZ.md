# Heritage II · instrukcja odbioru dla Klaudiusza

Punktem odniesienia jest ce1f5c1869aa8c2aa909faa8c5dd9d887ae67c37 na bazie 301655cd. Porównano zdalną integrację 7abe161f przez odczyt Git. Nie podłączono produkcji ani bazy studia. Stan opisany w AUDYT.md dotyczy początku fazy I.

## Warunki podłączenia

1. Zacznij od testu na sztucznej organizacji. Potwierdź zgodność kontraktu z usługą po stronie One i zgodę na politykę widoczności. Włącz odczyt za osobnym przełącznikiem, domyślnie wyłączonym. Żadne dane klienta nie mogą zastąpić autoryzacji serwera.
2. Udostępnij małą, zatwierdzoną projekcję z serwera. Nie przekazuj tras, treści dziennika, danych kontaktowych, całych sesji ani sekretów. Uzgodnij stabilny identyfikator po deduplikacji między dostawcami i ponownym imporcie. One w klub.mjs używa także identyfikatorów z ukośnikiem. Mapuj je przez trwały klucz serwera bez obcinania lub usuwania znaków.
3. Uruchom testy zgodności z nowym adapterem i dwa konta w dwóch organizacjach. Najpierw porównuj wyniki bez zmian w tabelach One. Historyczny import achievements, role moderatorów, zdjęcia oraz synchronizacja z race_goals wymagają osobnych kontraktów. Nie przekazuj lokalnej próbki jako prawdziwego pomiaru.
4. Przed włączeniem porównaj nowy HEAD, reguły i sumy zasobów. Po odbiorze wykonaj regresję połączonej wersji w odrębnym zadaniu. Wycofanie polega na zamknięciu dostępu do modułu i unieważnieniu jego sesji. Zachowaj lokalną bazę do analizy.

## Mapa zależności i kolejność małych zmian

|Kolejność|Port lub moduł|Dostawca i granica odpowiedzialności|
|---|---|---|
|1 · e028e0bf|aktywnosci.mjs, zgodnosc.mjs|Sesja i rewizje z One za serwerem. probki.mjs tylko dla demonstracji.|
|2 · b6d33190|serwer.mjs, polecenia.mjs|Lokalny HTTP, one/bilety i port. Router One dostarcza własną tożsamość. Nie kopiuj logowania demo.|
|3 · 698ef594|historia.mjs, panel.js|Dziennik przyznań Heritage na SQLite, ocena przez reguly.mjs oraz one/odznaki.mjs. Bez zapisu do klub.mjs i los-medalu.mjs.|
|4 · 76232280|manifest.mjs, odznaki.json|js/odznaki-katalog.js, przypięty zawodnik.html, zasoby UI i oryginalne miniatury.|
|5 · 86b5e2f7|akcje.mjs, postep.mjs|Serwer organizatora, one/akcje.mjs, js/miasto.mjs i js/bieg.mjs. Bez wpłat, rang lub tworzenia wyników.|
|6 · 3d76d4cf|bramaSpolecznosci, spolecznosc.mjs|Sesja One, własna organizacja, SQLite. Odczyt wyniku rywala tylko wewnątrz zaakceptowanego pojedynku.|
|7 · ebc0e3ce i 76d7d0f6|HTTP E2E i mutacje|Symulowana korekta sprzętu, ponowienie, restart, odmowa i usunięcie.|

## Kontrakt aktywności

Wywołaj portAktywnosci(db,{autoryzuj,pobierz,zegar}). Otrzymasz odczyt(sesja,zakres). Operacje są synchroniczne. Dla źródła asynchronicznego przygotuj zatwierdzoną projekcję przed transakcją, z odczytem bieżącej wersji w chwili zatwierdzenia. Nie wykonuj żądania sieciowego pod blokadą SQLite. Brak lub błąd źródła nie może być zamieniany na pustą poprawną odpowiedź.

- autoryzuj(sesja) zwraca org, uzytkownik, konto, rewizja i prawa. Nazwy to stabilne identyfikatory [a-z0-9_-] długości 1–48. Rewizja dostępu jest liczbą całkowitą nieujemną. Sesja pochodzi z zaufanego routera. Dla własnego konta powiązanie rozstrzyga serwer. Dla pojedynku potwierdź uczestników i uprawnienia obu stron. Uchwyt akcji musi obejmować zgodę konkretnego uczestnika dla danego wydarzenia.
- Zakres sport daje dostęp do czasu i samopoczucia, pojedynek do czasu, akcja do ext, pisanie do pól podstawowych. Zakresy nadawaj oddzielnie. Same prawa społecznościowe nie uprawniają do odczytu sportu.
- pobierz({org,uzytkownik,konto,rewizja,zakres}) zwraca {org,konto,zakres,kompletna:true,wersja,zmiany}. Wersja migawki nie maleje. zmiany to uporządkowana lista zatwierdzonych rewizji dołączanych na końcu. Nie jest to pojedyncza strona ani delta. W każdej pozycji wymagane są org, konto, zatwierdzona:true, id, wersja od 1 bez luk, utc w ms, metry całkowite, typ, aktywna i niezmienne zrodlo. Opcjonalne sekundy, feel i ext. Każda korekta jest pełnym stanem. Powtórzenie identycznej rewizji jest obojętne.
- gps oznacza pomiar, sprzet zatwierdzony import sprzętowy, recznie wpis ręczny. world i symulacja nie zasilają wyniku sportowego, progu publikacji ani akcji. Źródło ustala serwer przed przekazaniem pozycji, a nie klient. Tempo wyliczane z sekund i metrów wymaga porównania z oryginalną precyzją.
- Odpowiedź to niemodyfikowalna projekcja z zakresem, wersją i sprawdzAktualnosc(). Wywołaj sprawdzenie po oczekiwaniu przed zapisem. Lokalne znaczniki przechowują liczbę, wersję i skrót prefiksu oddzielnie dla organizacji, konta i zakresu. Nie kopiują dziennika. Pełny odczyt jest liniowy. Przy dużej skali uzgodnij stronicowanie oraz transakcyjne potwierdzenie wersji źródła. Nie skracaj samowolnie historii.

### Przenośny test

W pliku testowym integracji zaimportuj sprawdzPort z one/heritage/zgodnosc.mjs. Przekaż fabrykę przyjmującą kontrolowane autoryzuj i pobierz oraz zwracającą odczyt. Wzorzec uruchomienia znajduje się w one/heritage-kontrakt.test.mjs. Każdy przypadek potrzebuje świeżego stanu. Brak dostępu daje 403, niezgodne dane lub wersja 409. Przypadki obejmują zmianę uprawnień, obce konto, odtworzenie i podmianę historii. Przejście testu referencyjnego nie dowodzi zgodności jeszcze niepodłączonej usługi.

## Decyzje o odznakach

Bieżąca ocena i historia to oddzielne projekcje. Wywołaj historia(db,{org,konto}).ocenMigawke(m,teraz,fakty) wyłącznie po stronie serwera. Fakty społeczne muszą być autoryzowanymi licznikami, nigdy polami klienta. W odpowiedzi HTTP sport zwraca historia, spelnione, wersja, katalog i cele.

|Zdarzenie|Bieżąca ocena|Historia|
|---|---|---|
|Korekta metrów lub czasu|Przelicz progi na nowej wersji. Brak potwierdzenia nie oznacza oszustwa.|Zachowaj pierwszy czas i numer przyznania. Potwierdzone nadużycie wymaga osobnego procesu.|
|Zmiana daty|Przelicz według Europe/Warsaw i rzeczywistego okna. Bez przyznania po zamknięciu.|Bez zmiany daty pierwszego przyznania.|
|Wycofanie aktywności|aktywna=false wyłącza wkład. Przywrócenie wymaga następnej wersji.|Powrót do spełnienia warunku nie tworzy drugiego medalu.|
|Zmiana zgody trenera|Ponowna autoryzacja. Przy braku uprawnień odmowa, a nie ocena pustej listy.|Bez automatycznego unieważnienia.|
|Zmiana sesji lub źródła w trakcie oceny|Odmowa i wycofanie transakcji.|Brak częściowego zapisu.|

W odznaki.json każdy ID ma źródło, regułę, opis, miejsce wywołania, dostępność, licencję i sumę lokalnego pliku. 109 reguł strony i dwie sezonowe sprawdzono na próbkach. 31 bez reguły i dwie bazowe pozostają poza przyznawaniem. Ukryte osiągnięcia ujawnia dopiero historia. 47 głównych grafik i 82 miniatury pochodzą z repozytorium. Dla 13 innych potwierdzono nazwy w lokalnym spisie archiwalnym biegamy-assets c25861e. Dla gadula i pionier_biegamy nie ma pliku pod tym ID w sprawdzonych spisach. Nie potwierdzono bieżącej dostępności online ani licencji dystrybucyjnej. Nie pobieraj zasobów z prywatnego magazynu bez odrębnego upoważnienia.

## Społeczność i cofanie widoczności

bramaSpolecznosci(grupa,autoryzuj) zwraca wykonaj(sesja,polecenie). Autoryzacja musi wiązać aktualną rewizję z rewizjaSesji i prawem spolecznosc. Przekazuj wyłącznie przez zaufany serwer. Grupa wymaga funkcji logi pobierającej zatwierdzony zakres pisanie albo pojedynek. Odpowiedź zawiera widoczne osoby, wpisy, komentarze, własne relacje, blokady, pojedynki i cele. Stan po ponowieniu zawsze przechodzi bieżący filtr. Dla operacji zapisu użyj klucza unikalnego na konto i organizację. To samo żądanie z tym samym kluczem jest idempotentne. Inna treść zwraca 409.

|typ|Pola biznesowe i dostęp|
|---|---|
|stan, profil|odczyt sesji lub nazwa i widok właściciela|
|zapros, akceptuj, rozlacz, obserwuj, przestan, blok, odblokuj|id drugiej osoby, decyzja adresata, blokada w obu kierunkach|
|post, cofnij, usun|tresc i widok lub id własnego wpisu|
|komentarz, usunKomentarz|id wpisu oraz tresc albo komentarz jako identyfikator. Usuwa autor komentarza lub wpisu.|
|zglos|id wpisu, opcjonalne komentarz i wymagany powod. Zgłaszający nie jest ujawniany.|
|pojedynek, przyjmij, odrzuc, anuluj, przelicz|id rywala z tryb i dni albo id istniejącego pojedynku|

Widoki publiczny, znajomi i prywatny działają wewnątrz organizacji. Odświeżenie ponownie stosuje zakres profilu, treści i blokad. Ponowne logowanie, upływ ważności, cofnięcie sesji i zmiana rewizji odcinają następny odczyt. Otwarte karty nie mają zdalnego kasowania już wyświetlonych danych. Przed produkcją uzgodnij mechanizm odświeżania, politykę retencji, skalowanie agregatu SQLite i osobne przywileje moderatora.

## Dobroczynność

odczytAkcji(db,{wydarzenie,odczyt,zegar}) przyjmuje wyłącznie uchwyt zaufany przez organizatora. wydarzenie zwraca org, id, zatwierdzone, wersja, uczestnicy jako unikalne uchwyty, progi, opcjonalne metryKoncowe i okno z polami start, koniec, limitM, celM, wystartowala, zamknieta. Zwiększ wersję przy każdej zmianie uprawnień, uczestników, okna lub zasad. Odpowiedź zawiera stan, metry po wspólnym limicie dziennym, progi i brutto według źródła przed limitem. Brutto nie należy dodawać do wyniku. Niepełny odczyt przerywa obliczenie. Zamknięcie jest trwałe, wynik bez zatwierdzonej migawki to null. Historyczne wydarzenia i przykładowe ulice są tylko do odczytu. Brak obsługi płatności.

## Próba odbiorowa

W katalogu repozytorium na Cloud Lab użyj poniższych komend. Do testów potrzebne są Git, Node 24.12.0, Europe/Warsaw, przygotowane zasoby One, Python z psutil i Playwright oraz Chromium.

```bash
source /workspace/biegamy-cloud-lab/activate.sh
git status -sb
node --test --test-concurrency=2 one/heritage*.test.mjs
node one/heritage/mutacje.mjs
python3 one/heritage/proba.py
python3 one/heritage/regresja.py
```

Skrypt regresji wymaga czystego Cloud Lab, tworzy odłączony klon testowanego SHA i nie przełącza integracji. Procedura obejmuje przygotowanie, restart i pełny zestaw z one/regresja.mjs.

Aby przejść próbę ręcznie, uruchom node one/heritage/serwer.mjs --demo w terminalu i użyj pokazanego adresu pętli zwrotnej. Wpisz demo, następnie w innej sesji b2, użyj ich jednorazowych kodów. Zaproś drugą osobę, zaakceptuj, dodaj wpis dla znajomych, skomentuj i cofnij widoczność. Po odświeżeniu komentarz znika. Po ponownym logowaniu b2 poprzedni token musi być odrzucony. Bez --demo nie ma wbudowanych treningów. Używaj osobnych plików SQLite dla osobnych źródeł. Test E2E HTTP w one/heritage-http.test.mjs wstrzykuje źródło po stronie serwera, koryguje 5 km do 500 m, sprawdza prawo publikacji, restart, historię, starą sesję oraz wycofanie aktywności.
