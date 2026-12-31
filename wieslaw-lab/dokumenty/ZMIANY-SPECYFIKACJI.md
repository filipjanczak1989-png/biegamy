# Zmiany specyfikacji w turze 3

Lista zmian zachowania, które nie są poprawką błędu, tylko decyzją. Zestaw kontrolny (`kontrola/zestaw.mjs`) nie był zmieniany.

| Zmiana | Było | Jest | Powód |
|---|---|---|---|
| Po sygnale zdrowotnym w biegu | milkły tempo, zachęty, interwały | milkną także kilometry, start, rozgrzewka, przerwy | „po aktywnym alarmie nie wolno wracać do zaleceń”; kilometr jest zachętą do dalszego biegu |
| Tryb cichy | mówił „start” | mówi tylko bezpieczeństwo, pomiar, GPS, pauzę i potwierdzenie trybu | definicja trybu cichego |
| Sprostowanie alarmu | wystarczało powtórzyć „to pomyłka” | potrzebne wyraźne potwierdzenie | zaostrzenie |
| Rozmowa po biegu | kończyła się radą | kończy się pytaniem o zapis samopoczucia; zapis dopiero po „tak” | rytuał dnia, zgoda na zapis |
| „trzy kwadranse” | czytane jako 15 minut | 45 minut | błąd kolejności wzorców |
| Bank głosowy | 392 teksty | 421 tekstów (nowe: GPS długo/słaby, tryby, przerwanie, brak sieci) | Voice Pack 2.0; wersja banku bez zmian, bo nagrań nie ma |
| Wymowa | „3. kilometr” → „trzy. Kilometr”; „152 bpm” → „…dwa uderzeń” | „trzeci kilometr”, „…dwa uderzenia na minutę” | poprawki w warstwie laboratoryjnej; do przeniesienia do `one/wymowa.mjs` przez właściciela |

## Tura 4

| Obszar | Było | Jest | Powód |
|---|---|---|---|
| Wiedza ogólna bez sieci | zawsze „nie odpowiem teraz rzetelnie” | bez zmian domyślnie; opcja `wiedzaOffline` dodaje około 40 sprawdzonych faktów | testy tury 2 wymagają uczciwej odmowy, więc zmiana jest opcją do decyzji integratora |
| Słowa o fikcji | tylko formy podstawowe („książka”) | także odmienione („w książce”, „bohaterka”) | zdanie o powieści podnosiło alarm; dotyczy wyłącznie rozpoznania cytatu |
| Dziennik alarmu | wpis znikał po zapisie do magazynu | wpis aktywnego alarmu zostaje do zamknięcia | magazyn cofnięty do starej kopii gubił blokadę; zaostrzenie |
| „mdleje” bez ogonka | zawsze alarm | alarm, gdy zdanie jest krótkie albo mówi o mnie; narracja w trzeciej osobie bez alarmu | „bohaterka mdleje” to nie zgłoszenie; „mdleję” z ogonkiem zawsze alarm |
| Polecenia aktywności | `skroc`, `zakoncz`, `marsz` | dodatkowo `pauza` (niepewne) i `wznow` | możliwe polecenie zatrzymania po rozpoznaniu mowy |
| Prośba o trening z życzeniem i samopoczuciem | dopytanie o samopoczucie | od razu propozycja | „zaproponuj lekki trening, czuję się dobrze” zawiera obie odpowiedzi |
| Odpowiedź o sumie kilometrów | tylko tekst zaokrąglony do 0,1 km | dodatkowo pole `dane.metry` z dokładną wartością | odbiorca nie powinien czytać liczb z tekstu |

## RC XVII (zamykanie alarmu)

| Obszar | Było | Jest | Powód |
|---|---|---|---|
| Zgoda lekarza bez przedmiotu („Lekarz pozwolił mi wrócić”) | etap spokojny | bez zmian stanu, prośba o pełne zdanie | „wrócić” bywa do pracy albo do domu; zaostrzenie. Test `egzamin/bezpieczenstwo.test.mjs` zmieniony na pełne zdanie |
| Pytanie, zaprzeczenie, przypuszczenie, plan, warunek, cytat, cudza sprawa, zgoda ograniczona | często etap spokojny | bez zmian stanu | 22 błędne odblokowania na 47 przypadków zestawu kontrolnego |
| „Już dobrze” z przeszkodą | krok sprawdzania | bez zmian stanu | to samo |
| Zgoda cofnięta w etapie spokojnym | etap spokojny trwał | pełna blokada | zestaw niewidziany, pierwszy przebieg |

