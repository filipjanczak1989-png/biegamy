# Centralny rejestr ustaleń dla 1.4.6

> Zastąpiony przez `SPIS-1.4.7.md`. Zostaje jako zapis stanu z dnia nominacji 1.4.6.

Stan na 31 grudnia 2026, po nominacji. Zamrożony numer: `db5785954e252a2d7feb81374f271eba37c54613`. Prowadzi Klaudiusz I. To jedyna lista otwartych P0, P1 i P2 dla odbioru 1.4.6. Historia: `KNOWN-ISSUES.md`. „Naprawione” znaczy, że autor ma zielony test, który bez poprawki jest czerwony. Nie znaczy, że ktoś to odebrał. Zamyka zawsze ktoś inny niż autor poprawki.

## W skrócie

| Grupa | P0 | P1 | P2 | Czy zatrzymuje podstawowe One |
|---|---|---|---|---|
| A. Podstawowe One | 0 | 4 | 6 | nie. P1 to granica reguł, decyzja o biegu sprzed zgody i dwie rzeczy, których nikt nie sprawdził na sprzęcie |
| B. Eksport na zegarek | 0 | 0 | 4 | nie. Eksport jest osobną, domyślnie wyłączoną zgodą |
| C. Nagrody i wspólny licznik | 0 | 1 | 0 | nie. Pucharu i nagród w One nie ma |
| D. Rozmowa na żywo z modelem | 2 | 1 | 0 | nie. Tego kodu w One nie ma |
| E. Serwer i kopie | 0 | 3 | 0 | nie. Zatrzymuje prawdziwy serwer |
| F. Przejście ze starej aplikacji | 2 | 6 | 1 | nie. Zatrzymuje migrację |

Czeka na niezależny odbiór: 1 P0 z grupy A i 1 P0 z grupy B, IV-SHARED i XXXIV-01. Oba mają poprawkę i test. Lista na końcu.

## A. Podstawowe One

| Nr | Waga | Właściciel | Dowód | Stan | Kiedy zamykamy |
|---|---|---|---|---|---|
| WIE-19 | P1 | Klaudiusz I, Cloud III, lekarz | zestaw E: groźne pominięcia 41 ze 156 przypadków, w 1.4.5 było 47 | otwarte. Granica reguł, kolejne reguły tego nie zamkną | nowy, niewidziany zestaw i próg przyjęty przez Dyrektora z lekarzem. Do tego czasu okno mówi, że nie zastępuje 112 |
| ALFA-04 | P1 | Astra Lokalna | brak: dwa fizyczne telefony | niesprawdzone | wynik z dwóch telefonów na zamrożonym numerze |
| GLOS-02 | P1 | Astra Lokalna | brak: dyktowanie na Windows Dyrektora | niesprawdzone. Wszystko da się wpisać ręcznie | wynik z komputera Dyrektora |
| RC15-04, XXIV-01, XXVIII-01 | P1, decyzja przed importem zegarków | Dyrektor | RC XV, XXIV, XXVIII: bieg sprzed zgody dopisany po niej widzi trener | czeka na decyzję. Zawodnik widzi oznaczenie | wybór Dyrektora wpisany do `DECYZJE-SPORTOWE.md` i test na wybraną regułę |
| XXXIV-03 | P2, decyzja | Dyrektor, lekarz | formularz „silny ból” nie wstrzymuje planu | częściowo: ból stoi przed planem w rozmowie, na Dzisiaj i u trenera przed „Zatwierdź”. Formularz nadal niczego nie blokuje | decyzja, czy silny ból z formularza ma wstrzymywać trening |
| WIE-17 | P2, decyzja | Dyrektor, lekarz | alarm zamknięty powodem „lekarz pozwolił” od razu przywraca plan | czeka na decyzję medyczną. Eksport na zegarek już nie wraca sam | zasady powrotu do treningu na piśmie |
| WIE-20, wygaśnięcie po 30 dniach | P2, decyzja | Dyrektor, prawnik, lekarz | RC XXXIV: po 30 dobach alarm znika | czeka na decyzję | okres i podstawa prawna zapisu alarmu |
| FIT-02 | P2, decyzja | Dyrektor, Cloud II | FIT bez okrążeń, powtórzenia krótsze niż 90 s | czeka na regułę sportową | reguła i test |
| GPX-01 | P2 | Klaudiusz I, Cloud II | `sondy/proba-gpx-lab.mjs` | otwarte, łatka gubi nawroty | tempo z niewygładzonego śladu w granicy 5% i nawroty zachowane |
| XXVII-01 | P2, decyzja | Dyrektor, Cloud II | dwa pomiary maratonu, 42 195 i 42 192 m | czeka na decyzję, który pomiar zostaje | reguła i test |

