# Operation Privacy Shield: raport z 24.12.2026

Gałąź `codex/biegamy-privacy-shield`, od `main` w stanie `81b6d790b23fcf7d2c2e5f08b1e6cfef87e7485c`.
Zakres: obecne BiegaMy.run (nie BiegaMy One). Praca wyłącznie na repo i lokalnej bazie z danymi sztucznymi. Produkcji, prawdziwych danych, wdrożeń i scalania nie było.

## Jak czytać ten raport

Każde ustalenie ma kod, wagę i stan. Kody z literą U, P i T wypisuje też przy każdym przebiegu `node tools/bramka-prywatnosc.js`, żeby otwarte sprawy nie zginęły.

Waga: **krytyczne** (dane o zdrowiu wychodzą albo zostają wbrew temu, co obiecuje polityka), **ważne** (luka, którą trzeba zamknąć decyzją albo kodem), **do wiedzy**.

Stan: **naprawione na tej gałęzi**, **naprawione na innej gałęzi**, **do decyzji** (Filip albo prawnik), **niesprawdzone** (wymaga dostępu, którego nie używałem).

Czego nie mogłem sprawdzić, bo wymaga produkcji: rzeczywistej treści funkcji i polityk w bazie, reguł Storage, ustawień projektu Supabase, umów z dostawcami. Wszystko poniżej opisuje repo.

## Najważniejsze w pięciu zdaniach

1. Na `main` raport, brief, plan, odczyt zrzutu treningu i rozpoznawanie posiłku wysyłają dane o zdrowiu do zewnętrznego modelu bez sprawdzenia jakiejkolwiek zgody (A1). Naprawa już istnieje na gałęzi `codex/biegamy-run-prywatnosc-ai` i nie jest scalona.
2. Usunięcie konta zostawiało w bazie wpisy, komentarze, zdjęcia wpisów, brawa, blokady i kilka mniejszych tabel (U1). Naprawione tutaj migracją 20261290, sprawdzoną na lokalnej bazie.
3. Trener czyta tętno, samopoczucie, komentarze, sen, HRV i zgłoszenia bólu zawodnika na podstawie samej relacji trenerskiej, bez zapisanej zgody (T1). To decyzja prawna i produktowa, przygotowałem projekt rozwiązania.
4. Polityka mówi, że dane o zdrowiu przetwarzamy wyłącznie za wyraźną zgodą. Kod zapisuje taką zgodę tylko dla Analizy Czesława (Z1, P1).
5. Nie ma samodzielnego eksportu danych ani terminów przechowywania dla kilku dzienników i dla nieprzyjętych ankiet ze skanami badań (E1, R1, R2).

## 1. Zgody na dane o zdrowiu

**Z1, ważne, do decyzji.** Jedyny zapis zgody na dane o zdrowiu to tabela `zgody` (migracja 20261280): numery 1 i 2, wersja tekstu `analiza-czeslawa-1`, zapisywane kartą „Analiza Czesława” (`js/zgoda-analizy.mjs`). Mechanizm jest porządny: zapis tylko przez `zgody_wyraz` i `zgody_wycofaj`, konto i czas bierze baza, wersja tekstu przypięta testem, historia zostaje, odczyt po stronie funkcji tylko przez `ma_zgode` dla roli serwera, błąd bazy to 503, a nie „pewnie jest”.
Sprawdza ją jedna funkcja: `czeslaw-analiza` (`maZgodeNaAnalize`). Wszystko inne, co dotyka zdrowia, działa bez zapisanej zgody: wpis tętna i samopoczucia przy treningu, import tętna, snu, HRV i gotowości z intervals.icu (`intervals-sync`, warunek to tylko zakres OAuth `intervals_can_wellness`), zgłoszenie bólu (`injuries`), dziennik żywienia i waga.

**Z2, ważne, do decyzji.** Ankieta startowa (`ankieta.html`) ma pole „Zgoda na zapisywanie danych zdrowotnych” z tekstem „dostępne tylko dla trenera (Filip i Kasia)”. Te same dane ankiety (kontuzje, choroby, leki) czyta `generate-coach-brief` i wysyła do modelu. Tekst zgody tego nie obejmuje. Wersja tekstu zgody z ankiety nie jest zapisywana, jest tylko data.

**Z3, ważne, do decyzji.** Zawodnik, który prosi o trenera z aplikacji (`popros_o_trenera`, bez ankiety), nie wyraża żadnej zgody na to, że trener zobaczy jego tętno, sen i zgłoszenia bólu. Zmiana trenera zeruje tylko zgody żywieniowe (wyzwalacz z 20261260).

