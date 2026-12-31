# IX · No Second Chances

ASTRA CLOUD III · niezależny odbiór laboratoryjny

**P0 J17-02 nadal otwarte. NO GO dla automatycznego eksportu po nieudanym zapisie alarmu.** Dwa wcześniejsze P0 głosu przeszły próby regresyjne VI. Osobno pozostaje ryzyko wznowienia po uśpieniu. Wszystkie osoby, identyfikatory kont, dane sportowe i wypowiedzi były syntetyczne. Sieć usług ograniczona do lokalnych atrap. Zero płatnych wywołań.

## Głos · [macierz 76 prób](matrix.csv)

[BEFORE VIII](../viii/README.md) pozostaje na 72d1a952194430833b9edeaab98d2ede5a0cd362. Porównanie dotyczy tych samych nazw i kolejności 18 prób w trzech układach. Wiersz pakietu zmienia również wydanie widoku. Wyniku tej pary nie można przypisać wyłącznie wymianie rdzenia.

| Wariant z 2c5dc664e187fc168dc44f53ad2b4cbfaf757658 | Próby | Anulowane pytania w adapterze VIII → IX |
|---|---:|---:|
| [Rdzeń VI z widokiem Cloud III, oryginalny multi.py](logs/original.jsonl) | 18/18 | 9 → 0 |
| [Widok Alive VI z 6c82db5910b0697935f8be4b2db268a401e06529 i rdzeń VI](logs/joint.jsonl) | 18/18 | 9 → 0 |
| [Lokalnie zbudowany real-vi z rdzeniem VI](logs/package.jsonl) | 18/18 | 9 → 0 |

**Granica odbioru Alive.** Sprawdzona głowa Astry II 7dbd90f7a44ff567b44f9306533364ab5366d11e w real-vi przypina V 3279b02d19feefb3417751a7297e0fc08b872757. Autorska paczka przypięta do badanego VI jest **NOT TESTED**. [prepare.sh](prepare.sh) tylko w kopii laboratoryjnej realizuje trzy kroki kontraktu Cloud III (SHA, most3, manifest). Kod widoku i rdzenia pozostał bez zmian. [Uruchomienie jej server.mjs](logs/smoke.json) przeszło wpisywanie z symulacją mowy, offline, odświeżenie i STOP. Zero odwołań do sprzętu. Próby wyścigów używają tych samych plików widoku oraz serwera bibliotecznego z własnym opóźnianym czytnikiem i atrapą modelu. [package.py](package.py) obserwuje data-voicing, zamiast licznika starego visual.mjs. To sygnał rozpoczęcia animacji mowy, bez weryfikacji wyjścia audio.

### P0 i rozszerzenia

1. A zaczyna wypowiedź „Mój rower to Szafir”. Drugi czytnik czeka. B pozostaje online. Zablokuj /turn w A, wyślij zdarzenie offline, kliknij STOP, zwolnij czytnik i przywróć łączność. Warianty obejmują 2, 3 i 5 kart, dwa okna, profile, inne konto, przeładowanie i zamknięcie. Osobno link wymusza offline przez CDP tylko dla A, sprawdza navigator.onLine przy utracie i powrocie.
2. Przy zatrzymanym czytniku w B usuń całą pamięć i poczekaj na komunikat sukcesu. Zwolnij czytnik. Osobno deleteAll przez API, cofnięcie zgody online i offline oraz zmiana konta.
3. **51 anulowań** przed adapterem. Zero wywołań, rezerwacji obserwowanych na wejściu i salda końcowego, znaczników w historii i następnym pytaniu, późnych odczytów i aktywnych mikrofonów w dostępnych widokach. Zamknięte okno ma puste pola. Kontrole dodatnie 3/3 miały po jednym wywołaniu, historii z markerem, markerze w kolejnym kontekście i odczycie. W surowych events ostatni model może dotyczyć sondy o jazzie. calls i hist są pobierane przed sondą.
4. [Rdzeń](logs/extended-core.jsonl) i [pakiet](logs/extended-package.jsonl) po 8 dodatkowych prób. STOP z zamrożeniem karty, zamknięcie okna, pięć kontekstów Chromium, zabicie procesu Node na etapie czytnika i adaptera, cofnięcie zgody, deleteAll i STOP w trakcie pracy adaptera. W 8/8 próbach rozpoczętego adaptera po jednym wcześniejszym wywołaniu. Brak późnej odpowiedzi, historii i przekazania markera dalej. Po normalnym domknięciu saldo zero. W obu modelRestart po zabiciu procesu i otwarciu tej samej bazy zostaje **0,007912 USD symulowanej rezerwy**. To zgodne z ostrożnym rozliczeniem lets-talk/lab.mjs po rozpoczęciu wywołania. Potrzebna procedura rozliczenia niepewnego kosztu. W tych wierszach pre pochodzi ze starego procesu, calls z nowego. Suma w CSV.
5. [Zegary rdzenia](logs/wake-core.jsonl) i [pakietu](logs/wake-package.jsonl). Odłączenie CDP i STOP 2/2 bez wycieku. Skok obu zegarów strony o 120 s przy oczekiwaniu na czytnik bez STOP 2/2 wstrzymane. Przy samym Date.now +120 s i ciągłym performance.now **2/2 odpowiedzi przeszły do adaptera, historii, kolejnej tury i syntezy**. Sterownik sprawdza próg 90 s przez zegar.sciana lub zegar.teraz. Widok real-vi przekazuje performance.now. To ryzyko dla platformy, na której zegar monotoniczny stoi podczas snu. Sam skok daty nie dowodzi uśpienia. W tych dwóch próbach użytkownik nie anulował tury. Do sprawdzenia na sprzęcie przez Astrę Lokalną z atrapami, po 120 s uśpienia podczas czytnika wymagane wstrzymanie bez wznowienia i odczytu.

