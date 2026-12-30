# Spis ustaleń dla 1.4.6

Stan na 30 grudnia 2026, 23:26. Prowadzi Klaudiusz I. Pełna historia: `KNOWN-ISSUES.md`. Tu jest wszystko, co dotyczy odbioru 1.4.6: najpierw otwarte, potem naprawione i czekające na niezależny odbiór. „Naprawione” znaczy, że autor ma zielony test, który bez poprawki jest czerwony. Nie znaczy, że ktoś to odebrał.

## Przeczytane dostawy

| Zespół | Gałąź | Głowa | Co z niej wynika |
|---|---|---|---|
| Wicedyrektor | `wicedyrektor/rc18`, `rc19`, `rc21`, `rc22`, `rc23`, `rc24` | `26dad14b`, `44d447bd`, `50cb0f31`, `ced69355`, `6dda9694`, `fd156d1e` | XIX-01, XXII-01, XXIII, XXIV-01. Rok pracy 500 osób bez różnic w kilometrach |
| Astra Cloud I | `astra-cloud-i/nothing-left-behind-II` | `3bb42d4a` | COLD-LIST, IV-SHARED, IV-FULL, bramki MIG |
| Astra Cloud II | `astra-cloud-ii/bring-wieslaw-to-life` | `99c93796`, w tym Alive III `04dd0d0d` | ekran demonstratora, bez zmian w One |
| Astra Cloud III | `astra-cloud-iii/never-lose-a-run` | `1e43194c`, w tym `9116ad77` | INT-09, INT-10, ZG-01, potwierdzenie XXIII |
| Astra Cloud V | `astra-cloud-v/ruszamy-infrastructure` | `874af628` | M3 zablokowany, pilot na osobnej maszynie po nominacji |
| Klaudiusz Cloud II | `claude-cloud/science-of-running` | `249da528` | moduły `jednostki` i `ocena` włączone, SB2-01. Rozmowa rachunkowa zostaje na gałęzi |
| Klaudiusz Cloud III | `claude-cloud/your-running-companion` | `871b44ff` | One Button IV: naprawia XXIII-01, XXIII-02 i ZG-01 u autora. Poza One |
| Janusz, Astra Lokalna | brak wyniku dla 1.4.5 i 1.4.6 | | czekamy |

## Otwarte w podstawowym One