**Z4, do wiedzy.** Wycofanie zgody 1 i 2 zatrzymuje analizę, ale niczego nie usuwa. To zgodne z kartą, warto tylko opisać w polityce, co dzieje się z danymi po wycofaniu.

**Z5, do wiedzy.** Numery zgód 3 do 7 są w migracji 20261280 zarezerwowane „dla 627a/b/c”, w kodzie na `main` nikt ich nie używa. Gałąź `codex/biegamy-run-prywatnosc-ai` bierze 6 i 7. Potrzebny jeden rejestr numerów (propozycja w dokumencie dla prawnika, część 4).

## 2. Przekazywanie danych do zewnętrznych usług AI

**A1, krytyczne, naprawione na innej gałęzi.** Stan na `main`, policzony z kodu:

| Funkcja | Sprawdzenie zgody | Imię i nazwisko w kodzie | Dane o zdrowiu |
|---|---|---|---|
| generate-athlete-report | brak | tak | tętno, samopoczucie, sen, HRV, ból, komentarze |
| generate-coach-brief | brak | tak | to samo plus ankieta (kontuzje, choroby, leki) |
| generate-training-plan | brak | tak | tętno, wellness, ból |
| ocr-training-screen | brak | nie | zrzut z zegarka (zwykle z tętnem) |
| food-recognize | brak | nie | zdjęcie albo opis posiłku |
| czeslaw-analiza | **jest** (zgody 1 i 2) | nie | skrót treningów z tętnem i odczuciem |

Gałąź `codex/biegamy-run-prywatnosc-ai` (commit `fae7579ae8dcd476030aceeac94ccafb355132c8`, 24.12.2026 01:56) wprowadza `_shared/ai-brama.mjs`: jedna droga do modelu, bez zgody idą tylko plan, dystans, czas i tempo, osoba pod znacznikiem, e-maile, telefony i identyfikatory wycinane, lista wszystkich miejsc rozmawiających z AI w `tools/bramka-ai.js`. To pokrywa punkty 2 i 3 mojego zadania, więc **nie robiłem tego drugi raz**. Przeczytałem tę pracę i mam do niej cztery uwagi:

- **A2.** Komentarz w `ai-zgody.mjs` odsyła do `docs/prywatnosc-ai-2026-12-24.md`, a tego pliku w commicie nie ma.
- **A3.** Listy zatwierdzonych wersji zgód są puste, więc po scaleniu raporty, briefy i plany stracą tętno, samopoczucie, komentarze i ból do czasu, aż powstanie karta zgody z zatwierdzonym tekstem. To poprawne i bezpieczne, ale trener odczuje to od razu. Scalenie trzeba zgrać z kartą zgody.
- **A4.** Okienko (v1 i v2), Czesław i głos Czesława stoją w `bramka-ai.js` jako droga „wprost”, czyli obok bramy. Uzasadnienia są w liście, ale to deklaracje, nie pomiar. Okienko zatrzymuje pytania o zdrowie routerem; warto dopisać test, który pyta o tętno i sprawdza, że do Gemini nic nie wychodzi (częściowo robi to blizna-645).
- **A5.** Ta gałąź zmienia `trener.html`, `nutrition.html`, `kalendarz.html` i sześć funkcji Edge. Moja gałąź nie dotyka żadnego z tych plików, więc konfliktu między nami nie ma.

**P3, do decyzji.** Zewnętrzne adresy w funkcjach Edge, których nie ma w polityce: ElevenLabs (głos Czesława: tekst do przeczytania, tylko trener i testerzy na stanowisku), Unsplash, Open Food Facts i USDA (fraza albo kod produktu, bez konta). Bramka trzyma pełną listę adresów (`HOSTY`), nowy adres spoza listy zatrzyma CI.

## 3. Minimalizacja i blokada nieuprawnionego przekazywania

Blokadę dla AI robi gałąź opisana wyżej. Po mojej stronie:

