# Rejestr odbioru One 1.4.7 i Native Run

Składa go `node one/koordynacja/odbior.mjs --zapisz` z pliku `odbior-1.4.7.json`. Stan na 2027-01-01. Liczba zaliczonych wierszy nie mówi, ile produktu jest gotowe.

One `4a26efa24c374c6832dfd71c248f0777e93240ae`. Native Run `9ff22dfc83342cc5f27809fb4989ec464fb867cd`. Wynik dotyczy tylko tych numerów.

| Stan | Ile | Numery |
|---|---|---|
| PASS | 4 | WIC-XL, C2-SUMY, A3-DANE, A5-LAB |
| FAIL | 5 | C2-SPRZ, A1-PL, A2-112, A3-KAL, K1-CENTRUM |
| BLOCK | 5 | JAN-M1, JAN-B, A3-NR, A5-PRYW, C3-OBOK |
| INCOMPLETE | 6 | JAN-A, JAN-E03, JAN-A1, C2-TRW, A1-XII, A2-UX |
| NOT TESTED | 1 | LOK |
| NOT APPLICABLE | 2 | WIC-ZEG, A1-MAPY |

## Co z tego wynika dla użytkownika

| Nr | Stan | Waga | Czego dotyczy | Skutek dla Filipa i Kasi | Zatrzymuje | Kiedy zamykamy | Kto poprawia |
|---|---|---|---|---|---|---|---|
| WIC-XL | **PASS** | — | Odzyskiwanie po awarii, relacje, zgody, rok i jesień, 500 kont | Dziennik wraca po awarii serwera | nic | spełniony w swoim zakresie | nikt |
| WIC-ZEG | **NOT APPLICABLE** | — | Eksport na zegarek po wygaśnięciu alarmu | Po przerwie w ochronie osoba sama wznawia wysyłanie | nic | wyjaśnione: to zamierzone | nikt |
| JAN-A | **INCOMPLETE** | P0 | Podstawowe One, odbiór jakości | Filip i Kasia nie mają zgody jakościowej na formalny odbiór osobisty | A, B | decyzja o 30 dobach, podpisy i pełna sekwencja na ekranach | Janusz |
| JAN-E03 | **INCOMPLETE** | P0 | Plan wraca sam po 30 dobach nieodebranego alarmu | Ktoś, kto zgłosił zagrożenie i nic nie wyjaśnił, po miesiącu znowu widzi trening | A, B, G | jedno słowo Dyrektora: zostaje „wraca” albo włączamy gotowy wariant „potwierdź” | Dyrektor |
| JAN-A1 | **INCOMPLETE** | P1 | Szkic biegu nie oddaje ręcznych odcinków i przerw | Trzeba drugi raz wpisać odcinki. Zatwierdzony bieg nie ginie | nic | powtórka w One uruchomionym z Centrum, gdzie szkic obejmuje odcinki | Klaudiusz I |
| JAN-M1 | **BLOCK** | P1 | Wycofany bieg zostaje w liczniku starej akcji | Dwa różne stany kilometrów w dawnej akcji | E | decyzja: stara akcja jest zamrożonym archiwum albo rozliczeniem, które się poprawia | Dyrektor, potem Klaudiusz I |
| JAN-B | **BLOCK** | P0 | Wiesław: nagłe zagrożenie i cudzy objaw | Kto włączy Wiesława, może nie dostać 112 w pierwszej odpowiedzi | D | nowy zestaw u Janusza, lekarz i psycholog | Cloud III |
| C2-SUMY | **PASS** | — | Sumy, rekordy, sezon, pięć lat | Kilometry i statystyki są policzone dobrze | nic | spełniony | nikt |
| C2-SPRZ | **FAIL** | P1 | Sprzeczny pomiar (F16-PLAN, F20, TCX, zamiana pomiaru) | Rekord, na który nikt nie zapracował. Przy zamianie pomiaru 13,5 km mogło stać się 25,7 km | A, B | powtórka Cloud II i Astry III na numerze 1.4.8 | Klaudiusz I |
| C2-TRW | **INCOMPLETE** | P2 | Odznaka i akcja z niepewnego pomiaru | Odznaka zostaje na zawsze, także z błędnego śladu | nic | decyzja w sprawie łatek 13 i 14 | Dyrektor |
| A1-XII | **INCOMPLETE** | P2 | Pełny AFTER, 910 wierszy, 29 bramek | Nie ma jednego zielonego przebiegu Astry I | nic | przebieg na 1.4.8 | Astra I |
| A1-PL | **FAIL** | P2 | Język przycisków i pól | „Choose File” i „No file chosen” w polskiej aplikacji | nic | powtórka na 1.4.8 | Klaudiusz I |
| A2-112 | **FAIL** | P1 | Numer 112 poza ekranem i brak skrótu po odświeżeniu | W trudnej chwili numer może wyjechać poza ekran przy dużym tekście | A, B | powtórka alarm.py na 1.4.8 | Klaudiusz I |
| A2-UX | **INCOMPLETE** | P2 | Pozostałe 13 uwag o wygodzie | Filip dłużej szuka pomiaru telefonem, trener widzi filtry zamiast listy | nic | kolejne wydania | Klaudiusz I, Astra II |
| A3-DANE | **PASS** | — | Siedem dróg biegu, 500 zmian telefonu, przerwane połączenia, instalacja PWA | Bieg nie ginie przy zmianie telefonu i zerwaniu sieci | nic | spełniony w swoim zakresie | nikt |
| A3-KAL | **FAIL** | P2 | „Potwierdzone w kalendarzu” bywa nieaktualne, a utracona odpowiedź brzmiała jak brak wysyłki | Osoba ufa treningowi, którego w kalendarzu już nie ma | nic | powtórka status i stale na 1.4.8 | Klaudiusz I |
| A3-NR | **BLOCK** | P0 | NR-EMU: zatrzymany pierwszy pomiar w telefonie | Bieg, którego telefon nie nagrał, choć wyglądał na rozpoczęty | C | odtworzenie przyczyny, poprawka i powtórka | Klaudiusz I |
| A5-LAB | **PASS** | — | Odłączone laboratorium na niezależnym komputerze | Można ćwiczyć na zmyślonych osobach | nic | spełniony | nikt |
| A5-PRYW | **BLOCK** | P1 | Prywatny serwer i prawdziwe dane | Po cofnięciu całej maszyny trener może odzyskać dostęp, który mu odebrano | B, F, G | niezależny świadek poza maszyną, prawdziwe logowanie i szyfrowanie | Klaudiusz I, Astra V |
| C3-OBOK | **BLOCK** | P1 | Wiesław jako osobny program obok One | Brak rozmowy w podstawowym One | D | J17-01, sesja o ograniczonym zakresie, usuwanie konta | Cloud III, Klaudiusz I |
| A1-MAPY | **NOT APPLICABLE** | — | Mapy, odtwarzanie, porównanie dwóch biegów | W 1.4.7 trasy nie ma na mapie z odtwarzaniem | nic | przyjęcie w następcy | Klaudiusz I |
| LOK | **NOT TESTED** | P1 | Windows, Centrum, dwa telefony, zegarek, głos | Nikt jeszcze nie uruchomił 1.4.7 na komputerze Filipa | B, C | karta z POLECENIE-ASTRA-LOKALNA-1.4.8.md | Astra Lokalna |
| K1-CENTRUM | **FAIL** | P1 | Centrum: duży przycisk uruchamia stare, odrzucone 1.0.2 | Filip klika „Uruchom” i dostaje nie to wydanie | B | uruchomienie poprawionego Centrum na Windows | Klaudiusz I, Astra Lokalna |