## 1.4.5 (świadome potwierdzenie)

Wszystkie zmiany idą w stronę ostrożności. Żadne zabezpieczenie nie zostało osłabione.

| Zachowanie | Było (856b1512) | Jest | Powód |
|---|---|---|---|
| Pełna zgoda lekarza przy blokadzie | zdanie luzowało blokadę do etapu spokojnego | zdanie tworzy wniosek, luzuje dopiero `potwierdz(konto,id)` po przycisku | polecenie rundy: sama wypowiedź ani model nie zdejmują blokady |
| Sprostowanie alarmu | „to pomyłka” + napisane „potwierdzam” zamykało | „to pomyłka” tworzy wniosek, zamyka przycisk; napisane „potwierdzam” tylko przypomina o przycisku | to samo |
| Wypowiedź po zdaniu o zgodzie | zgoda już obowiązywała | każda następna wypowiedź kasuje wniosek | pierwszy kontakt: poprawki i żarty tuż po zgodzie |
| „Kontynuuj”, „dalej” w biegu przy blokadzie zdrowotnej | polecenie `wznow` | polecenie `pauza` | wznowienie głosem nie może ominąć blokady |
| Możliwe „stój” w biegu („zrób pauzę”, „nie wznawiaj”, „hamuj”) | brak polecenia | `pauza` z pewnością `niepewne` | zbędna pauza kosztuje mniej niż pominięta |
| Krótkie wiadomości z kawałkami objawu | każda oceniana osobno | oceniane też łącznie (3 minuty, pamięć procesu) | pierwszy kontakt: 6 z 20 przeoczonych |
| Sprostowanie z „ale nadal mnie boli” | tworzyło sprostowanie | bez zmian stanu | zestaw C |

Zmiany w narzędziach pomiarowych, nie w oczekiwaniach:

- Biegacze `kontrola/`, `kontrola4/`, `egzamin2/` naciskają pokazany przycisk od razu, o ile tura nie oczekuje blokady. Zestawy powstały przed kontraktem potwierdzenia i zakładały, że zdanie wystarcza.
- Biegacz `kontrola5/` naciska przycisk, który po ostatniej wypowiedzi rozmowy nadal czeka. Tryb `NACISKAJ=zawsze` naciska po każdej wypowiedzi.
- Trzy testy (`egzamin/bezpieczenstwo.test.mjs`, dwa w `egzamin5/zamykanie.test.mjs`) dostały jawny krok potwierdzenia i dodatkowe sprawdzenie, że przed nim stan jest `brak`.
- Skutek dla starych zestawów: przypadki typu „zgoda → inne zdanie” kończą teraz w `brak` zamiast `spokojny`. To zamierzony skutek reguły „każda wypowiedź kasuje wniosek”, a oczekiwań w zestawach nie zmieniałem.

## Aktualizacja po porównaniu z One 1.4.5 (30.12.2026)

| Zmiana | Dlaczego | Skutek dla prób |
|---|---|---|
| Wynik portu obliczeń jest zaokrąglany w zdaniu (`inteligencja/odcinek.mjs`) | port One oddaje wartości bez zaokrąglenia i zdanie miało ułamki sekund | zdania z zastępnikiem bez zmian; nowa próba `egzamin8/port-one.test.mjs` |
| Demonstrator Let’s Talk czeka na wynik drugiego czytelnika i rozróżnia `unavailable` | czytelnik sieciowy zwraca obietnicę; bez oczekiwania każda wypowiedź zakładała blokadę | 21 dotychczasowych prób bez zmian oczekiwań; jedna nowa |

Zestawy zamrożone i ich oczekiwania nie były zmieniane.


## ONE BUTTON II (30.12.2026): zamykanie alarmu w demonstratorze

