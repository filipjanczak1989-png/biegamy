# Spis ustaleń dla 1.4.6

Stan na 31 grudnia 2026, 01:44. Prowadzi Klaudiusz I. Pełna historia: `KNOWN-ISSUES.md`. Tu jest wszystko, co dotyczy odbioru 1.4.6: najpierw otwarte, potem naprawione i czekające na niezależny odbiór. „Naprawione” znaczy, że autor ma zielony test, który bez poprawki jest czerwony. Nie znaczy, że ktoś to odebrał.

## Przeczytane dostawy

| Zespół | Gałąź | Głowa | Co z niej wynika |
|---|---|---|---|
| Wicedyrektor | `wicedyrektor/rc18` do `rc30` (rc20 nie istnieje) | `44d447bd`, `50cb0f31`, `ced69355`, `6dda9694`, `fd156d1e`, `a35aba88`, `567ec030`, `cbe269a5`, `dfaf0bca`, `f6169230`, `605c432c` | XIX-01, XXV-01, XXVI-01, XXVII-01, XXVIII, XXIX-01, XXX-01. Sezon, maraton, zmiana kadry i migracja 500 osób bez zgubionych kilometrów |
| Astra Cloud I | `astra-cloud-i/nothing-left-behind-II` | `b04d111e` | COLD-LIST, IV-SHARED, IV-FULL, XXV-01 w Chrome, VI-M09 do VI-M12, bramki MIG |
| Astra Cloud II | `astra-cloud-ii/bring-wieslaw-to-life` | `0036afe8`, Alive V | ekran demonstratora, bez zmian w One |
| Astra Cloud III | `astra-cloud-iii/never-lose-a-run` | `e79b913c` | INT-09, INT-10, VI-M11, F15, F16, F20, P0 drugiej karty w demonstratorze |
| Astra Cloud V | `astra-cloud-v/ruszamy-infrastructure` | `8b091415` | M3 zablokowany, pilot na osobnej maszynie po nominacji |
| Klaudiusz Cloud II | `claude-cloud/science-of-running` | `942e68d7`, Sports Brain II i III | `jednostki`, `ocena`, dokładny próg monotonii i sprint włączone. Rozmowa rachunkowa i analiza sezonu zostają na gałęzi, bo One nie ma jeszcze ekranu, który z nich korzysta |
| Klaudiusz Cloud III | `claude-cloud/your-running-companion` | `1106241d`, One Button IV i Give Him a Voice | XXIII-01 i XXIII-02 potwierdzone niezależnie przez Astrę III. Druga karta nadal otwarta. Poza One |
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
| XXIX-01, SB3-01 | P2 | Wicedyrektor, Cloud II | Klaudiusz I | każda | dziesięć raportów zespołu naraz i zapis bólu | otwarte: opóźnienie do 1,6 s, bez utraty |
| XXVII-01 | P2 | Wicedyrektor | Dyrektor, Cloud II | każda | dwa pomiary maratonu, 42 195 i 42 192 m | decyzja: który pomiar zostaje |
| F15, F16, F20 | P2 | Astra III | Cloud II, Klaudiusz I | każda | FIT z kadencją 496 albo śladem GPS niezgodnym z dystansem | otwarte: brak ostrzeżenia, kilometry poprawne |
| XXX-01 | P3 | Wicedyrektor | Astra II | każda | zmiana telefonu ze szkicem | otwarte |
| INT-10 | P3 | Astra III | Klaudiusz I | 1.4.6 | restart serwera przy dawnych wpisach | otwarte. Ekran mówi „sprawdzamy” do następnego odczytu |
| WIE-18 | P3 | Cloud III | Cloud III | 1.4.4 do 1.4.6 | „Mdli mnie od tych reklam” | bezpieczna strona błędu |
| SB2-01 (świeżość), SB2-02 do SB2-05 | P3 | Cloud II | Cloud II, Klaudiusz I | każda | `SPORTS-BRAIN-2.md` | drobne różnice w tabeli wspólnej z pierwszą aplikacją |
| ESC-08, ESC-10, ESC-11 | P3 | Cloud II | Cloud II, Klaudiusz I | 1.4.5, 1.4.6 | pytanie o procent planu, podział bez okrążeń | brak odpowiedzi, bez błędnej liczby |

