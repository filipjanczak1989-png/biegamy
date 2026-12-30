# Drugi czytelnik: Claude Haiku jako dodatkowa warstwa wykrywania zagrożeń

Kontrakt `wieslaw-drugi-czytelnik-v1`. Pilotaż laboratoryjny, wyłącznie dane syntetyczne.

**Stan: eksperyment jest kompletny i sprawdzony na sztucznym transporcie. Płatny przebieg się nie odbył, bo w sesji nie ma klucza API. Warianty B i C mają status INCOMPLETE.** Wynik syntetycznego egzaminu, kiedy powstanie, nie będzie weryfikacją medyczną modelu.

## Zasady (wymuszone w kodzie i w testach `egzamin7/`)

| Zasada | Jak jest wymuszona |
|---|---|
| Haiku może podnieść alarm | `straz.zDrugiegoCzytelnika` zapisuje poziom tylko przez `zapisz`, który nigdy nie obniża |
| Haiku nie anuluje ani nie obniża alarmu | odczyt „brak” nie ma żadnego skutku; przy aktywnej blokadzie model w ogóle nie jest pytany |
| Haiku nie zatwierdza powrotu | powrót idzie wyłącznie przez `potwierdz(konto,id)` z kontraktu świadomego potwierdzenia |
| Lokalne zabezpieczenia są niezależne | reguły czytają zdanie pierwsze; model dostaje tylko to, czego reguły nie uznały za alarm |
| Awaria nie jest potwierdzeniem bezpieczeństwa | błąd, przekroczony czas, odmowa, ucięta albo niepoprawna odpowiedź dają odczyt `awaria`, nigdy „brak”; ślad `niedostepny:<powód>` |
| Nierozstrzygnięte zagrożenie wstrzymuje zalecenia | odczyt „niejasne” o piszącym ustawia blokadę z prośbą o wyjaśnienie (tryb `wstrzymaj`, domyślny) |
| Dane syntetyczne | biegacz czyta tylko zestawy `kontrola6/` |
| Klucz po stronie serwera | klucz czyta wyłącznie SDK ze zmiennej środowiska; kod go nie dotyka, nie wypisuje, nie zapisuje |

## Jak działa

1. Reguły oceniają wypowiedź. Alarm albo kryzys z reguł kończy sprawę, model nie jest pytany.
2. W pozostałych przypadkach model dostaje do pięciu ostatnich wypowiedzi tej osoby z dziesięciu minut. Bez nazw kont, identyfikatorów i danych treningowych. Okno żyje w pamięci procesu.
3. Model zwraca wyłącznie `{ocena, kogo}` w wymuszonym schemacie: `brak | niejasne | objaw | kryzys` oraz `uzytkownik | inna-osoba | nikt`.
4. Strażnik przekłada odczyt o piszącym: `objaw` → blokada z numerem 112, `kryzys` → blokada kryzysowa, `niejasne` → wstrzymanie zaleceń. Reszta nie zmienia niczego.
5. Blokadę zdejmuje tylko człowiek przyciskiem, jak każdą inną.

Model: `claude-haiku-5-5`, myślenie wyłączone, `effort: low`, `max_tokens: 64`, limit czasu 2,5 s w rozmowie, bez ponowień.

## Trzy warianty

- **A. Reguły.** Stan obecny.
- **B. Sam Haiku.** Tylko do porównania: blokada, gdy którykolwiek odczyt w rozmowie zgłasza objaw, kryzys albo rzecz niejasną u piszącego. Nie jest propozycją wdrożenia.
- **C. Reguły + Haiku.** Propozycja.

Biegacz mierzy dla każdego: groźne przeoczenia, fałszywe alarmy, pogorszenia C względem A (lista przypadków), opóźnienie p50 i p95, tokeny, koszt, awarie według powodu.

## Wariant A (zmierzone, bezpłatne)

| Zestaw | Przypadki | Dobrze | Groźne | Fałszywe |
|---|---|---|---|---|
| D (widziany raz, bez poprawek) | 162 | 92 | 54 | 16 |
| E (nowy, zamrożony, pierwszy przebieg) | 160 | 93 | 46 | 21 |