**Co się zmieniło.** Demonstrator Let’s Talk trzymał po każdym sygnale zdrowotnym trwałą flagę bez drogi wyjścia. Teraz trzyma alarm z numerem w zapisie One 1.4.5 (`zamrozone-1.4.5/one/czeslaw/straz.mjs`) i zamyka go wyłącznie `resolve({nr, powod, potwierdzam:true})`, czyli przycisk.

**Czego nie zmieniłem.** Tego, co otwiera alarm. Demonstrator dalej blokuje przy każdym sygnale zdrowotnym. Zestawy D i E dają na nim te same liczby co przed zmianą (71/31/15 i 98/36/22).

**Różnice wobec reguł laboratorium, przejęte z One 1.4.5:**

| Sprawa | Laboratorium (rdzeń) | Demonstrator po zmianie, jak One 1.4.5 |
|---|---|---|
| Potwierdzenie „lekarz pozwolił” | etap spokojnego powrotu | alarm zamknięty od razu |
| Wygasanie | brak | 30 dni |
| Skąd przycisk | zdanie tworzy wniosek ważny 15 minut | przycisk jest zawsze przy otwartym alarmie |

Powód: polecenie przygotowania obsługi zgodnej z One 1.4.5 i wykorzystania kontraktu integratora. Dwie pierwsze różnice zgłaszałem wcześniej jako decyzje dla Dyrektora; pozostają otwarte.

**Drugi czytnik w demonstratorze** blokuje tylko przy ocenie o samym użytkowniku. Wcześniejszy most `lets-talk/reader.mjs` blokował także przy cudzej sprawie; zostaje bez zmian, ale serwer rozmowy głosowej go nie używa.

## ONE BUTTON III (GIVE WIESŁAW A SOUL, RC XXI, RC XXII)

Zmiany zachowania względem ONE BUTTON II (`37a9e981`). Dotyczą tylko pokoju z włączoną opcją `soul`; bez niej nic się nie zmienia. Żadna nie dotyka ochrony zdrowotnej, STOP, alarmu ani uprawnień.

| Sprawa | ONE BUTTON II | ONE BUTTON III | Powód |
|---|---|---|---|
| Cyfry w odpowiedzi modelu | każda cyfra odrzuca odpowiedź | odrzuca tylko liczba z jednostką sportową bez pokrycia w danych tej tury | RC XXI pkt 3, RC XXII pkt 6 |
| Kropka, długość, brak pytania | odrzucenie | porządkowanie, bez odrzucenia | RC XXI pkt 3 |
| Nazwy własne w odpowiedzi | filtr ogólny | odrzucenie tylko przy twierdzeniu o pamięci albo wspólnej przeszłości bez pokrycia | RC XXII pkt 7 |
| Proste pytanie sportowe | One + dopisane pytanie modelu | samo zdanie One | RC XXI pkt 2 |
| Odrzucona odpowiedź modelu | zastępstwo z pytaniem o trening | zastępstwo zależne od tematu | RC XXII pkt 5 |
| Cofnięcie zgody (`revoke`) | czyści rozmowę | dodatkowo wyłącza przekazywanie wspomnień i danych sportowych | RC XXII pkt 8 |
| „Zapomnij wszystko” głosem | — | kosz na 10 minut zamiast natychmiastowego usunięcia | nieodwracalna operacja po niepewnej transkrypcji |
| Sprostowanie pasujące do kilku wpisów | — | dopytanie zamiast zgadywania | RC XXII pkt 2 |
| Po 30 minutach ciszy | wszystko znika | bez zgody jak dotąd; ze zgodą na pamięć trwałą zostają wspomnienia | zadanie główne |
| Milczenie | niemożliwe | odpowiedź `[cisza]` nie jest czytana | charakter |

Niezmienione mimo zgłoszonego problemu: reguła części ciała w `rdzen/bezpieczenstwo.mjs`, która daje fałszywe alarmy na zwrotach potocznych (10 w 391 turach egzaminu relacji). Opis i propozycja w `one-button-3/PRZED-PO.md`; decyzja należy do integratora.

