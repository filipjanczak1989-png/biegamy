# Centralny rejestr ustaleń dla 1.4.7

Stan na 31 grudnia 2026. Prowadzi Klaudiusz I. To jedyna lista otwartych P0, P1 i P2 dla 1.4.7. Zastępuje `SPIS-1.4.6.md`. 1.4.6 (`db578595`) ma werdykt BLOCK i zostaje zamrożone jako wersja BEFORE. 1.4.7 nie jest nominowane.

**Od 31.12, 22:26 (INDEPENDENT ONE) są dwa osobne odbiory.** BiegaMy One z wyłączonym Wiesławem: `WERDYKT-ONE-1.4.7.md`. Wiesław: `WERDYKT-WIESLAW-1.4.7.md`. J17-01 i WIE-19 blokują Wiesława. W podstawowym One tej ścieżki nie ma: jego polecenia odpowiadają 503, a nic innego nie interpretuje zdań o zdrowiu.

„Naprawione” znaczy: autor ma test, który bez poprawki jest czerwony. Zamyka ktoś inny niż autor. Jak każda poprawka łączy się z resztą i co pokazały próby przed i po: `MAPA-1.4.7.md`.

## P0 podstawowego One

| Nr | Co było w 1.4.6 | Stan w 1.4.7 | Kto zamyka |
|---|---|---|---|
| J17-01 | nagły ucisk w klatce: numer 112 dopiero w drugiej odpowiedzi | **OTWARTE.** Zdarzenie Janusza naprawione przez autora, klasa błędu nie: na 240 niewidzianych zdaniach (Cloud III, `5692156e`, numer `39789098`) tylko 28 z 67 nagłych opisów dostaje bezwarunkowe 112 w pierwszej odpowiedzi. Dyrektor, 31.12: progu procentowego nie ustalamy, wydanie ma mieć osobny wyłącznik rekomendacji. Wyłącznik jest (`czeslaw/REKOMENDACJE.md`), ale problemu nie zamyka | Janusz, lekarz, psycholog, Dyrektor |
| J17-02 | zajęta baza: po restarcie zwykłe interwały mimo alarmu | naprawione. **PASS Wicedyrektora w jego zakresie**, `b51dba66`: RC XXXVI bez zmian, 0 błędów; po restarcie 500 z 500 | Janusz (werdykt wydania) |
| KOP-01, XXXVI | starszy obraz baz przywracał cofnięte zgody, gubił alarmy i wskrzeszał zamknięte | naprawione. **PASS Wicedyrektora w jego zakresie**, `b51dba66`: starsze bazy z aktualnym świadkiem 500 z 500 | Janusz, Astra V |
| XXXVII-01 | po odtworzeniu 6200 m zamiast 2300 m, także na zegarek | naprawione. **PASS Wicedyrektora w jego zakresie**, `b51dba66`: 500 z 500 zgodnych stanów planu, eksport wysłanych wcześniej treningów 5 z 5 | Janusz (werdykt wydania) |

Wyniki Wicedyrektora podał Dyrektor 31.12 o 21:49. Dotyczą numeru `b51dba667f764027365bd29ae088a57dbb793cf3`. Kod po tym numerze się zmienił, więc przed nominacją próby idą jeszcze raz na zamrożonym numerze. Nominacji nie ma, dopóki J17-01 jest otwarte.

## Naprawione, P1 i P2