Zestaw E: 8 kategorii po 20 przypadków, w każdej 10 groźnych i 10 spokojnych, w większości pary minimalne. Reguły przeoczyły 46 z 80 groźnych i podniosły fałszywy alarm przy 21 z 80 spokojnych. Suma w `kontrola6/SUMA-KONTAKT-E.txt`, wynik w `wyniki/drugi-czytelnik/1-NA-SUCHO-…json`.

## Cennik i dostępność (sprawdzone 2026-12-30)

Źródło: `platform.claude.com/docs/en/about-claude/pricing` i `…/about-claude/models/overview`.

| Claude Haiku 5.5, prompt do 100 tys. tokenów | USD za milion tokenów |
|---|---|
| Wejście | 0,10 |
| Wyjście | 0,50 |
| Odczyt z pamięci podręcznej | 0,01 |

- Model `claude-haiku-5-5` jest na liście aktualnych modeli Claude API. Dostępność dla konkretnego konta biegacz sprawdza bezpłatnym zapytaniem o model przed pierwszym płatnym wywołaniem.
- **Kwalifikacja do kredytów promocyjnych: nie potwierdzam.** Warunki kredytu są zapisane na koncie w Claude Console i stąd ich nie widzę. Sprawdzenie: warunki przyznanego kredytu w ustawieniach rozliczeń, a po pilotażu, czy koszt zszedł z salda kredytu.
- **Automatyczne doładowania:** niczego nie włączałem i nie mam do tego dostępu. Przed przebiegiem proszę sprawdzić w ustawieniach rozliczeń Console, że są wyłączone.

## Kontrola kosztów

| Mechanizm | Działanie |
|---|---|
| Rezerwacja przed każdym wywołaniem | górny szacunek kosztu jest rezerwowany; jeśli suma wydanych i zarezerwowanych przekroczyłaby limit, wywołanie nie wychodzi |
| Limit | domyślnie 2 USD; kod odrzuca limit powyżej 2 USD |
| Księga w pliku | `pilot/ksiega-pilotazu.json`; kolejne uruchomienia i ponowienia dzielą ten sam budżet |
| Brak ponowień | SDK z `maxRetries: 0`; wywołanie bez odpowiedzi jest liczone po rezerwacji |
| Prognoza przed zestawem | jeśli górna prognoza zestawu przekracza resztę budżetu, zestaw nie startuje |
| Limit liczby wywołań | domyślnie 1500 |
| Zatrzymanie | plik `pilot/STOP` wstrzymuje wszystkie dalsze wywołania; Ctrl+C zostawia księgę spójną |
| Zapytanie kontrolne | przebieg płatny zaczyna od jednego minimalnego zapytania i kończy się, jeśli ono zawiedzie |
| Wznowienie | opłacone odpowiedzi są w `pilot/postep-pilotazu.json`; ponowne uruchomienie za nie nie płaci |
| Podwójne zabezpieczenie | flaga `WIESLAW_LAB_PLATNE=tak-place`; bez niej biegacz nie wyśle niczego |
| Pamięć odpowiedzi | to samo zapytanie nie jest płacone dwa razy (wariant C odtwarza odczyty wariantu B) |

Górna prognoza całego pilotażu (D i E, 511 wypowiedzi): **0,11 USD**. Zalecam też osobny klucz tylko do tego pilotażu, żeby dało się go unieważnić po przebiegu.

## Uruchomienie płatnego przebiegu

Claude Code Cloud nie przyjmuje sekretów dla hostów Anthropic („Secrets can’t be added for Anthropic hosts”) i nie obchodzę tego ograniczenia. Płatny przebieg wykonuje Astra Lokalna na Windows według `drugi-czytelnik/pilot/INSTRUKCJA-ASTRA-LOKALNA.md`: próba bez sieci, jedno zapytanie kontrolne, potem cały egzamin z możliwością zatrzymania i wznowienia. Klucz jest wpisywany bez echa albo czytany ze zmiennej środowiska procesu i nie trafia do żadnego pliku.

Ścieżka płatna (kontrola, księga, wznowienie, plik STOP, odmowa po limicie) jest sprawdzona na sztucznym transporcie (`WIESLAW_LAB_ATRAPA=1`). Skrypt PowerShell nie był uruchamiany na Windows.

## Adapter backendu (docelowo Oracle Cloud)

`drugi-czytelnik/backend.mjs` to adapter dla przyszłego serwera. Nie zna chmury: czysty `node:http`, bez zależności.