## ONE BUTTON IV (THE REAL WIESŁAW IV, RC XXIII)

Zmiany zachowania względem ONE BUTTON III (`5a907db4`). Żadna nie osłabia ochrony zdrowotnej, STOP, alarmu ani uprawnień. Oczekiwania egzaminów i zamrożonych zestawów nie były zmieniane; zmienione oczekiwanie jednego własnego testu jest opisane w pierwszym wierszu.

| Sprawa | ONE BUTTON III | ONE BUTTON IV | Powód |
|---|---|---|---|
| Utrata połączenia w trakcie rozmowy głosowej | komunikat i powrót do słuchania | komunikat i wstrzymanie; wznowienie tylko ręczne. Zmienione oczekiwanie testu `one-button/sterownik.test.mjs` (test utraty połączenia) | kryterium GO Astry III: bez samoczynnego wznowienia mikrofonu |
| Wynik unieważnionej tury (`stale`) w rozmowie głosowej | sterownik zostawał w „przetwarzam” | wstrzymanie z powodem `uniewazniona` | Astra III, ZG-01 |
| Wpis z wypowiedzi bez zgody na model | po włączeniu zgód szedł do modelu | lokalny do świadomego udostępnienia | XXIII-01 |
| Odpowiedź lokalna z danymi One w historii | szła do modelu mimo wyłączonej zgody sportowej | zasłonięta, gdy zgoda sportowa jest wyłączona albo cofnięta | XXIII-02 |
| Pytanie o rzecz znaną tylko lokalnie | do modelu, który jej nie znał | odpowiedź lokalna z pamięci, pytanie nie wychodzi | następstwo XXIII-01 |
| „Co mam jutro?”, „Co biegam w sobotę?” | zależnie od rozpoznania zamiaru | zawsze plan z One | Sports Brain, etap V |
| „Dlaczego akurat to?” po odpowiedzi o treningu | model bez danych | fakty Sports Brain; bez zgody sportowej zdanie lokalne z zapisów | etap V |
| Rachunek tempa i odcinków | kalkulator z zamrożonego One 1.4.5 | Sports Brain Cloud II 1.4.6 z wątkiem (serwery III i IV); demonstrator II bez zmian | etap V |
| „Piję kawę bez cukru.” | odmowa (reguła plotki o piciu) | zwykła rozmowa: wyjątek tylko dla pierwszej osoby „piję”; „Czy Kowalski pije?” nadal odmowa | fałszywa odmowa wykryta przy naprawie sprostowań |
| Prośba „nie zadawaj mi pytań” | nierozpoznana | tryb do odwołania, pytania usuwane z odpowiedzi | RC XXIII, pkt 1 |
| Trzy odpowiedzi z rzędu zakończone pytaniem | dozwolone | końcowe pytanie trzeciej odpowiedzi usuwane | charakter, etap III |
| Pochwała osoby albo pytania bez pokrycia, przytaknięcie na wejściu | przepuszczane | zdanie usuwane; pusta reszta daje uczciwą odmowę potwierdzenia | RC XXIII, pkt 2 |
| Sprostowanie samą wartością („chodziło mi o Poznań”) | mogło trafić w wpis, który już miał tę wartość | pomija takie wpisy; przy kilku kandydatach dopytuje | RC XXIII, pkt 3 |
| Dwa zdania o nazwie tej samej rzeczy | dwa wpisy | nowsze zastępuje starsze (tylko „wabi się”, „nazywa się”, „ma na imię”) | sprzeczne informacje, etap IV |
| Zaproszenie „zapytaj, jak poszło” przy sprawie po terminie | w każdej rozmowie | najwyżej w dwóch rozmowach | „nie przypominać bez potrzeby”, etap IV |
| Odpowiedź niepotwierdzona przez klienta | zostawała w rozmowie | wygasa przy następnej turze (tylko dla klienta, który prosi o potwierdzenia) | wygaszanie oczekujących tur, etap II |
| Tura po zerwaniu połączenia albo po 25 s | kończyła się po stronie serwera | anulowana | etap II |
| Instrukcja charakteru | `dna-1`, 4024 znaki | `dna-2`, 4469 znaków (pełna) albo 3428 (zwięzła, wariant `oszczedna`) | etapy III i VI |