## B. Eksport planu na zegarek

| Nr | Waga | Właściciel | Dowód | Stan | Kiedy zamykamy |
|---|---|---|---|---|---|
| XXXIV-01, reszta | P2, decyzja | Dyrektor | trening wysłany przed alarmem zostaje w kalendarzu | świadomie: osoba widzi listę i zdejmuje ją jednym przyciskiem. Automatycznie nic nie usuwamy | decyzja, czy przy 112 zdejmować własne wpisy samemu |
| Ostrożność przy eksporcie | P2, decyzja | Dyrektor, lekarz | Never Lose a Run VII: ciąża i dolegliwość nie zatrzymują wysyłki | bez zmian | decyzja, które poziomy zatrzymują |
| INT-03, S14 | P2 | Dyrektor | pora treningu nie trafia do zegarka | czeka na tekst zgody | zatwierdzony tekst i test |
| INT-09, granica | P2 | Klaudiusz I, Astra III | bez restartu usunięcie wpisu w intervals.icu widać po 12 godzinach | świadome: limit zapytań | wynik na prawdziwym intervals.icu |

Potwierdzenie „jest w kalendarzu” nie mówi, co pokazuje zegarek. Prawdziwego intervals.icu i zegarka nikt na tym wydaniu nie sprawdził.

## C. Nagrody i wspólny licznik

| Nr | Waga | Właściciel | Dowód | Stan | Kiedy zamykamy |
|---|---|---|---|---|---|
| XXXII-01 | P1 przed pierwszą nagrodą | Dyrektor, Klaudiusz I | RC XXXII: trzy pomiary jednego biegu uznane za osobne dają 30 km zamiast 10 | otwarte. Dziennik jest poprawny, bo o tym, czy to osobne biegi, decyduje właściciel. Klasyfikacja nie może przyjmować tego bez sprawdzenia | regulamin i zatwierdzanie wyniku osobno od zapisu w dzienniku |

## D. Rozmowa na żywo z modelem, poza One

| Nr | Waga | Właściciel | Dowód | Stan | Kiedy zamykamy |
|---|---|---|---|---|---|
| W4-02, druga karta | **P0** | Cloud III, Astra II | Never Lose a Run VII: STOP bez sieci, model i tak się uruchamia, 6 z 6 | otwarte | zero wywołań, historii i odczytu we wszystkich układach kart |
| Usunięcie pamięci w trakcie tury | **P0** | Cloud III, Astra II | jak wyżej: po „Pamięć usunięta” odpowiedź trafia do lektora i historii, 3 z 3 | otwarte | jak wyżej |
| GLOS-01, reszta | P1 | Cloud III | `5a907db4`: zmiana profilu w trakcie odpowiedzi | otwarte | wynik Astry III na nowym rdzeniu |

Warunki wejścia do One: `INTEGRACJA-ONE-BUTTON.md`. Do ich spełnienia przełącznik nie powstaje.

## E. Serwer i kopie

| Nr | Waga | Właściciel | Dowód | Stan | Kiedy zamykamy |
|---|---|---|---|---|---|
| KOP-01 | P1 | Klaudiusz I | Astra I, `cold-copy.mjs`: starsza kopia przywraca zgodę dla trenera cofniętą później | otwarte. Konta usunięte i zgody zdrowotne nie wracają | rejestr cofnięć poza kopią, tak jak przy zgodach zdrowotnych, i test 403 po odtworzeniu |
| ALFA-01 | P1 | Dyrektor | One działa tylko przy włączonym domowym komputerze | czeka na serwer | zgoda na zakup i wdrożenie |
| WIE-02 | P1, decyzja | Dyrektor, prawnik | zapis alarmu na serwerze | czeka na podstawę prawną | opinia prawnika |

## F. Przejście ze starej aplikacji

Nie dotyczy codziennego One. Niczego nie przeliczam bez decyzji Dyrektora.

