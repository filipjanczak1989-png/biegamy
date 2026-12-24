# Privacy Shield po decyzji „Operation One”: co zostaje dla starej aplikacji, co przechodzi do One

Stan na 24.12.2026, południe. Gałąź `codex/biegamy-privacy-shield` jest zamrożona: nie dopisuję do niej nowych funkcji dla BiegaMy.run. Nic z niej nie jest na produkcji ani na `main`.

## 1. Stara aplikacja: tylko potwierdzone krytyczne luki

Każda pozycja wymaga osobnego odbioru i osobnej zgody Dyrektora na wdrożenie (`status-wdrozen.md`). Kolejność według ryzyka dla obecnych użytkowników.

| Luka | Potwierdzenie | Gotowa poprawka | Stan |
|---|---|---|---|
| Dane o zdrowiu idą do zewnętrznego AI bez zgody (A1) | kod na `main`: pięć funkcji bez sprawdzenia zgody | gałąź `codex/biegamy-run-prywatnosc-ai` | zmierzyłem commit `fae7579`; gałąź dostała potem nowe commity (do `4d9f24e`), których nie mierzyłem. Jest też karta odbioru na `codex/odbior-danych-karta` |
| Polityka `athletes_read_public` na produkcji (T2) | **niepotwierdzona**: czeka na zapytanie kontrolne Dyrektora | migracja 20261114 już w repo | jeśli wynik to `OK`, pozycja znika |
| Usunięte konto zostawia wpisy i dane społeczności (U1) | test na lokalnej bazie, pełna treść funkcji ze zrzutu | **dwie** naprawy tej samej luki: `one/naprawa-usuwania/` i moja 20261290 | wybrać jedną; rekomenduję bazę z `one/naprawa-usuwania/` (raport, część 11) |
| Usunięcie konta cofa licznik trwającej akcji charytatywnej (K1) | test na zrzutach funkcji z produkcji: 118 km przed, 10 km po | 20261293 | ważne tylko do końca akcji; po jej zamknięciu licznik nie powinien już być liczony na żywo |

Czy A1 i K1 to „luki bezpieczeństwa” w rozumieniu decyzji, rozstrzyga Dyrektor. A1 to ujawnienie danych o zdrowiu podmiotowi zewnętrznemu bez podstawy. K1 to integralność rozliczenia, nie poufność.

## 2. Zostaje na gałęzi jako materiał, nie idzie do starej aplikacji

| Co | Dlaczego nie teraz | Gdzie ma żyć |
|---|---|---|
| Zgoda zawodnika na wgląd trenera w dane o zdrowiu (20261291, 20261292, `js/zgoda-trenera.mjs`) | to nowa funkcja, a One ma ją w modelu od początku | Genesis: `udzielZdrowie`, `cofnijZdrowie`, zakresy dla trenera |
| Samodzielny eksport danych (`js/eksport-danych.mjs`) | nowa funkcja | One, patrz część 3 |
| Kontrolowana retencja (20261294) | nowa funkcja | One, patrz część 3 |
| Warianty usuwania komentarzy | decyzja o treści polityki | polityka One |
| Bramka prywatności (`tools/bramka-prywatnosc.js`) | narzędzie repo starej aplikacji | zasada do przeniesienia: nowa tabela albo magazyn z danymi osoby nie przejdzie bez wpisu w usuwaniu i eksporcie |
| Materiał dla prawnika | dotyczy obu aplikacji | pytania 1 do 5, 8, 9 i 13 obowiązują One tak samo |

## 3. Co z doświadczeń Privacy Shield powinno trafić do wspólnej listy braków One

To jest wynik krótkiego przeglądu gałęzi `codex/biegamy-rc3-zlozenie` (`68b72da`), nie audytu. Każdy wiersz to kandydat na pozycję w PARYTET.md; kolumna „W One dziś” mówi, co zobaczyłem w kodzie, a nie, że czegoś na pewno nie ma.

| Wymaganie z lekcji starej aplikacji | W One dziś | Dowód, którego brakuje |
|---|---|---|
| Relacja trenerska nie zastępuje zgody na dane o zdrowiu | jest w modelu Genesis: zgoda na zdrowie osobno od zakresu trenera, z wersją tekstu; koniec relacji cofa zgody | scenariusz jak mój test 652 puszczony na złożeniu: trener bez zgody nie dostaje tętna także z analizy, raportu i panelu, nie tylko z jednej ścieżki |
| Kategorie zdrowia obejmują wszystko, co zbieramy | `ZDROWIE = tetno, odczucia, zywienie` | stara aplikacja zbiera też sen, HRV, tętno spoczynkowe, gotowość i zgłoszenia bólu. Do rozstrzygnięcia: która kategoria je obejmuje, zanim import z zegarka je przyniesie |
| Przy migracji stara zgoda nie rozszerza się sama | jest: przenoszone tylko `plan` i `treningi`, reszta `wymaga-potwierdzenia` | mapowanie zgód starej tabeli `zgody` (nr 1 i 2: analiza) i flag żywieniowych; dziś nie widzę, co się z nimi dzieje |
| Zewnętrzne AI dostaje dane o zdrowiu tylko za zgodą, osoba pod znacznikiem | w kodzie One nie ma jeszcze żadnego wywołania dostawcy AI | reguła musi stać, zanim wejdzie Czesław (priorytet 6): jedna brama, lista miejsc, test „bez zgody nic nie wychodzi” |
| Usunięcie konta sięga każdej tabeli i każdego pliku | jest rozbudowane (nagrobek, rejestr usunięć, próby B10) | zasada bramki: nowa tabela z danymi osoby zatrzymuje CI, dopóki nie ma jej w usuwaniu. Plus powiadomienia u innych osób z imieniem usuniętego (lekcja z `naprawa-usuwania`) |
| Usunięcie konta nie zmienia rozliczenia akcji | archiwum akcji bierze „ostateczny licznik organizatora, nigdy rekonstrukcję z obecnych aktywności” | to samo dla akcji **trwającej**: scenariusz jak mój test 654 (suma przed i po usunięciu konta uczestnika) |
| Po usuniętym uczestniku biegu nie zostaje imię, zwłaszcza dziecka | nie sprawdzałem | scenariusz: zapis z dzieckiem, usunięcie konta, lista ukończonych i ranking |
| Osoba sama pobiera kopię swoich danych | widzę eksport tylko w kopiach hostingu i mapie danych, nie dla użytkownika | funkcja w profilu z dowodem: tylko własne wiersze, bez sekretów, brak dostępu nie udaje pełnego pliku |
| Terminy przechowywania są jawne i wyłączalne | wzmianki w kilku plikach, nie oceniałem | lista terminów z podglądem liczb przed włączeniem |
| Zgoda techniczna i zgoda na produkcję to dwa pola | One ma `ODBIOR.md` i bramki końcowe | rejestr jak `status-wdrozen.md`, jeśli jeszcze go nie ma |

## 4. Uwaga o priorytecie 1 i macierzy

- Wspólne złożenie już istnieje jako gałąź `codex/biegamy-rc3-zlozenie` (ostatni commit dziś 03:48). Nie zakładałem drugiego.
- Pliku `PARYTET.md` nie ma w repozytorium na żadnej z gałęzi, które sprawdziłem (`rc3-zlozenie`, `convergence-lab`, `genesis-foundation`). Są `one/FEATURE_PARITY.md` (macierz ścieżek) i `one/MACIERZ.md` (179 wymagań). Nie tworzyłem trzeciej listy. Wiersze z części 3 są gotowe do wklejenia do tej, którą Dyrektor wskaże.