P0 w podstawowym One: ostatnie znane, IV-SHARED, jest naprawione i czeka na odbiór. Innego otwartego nie znam. To zdanie autora, nie werdykt.

## Otwarte przed prawdziwym serwerem

| Nr | Waga | Źródło | Właściciel | Jak odtworzyć | Stan |
|---|---|---|---|---|---|
| KOP-01 | P1 | Wicedyrektor, Astra I | Klaudiusz I | zrób kopię, cofnij zgodę dla trenera, odtwórz kopię | otwarte: zgoda wraca. Konta usunięte i zgody zdrowotne nie wracają |
| WIE-02 | decyzja | integrator | Dyrektor, prawnik | zapis alarmu na serwerze | czeka na podstawę prawną |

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
| XXIII-01 | P1 | Wicedyrektor, Astra III | Cloud III | `5a907db4` | „Zapamiętaj” bez zgody na model, włącz zgodę, zapytaj o coś innego: notatka jest w żądaniu | naprawione w `871b44ff`, potwierdzone przez Astrę III 9 z 9 |
| XXIII-02 | P1 | jak wyżej | Cloud III | `5a907db4` | zapytaj o plan bez zgody sportowej, potem o jazz: plan jest w historii żądania | naprawione w `871b44ff`, potwierdzone przez Astrę III 9 z 9 |
| ZG-01 | P1 | Astra III | Cloud III, Astra II | `0c52b359` na `5a907db4` | cofnij zgodę przy wstrzymanej odpowiedzi, poczekaj 21 s: nasłuch włącza się sam | naprawione w `871b44ff`, czeka na odbiór. Alive III na nowym rdzeniu: W4-01 u Astry II |
| W4-02, druga karta | **P0 demonstratora** | Astra III | Cloud III | `1106241d` | dwie karty jednego profilu, w pierwszej odetnij sieć i naciśnij STOP: atrapa modelu i tak się uruchamia | otwarte |
| GLOS-01, reszta | P1 | Astra III | Cloud III | `5a907db4` | zmień profil albo odetnij sieć w trakcie odpowiedzi | otwarte. STOP przy starcie mikrofonu naprawiony |
| XXII-02, XXII-03 | jakość | Wicedyrektor | Cloud III | `37a9e981` | pamięć po dygresjach, korekta | otwarte |
| XXII-01 | P1 | Wicedyrektor | Cloud III | `37a9e981` | cofnij zgodę w trakcie odczytu | naprawione w `5a907db4`, potwierdzone niezależnie |

## Naprawione w 1.4.6

„Niezależnie” mówi, kto spoza autorów widział poprawkę i na jakim numerze roboczym. Te potwierdzenia nie przechodzą na zamrożony numer: tam każdy powtarza swoją próbę. Puste pole znaczy, że sprawdził tylko autor.

Wersja z błędem: 1.4.5, chyba że napisano inaczej. Testy: `node --test one/<plik>`.

| Nr | Waga | Zgłosił | Reprodukcja | Niezależnie |
|---|---|---|---|---|
| IV-SHARED | **P0** | Astra I | `rc24-relacje.test.mjs`, `nr4/life.mjs` | Astra I, `6a4315e2` |
| IV-FULL | P1 | Astra I | `rc24-relacje.test.mjs`, `nr4/faults.mjs` | Astra I, `6a4315e2` |
| XIX-01, COLD-LIST | P1 | Wicedyrektor, Astra I | `rc19-przeglad.test.mjs`, `node one/koordynacja/sprawdz-zespol.mjs 1 50 100 500 1000` | Wicedyrektor RC XXIV, `2c75ea02`, trzy procesy. Astra I, `6a4315e2`, trzy karty |
| XXV-01, XXVI-01, XXVIII-02 | P1 | Wicedyrektor, Astra I | `szkic-pol.test.mjs`, `node one/convergence/proby.mjs sesja`, `nr5/ui.py` | |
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