| Nr | Waga | Właściciel | Dowód | Stan | Kiedy zamykamy |
|---|---|---|---|---|---|
| MIG-UNDO | **P0** | Dyrektor, Klaudiusz I | Astra I, `undo.log`: 12 771 m zamiast 4257 m po cofnięciu decyzji | czeka na decyzję | rozliczenie albo archiwum, potem 0 rozbieżnych kroków |
| RC3-AKCJA | **P0** | Dyrektor | stara akcja sumuje powtórzone zapisy | audyt tylko do odczytu gotowy, nieuruchomiony | zgoda na audyt i decyzja o liczniku |
| MIG-EDIT, MIG-DATE, MIG-REMOVE, MIG-ORDER | P1 | Klaudiusz I po decyzji | Astra I: 12 z 13, 8 z 11, 2 z 3 i 4 z 12 rozbieżnych | czeka na decyzję wyżej | 0 rozbieżnych |
| RC1-STRAVA, RC1-ZDROWIE | P1 | Dyrektor, prawnik | dawne treningi ze Stravy, notatki | czeka | treść zgody |
| RC1-PLIKI | P2 | Dyrektor | zdjęcia | czeka | decyzja |

## P3 i obserwacje

| Nr | Właściciel | Co |
|---|---|---|
| SER-02 | Klaudiusz I | na Windows blokada rejestru usuniętych kont czasem odmawia zapisu z jawnym błędem. Wpisy nie giną. Naprawione na następcy |
| XXIX-01, reszta | Klaudiusz I | jednego raportu nie da się przerwać w środku. Zgłoszenie bólu czeka najwyżej na ten, który już się liczy |
| SB3-01 | Klaudiusz I, Dyrektor | wolne tworzenie formatera dat w pliku wspólnym z pierwszą aplikacją. Zmiana dotknęłaby produkcji |
| XXXV, wersja 0 | Klaudiusz I | gdy trener przed przerwą niczego nie zaplanował, jego dawny formularz nowego treningu nadal się zapisze. Nie ma czego nadpisać |
| BEZ-02 | Klaudiusz I | kopia planu bez internetu na drugim telefonie dowie się o wstrzymaniu dopiero po połączeniu |
| XXX-01, INT-10, WIE-18, SB2-02 do SB2-05, ESC-08, ESC-10, ESC-11 | jak w `KNOWN-ISSUES.md` | bez zmian |

## Przeczytane dostawy

| Zespół | Gałąź | Głowa | Co z niej wynika |
|---|---|---|---|
| Wicedyrektor | `wicedyrektor/rc18` do `rc35` (rc20 nie istnieje) | rc31 `9e8b7b2f`, rc32 `3cd24578`, rc33 `5d565556`, rc34 `d69a467a`, rc35 `4aedb260` | XXXI bez usterek. XXXII-01, XXXIII-01, XXXIII-02, XXXIV-01 do XXXIV-03, XXXV-01, XXXV-02 |
| Astra Cloud I | `astra-cloud-i/nothing-left-behind-II` | `4ad3d492`, Never Regress VII | niezależne potwierdzenie XXXIII do XXXV, KOP-01, bramki MIG |
| Astra Cloud II | `astra-cloud-ii/bring-wieslaw-to-life` | `6c82db59`, Alive VI | kontrakt ekranów przy wstrzymaniu, wzięty jako wzór |
| Astra Cloud III | `astra-cloud-iii/never-lose-a-run` | `35670dd8`, Never Lose a Run VII | XXXIV-01, INT-09 po restarcie, dwa P0 rozmowy na żywo |
| Astra Cloud V | `astra-cloud-v/ruszamy-infrastructure` | `fb6af9ac`, Mission Control IV | jeden raport naraz: przyjęte i zrobione na serwerze |
| Klaudiusz Cloud II | `claude-cloud/science-of-running` | `91455b15`, Sports Brain III | poprawki liczb włączone wcześniej. Rozmowa i sezon zostają na gałęzi |
| Klaudiusz Cloud III | `claude-cloud/your-running-companion` | `3279b02d` | poza One |
| Janusz, Astra Lokalna | brak wyniku dla 1.4.5 i 1.4.6 | | czekamy |

## Naprawione w 1.4.6

„Niezależnie” mówi, kto spoza autorów widział poprawkę i na jakim numerze roboczym. Te potwierdzenia nie przechodzą na zamrożony numer: tam każdy powtarza swoją próbę. Puste pole znaczy, że sprawdził tylko autor.

Wersja z błędem: 1.4.5, chyba że napisano inaczej. Testy: `node --test one/<plik>`.