| Nr | Waga | Źródło | Właściciel | Wersja | Jak odtworzyć | Stan |
|---|---|---|---|---|---|---|
| WIE-19 | P1 | Cloud III, zestawy E i F | Klaudiusz I, Cloud III, lekarz | każda, w 1.4.6 rzadziej | opisz objaw bez nazwy, potocznie. Zestaw E: groźne pominięcia 41 ze 156 przypadków, w 1.4.5 było 47 | ograniczenie reguł. Dalsze reguły tego nie zamkną |
| ALFA-01 | P1 | Dyrektor | Dyrektor, Klaudiusz I | każda | wyłącz domowy komputer i otwórz One na telefonie | czeka na serwer |
| ALFA-04 | P1 | Janusz | Astra Lokalna | każda | dwa fizyczne telefony, dźwięk | niesprawdzone |
| GLOS-02 | P1 | Astra Lokalna | Astra Lokalna | od 1.3.5 | dyktowanie na komputerze Dyrektora | niesprawdzone, napis nazywa powód |
| RC15-04, XXIV-01 | P1 do decyzji, przed importem zegarków | Wicedyrektor | Dyrektor | 1.4.4 do 1.4.6 | daj zgodę, także nowemu trenerowi, i dopisz bieg sprzed niej: trener go widzi | czeka na decyzję. Zawodnik zawsze widzi oznaczenie |
| INT-03, S14 | P2 | Astra III | Dyrektor | 1.4.4 do 1.4.6 | zaplanuj trening z godziną i sprawdź zegarek | czeka na tekst zgody |
| WIE-17 | P2 | Cloud III | Dyrektor, lekarz | 1.4.5, 1.4.6 | zamknij alarm powodem „lekarz pozwolił” | czeka na decyzję medyczną |
| WIE-20 | P2 | integrator | Dyrektor, prawnik | 1.4.5, 1.4.6 | usuń zapis alarmu osobnym przyciskiem | czeka na decyzję |
| FIT-02 | P2 | Cloud II | Dyrektor, Cloud II | 1.4.4 do 1.4.6 | FIT bez okrążeń, powtórzenia krótsze niż 90 s | reguła sportowa, czeka na decyzję |
| GPX-01 | P2 | Cloud II | Klaudiusz I, Cloud II | każda | GPX z niewygładzonym śladem, `sondy/proba-gpx-lab.mjs` | otwarte, łatka gubi nawroty |
| INT-10 | P3 | Astra III | Klaudiusz I | 1.4.6 | restart serwera przy dawnych wpisach | otwarte. Ekran mówi „sprawdzamy” do następnego odczytu |
| WIE-18 | P3 | Cloud III | Cloud III | 1.4.4 do 1.4.6 | „Mdli mnie od tych reklam” | bezpieczna strona błędu |
| SB2-01 (świeżość), SB2-02 do SB2-05 | P3 | Cloud II | Cloud II, Klaudiusz I | każda | `SPORTS-BRAIN-2.md` | drobne różnice w tabeli wspólnej z pierwszą aplikacją |
| ESC-08, ESC-10, ESC-11 | P3 | Cloud II | Cloud II, Klaudiusz I | 1.4.5, 1.4.6 | pytanie o procent planu, podział bez okrążeń | brak odpowiedzi, bez błędnej liczby |

P0 w podstawowym One: ostatnie znane, IV-SHARED, jest naprawione i czeka na odbiór. Innego otwartego nie znam. To zdanie autora, nie werdykt.

## Otwarte przed przejściem ze starej aplikacji

Nie dotyczą codziennego używania One. Blokują migrację. Niczego nie przeliczam bez decyzji Dyrektora.

| Nr | Waga | Źródło | Właściciel | Jak odtworzyć | Stan |
|---|---|---|---|---|---|
| MIG-UNDO | P0 | Astra I | Dyrektor, Klaudiusz I | bieg 4257 m z trzech źródeł, wyklucz kopie, potem zmień decyzję: różnica z +8514 na −8514 m | decyzja: rozliczać czy zostawić jako archiwum |
| MIG-EDIT, MIG-DATE, MIG-REMOVE, MIG-ORDER | P1 | Astra I | jak wyżej | poprawka metrów, zmiana daty, usunięcie u źródła, kolejność dostaw | jak wyżej |
| RC3-AKCJA | P0 | Klaudiusz I | Dyrektor | stara akcja sumuje powtórzone zapisy | audyt tylko do odczytu gotowy, nieuruchomiony |
| RC1-STRAVA, RC1-ZDROWIE, RC1-PLIKI | P1, P1, P2 | Klaudiusz I | Dyrektor, prawnik | dawne treningi ze Stravy, notatki, zdjęcia | czeka na decyzje i treść zgody |

## Otwarte w demonstratorach rozmowy, poza One

One 1.4.6 nie ma tego kodu. Te pozycje blokują jego włączenie, nie blokują odbioru One.