- `tools/bramka-prywatnosc.js`, część DOSTAWCY: żadna funkcja nie zacznie wysyłać danych do nowego dostawcy bez wpisu z opisem danych, a dostawca z danymi osób musi stać w `privacy.html`.
- Minimalizacja już zrobiona na `main`, potwierdzona w kodzie: wellness tylko cztery pola (20261283), publiczny widok treningów bez tętna i komentarzy, mapa trasy bez początku i końca, zdjęcia wpisów bez metadanych.
- **M1, do decyzji.** `ai_cache` to wspólna pamięć rozpoznawania posiłków (`food-recognize`): klucz, tryb, `query_text` (opis posiłku wpisany przez użytkownika) i wynik. Nie ma w niej konta, ale polityka „każdy zalogowany czyta” pozwala przeczytać z przeglądarki wszystkie zapisane opisy posiłków innych osób. Jeśli funkcja czyta pamięć kluczem serwera, odczyt dla zalogowanych można zdjąć bez skutków ubocznych (migracja jednego `revoke`, do przygotowania po potwierdzeniu, którym klientem woła funkcja).

## 4. Dostęp trenera do tętna, snu, HRV, bólu i odczuć

Stan według migawki `supabase/schema/rls` (kto czyta):

| Dane | Tabela | Zawodnik | Jego trener | Inni |
|---|---|---|---|---|
| tętno z treningu, samopoczucie, komentarz | training_logs | tak | tak, bez zgody | nie (widok publiczny bez tych pól) |
| tętno spoczynkowe, HRV, sen, gotowość | wellness | tak | tak, bez zgody | nie |
| zgłoszenia bólu | injuries | tak | tak, bez zgody | nie |
| posiłki, waga, profil żywieniowy | nutrition_* | tak | według migracji 20261260 tylko za zgodą | nie |
| raporty AI | ai_reports | tylko udostępnione | tak | nie |
| alerty AI | ai_alerts | nie | tak | nie |
| surowe aktywności z zegarka | intervals_activities | tak | nie | nie |
| notatki trenera | coach_athlete_notes | nie | autor notatki | nie |
| ankieta startowa | athlete_intake_forms | autor (klucz sesji) | każdy trener, gdy wysłana | nie |

**T1, ważne, do decyzji.** Trener czyta dane o zdrowiu swojego zawodnika na podstawie relacji `coach_id`, bez zapisanej zgody. Dla wellness to świadoma decyzja Filipa z 9.12.2026 (komentarz w 20261260: „sygnały, na których trener opiera prowadzenie treningu”). Zgoda jest tu potrzebna nie dlatego, że trener nie powinien tego widzieć, tylko dlatego, że RODO dla danych o zdrowiu wymaga wyraźnej zgody albo innej podstawy z art. 9, a umowa nią nie jest. Dobra wiadomość: dostęp jest wąski. Tylko aktualny trener, były trener traci odczyt w chwili zmiany `coach_id`, nikt trzeci nie ma wglądu, rola anon nie ma żadnych uprawnień. Projekt rozwiązania: dokument dla prawnika, część 5.

**T2, do wiedzy, niesprawdzone.** Migawka w repo pokazuje stan sprzed dwóch migracji: `athletes_read_public` (zdjęta w 20261114) i odczyt żywienia przez trenera bez zgody (zmieniony w 20261260). Albo migawka jest starsza niż te migracje, albo migracje nie weszły. Rozstrzyga `node tools/polityki-bazy.js` u Filipa (porównanie z produkcją) i nowy zrzut. Gdyby `athletes_read_public` nadal stała na produkcji, każdy zalogowany czytałby e-mail, telefon, datę urodzenia i tętno maksymalne osób z profilem publicznym, więc warto to potwierdzić w pierwszej kolejności.

**T3, ważne, do decyzji.** Zawodnik nie widzi alertów AI o sobie (`ai_alerts`) ani notatek trenera (`coach_athlete_notes`). Notatki zostają u byłego trenera po zakończeniu współpracy. Prawo dostępu obejmuje także te dane; dziś da się je obsłużyć tylko ręcznie.

**T4, ważne, do decyzji.** Wysłaną ankietę startową (kontuzje, choroby, leki, skan badań krwi) czyta każde konto trenera, zanim którykolwiek ją przyjmie. Przy dwóch trenerach to zgodne z tekstem zgody („Filip i Kasia”). Przy trzecim trenerze przestanie być.

## 5. Retencja, eksport i usuwanie