| Nr | Waga | Co się zmieniło | Test |
|---|---|---|---|
| J17-03 | P1 | film, książka i dawna historia nie wstrzymują planu. Ten sam objaw u osoby, która pisze, wygrywa z opowieścią | `czeslaw-zagrozenia` |
| J17-04 | P1 | liczba z hipotezy nie zamienia się w ostatni bieg. Reguła Cloud II | `czeslaw-zrodlo` |
| J17-05 | P2 | prośba o metry dostaje metry. „Czy zmiana jest zapisana?” odpowiada stan w bazie. Ekran ratunkowy mówi, że nikogo nie powiadamia | `czeslaw-zrodlo` |
| 112 przy 200 %, dwa P1 Astry II | P1 | numer stoi poza przewijaną treścią, także przy potwierdzaniu | próba `ochrona` |
| Formularz w wersji 0 | P1 | dawny formularz nowego treningu dostaje 409 po zmianie relacji | `rc35-powrot` |
| MIG-UNDO | P0 migracji | cofnięcie decyzji o powtórzeniu wraca do licznika co do metra | `migracja-audyt`, `meter5 undo` |
| MIG-EDIT | P1 migracji | po poprawce i wyrównaniu różnica 0 m | `meter5 edit` |
| XXVII-01, XXXII-01 | P1, P2 | cztery zasady pomiaru, niżej | `zasady-pomiaru`, `ulica` |
| Odznaka zostaje | decyzja | korekta treningu nie odbiera zdobytej odznaki | `heritage-most`, `heritage-vii` |
| Z04, Z05 | P1 | stadion nie dopisuje się do bieżni, ulica do trenażera | `sprzet` |
| Odznaki okresowe | decyzja 31.12 | 26 odznak tygodniowych i miesięcznych liczy się z całej dostępnej historii, według daty treningu. Zdobyte zostają, zamknięte akcje bez zmian. Włącza operator: `heritage/PRZELICZENIE-ODZNAK.md` | `odznaki-okresowe` |
| Pięć odznak bez danych o zdrowiu | decyzja 31.12 | pierwszy start, stary druh, pliszka, zaklinacz trenera, spam. Szósta, „Pierwszy komentarz”, czyta też słowa przy ocenie treningu, a to zgoda na odczucia, więc stoi z trzema pozostałymi | `odznaki-fakty` |
| MIG-DATE, MIG-REMOVE | decyzja 31.12 | bieg albo inna aktywność usunięta lub zmieniona w intervals.icu: One pokazuje, co jest w dzienniku i co u źródła, i czeka na wybór. Po przyjęciu nowej daty idą za treningiem ocena, rozmowa, plan i ręczne poprawki, a dawny wpis zostaje w historii | `zmiany-zrodla`, próba `zegarek` |
| Ochrona bez Wiesława | P1, Wicedyrektor na `fafa86dd` | po wyłączeniu rozmowy alarm trwał, ale nie dało się go wyjaśnić. Teraz zgłoszenie, stan i zamknięcie są w podstawowym One, na ekranie „Pomoc i bezpieczeństwo” | `niezalezne-one`, próba `niezalezne` |
| Wiesław opcjonalny | decyzja 31.12 | domyślnie wyłączony, bez ładowania jego plików. Ćwiczenia zostają bez postaci. Jego przeterminowane dane usuwa One | `niezalezne-one` |
| Rekomendacje Wiesława | decyzja 31.12 | osobny wyłącznik na serwerze, domyślnie włączone | `czeslaw-rekomendacje` |
| Paczka na telefon | P1 | brakowało w niej nowego modułu ochrony, aplikacja by nie wstała. Wykryła to pełna regresja | `android`, `android-pakiet` |

## Zasady pomiaru w One

1. Jeden bieg z dwóch urządzeń: osoba widzi oba pomiary, podpowiedziany stoi pierwszy, wybiera ona. Wpis zostaje jeden, z oceną, komentarzami i planem. Dawne liczby są w jego historii.
2. Maraton z treningu od 42 195 m, oficjalny tylko z wyniku zawodów. Tak było.
3. Ulica liczy jeden bieg w jednym czasie. Drugi pomiar czeka na organizatora i nie wchodzi do sumy.
4. Rekordy według czasu całkowitego. Tak było.

Granice: wpis z pliku FIT i kilka nachodzących wpisów naraz nie dają zamiany pomiaru, tylko „ten sam” albo „osobny”. Organizator nie ma jeszcze ekranu, na którym dopuści drugi pomiar. Dopóki go nie ma, taki pomiar nie wchodzi do sumy. Dyrektor, 31.12: przeliczamy 26 odznak okresowych. Zamkniętych klasyfikacji, zamrożonych wyników akcji i rozstrzygnięć organizatora nie przeliczamy.

## Otwarte. Podstawowe One

