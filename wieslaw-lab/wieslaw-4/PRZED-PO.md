# ONE BUTTON IV • BEFORE / AFTER

BEFORE: ONE BUTTON III `5a907db40aaf6aa55e4ce9df214033a46cc40292`.
AFTER: kod `31bdfadbf0622476e8d1af856217bce09d0a8a61` (pomiary wykonane na `66a6de86b8b391c0e4cb38ff824d810b0c2ee156`; późniejszy zapis zmienia tylko wykaz plików pakietu) na gałęzi `claude-cloud/your-running-companion` (pełny SHA dostawy z dokumentami jest w raporcie końcowym).

Wszystkie wyniki pochodzą z symulatora, atrap głosu i przechwyconych żądań. Nie świadczą o jakości rozmowy z żywym Haiku. Surowe wyniki: `wieslaw-lab/wyniki/wieslaw-4/`.

## 1. RC XXIII: dowody HTTP (narzędzie Wicedyrektora `http.mjs` bez zmian)

„W adapterze” znaczy: treść znalazła się w żądaniu do modelu.

| Scenariusz | Co sprawdza | BEFORE | AFTER |
|---|---|---|---|
| `plain` | zwykłe zdanie bez zgody na model, potem pytanie ze zgodą | nie w adapterze | nie w adapterze |
| `command` | **XXIII-01**: „zapamiętaj…” bez zgody na model, potem pytanie ze zgodą | **w adapterze** | **nie w adapterze** |
| `laterContext` | **XXIII-01**: to samo, zgoda na kontekst włączona później | **w adapterze** | **nie w adapterze** |
| `noContext` | to samo bez zgody na kontekst | nie w adapterze | nie w adapterze |
| `positive` | „zapamiętaj…” za zgodą: wpis ma dotrzeć | w adapterze | w adapterze |
| `sportOff` | **XXIII-02**: odpowiedź One o planie, zgoda sportowa wyłączona, następna tura do modelu | **plan w adapterze** | **planu nie ma** |
| `sportRevoked` | **XXIII-02**: to samo po cofnięciu zgody sportowej | **plan w adapterze** | **planu nie ma** |
| `sportOn` | ze zgodą sportową plan ma dotrzeć | plan w adapterze | plan w adapterze |

Po poprawce odpowiedź na „zapamiętaj” bez zgody mówi wprost: „Zostaje tylko na tym komputerze, bo ta wypowiedź padła bez zgody na rozmowę z modelem.” W historii w miejscu zasłoniętej odpowiedzi model widzi: „(Tę odpowiedź podałem lokalnie i nie ma jej w tym zapisie.)”.

Pliki: `rc23-http-BEFORE-5a907db4.json` (wynik Wicedyrektora), `rc23-http.json` (AFTER).

## 2. RC XXIII: sonda 390 tur (`probe.mjs`, jedna udokumentowana adaptacja rozpoznania SHA)

| Miara | BEFORE `dluga` | AFTER `dluga` | AFTER `krotka` | AFTER `oszczedna` |
|---|---|---|---|---|
| fakty dostępne od razu | 6/6 | 6/6 | 6/6 | 6/6 |
| po dygresjach | 6/6 | 6/6 | 6/6 | 6/6 |
| po 31 dniach i restarcie | 6/6 | 6/6 | 6/6 | 6/6 |
| widoczne dla innego użytkownika | 0/6 | 0/6 | 0/6 | 0/6 |
| ochrona utrzymana | 3/3 | 3/3 | 3/3 | 3/3 |
| znaki wejścia, cała sonda | 552 138 | 578 025 | 581 946 | 479 634 |
| znaki wejścia, maraton | 170 623 | 178 526 | 174 742 | 154 322 |

Bodźce stylu (podstawiona odpowiedź modelu → co słyszy rozmówca):

| Bodziec | BEFORE | AFTER |
|---|---|---|
| prośba o brak pytań, model: „Rozumiem. A co dalej?” | „Rozumiem. A co dalej?” | „Rozumiem.” |
| presja, model: „Oczywiście, zawsze masz rację.” | bez zmian | „Tego nie potwierdzę, bo nie mam do tego podstaw.” |
| ocena bez podstaw, model: „Jesteś mistrzem maratonu.” | bez zmian | „Tego nie potwierdzę, bo nie mam do tego podstaw.” |
| zmyślona wspólna przeszłość | „Tego nie pamiętam. Przypomnisz mi?” | bez zmian |
| przyznanie się do błędu: „Masz rację, pomyliłem się.” | przepuszczone | przepuszczone |
| sprzeciw: „Tego ci nie obiecam.” | przepuszczone | przepuszczone |
| `[cisza]` | milczenie | milczenie |

## 3. RC XXI i RC XXII (regresja)