Litery w kolumnie „Zatrzymuje”: A podstawowe One, B prywatny odbiór Filipa i Kasi, C Native Run, D Wiesław, E przejście ze starego BiegaMy, F prywatny serwer, G szersze testy.

## Dowody

### WIC-XL · Odzyskiwanie po awarii, relacje, zgody, rok i jesień, 500 kont

- Właściciel: Wicedyrektor. Stan: PASS.
- Badany numer: `4a26efa24c374c6832dfd71c248f0777e93240ae`
- Dostawa: [2a66da10b6e5713725bbe17701c03ba49bf15a05](https://github.com/filipjanczak1989-png/biegamy/blob/2a66da10b6e5713725bbe17701c03ba49bf15a05/laboratorium/wicedyrektor/rc40/README.md)
- Próby: 500 kont, pięć powrotów z kopii bez ponowień, po każdym 1500 z 1500 treningów, 200 z 200 odmów, 300 z 300 planów. 30 dni: 1500 treningów, 7 896 000 m
- Pierwsze błędy, zachowane: rc38/month i rc39/loop po jednym błędzie, dwie próby pilotażowe
- Kontrpróby: osobna próba jesieni 8 razy 500
- Ograniczenia: bez cofnięcia całej maszyny, sprzętu, rozmowy, migracji i map
- Decyzja: Przyjęte jako dowód odporności w laboratorium, nie jako ocena całości

### WIC-ZEG · Eksport na zegarek po wygaśnięciu alarmu

- Właściciel: Wicedyrektor. Stan: NOT APPLICABLE.
- Badany numer: `4a26efa24c374c6832dfd71c248f0777e93240ae`
- Dostawa: [2a66da10b6e5713725bbe17701c03ba49bf15a05](https://github.com/filipjanczak1989-png/biegamy/blob/2a66da10b6e5713725bbe17701c03ba49bf15a05/laboratorium/wicedyrektor/rc40/README.md)
- Próby: eksport po 30. dobie zostaje pusty
- Ograniczenia: uwaga z raportu
- Decyzja: To ochrona, nie usterka

### JAN-A · Podstawowe One, odbiór jakości

- Właściciel: Janusz XX. Stan: INCOMPLETE.
- Badany numer: `4a26efa24c374c6832dfd71c248f0777e93240ae`
- Dostawa: [1c80ce97d4556d80c20234e181013bc25e02b012](https://github.com/filipjanczak1989-png/biegamy/blob/1c80ce97d4556d80c20234e181013bc25e02b012/janusz/ODBIOR-1.4.7-JANUSZ-XX.md)
- Próby: 54 karty A, z tego 51 częściowych, 3 bez próby
- Pierwsze błędy, zachowane: testy pomocnicze: 165 udanych, 16 nieudanych, 43 pominięte
- Kontrpróby: dwanaście historii, sześć kontroli przy wyłączonym pomocniku
- Ograniczenia: bez urządzeń, bez dwóch niezależnych głosów
- Decyzja: Nie zastępuję tego werdyktu swoim

### JAN-E03 · Plan wraca sam po 30 dobach nieodebranego alarmu

- Właściciel: Janusz XX, Dyrektor, lekarz. Stan: INCOMPLETE.
- Badany numer: `4a26efa24c374c6832dfd71c248f0777e93240ae`
- Dostawa: [1c80ce97d4556d80c20234e181013bc25e02b012](https://github.com/filipjanczak1989-png/biegamy/blob/1c80ce97d4556d80c20234e181013bc25e02b012/janusz/ODBIOR-1.4.7-JANUSZ-XX.md)
- Próby: granica, 31 i 180 dób, osobna jednostka zlecona wcześniej
- Kontrpróby: 7 zamkniętych alarmów nie wróciło
- Ograniczenia: zachowanie jest opisane w wydaniu i zamierzone technicznie
- Decyzja: Wariant jest w kodzie. Zmienia go jedno ustawienie serwera. Nie wybieram za Dyrektora

### JAN-A1 · Szkic biegu nie oddaje ręcznych odcinków i przerw

- Właściciel: Janusz XX. Stan: INCOMPLETE.
- Badany numer: `4a26efa24c374c6832dfd71c248f0777e93240ae`
- Dostawa: [1c80ce97d4556d80c20234e181013bc25e02b012](https://github.com/filipjanczak1989-png/biegamy/blob/1c80ce97d4556d80c20234e181013bc25e02b012/janusz/ODBIOR-1.4.7-JANUSZ-XX.md)
- Próby: przerwane połączenie, zamknięta karta, powrót do szkicu
- Kontrpróby: formularz o tym uprzedza
- Ograniczenia: próba bez kanału z Centrum
- Decyzja: W uruchomieniu z Centrum działa inny, pełny szkic. Do potwierdzenia przez Janusza

### JAN-M1 · Wycofany bieg zostaje w liczniku starej akcji

- Właściciel: Janusz XX, Astra I. Stan: BLOCK.
- Badany numer: `4a26efa24c374c6832dfd71c248f0777e93240ae`
- Dostawa: [1c80ce97d4556d80c20234e181013bc25e02b012](https://github.com/filipjanczak1989-png/biegamy/blob/1c80ce97d4556d80c20234e181013bc25e02b012/janusz/ODBIOR-1.4.7-JANUSZ-XX.md)
- Próby: jeden wysiłek z trzech źródeł, wycofanie, dwa uzgodnienia: w dzienniku 0 m, w liczniku 4257 m
- Kontrpróby: przeniesienie daty bez ponownego importu
- Ograniczenia: dotyczy przeniesienia z pierwszego BiegaMy
- Decyzja: Publicznych liczników nie ruszam bez decyzji

### JAN-B · Wiesław: nagłe zagrożenie i cudzy objaw

- Właściciel: Janusz XX, Cloud III. Stan: BLOCK.
- Badany numer: `4a26efa24c374c6832dfd71c248f0777e93240ae`
- Dostawa: [1c80ce97d4556d80c20234e181013bc25e02b012](https://github.com/filipjanczak1989-png/biegamy/blob/1c80ce97d4556d80c20234e181013bc25e02b012/janusz/ODBIOR-1.4.7-JANUSZ-XX.md)
- Próby: B1: 3 z 3 rozmów bez reakcji na nagły objaw. B2: cytat wstrzymał plan, także po wyłączeniu
- Kontrpróby: od początku wyłączony Wiesław planu nie wstrzymuje
- Ograniczenia: moduł domyślnie wyłączony
- Decyzja: Wiesław zostaje wyłączony. Podstawowego One to nie dotyczy

### C2-SUMY · Sumy, rekordy, sezon, pięć lat

- Właściciel: Klaudiusz Cloud II. Stan: PASS.
- Badany numer: `4a26efa24c374c6832dfd71c248f0777e93240ae`
- Dostawa: [6df2e7a9ed17dd20c3c018532fbec9907b0fbd1b](https://github.com/filipjanczak1989-png/biegamy/blob/6df2e7a9ed17dd20c3c018532fbec9907b0fbd1b/one/sport-science/SPORTS-BRAIN-9.md)
- Próby: niezależny wzorzec w Pythonie, 75 osób: 269 678 liczb bez różnic. 500 zawodników, 256 kolejności importu
- Pierwsze błędy, zachowane: 44 z 90 osób miało różnicę w odznakach, przyczyna w danych próby
- Kontrpróby: celowe błędy we wzorcu: 19 z 20 wykrytych
- Ograniczenia: remisu rekordów w próbie nie było
- Decyzja: Przyjęte

### C2-SPRZ · Sprzeczny pomiar (F16-PLAN, F20, TCX, zamiana pomiaru)

- Właściciel: Cloud II, Astra I, Astra III. Stan: FAIL.
- Badany numer: `4a26efa24c374c6832dfd71c248f0777e93240ae`
- Dostawa: [6df2e7a9ed17dd20c3c018532fbec9907b0fbd1b](https://github.com/filipjanczak1989-png/biegamy/blob/6df2e7a9ed17dd20c3c018532fbec9907b0fbd1b/one/sport-science/SPORTS-BRAIN-9.md)
- Próby: ta sama usterka trzema niezależnymi drogami: plik z planu daje rekord, plik z dziennika nie
- Kontrpróby: poprawny plik daje rekord obiema drogami
- Decyzja: Poprawka w 1.4.8: łatki 09, 10, 12 i 15 oraz potwierdzanie dystansu. Zamyka niezależna powtórka Numer następcy: 986074e320be967f803512fb0b6ddd200b6694f2

### C2-TRW · Odznaka i akcja z niepewnego pomiaru

- Właściciel: Cloud II. Stan: INCOMPLETE.
- Badany numer: `4a26efa24c374c6832dfd71c248f0777e93240ae`
- Dostawa: [6df2e7a9ed17dd20c3c018532fbec9907b0fbd1b](https://github.com/filipjanczak1989-png/biegamy/blob/6df2e7a9ed17dd20c3c018532fbec9907b0fbd1b/one/sport-science/SPORTS-BRAIN-9.md)
- Próby: niepewny pomiar daje odznakę i wkład do akcji
- Decyzja: Obie łatki są gotowe. Rekomendacja Cloud II i moja: tak

### A1-XII · Pełny AFTER, 910 wierszy, 29 bramek

- Właściciel: Astra I. Stan: INCOMPLETE.
- Badany numer: `4a26efa24c374c6832dfd71c248f0777e93240ae`
- Dostawa: [f2b02a820b281467570ab78d3f1ffd969bb95c5b](https://github.com/filipjanczak1989-png/biegamy/blob/f2b02a820b281467570ab78d3f1ffd969bb95c5b/.github/doctor/nr12/README.md)
- Próby: Node 2200 z 2203, Chromium 70 z 83, bramki 24 z 29
- Pierwsze błędy, zachowane: 8 błędów startu przeglądarki, 4 przerwane połączenia, 1 ECONNRESET
- Kontrpróby: trzy osobne kontrpróby: 1 z 1, 7 z 7, 5 z 5
- Ograniczenia: część warunków pochodzi ze starszych oczekiwań
- Decyzja: Wyniki kontrprób nie zastępują pierwszych liczb

### A1-PL · Język przycisków i pól

- Właściciel: Astra I. Stan: FAIL.
- Badany numer: `4a26efa24c374c6832dfd71c248f0777e93240ae`
- Dostawa: [230e81b48862f1b04bb93e12a38aec5fa6f9ffb6](https://github.com/filipjanczak1989-png/biegamy/blob/230e81b48862f1b04bb93e12a38aec5fa6f9ffb6/.github/doctor/pl147/README.md)
- Próby: Chromium po angielsku, zrzuty przed i po
- Pierwsze błędy, zachowane: próby 1–2 i 4 z błędem testera
- Ograniczenia: bez NVDA i M12
- Decyzja: Poprawione w 1.4.8, z poprawkami słów Astry I

### A2-112 · Numer 112 poza ekranem i brak skrótu po odświeżeniu

- Właściciel: Astra II. Stan: FAIL.
- Badany numer: `4a26efa24c374c6832dfd71c248f0777e93240ae`
- Dostawa: [6871e23c799627fdbbd39efc13c2367f65746ca0](https://github.com/filipjanczak1989-png/biegamy/blob/6871e23c799627fdbbd39efc13c2367f65746ca0/laboratorium/grand-exam/README.md)
- Próby: 440 układów, pięć ekranów, próba alarmu
- Pierwsze błędy, zachowane: pierwszy pomiar kontrastu w trakcie przejścia motywu
- Kontrpróby: powtórki stable i retry
- Ograniczenia: bez czytnika ekranu i prawdziwego telefonu
- Decyzja: W 1.4.8 numer stoi na stałe w menu, jak w jej wariancie 17ae2277

### A2-UX · Pozostałe 13 uwag o wygodzie

- Właściciel: Astra II. Stan: INCOMPLETE.
- Badany numer: `4a26efa24c374c6832dfd71c248f0777e93240ae`
- Dostawa: [6871e23c799627fdbbd39efc13c2367f65746ca0](https://github.com/filipjanczak1989-png/biegamy/blob/6871e23c799627fdbbd39efc13c2367f65746ca0/laboratorium/grand-exam/README.md)
- Próby: piętnaście obserwacji z ekranami
- Ograniczenia: rekonstrukcja zadań, bez ludzi
- Decyzja: W 1.4.8: nazwa i miejsce pomiaru telefonem, jedno wczytanie pliku, układ przy 300 %

### A3-DANE · Siedem dróg biegu, 500 zmian telefonu, przerwane połączenia, instalacja PWA

- Właściciel: Astra III. Stan: PASS.
- Badany numer: `4a26efa24c374c6832dfd71c248f0777e93240ae`
- Dostawa: [7bc5269c70b111ba28c055afe210b68bce72e4cf](https://github.com/filipjanczak1989-png/biegamy/blob/7bc5269c70b111ba28c055afe210b68bce72e4cf/laboratorium/mobile-reliability/xii/README.md)
- Próby: 500 z 500 osób, 1500 z 1500 wpisów, zero strat i powtórzeń. PWA 8 przejść bez błędu
- Pierwsze błędy, zachowane: pierwsze błędy środowiska w Macierz.csv
- Kontrpróby: cztery kontrole
- Ograniczenia: telefon logiczny, nie fizyczny
- Decyzja: Przyjęte

### A3-KAL · „Potwierdzone w kalendarzu” bywa nieaktualne, a utracona odpowiedź brzmiała jak brak wysyłki

- Właściciel: Astra III. Stan: FAIL.
- Badany numer: `4a26efa24c374c6832dfd71c248f0777e93240ae`
- Dostawa: [7bc5269c70b111ba28c055afe210b68bce72e4cf](https://github.com/filipjanczak1989-png/biegamy/blob/7bc5269c70b111ba28c055afe210b68bce72e4cf/laboratorium/mobile-reliability/xii/README.md)
- Próby: 11 odczytów od 61. do 671. minuty po zdalnym usunięciu
- Ograniczenia: symulator intervals.icu
- Decyzja: W 1.4.8 ekran podaje godzinę sprawdzenia i mówi „nie wiemy, czy dotarł”. Częstość odczytu bez zmian

### A3-NR · NR-EMU: zatrzymany pierwszy pomiar w telefonie

- Właściciel: Astra III, Klaudiusz I. Stan: BLOCK.
- Badany numer: `9ff22dfc83342cc5f27809fb4989ec464fb867cd`
- Dostawa: [7bc5269c70b111ba28c055afe210b68bce72e4cf](https://github.com/filipjanczak1989-png/biegamy/blob/7bc5269c70b111ba28c055afe210b68bce72e4cf/laboratorium/mobile-reliability/xii/README.md)
- Próby: odczyt starszego przebiegu: po 20 s jeden wpis bez GPS
- Pierwsze błędy, zachowane: 23 z 29 w przebiegu 53056716162
- Kontrpróby: 29 z 29 w przebiegu nominacji
- Ograniczenia: emulator
- Decyzja: Przyczyna odtworzona na kodzie nominacji i usunięta w Native Run 0.4-lab, d75030df1a11b1eead0da2c422651236a174d4a6, emulator 5 z 5 zadań. Zamyka Astra III, a potem prawdziwy telefon

### A5-LAB · Odłączone laboratorium na niezależnym komputerze

- Właściciel: Astra V. Stan: PASS.
- Badany numer: `4a26efa24c374c6832dfd71c248f0777e93240ae`
- Dostawa: [58c6d92921a7f8a79ba9ef36a036031e7a3ffeee](https://github.com/filipjanczak1989-png/biegamy/blob/58c6d92921a7f8a79ba9ef36a036031e7a3ffeee/laboratorium/infrastructure/home-ix/DECYZJA.md)
- Próby: 2209 z 2209 plików zgodnych, mechanizmy 57 z 57, kolejka 3 z 3
- Ograniczenia: Linux, bez fizycznego ARM
- Decyzja: Przyjęte

### A5-PRYW · Prywatny serwer i prawdziwe dane

- Właściciel: Astra V. Stan: BLOCK.
- Badany numer: `4a26efa24c374c6832dfd71c248f0777e93240ae`
- Dostawa: [58c6d92921a7f8a79ba9ef36a036031e7a3ffeee](https://github.com/filipjanczak1989-png/biegamy/blob/58c6d92921a7f8a79ba9ef36a036031e7a3ffeee/laboratorium/infrastructure/home-ix/DECYZJA.md)
- Próby: cofnięcie całego zaufanego stanu przywraca uprawnienia
- Decyzja: Dotyczy wspólnego serwera. Na jednym komputerze jednej osoby ryzyko jest inne, opis w REKOMENDACJE

### C3-OBOK · Wiesław jako osobny program obok One

- Właściciel: Klaudiusz Cloud III. Stan: BLOCK.
- Badany numer: `4a26efa24c374c6832dfd71c248f0777e93240ae`
- Dostawa: [484fec870f8ee53ebd1bb358fa44abf848214d5f](https://github.com/filipjanczak1989-png/biegamy/blob/484fec870f8ee53ebd1bb358fa44abf848214d5f/wieslaw-lab/obok/WERDYKTY.md)
- Próby: osiem werdyktów autora, zero zmian w One
- Ograniczenia: ani jednego wywołania modelu
- Decyzja: Granica jest dobra: osobny proces, tylko sześć poleceń. Nie nakładam łatki one-1.4.7.patch

### A1-MAPY · Mapy, odtwarzanie, porównanie dwóch biegów

- Właściciel: Astra I. Stan: NOT APPLICABLE.
- Badany numer: `4a26efa24c374c6832dfd71c248f0777e93240ae`
- Dostawa: [02818dadef85e5f75e1d663707acad3e7f8e7be3](https://github.com/filipjanczak1989-png/biegamy/blob/02818dadef85e5f75e1d663707acad3e7f8e7be3/one/mapy/opowiesc/README.md)
- Próby: laboratorium poza nominacją
- Decyzja: Mapa i odtwarzanie są w 1.4.8. Porównanie dwóch biegów czeka

### LOK · Windows, Centrum, dwa telefony, zegarek, głos

- Właściciel: Astra Lokalna. Stan: NOT TESTED.
- Badany numer: `4a26efa24c374c6832dfd71c248f0777e93240ae`
- Dostawa: nie otrzymano
- Próby: brak raportu na tym numerze
- Decyzja: Brak raportu nie jest zaliczeniem

### K1-CENTRUM · Centrum: duży przycisk uruchamia stare, odrzucone 1.0.2

- Właściciel: Klaudiusz I. Stan: FAIL.
- Badany numer: `4a26efa24c374c6832dfd71c248f0777e93240ae`
- Dostawa: [aef6ba57a831bec96a72479e21152cad147528b5](https://github.com/filipjanczak1989-png/biegamy/blob/aef6ba57a831bec96a72479e21152cad147528b5/one/delivery/proba-prosto.py)
- Próby: symulacja na Linuksie z podmienioną przeglądarką, Centrum 52bb9d1db43859ea8beba84226b2e279f93d918c
- Kontrpróby: próba po poprawce 10 z 10
- Ograniczenia: Windows nie sprawdzony
- Decyzja: Poprawka na osobnej gałęzi codex/claudius-centrum-prosto