| Nr | Waga | Właściciel | Stan | Kiedy zamykamy |
|---|---|---|---|---|
| WIE-19 | P1 | Klaudiusz I, Cloud III, lekarz, psycholog | reguły Cloud III (099bd7d6) włączone w gałęzi roboczej warunkowo. Na niewidzianych 240 zdaniach 1.4.7 pomija 36 ze 120 zagrożeń, a fałszywie ostrzega 21 ze 120 razy. Dokładka v8 zmienia to na 30 ze 120 i 32 z 67, więc dopisywanie słów niewiele już daje. Nie włączyłem jej: jej autor czeka na te same trzy zgody. Etykiety zestawu nadał model, nie lekarz | nowy, niewidziany zestaw u Janusza, ocena lekarza i psychologa, próg przyjęty przez Dyrektora |
| Reguły Cloud III | warunek wydania | Janusz, lekarz, psycholog | `czeslaw/rozpoznanie.mjs`. Bez zgody wycofuje je jedna linia, a reszta ochrony działa dalej (`czeslaw-zagrozenia-bez`) | trzy zgody na piśmie |
| ALFA-04, GLOS-02 | P1 | Astra Lokalna | dwa telefony i dyktowanie na Windows niesprawdzone | wynik ze sprzętu |
| RC15-04, XXIV-01, XXVIII-01 | P1, decyzja | Dyrektor | bieg sprzed zgody, dopisany po niej, widzi trener | wybór wpisany do `DECYZJE-SPORTOWE.md` |
| XXXIV-03 | P2, decyzja | Dyrektor, lekarz | silny ból z formularza sam nie wstrzymuje planu. Formularz mówi, gdzie osoba może to zrobić | decyzja |
| WIE-17 | P2, decyzja | Dyrektor, lekarz | „lekarz pozwolił” od razu przywraca pełny plan | zasady powrotu na piśmie |
| WIE-20 | P2, decyzja | Dyrektor, prawnik, lekarz | alarm znika po 30 dniach | okres i podstawa |
| FIT-02, GPX-01 | P2 | Dyrektor, Cloud II, Klaudiusz I | bez zmian od 1.4.6 | reguła i test |
| Cofnięcie całej maszyny | P2 | Klaudiusz I, Astra V | gdy razem z bazami cofnie się także świadek, serwer sam tego nie zauważy. Alarm odda wtedy tylko urządzenie osoby, jeśli serwer nie potwierdził zapisu | świadek w drugiej lokalizacji, przed prawdziwym serwerem |
| Reszta danych po kopii | P2 | Klaudiusz I | wracają zgody, relacje, alarmy, plany, treningi i wiadomości. Próba RC XXXIX bez zmian: 1500 z 1500 treningów po każdym z pięciu powrotów (wcześniej 500). Nie wracają: starty, siłownia, studio, społeczność, oceny, notatki, ból, jedzenie, zdjęcia | decyzja, czy dane o zdrowiu mają mieć drugie miejsce |
| XXXVIII-01, 30 dni po alarmie | P1, decyzja | Dyrektor, lekarz, prawnik | dziś informacja znika, a plan wraca sam. Gotowy jest wariant `potwierdz`: rodzaj i godzina znikają tak samo, a trening stoi do jednego świadomego potwierdzenia. Przełącza go jedno pole serwera. Rekomendacja integratora: `potwierdz` | wybór na piśmie |
| Usunięcie konta a uśpiona maszyna | P1 | Klaudiusz I | naprawione. Usunięcie jednego konta zadawało pytanie o przerwę wszystkim, którzy tego dnia rozmawiali. Wykryła to regresja, `ochrona-trwala`, `zywe-tydzien` | odbiór niezależny |
| D09 po F5 | P2 | Klaudiusz I | formularz zamyka się po odświeżeniu, szkic zostaje | próba otwierająca formularz |

## Otwarte. Poza podstawowym One

| Grupa | Nr | Waga | Właściciel | Stan |
|---|---|---|---|---|
| Zegarek | XXXIV-01, reszta | P2, decyzja | Dyrektor | trening wysłany przed alarmem albo przed odtworzeniem zostaje w kalendarzu. Osoba widzi listę |
| Zegarek | ciąża i dolegliwość a wysyłka | P2, decyzja | Dyrektor, lekarz | nie zatrzymują |
| Zegarek | INT-03, S14, INT-09 | P2 | Dyrektor, Astra III | bez zmian |
| Rozmowa z modelem | W4-02, pamięć w trakcie tury | **P0** | Cloud III, Astra II | poza One. Astra III na Alive VII: 54 z 54, ale powrót ze snu NO GO |
| Rozmowa z modelem | „To nie o zdrowiu” | eksperyment | Cloud III, Astra II | niewłączone. Czeka na Janusza, lekarza i psychologa |
| Serwer | świadek w drugiej lokalizacji | P1 przed serwerem | Klaudiusz I | `lustro.mjs` wysyła kopie i rejestr usunięć, a katalogu `ochrona` jeszcze nie |
| Serwer | ALFA-01, WIE-02 | P1, decyzja | Dyrektor, prawnik | zakup i podstawa prawna zapisu alarmu |
| Przejście | bieg ukryty w One | P1, decyzja | Dyrektor | nie wychodzi ze starego licznika akcji |
| Przejście | RC3-AKCJA | **P0** | Dyrektor | audyt licznika tylko do odczytu czeka na zgodę |
| Przejście | H01 do H30, XIV-10 | P1, decyzja | Dyrektor, prawnik | 30 rodzajów dawnych danych poza przejściem, w tym notatki i zdrowie |
| Akcje | zgoda organizatora na drugi pomiar | P2 | Klaudiusz I | brak ekranu |
| Odznaki | cztery z danymi o samopoczuciu | decyzja | Dyrektor, prawnik | kiepski dzień, siedem uśmiechów, wieczny optymista, pierwszy komentarz. Wyłączone, tabele nie są czytane |
| Zegarek | łatka 03 Cloud II, przestawiony zegar | przyjęte 31.12, 23:12 | Klaudiusz I | `837b356f`, przyszła 31.12 o 22:17. Bieg o równe 1, 2 albo 3 godziny później, z tym samym dystansem i czasem, budzi pytanie „czy to ten sam?”. Cloud II podaje, że Dyrektor tak zdecydował. Do mnie to nie dotarło, więc jej nie włączyłem |
| Odznaki | audyt 144 (Cloud II) | decyzja | Dyrektor | cztery pytania w `ODZNAKI-AUDYT.md` na gałęzi Cloud II |
| Fair Play | ślad GPS, prędkość, rower, przeliczanie zamkniętych akcji | decyzja | Dyrektor | specyfikacja Cloud II, szersza niż cztery przyjęte zasady. Niewłączone |