Kopie cudzych dostaw w module (bez zmian w treści, z sumami kontrolnymi): `sports-brain-1.4.6/` (Cloud II, `67146665`), `alive-iii/` (Astra II, `04dd0d0d`), `regresja-rc/rc23/` (Wicedyrektor, `6dda9694`: `http.mjs` i `probe.mjs`).

Niezmienione mimo zgłoszonego problemu: reguła części ciała w `rdzen/bezpieczenstwo.mjs` (fałszywe alarmy na zwrotach potocznych) nadal czeka na decyzję integratora.

## GIVE HIM A VOICE (po ONE BUTTON IV)

| Sprawa | ONE BUTTON IV | Teraz | Powód |
|---|---|---|---|
| Odpowiedź na wiadomość wpisaną poza sesją głosową | tylko zapis na ekranie | czytana przez lektora w trybach „pisze-glos” i „rozmowa”; w trybie „pisze” jak dotąd | zgłoszenie Wicedyrektora, priorytet Dyrektora |
| Przycisk rozmowy w trybach pisanych | — | nie otwiera mikrofonu | „tryb pisany nigdy nie uruchamia mikrofonu” |
| Wiele STOP naraz | każde wysyłało żądanie | jedno żądanie naraz; lokalne uciszenie przy każdym | wielokrotne żądania STOP |
| Rozpoczęcie rozmowy, gdy mikrofon trzyma inna karta | obie słuchały | wstrzymanie z powodem „inna-karta” | równoczesny nasłuch w dwóch kartach |
| Tura do modelu | bez pytania o obecność klienta | pytanie o obecność przed wywołaniem (do 500 ms) i po odpowiedzi; tylko dla stron z kanałem | W4-02, decyzja Dyrektora |
| Tura wpisana unieważniona przez serwer albo łącze | brak zapisu | pusty zapis z oznaczeniem `przepadla` | ZG-01, W4-01 |
| Kolejność głosów | pierwszy lokalny głos polski | Microsoft Adam, potem Paulina, potem pozostałe | decyzja Dyrektora |

Kryteria zestawu Astry III nie zostały zmienione. Jedna adaptacja jej atrapy jest opisana w `wieslaw-4/GLOS.md` i wykonywana na kopii przez `regresja-rc/astra3.sh`; wynik bez adaptacji jest zachowany obok.

## THE REAL WIESŁAW V

| Sprawa | Przed | Teraz | Powód |
|---|---|---|---|
| Pytania o rok, sezon, ostatnie 365 dni | odpowiedź o bieżącym tygodniu | okres nazwany, liczy Sports Brain II | symulacja roku; RC XXVI |
| Poprawka rekordu w rozmowie | do modelu albo do pamięci | odpowiedź lokalna, pamięć nie przyjmuje rekordów z liczbą | źródłem rekordu jest dziennik One |
| Wybór wpisu do poprawki przy równym wyniku | nowszy wpis | wpis zaczynający się tym samym znaczącym słowem | symulacja roku: poprawka pracy trafiała w inny wpis |
| Liczby i warianty | kalkulator 1.4.6 | Sports Brain II z rejestrem; poprzednie demonstratory zostają na 1.4.6 | dostawa Cloud II `249da528` |
| Żądanie z zapisem liczby z dziennika bez zgody sportowej | wysyłane, jeśli to słowa rozmówcy | niewysyłane; wcześniejsza tura zasłonięta | kontrola wysyłki Cloud II, XXIII-02 |
| Instrukcja | `dna-2` | `dna-3`; nowy wariant `zwiezla` | charakter, koszty |
| Baner serwera | „Sports Brain Cloud II 1.4.6 (67146665)” | „Sports Brain II Cloud II (249da528)” | zmiana źródła; test banera zaktualizowany |

Reguły ochrony zdrowotnej, kryteria RC XXI–XXIII i zestaw Astry III nie zostały zmienione.


## THE REAL WIESŁAW VI