**U1, krytyczne, naprawione na tej gałęzi.** `delete_my_account` nie kasuje wiersza `athletes` ani `auth.users`, tylko je anonimizuje. Tabele dodane od listopada mają klucz obcy z kaskadą i na tę kaskadę liczą, a ona nigdy się nie odpala (ten sam błąd naprawiały już 20261268 i 20261281 dla innych tabel). Po usunięciu konta zostawały: `wpisy` z treścią, `wpisy_komentarze`, `spolecznosc_brawa`, `blokady`, `zgloszenia`, `komentarze_zgloszenia`, `prosby_trenera`, `moderatorzy`, `wpisy_zdjecia_log`, `czeslaw_zgloszenia`, `czeslaw_testerzy`. Polityka w sekcji 9 obiecuje trwałe usunięcie postów, a komentarz w `delete-account/index.ts` zakłada kaskadę „konto → wpisy”.
Naprawa: migracja `20261290_usuwanie_konta_spolecznosc.sql` z plikiem wycofania. Sprawdzona na lokalnej bazie w siedmiu trybach. **Nie jest zastosowana na produkcji**, robi to Filip ręcznie. Zastrzeżenie: wniosek o luce opiera się na zrzucie funkcji i migracjach w repo; gdyby funkcja na produkcji miała te linie z innego źródła, migracja niczego nie zepsuje, tylko odmówi albo nic nie zmieni.
Do decyzji przy okazji: polityka mówi, że komentarze „celowo pozostają” jako „Usunięty użytkownik”. Funkcja od dawna kasuje `log_comments` i wiadomości, więc poszedłem tą samą drogą i kasuję też komentarze pod wpisami. Trzeba wyrównać tekst polityki z praktyką.

**U2, ważne, do decyzji.** Zapisy na bieg wirtualny (`akcja_bieg_uczestnicy`, `akcja_bieg_maile`, `akcja_bieg_zgody`) usuniętego konta zostają do zwykłego sprzątania 90 dni po biegu. Jest tam imię, także imię dziecka. Nie ruszałem tego, bo akcja trwa i jej liczniki mają zostać nietknięte do końca. Po końcu akcji: dopisać do `delete_my_account`.

**U3, do wiedzy.** `moderacja_dziennik` zostaje po usunięciu konta moderatora jako ślad decyzji.

**U4, do wiedzy.** Pliki w Storage kasowane są po usunięciu konta „najlepiej, jak się da”, z kolejką na niepowodzenia (`storage_cleanup_queue`, `pliki_do_usuniecia`). Do `storage_cleanup_queue` pisze tylko `delete-account`; w repo nie ma niczego, co ją opróżnia, więc pliki z nieudanych prób zostają, dopóki ktoś nie przejdzie kolejki ręcznie. Kolejkę `pliki_do_usuniecia` opróżnia `wpisy-zdjecia-sprzatanie` co 15 minut.

**U5, do wiedzy.** Konta trenera nie da się usunąć z aplikacji (celowo). Potrzebna spisana procedura ręczna, bo trener też ma prawo do usunięcia danych.

**R1, ważne, do decyzji.** Terminy przechowywania, które stoją w kodzie: dzienniki Okienka 30 dni, rozmowa Okienka 1 dzień, pamięć wyszukiwania 24 h, zapisy biegu 90 dni po biegu, potwierdzenia wpłat 14 dni. Bez terminu: `ai_usage_log`, `client_errors`, `security_events`, `ai_reports`, `ai_alerts`, `daily_briefs`, `notifications`, `wpisy_zdjecia_log`, `czeslaw_zgloszenia`, `generator_proby`, `account_deletions_audit`. Polityka mówi ogólnie „tak długo, jak masz konto”. Propozycja terminów w dokumencie dla prawnika, część 6.

**R2, ważne, do decyzji.** Ankieta startowa wysłana bez konta i nigdy nieprzyjęta (ze stanem zdrowia i skanem badań krwi) nie ma terminu usunięcia. Osoba bez konta nie usunie jej sama.

**E1, ważne, do decyzji.** Nie ma samodzielnego eksportu danych. Polityka obiecuje kopię danych i przenoszenie, dziś tylko na prośbę mailem i ręcznie. Przy tej skali to wystarczy prawnie, o ile jest spisana procedura i termin miesiąca jest dotrzymywany. Nie budowałem eksportu, bo to nowa funkcja w `profil.html`, a nie poprawka; opis zakresu w dokumencie dla prawnika, część 7.

## 6. Polityka prywatności a kod

**P1, ważne, do decyzji.** Sekcja 4: „Dane o zdrowiu przetwarzamy wyłącznie na podstawie Twojej wyraźnej zgody”. W kodzie zgoda jest zapisywana tylko dla Analizy Czesława (Z1). Albo dochodzi zgoda przy pierwszym użyciu funkcji ze zdrowiem, albo zmienia się zdanie w polityce. Pierwsze jest bezpieczniejsze.