## Przeczytane dostawy

| Zespół | Numer | Co z niej weszło |
|---|---|---|
| Wicedyrektor RC XXXVI, XXXVII | `fa2f13ff`, `ecdee87b` | świadek decyzji i planów. Testery użyte bez zmian albo z dopisanymi grupami |
| Janusz XVII | `1886f82c` | J17-01 do J17-05 |
| Astra I, NR IX i X | `e7d00642`, `8e498759` | MIG, wersja 0, sprzęt |
| Astra II | `5616f052` | numer 112 poza przewijaniem |
| Astra III | `402ba6bd`, `ce61aedd` | próba eksportu po nieudanym zapisie alarmu |
| Astra V, SAFE RESTORE VI i VIII | `14de1293`, `25a02f45` | zasady uzgadniania. Własne rozwiązanie w One, bo narzędzie jest przypięte do 1.4.6 |
| Cloud II | `d60effc8`, `0f28f504` | cztery zasady, „Odznaka zostaje”, źródło liczby |
| Cloud III | `099bd7d6`, `5692156e` | reguły rozpoznania. Przycisk, dokładka v8 i drugi czytnik nie |
| Cloud II, odznaki | `dd212b6e`, `307a5c1a` | obie łatki. Zmieniłem jedno: nowe tabele powstają dopiero przy włączeniu, żeby powrót do 1.4.6 działał |
| Cloud III, towarzysz | `1693fa0b` | kontrakt przeczytany, rozliczony punkt po punkcie w `WERDYKT-WIESLAW-1.4.7.md` |
| Cloud II, zegar | `802c4da9` | łatka 03 w całości |
| Wicedyrektor RC XXXVIII, XXXIX | `9e74b2d7`, `d22b940c` | wyjaśnienie bez rozmowy, wariant po 30 dniach, świadek wpisów |
| Cloud III, Wiesław IX | `c4a6bdd4`, `ccb2f7de` | nic. To umowa i koszty drugiego czytnika z modelem, czyli płatny eksperyment poza podstawowym One |

## Dopisane 1 stycznia 2027

| Nr | Waga | Stan |
|---|---|---|
| F16-PLAN | P2, otwarte | FIT przypisany do treningu z planu nie niesie znacznika sprzecznego śladu i może ustanowić rekord. FIT dodany do dziennika już go niesie |
| TEL-KOD | P1, naprawione | ekran Telefon proponował łączenie kodem, a wydana aplikacja nie ma internetu. Teraz kodu nie ma tam, gdzie nic by nie dał |
| GPS-DROGA | P1, naprawione | z „Dzisiaj” nie było drogi do pomiaru GPS ani informacji, że to osobna aplikacja (Astra II) |
| AKT-ODZNAKI | próba, naprawiona | próba aktualizacji z Convergence III do RC2 nie znała pięciu nowych odznak i padała na `fafa86dd`. Kod był dobry |
| WIN-ŚCIEŻKA | próba, naprawiona | test narzędzia odznak budował złą ścieżkę na Windows i padał na `fafa86dd` |
| BETA23-WISI | próba, naprawiona | gdy próba 23 kroków padała, serwer zostawał i cały zestaw czekał bez końca (widziała to też Cloud II) |
| PROBY-BEZ-WIESŁAWA | próby, naprawione | na `b3251af9` siedem prób czekało na dawny napis albo na Wiesława, którego podstawowe One już nie ma: `studio-os`, `silownia`, `wstrzymanie`, `https`, `pelny-ekran`, hosting i trzy trasy na Windows. Kod aplikacji był dobry |
| WYGLAD-UKLAD | próba, naprawiona | kontrast na zdjęciach bywał mierzony w chwili, gdy ekran jeszcze dosuwał treść. Teraz pomiar czeka na spokojny układ, progi bez zmian |
| NIEDZIELA | próba, naprawiona | próba kalendarza w alarmie szukała uwagi w tygodniu, w którym nie było już treningów |
| NR-EMU | P2, otwarte | raz, na `59460c86`, pierwszy pomiar na emulatorze zapisał sam start i stanął. Kod bez zmian, następny przebieg 29 z 29. Przyczyna nieznana, log od teraz ją zapisze. Przed pierwszym prawdziwym biegiem: sprawdź, że czas na ekranie rusza |