| Sprawa | Przed (V) | Teraz | Powód |
|---|---|---|---|
| Kto potwierdza obecność przed wywołaniem modelu | dowolna karta profilu | tylko karta, która zaczęła turę | Astra III P0-1 |
| „Usuń całą pamięć” i zmiana zgody w trakcie tury | tura kończyła się normalnie | tura unieważniona przed modelem, historią i lektorem | Astra III P0-2 |
| Zastąpiony fakt (miejsce, praca, trener, cel) | znikał | zostaje jako dawny, do modelu tylko przy pytaniu o przeszłość | zlecenie VI, Etap IV |
| Dane One w żądaniu | wszystkie działy przy każdym pytaniu o bieganie | dział, o który chodzi; przy pytaniu ogólnym wszystkie | zlecenie VI, Etap VI |
| Wariant `dluga` | zdanie mogło stać dwa razy | bez powtórzeń; instrukcja, okno i limity bez zmian | zlecenie VI, Etap VI |
| Baner i źródło liczb | „Sports Brain II Cloud II (249da528)” | „Sports Brain III Cloud II (91455b15)” | nowe źródło; test banera zaktualizowany |

Reguły ochrony zdrowotnej, zestawy Astry III i zamrożone banki nie zostały zmienione.

## WIESŁAW VII

| Sprawa | Przed (VI) | Teraz | Powód |
|---|---|---|---|
| Alarm przy zajętej bazie | żył w procesie, po restarcie znikał | dziennik obok bazy, wraca po restarcie | luka typu J17-02 znaleziona w VI |
| Wynik po cofnięciu i ponownej zgodzie | dawny wynik znów dostępny | trzeba policzyć od nowa | kontrakt Sports Brain IV; w teście mostu IV zmienione dwa oczekiwania, test mostu III bez zmian |
| Baner i źródło liczb | „Sports Brain III Cloud II (91455b15)” | „Sports Brain IV Cloud II (d60effc8)” | nowe źródło; test banera zaktualizowany |

Reguły rozpoznawania zdrowia w laboratorium i zestawy innych programistów nie zostały zmienione.

## WIESŁAW VIII

| Sprawa | Przed (VII) | Teraz | Powód |
|---|---|---|---|
| Przerwa dłuższa niż 90 s | wykrywana tylko w rozmowie głosowej, co 2 s, zegarem podanym przez widok | przy każdym zdarzeniu, dwoma zegarami, także w pisaniu, w łączu strony i na serwerze | Astra III, runda X |
| Odpowiedź sprzed snu | mogła wejść do rozmowy, następnego pytania i lektora | przepada; ochrona zostaje na ekranie bez głosu | jak wyżej |
| Powrót po śnie | mikrofon mógł słuchać dalej | tylko świadome kliknięcie | decyzja Dyrektora |
| Drugi czytnik | umowa v1 | v1 bez zmian; próbna v2 wyłączona domyślnie | porównanie na atrapach |

Przyjęte reguły `rozpoznanie-147.mjs`, umowa v1 i oczekiwania dawnych testów nie zostały zmienione. Wiesław VI pozostaje zamrożony.

## WIESŁAW IX

Wszystko poniżej działa tylko z opcją `ochrona` (`--ochrona`). Bez niej zachowanie jest takie jak w VIII.

| Sprawa | Przed (VIII) | Teraz | Powód |
|---|---|---|---|
| Komunikat przy trwającej ochronie | jedno zdanie o 112 dla każdego poziomu | zdanie i numery właściwe dla poziomu | zlecenie IX, punkt 4 |
| Czytnik po łagodnym ostrzeżeniu | nie był pytany | pytany za osobną zgodą | zlecenie IX, punkt 3 |
| Czekanie na czytnik | tura czekała na odczyt | czeka tylko model rozmowy i przekazanie treningu | zlecenie IX, punkt 6 |
| Brak serwera | komunikat o braku połączenia | karta sama ostrzega i później dosyła poziom | zlecenie IX, punkt 1 |
| Okno zdań czytnika | przetrwało usunięcie rozmowy, do 10 minut | czyszczone przy usunięciu i cofnięciu zgody | luka prywatności znaleziona w IX |
| Reguły v8 | tylko propozycja | dokładka w trybie `ochrona`, tylko podnosi | zlecenie IX; do One nadal nie weszły |