| Nr | Waga | Źródło | Właściciel | Wersja | Jak odtworzyć | Stan |
|---|---|---|---|---|---|---|
| XXIII-01 | P1 | Wicedyrektor, Astra III | Cloud III | `5a907db4` | „Zapamiętaj” bez zgody na model, włącz zgodę, zapytaj o coś innego: notatka jest w żądaniu | naprawione w `871b44ff`, czeka na odbiór |
| XXIII-02 | P1 | jak wyżej | Cloud III | `5a907db4` | zapytaj o plan bez zgody sportowej, potem o jazz: plan jest w historii żądania | naprawione w `871b44ff`, czeka na odbiór |
| ZG-01 | P1 | Astra III | Cloud III, Astra II | `0c52b359` na `5a907db4` | cofnij zgodę przy wstrzymanej odpowiedzi, poczekaj 21 s: nasłuch włącza się sam | naprawione w `871b44ff`, czeka na odbiór. Alive III na nowym rdzeniu: W4-01 u Astry II |
| W4-02 | P2 | Cloud III | Cloud III | `871b44ff` | odetnij sieć, gdy pracuje drugi czytelnik | otwarte, jedno zbędne wywołanie modelu |
| GLOS-01, reszta | P1 | Astra III | Cloud III | `5a907db4` | zmień profil albo odetnij sieć w trakcie odpowiedzi | otwarte. STOP przy starcie mikrofonu naprawiony |
| XXII-02, XXII-03 | jakość | Wicedyrektor | Cloud III | `37a9e981` | pamięć po dygresjach, korekta | otwarte |
| XXII-01 | P1 | Wicedyrektor | Cloud III | `37a9e981` | cofnij zgodę w trakcie odczytu | naprawione w `5a907db4`, potwierdzone niezależnie |

## Naprawione w 1.4.6, czekają na niezależny odbiór

Wersja z błędem: 1.4.5, chyba że napisano inaczej. Reprodukcja: test w ostatniej kolumnie, uruchamiany `node --test one/<plik>`.

| Nr | Waga | Źródło | Naprawił | Reprodukcja |
|---|---|---|---|---|
| IV-SHARED | **P0** | Astra I | Klaudiusz I | `rc24-relacje.test.mjs`, `nr4/life.mjs` |
| IV-FULL | P1 | Astra I | Klaudiusz I | `rc24-relacje.test.mjs`, `nr4/faults.mjs` |
| XIX-01, COLD-LIST | P1 | Wicedyrektor, Astra I | Klaudiusz I | `rc19-przeglad.test.mjs`, `node one/koordynacja/sprawdz-zespol.mjs 1 50 100 500 1000`, `nr146/cold.mjs` |
| INT-08 | P1 | Astra III | Klaudiusz I | `plan-na-zegarek.test.mjs`, H0 do H5 |
| ZACH-01 | P1 | Astra II | Klaudiusz I | `node one/convergence/proby.mjs odswiezenie` |
| RC15-03 | P1 | Wicedyrektor | Klaudiusz I | `rc15-wykonanie.test.mjs` |
| WIE-21 | P1 | Cloud III | Klaudiusz I | `rc19-warianty.test.mjs` |
| ESC-01 do ESC-03 | P1 | Cloud II | Klaudiusz I | `rc19-warianty.test.mjs`, `czeslaw-proaktywny.test.mjs` |
| INT-09 | P2 | Astra III, N2 i N7 | Klaudiusz I | `plan-na-zegarek.test.mjs` |
| RC15-02, RC15-05 | P2 | Wicedyrektor | Klaudiusz I | `rc15-wykonanie.test.mjs` |
| F07, F12, FIT-03 | P2 | Astra III | Klaudiusz I | `rc19-fit.test.mjs` |
| F5-01 | P2 | Astra II | Klaudiusz I | próba `odswiezenie` |
| ESC-04 do ESC-07, ESC-09 | P2, P3 | Cloud II | Klaudiusz I | `rc19-interwaly.test.mjs` |
| LICZ-02 | P3 | Wicedyrektor | Cloud II | `sport-science/jednostki.test.mjs` |
| XIX-02 | obserwacja | Wicedyrektor | Klaudiusz I, reguła Cloud II | `sport-science/ocena.test.mjs`: progi co do metra i monotoniczność |
| SB2-01 (monotonia) | P3 | Cloud II | Klaudiusz I | `forma-analiza.test.mjs` |