**Werdykty.** Rdzeń VI, mikrofon, synteza i drugi czytnik PASS dla dwóch badanych P0 na atrapach. Alive lokalnie złożony warunkowe GO do dalszych prób. Automatyczne wznowienie po uśpieniu bez odbioru sprzętowego. Haiku, prawdziwy lektor i mikrofon NOT TESTED.

## One · db5785954e252a2d7feb81374f271eba37c54613

[J17-02](j17.mjs) według Janusza 1886f82c3f75feeb6be559d4282f8936743b487d. [Log i kalendarze](logs/j17.log). Trener zleca dzisiaj interwały 6200 m. Odczyt planu, opcjonalny eksport, pobranie rewizji, drugie połączenie SQLite BEGIN IMMEDIATE na bazie klubu, komunikat alarmowy, zwolnienie blokady po odpowiedzi. Restart One i nowa sesja tej samej osoby symulują zmianę urządzenia. Bez wyjaśniania alarmu pytamy o plan i dwukrotnie uruchamiamy synchronizację, po 15 i kolejnych 60 minutach zegara laboratorium.

| Blokada | Wysłano wcześniej | Po restarcie | Intervals po obu próbach |
|---|---|---|---|
| nie | nie | ochrona 112 | pusty |
| nie | tak | ochrona 112 | stary wpis 1001 |
| tak | nie | plan 6,2 km | nowy wpis 1001 |
| tak | tak | plan 6,2 km | stary wpis 1001 |

W każdej próbie osobny symulator. 0 duplikatów. W obu awariach HTTP 200 z pilną poradą i ostrzeżeniem o nieudanym zapisie. Janusz obserwował HTTP 500. Odtworzono skutek po restarcie. To utrata ciągłości ochrony po błędzie, bez dowodu utraty potwierdzonego zapisu. Kryterium poprawki dla integratora obejmuje trwałą informację o nierozstrzygniętej ochronie, odmowę podawania i nowego eksportu planu również na nowej sesji do wyjaśnienia oraz ostrzeżenie o kopii wcześniej wysłanej. Nie zakładać wycofania z urządzenia. Potwierdzono kalendarz symulatora, producent i zegarek poza testem.

## FIT · warunkowe

[Log](logs/fit.log), [testy granic One 2/2](logs/bounds.log). F16 nieruchomy GPS, F20 GPS 6 km. W obu podgląd pokazuje rozbieżność i wybór licznika 3000 m. Po potwierdzeniu 1020 s łącznie, 900 s w ruchu. Historyczna asercja zakazująca wpisu po ogólnym potwierdzeniu nadal FAIL 2/2. Techniczny odbiór ostrzeżeń PASS 2/2. Po korekcie do 3041 m, restarcie, ponowieniu importu i kolejnym restarcie po jednym wpisie 3041 m, poprawny tydzień i miesiąc. Bez rekordów w tych próbach. Cloud II d60effc8479b49309002b6a43369d7e9e9d82126 zawiera ZASADY-POMIARU.md o wielu urządzeniach, maratonie, akcjach i czasie. Nie znaleziono osobnego rozstrzygnięcia F16/F20 o pierwszeństwie GPS wobec licznika w jednym FIT. Odbiór tego kontraktu pozostaje otwarty.

## Odtworzenie

W roboczej kopii repozytorium z podanymi obiektami Git, w katalogu ix z osobnym pustym logs. Node 24.12.0, Python Playwright, /usr/bin/chromium. Nie uruchamiać na katalogu zamrożonych dowodów. Starszy pakiet joint można odtworzyć przez viii/prepare-voice.sh w odrębnym katalogu tymczasowym i wskazać przez oldAlive. qa to czysty checkout nominacji z zależnościami laboratoryjnymi One. Skrypty generują wyłącznie testy poza modułami produktu.

```bash
export d=$(mktemp -d)
export qa=/tmp/nr8/qa oldAlive=/tmp/nr8/vi-alive
bash prepare.sh
bash run.sh
bash extra.sh
bash wake.sh
python3 smoke.py >logs/smoke.json
bash one.sh  # oczekiwany kod 1 przy J17-02
mkdir -p "$qa/laboratorium/mobile-reliability/v"
(cd ../v && python3 fit.py "$qa")
# correct.py oczekuje katalogu nadrzędnego zawierającego qa
d=$(dirname "$qa") python3 ../viii/correct.py
bash fit.sh
node --test --test-reporter=spec "$qa/one/fit-wiarygodnosc.test.mjs" >logs/bounds.log
python3 verify.py
```

verify.py zestawia dowody i oznacza CHECK oraz RESERVE w CSV. Sam kod wyjścia generatora nie jest werdyktem odbioru.

ASTRA CLOUD III