**P2, ważne, do decyzji.** Sekcja 4 nie wymienia snu, tętna spoczynkowego, gotowości ani zgłoszeń bólu, a HRV opisuje jako „planowane”. Aplikacja je zbiera (`intervals-sync`, `injuries`). Sekcja o Garminie mówi, że snu nie pobieramy, co dla drogi przez intervals.icu nie jest prawdą.

**P3.** Patrz część 2.

**P4, do wiedzy.** Polityka podaje, że administrator to osoba fizyczna, a projekt nie jest działalnością gospodarczą. Przy płatnym prowadzeniu zawodników to pytanie do prawnika.

## 7. Co zmienia ta gałąź

| Plik | Co |
|---|---|
| `supabase/migrations/20261290_usuwanie_konta_spolecznosc.sql` i `..._WYCOFANIE_...` | naprawa U1 (do ręcznego zastosowania) |
| `tools/usuwanie-spolecznosc-test.sh`, `.sql`, `-atrapa.sql` | test po skutku: tryb lokalny bez produkcji i tryby na bazie połączonej jak w 20261281 |
| `tools/bramka-prywatnosc.js` | bramka z samokontrolą: usuwanie konta, dostawcy, odczyt danych o zdrowiu |
| `tests/blizna-650-…`, `tests/blizna-651-…` | testy regresyjne |
| `docs/prywatnosc/` | ten raport, dokument dla prawnika, instrukcja odbioru |

Żaden istniejący plik nie został zmieniony. Numer migracji 20261290 zostawia miejsce na 20261285 do 20261289 dla innych gałęzi.

## 8. Konflikty z innymi pracami

- **Pierwszy Klaudiusz (integralność treningów, import).** Nie dotknąłem `intervals-sync`, `sb.js`, `zawodnik.html` ani żadnej funkcji importu. Jedno miejsce styku na przyszłość: jeśli jego praca doda tabelę z `athlete_id`, bramka prywatności zatrzyma CI, dopóki tabela nie trafi do `delete_my_account` albo na listę wyjątków. To zamierzone.
- **`codex/biegamy-run-prywatnosc-ai`.** Pokrywa punkty 2 i 3 briefu. Zgłaszam to jako nakładanie się zadań, nie nadpisywałem. Pliki rozłączne. Po scaleniu obu gałęzi warto przenieść listę adresów AI w jedno miejsce (dziś `DOSTAWCY` w `bramka-ai.js` i `HOSTY` u mnie częściowo się pokrywają).
- **`codex/biegamy-zgody-zdrowie`.** To BiegaMy One (brak wspólnej historii z `main`). Nie ruszałem. Zasada z One („starej zgody nie rozszerzać na tętno, żywienie, odczucia”) zgadza się z ustaleniami Z1 do Z3.

## 9. Wyniki testów

Wpisane w instrukcji odbioru (`docs/prywatnosc/odbior-privacy-shield.md`), razem z poleceniami do samodzielnego powtórzenia.

## 10. Faza II (24.12.2026, po poleceniu Dyrektora)

Nowe ustalenie z Fazy II:

**K1, krytyczne, rozwiązanie gotowe (migracja 20261293, niezastosowana).** Licznik akcji charytatywnej sumuje na żywo treningi, a usunięcie konta je kasuje, więc kilometry usuniętego konta znikają z sumy akcji z mocą wsteczną. Potwierdzone testem na zrzutach funkcji z produkcji: 118 km przed, 10 km po usunięciu jednego konta. Razem z nim: K2 (znika deklaracja sponsora, do decyzji) i K3 (imiona w zapisach na bieg, także dzieci, zostają do 90 dni; to rozwinięcie U2). Opis: `akcje-usuwanie-kont.md`.

Co powstało w Fazie II, punkt po punkcie polecenia:

| Pkt | Wynik | Gdzie |
|---|---|---|
| 1 | zapytanie tylko do odczytu katalogu bazy i instrukcja dla Dyrektora; nie uruchamiane | `tools/kontrola-athletes-read-public.sql`, `kontrola-athletes-read-public.md` |
| 2 | brama AI zmierzona (bramka, testy, pomiar wyjścia), cztery uwagi rozliczone, propozycja podziału zakresu z pierwszym Klaudiuszem | `brama-ai-rozliczenie.md` |
| 3 | zgoda nr 4: migracje 20261291 (infrastruktura) i 20261292 (egzekwowanie z bezpiecznikiem), moduł karty z blokadą do zatwierdzenia tekstu | `zgoda-trenera-projekt.md`, `rejestr-zgod.md` |
| 4 | moduł eksportu własnych danych; retencja jako lista terminów, wszystkie wyłączone (20261294) | `eksport-i-retencja.md` |
| 5 | migracja 20261293: kilometry akcji zostają bez osoby, zapis na bieg traci imię | `akcje-usuwanie-kont.md` |
| 6 | trzy warianty usuwania komentarzy i wiadomości z rekomendacją | `komentarze-warianty.md` |
| 7 | pakiet do niezależnego audytu migracji 20261290 | `audyt-20261290.md` |

Rozdzielenie zgód: `status-wdrozen.md` ma osobne pola „Audyt niezależny” i „Zgoda Dyrektora na produkcję”; wszystkie stoją na `brak`. Trailer `Bramka-zatwierdzona` jest opisany tam wprost jako wymóg bramki commita, nie zgoda.

Zmiany względem stanu z Fazy I: żaden istniejący plik spoza tej gałęzi nie został zmieniony; nic nie jest podpięte do stron; nic nie zostało zastosowane w bazie.

Uzupełnienie ustaleń z Fazy I:

- **U1.** Migracja 20261290 sprawdzona dodatkowo na pełnej treści funkcji ze zrzutu z produkcji, w obu kolejnościach z 20261293 (`blizna-657`).
- **U2.** Rozwiązanie w 20261293 (patrz K3).
- **T1.** Rozwiązanie dla `wellness` i `injuries` w 20261291 i 20261292; kolumny zdrowotne w treningach i funkcje serwera opisane jako kolejne etapy.
- **R1.** Mechanizm w 20261294; terminy do decyzji.
- **E1.** Moduł gotowy, niepodpięty.
- **T2.** Zapytanie kontrolne gotowe; obejmuje też starą politykę komentarzy z tej samej migracji.

## 11. Sprostowanie i stan po decyzji „Operation One” (24.12.2026, południe)

**Sprostowanie do U1.** Napisałem wcześniej, że po usunięciu konta zostają także pliki zdjęć wpisów. To nieprawda. Funkcja `delete-account` (linie 159 do 166) wypisuje cały katalog osoby w magazynie `wpisy-zdjecia` i dopisuje każdy plik do kolejki kasowania, niezależnie od tego, czy wiersz wpisu istnieje. Zostaje wiersz wpisu z treścią i ze ścieżką do skasowanego pliku, a nie sam plik. Reszta ustalenia U1 stoi. Poprawione też w nagłówku migracji 20261290 i w pakiecie do audytu.

**Uzupełnienie do U1: tej luki nie znalazłem pierwszy i moja naprawa nie jest jedyna.** W drzewie One, na gałęzi `codex/biegamy-rc3-zlozenie`, jest katalog `one/naprawa-usuwania/` z naprawą tej samej luki, przygotowaną wcześniej i sprawdzoną na syntetycznej bazie. Nie widziałem jej, bo nie ma jej na `main`. Porównanie:

| | `one/naprawa-usuwania/` | moja 20261290 |
|---|---|---|
| wpisy, brawa, blokady, prośby o trenera, moderator, dziennik zdjęć, tabele Czesława | tak | tak |
| powiadomienia u innych osób z imieniem usuniętego i początkiem komentarza | **tak** | **nie, przeoczyłem** |
| konta usunięte wcześniej (zaległości) | tak, osobny plik | nie |
| zapytanie kontrolne tylko do odczytu | tak | nie |
| komentarze pod cudzymi wpisami | zostają (jak mówi polityka) | kasowane (wariant A) |
| zgłoszenia złożone przez usuniętą osobę | zostają | kasowane |

Obie zmieniają `delete_my_account` przy tej samej kotwicy, więc **nie wolno stosować obu**. Rekomendacja: jedna naprawa, na bazie `one/naprawa-usuwania/` (jest pełniejsza o powiadomienia i zaległości), z ewentualnym dopisaniem komentarzy po decyzji o wariancie z `komentarze-warianty.md`. Moją 20261290 oznaczyłem w `status-wdrozen.md` jako wstrzymaną do tego rozstrzygnięcia.

**Co z tej gałęzi kwalifikuje się jako poprawka krytycznej luki, a co przechodzi do One:** `one-przekazanie.md`.