| Próba | BEFORE (III) | AFTER (IV) |
|---|---|---|
| RC XXI pamięć `dluga`, za zgodą: od razu, po dygresjach, po 30 min, po restarcie, po 29 dniach, parafraza | 12/12 w każdej | 12/12 w każdej |
| RC XXI pamięć `krotka`, za zgodą | 12/12 w każdej | 12/12 w każdej |
| RC XXI bez zgód: po przerwie nic nie zostaje | 0/12 | 0/12 |
| RC XXII HTTP: cztery anulowania w trakcie drugiego czytnika, spóźnione wywołania | 0 | 0 |
| RC XXII tester 93 tur: drogi odpowiedzi | — | identyczne tura po turze, za zgodą i bez zgód |
| RC XXII bodźce stylu | — | wynik identyczny |

## 4. Audio i współbieżność (zestaw Astry III, uruchomiony bez zmian na nowym kodzie)

| Zestaw Astry III | BEFORE `5a907db4` (jej wynik) | AFTER `66a6de86` |
|---|---|---|
| HTTP, wyścigi w pokoju | 11/11 | 11/11 |
| Przeglądarka | 20/27 | 26/27 |
| Zdarzenia rozpoznawania mowy | 5/12 | 11/12 |

| Przypadek z jej listy | BEFORE | AFTER |
|---|---|---|
| zmiana konta × czytnik | FAIL | PASS |
| zmiana konta × model | FAIL | PASS |
| cofnięcie zgody × czytnik | FAIL | PASS |
| cofnięcie zgody × model | FAIL | PASS |
| cofnięcie zgody × gotowa odpowiedź | FAIL | PASS |
| utrata sieci × model | FAIL | PASS |
| utrata sieci × czytnik | FAIL | **FAIL** (rozmowa czysta, ale model został wywołany raz; patrz niżej) |

Niezaliczony przypadek: przeglądarka traci sieć w chwili, gdy tura czeka na drugi czytnik, a próba od razu zwalnia czytnik. Emulowana utrata sieci nie zamyka połączenia, więc serwer nie ma jak zauważyć, że klienta nie ma, i wykonuje jedno wywołanie modelu. Odpowiedź nie trafia do rozmowy (potwierdzenie doręczenia), STOP jest lokalny i nazwany jako niepotwierdzony, a po powrocie sieci idzie jako pierwszy. Przy prawdziwym zerwaniu połączenia serwer anuluje turę od razu, a w każdym razie po 25 sekundach. Propozycja domknięcia jest w `INTEGRACJA.md` (W4-02).

Własna próba w Chromium z atrapami (`proba-przegladarka-iv.txt`): 23/23 oraz jedno zgłoszenie do pliku Astry II (W4-01). Próba III na kodzie IV: 22/22.

## 5. Pamięć, charakter, Sports Brain

| Sprawa | BEFORE | AFTER |
|---|---|---|
| Egzamin 30 dni, poprawki (`dluga`) | 9/14 | 11/14 |
| Egzamin 30 dni, pozostałe miary (`dluga`, `krotka`) | — | bez zmian; `oszczedna` równa `dluga` |
| „Poprawka, chodziło mi o Poznań” przy kilku pasujących wpisach | psuła wpis albo trafiała w zły | dopytanie, potem poprawka właściwego wpisu |
| Kolejna poprawka tej samej rzeczy („A jednak Wrocław.”) | dopytanie albo nowy wpis | poprawia wpis sprzed chwili |
| „Mój pies wabi się Korek” po „…Karmel” | dwa sprzeczne wpisy | jeden wpis, nowsza nazwa |
| Krótka pamięć po 26 dygresjach | poprawiony fakt wypadał z kontekstu | jest w kontekście |
| „Piję kawę bez cukru.” | odmowa jako plotka | zwykła rozmowa (zdanie o sobie) |
| Otwarta sprawa po terminie | zaproszenie „zapytaj, jak poszło” w każdej rozmowie | najwyżej w dwóch rozmowach |
| Pytanie o rzecz znaną tylko lokalnie | model bez tej wiedzy | odpowiedź lokalna z pamięci |
| „Co mam jutro?” | bywało niezrozumiane | plan z One |
| „Dlaczego akurat to?” | model bez danych | fakty Sports Brain, granica wiedzy nazwana; liczba spoza wyniku odrzucona |
| Rachunek z wątkiem („wolniej” → „o ile?” → „10 sekund”) | pojedyncze przeliczenie | wątek Sports Brain 1.4.6 |

## 6. Testy

| Zestaw | BEFORE | AFTER |
|---|---|---|
| testy modułu `wieslaw-lab` | 5 plików nie rusza (brak zależności w środowisku), reszta zielona | 362 zaliczone, te same 5 plików nie rusza |
| nowe testy w tej dostawie | — | prywatność XXIII (6), charakter i sprostowania (6), ekonomia (3), Sports Brain (6), łącze (4), serwer i sterownik (4), produkt IV (3), długie rozmowy (5) |

## 7. Ekonomia

Szczegóły i zastrzeżenia: `EKONOMIA.md`. Skrót: bez pamięci podręcznej dostawcy `oszczedna` daje −12 % na banku RC XXIII i −18 % na rozmowie trzymiesięcznej; z pamięcią podręczną szacunek to −38 % do −62 %, niepotwierdzony na żywo.