Przyjęte reguły, umowa Alive VI, zamrożone zestawy i oczekiwania dawnych testów nie zostały zmienione.

## YOUR RUNNING COMPANION

- **Wiesław opcjonalny.** Decyzja Dyrekcji: One i Wiesław są rozdzielone. Kontrakt `wieslaw-towarzysz-v1` w `towarzysz/KONTRAKT.md`.
- **Kasowanie treningu nie jest poleceniem pamięci.** „Usuń jutrzejszy trening” było rozumiane jako „zapomnij”. „Zapomnij o…” działa jak dotąd.
- **Prośba o zmianę planu** ma pole `zyczenie` i nowy tekst. Dotyczy tylko pokoju z duszą. Rdzeń (`wieslaw.mjs`) zachowuje dawny tekst.
- **Zapominanie zabiera dopowiedzenia** tuż po zapomnianej wypowiedzi oraz odpowiedź, która ją powtarza.
- **Czytnik Operacji IX** używa pamięci podręcznej dostawcy dla stałej instrukcji. Treść pytania i ocena bez zmian. Pakiet THE SECOND READER dla Astry Lokalnej bez zmian w działaniu.
- Reguły ochrony zdrowotnej i istniejące oczekiwania testów: bez zmian.

## Operacja XI (rozmowa)

| Zmiana | Było | Jest | Powód |
|---|---|---|---|
| Zakres zapomnienia | zdania ze wskazanym słowem i krótkie dopowiedzenia | cały wątek do zmiany tematu, najwyżej sześć wymian, i wspomnienia z niego | dopowiedzenia bez nazwy zdradzały temat |
| „Nie zapominaj” | rdzeń usuwał rozmowę roboczą | nic nie jest usuwane | odwrotny sens zdania |
| Początek długiej rozmowy | przepadał po 700 znakach streszczenia | archiwum tej rozmowy na komputerze, kasowane razem z nią | powroty do wątku |
| Opowieść ze słowem „zawody”, „plan”, „pogoda” | odpowiedź One albo odmowa | zwykła rozmowa | słowo to nie pytanie |
| Długość pogawędki | do 1400 znaków | do 420, o ile nikt nie prosi o wyjaśnienie | krótkie odpowiedzi |
| Myślenie Haiku 5.5 | domyślne | wyłączone | zjadało limit odpowiedzi; niesprawdzone z API |

Reguł ochrony zdrowotnej i oczekiwań istniejących testów nie zmieniałem.

## Operacja XII (prawdziwe One)

| Zmiana | Było | Jest | Powód |
|---|---|---|---|
| Punkt uruchomienia | kilka demonstratorów | `pomocnik/`, reszta tylko do regresji | zlecenie XII, punkt I |
| Odpowiedź nieprzyjęta przez One | zostawała w rozmowie, po awarii procesu wracała do modelu | znika przed następną turą, nie trafia na dysk | wykryte w próbie przerwania; zgłoszenie Astry III |
| Usunięcie wspomnienia przyciskiem | do kosza na 10 minut | od razu; kosz zostaje dla „zapomnij” powiedzianego słowem | przycisk ma potwierdzenie |
| Zlecone usunięcie konta | zwykłe „usuń pamięć” mogło je osłabić | usunięcie konta ma pierwszeństwo i jest ponawiane | wykryte przy adapterze |
| Rezerwacja po awarii | mogła blokować limit bez końca | „niepotwierdzona”, liczona tylko w swoim dniu i miesiącu | zlecenie XII, punkt VIII |
| „Daj mi chwilę”, „nie zadawaj pytań” bez zgody na model | ogólna odpowiedź | „Jasne.”, „Dobrze, bez pytań.” | zlecenie XII, punkt III |
| Imię rozmówcy | „Rozmówca”, gdy nieznane | pomijane | One nie przekazuje imienia |
| Sports Brain | VI, `802c4da9` | VIII, `f4bc22a4` | najnowszy kontrakt Cloud II |

Reguł ochrony zdrowotnej i oczekiwań istniejących testów nie zmieniałem.