| Nr | Waga | Zgłosił | Reprodukcja | Niezależnie |
|---|---|---|---|---|
| XXXIV-01 | **P0** eksportu | Wicedyrektor, Astra I, II i III | `wstrzymanie.test.mjs`, `rc34/zegarek.mjs`, `vii/health.mjs` | |
| XXXIV-02 | P1 | Wicedyrektor, Astra I | `wstrzymanie.test.mjs`, `node one/convergence/proby.mjs wstrzymanie zegarek` | |
| XXXV-01, XXXV-02 | P1 | Wicedyrektor, Astra I | `rc35-powrot.test.mjs`, `rc35/urlop.mjs`, `nr7/transfer.py` | |
| XXXIII-01 | P1 | Wicedyrektor, Astra I | `rc35-powrot.test.mjs` | |
| XXXIII-02 | P2 | Wicedyrektor | próba `wstrzymanie` | |
| INT-09 po restarcie | P1 | Astra III | `plan-na-zegarek.test.mjs`, `vii/stale.mjs` | |
| XXIX-01 | P2 | Wicedyrektor, Astra V | `kolejka-raportow.test.mjs`, `rc29/run.mjs`: 95. centyl zgłoszenia bólu 1571 → 344 ms | |
| F15, F16, F20 | P2 | Astra III | `fit-wiarygodnosc.test.mjs` | |
| IV-SHARED | **P0** | Astra I | `rc24-relacje.test.mjs`, `nr4/life.mjs` | Astra I, `6a4315e2` |
| IV-FULL | P1 | Astra I | `rc24-relacje.test.mjs`, `nr4/faults.mjs` | Astra I, `6a4315e2` |
| XIX-01, COLD-LIST | P1 | Wicedyrektor, Astra I | `rc19-przeglad.test.mjs`, `node one/koordynacja/sprawdz-zespol.mjs 1 50 100 500 1000` | Wicedyrektor RC XXIV, `2c75ea02`, trzy procesy. Astra I, `6a4315e2`, trzy karty |
| XXV-01, XXVI-01, XXVIII-02 | P1 | Wicedyrektor, Astra I | `szkic-pol.test.mjs`, `node one/convergence/proby.mjs sesja`, `nr5/ui.py`, `nr5/typing_probe.py`. Powtórki próby Astry I pokazały jeszcze dwie utraty: „Zaloguj się” przy martwej sesji wylogowywało i kasowało szkic, a sygnał o zmianie dostępu wyprzedzał zapis ostatnich liter. Obie naprawione | |
| INT-09 | P1 | Astra III, Astra I | `plan-na-zegarek.test.mjs`, `v/outbound.mjs`, `vi/calendar.mjs` | |
| VI-M11, VI-M12 | P1 | Astra III, Astra I | `convergence-intervals.test.mjs` | |
| INT-08 | P1 | Astra III | `plan-na-zegarek.test.mjs`, H0 do H5 | Astra III, `d5eb1ea2`, 6 z 6 |
| ZACH-01 | P1 | Astra II | `node one/convergence/proby.mjs odswiezenie` | |
| RC15-03 | P1 | Wicedyrektor | `rc15-wykonanie.test.mjs` | Astra I, `6a4315e2` |
| WIE-21 | P1 | Cloud III | `rc19-warianty.test.mjs` | |
| ESC-01 do ESC-03 | P1 | Cloud II | `rc19-warianty.test.mjs`, `czeslaw-proaktywny.test.mjs` | |
| RC15-02, RC15-05 | P2 | Wicedyrektor | `rc15-wykonanie.test.mjs` | Astra I, `6a4315e2` |
| F07, F12, FIT-03 | P2 | Astra III | `rc19-fit.test.mjs` | Astra III, `d5eb1ea2` i `6a4315e2` |
| F5-01 | P2 | Astra II | próba `odswiezenie` | |
| ESC-04 do ESC-07, ESC-09 | P2, P3 | Cloud II | `rc19-interwaly.test.mjs` | |
| LICZ-02 | P3 | Wicedyrektor | `sport-science/jednostki.test.mjs` | |
| XIX-02 | obserwacja | Wicedyrektor | `sport-science/ocena.test.mjs` | Wicedyrektor RC XXIV, 150 489 porównań, `2c75ea02` |
| SB2-01, monotonia | P3 | Cloud II | `forma-analiza.test.mjs` | |