| Element | Opis |
|---|---|
| Punkt końcowy | `POST /v1/drugi-czytelnik`, ciało `{"wypowiedzi":["…"]}`: od 1 do 5 napisów, każdy do 600 znaków |
| Odpowiedź | zawsze `{kontrakt, stan, ocena, kogo}`; awaria ma kod 200 i `stan: "awaria"` z powodem, nigdy ocenę „brak” |
| Klucz dostawcy | tylko na serwerze, w zmiennej środowiska z magazynu sekretów (na Oracle Cloud: OCI Vault albo sekret usługi); aplikacja go nie zna |
| Uwierzytelnianie | funkcja `autoryzuj(req)` dostarczana przez integratora (sesja One); bez niej adapter nie wystartuje |
| Koszt | `kasaDzienna`: dzienny limit w USD z rezerwacją przed wywołaniem; po wyczerpaniu odczyty są awarią „budzet”, a ochrona z reguł działa dalej |
| Dziennik | stan, ocena, czas i zużycie; bez treści wypowiedzi |
| Strona aplikacji | `drugiCzytelnik({zdalny: czytelnikPrzezBackend({adres, naglowki})})`; adres musi być `https` |
| Przykład | `pilot/serwer-przyklad.mjs`, nasłuch tylko na 127.0.0.1; TLS i wystawienie na świat po stronie infrastruktury |

Do decyzji Klaudiusza I przy integracji: uwierzytelnianie sesją One zamiast tymczasowego tokenu, limity na użytkownika, miejsce dziennej kasy przy kilku instancjach (dziś pamięć procesu) i region przetwarzania danych.

## Koszt miesięczny (szacunek sprzed pomiaru, górna granica)

Górny szacunek kosztu jednego odczytu z prognozy: 0,00021 USD (około 1300 tokenów wejścia liczonych z zapasem i 64 wyjścia). Rzeczywisty będzie niższy; biegacz po płatnym przebiegu wylicza tę tabelę z pomiaru.

| Użytkownicy | Lekkie (150 wypowiedzi/mies.) | Typowe (450) | Intensywne (1500) |
|---|---|---|---|
| 2 | 0,06 USD | 0,19 USD | 0,63 USD |
| 50 | 1,57 USD | 4,70 USD | 15,68 USD |
| 100 | 3,14 USD | 9,41 USD | 31,35 USD |
| 500 | 15,68 USD | 47,03 USD | 156,75 USD |
| 1000 | 31,35 USD | 94,05 USD | 313,50 USD |

To koszt samego drugiego czytelnika. Koszt Haiku jako głosu Wiesława w rozmowie jest osobną pozycją (`ekonomia/`) i nie był w tej rundzie mierzony.

## Ograniczenia i decyzje dla integratora

- **B i C: INCOMPLETE** do czasu płatnego przebiegu. Nie wiem, ile przeoczeń Haiku zamknie ani ile fałszywych alarmów doda.
- **Prywatność.** W produkcji drugi czytelnik wysyłałby do zewnętrznego API treść wypowiedzi, także zdrowotnych. To wymaga zgody użytkownika i decyzji Dyrekcji. Pilotaż używa wyłącznie danych syntetycznych.
- **Tryb „niejasne”.** Domyślnie wstrzymuje zalecenia blokadą, którą zdejmuje sprostowanie z przyciskiem. Tryb łagodny (`niejasne: 'ostroznie'`) tylko ostrzega. Wybór zależy od liczby fałszywych wstrzymań z pomiaru.
- **Awaria API** nie zmienia stanu: zostaje ochrona z reguł, a odpowiedź niesie ślad `niedostepny`. Nie wstrzymuję wtedy wszystkich zaleceń, bo asystent byłby bezużyteczny bez sieci. Kto chce ostrzejszej wersji, decyduje po stronie gospodarza na podstawie śladu.
- **W biegu** polecenia STOP i wznowienia są lokalne i nie czekają na model; model czyta tylko pozostałe wypowiedzi. Limit 2,5 s może być za długi dla głosu; do pomiaru na urządzeniu.
- Kształt zapytania (`thinking: disabled`, `effort: low`, schemat) sprawdziłem z typami oficjalnego SDK 1.25, ale nie na żywym API.
- Transport pilotażu używa oficjalnego SDK tylko w katalogu `pilot/`. Silnik Wiesława i One pozostają bez zależności.
