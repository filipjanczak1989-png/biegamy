# RC XIV • od trenera do zegarka i z powrotem

**Rekomendacja dla Klaudiusza I — nie potwierdzać usunięcia ani doręczenia na podstawie obecnego statusu One.** Dwa rodzaje niezgodnych odpowiedzi HTTP 200 dały fałszywy sukces. Odtworzono je lokalnie przez wstrzyknięcie odpowiedzi do istniejącego symulatora. Nie stwierdzono, że prawdziwy Intervals.icu zwrócił takie dane.

Badany produkt One 1.4.2 `8298b089ea2d4cc7e4c4f8bb3104ffb1903a3ef7`. Gałąź astra-cloud-iii/never-lose-a-run. Nowe pliki tylko w laboratorium/mobile-reliability/rc14. Brak zmian Androida, algorytmu sportowego, adapterów i uprawnień produktu. Żadnego prawdziwego konta ani zegarka, brak połączeń z usługami do synchronizacji. Źródła publiczne pobrano tylko do sprawdzenia dokumentacji.

## Zakres odbioru

| Etap | Dowód | Wynik |
|---|---|---|
| Trener → One | Komendy trenera przez serwer testowy, zgody i wersje | Potwierdzony lokalnie |
| One → Intervals | Istniejący serwer HTTP intervalsProbny i odczyt jego kalendarza | Potwierdzony w symulacji, ryzyko niezgodności potwierdzeń |
| Intervals → zegarek | Odbiornik testowy watch czyta zapisane zdarzenie, rozwija bloki powtórzeń i porównuje je z ręcznie zadaną sekwencją | Wyłącznie test opisu. Brak parsera Intervals i firmware producentów |
| Potwierdzenie producenta lub zegarka | Brak źródła w badanym kontrakcie | Nieznane, 0 fizycznych prób |
| Powrót | Syntetyczne wykonania w osobnych sesjach One, Chromium offline dla plików, powtórzenia i restart serwera | 8/8 zgodnych stanów dziennika po ponowieniu. W każdym jedna aktywność |
| Powiązanie | Identyfikator w historii planu oraz zgodność metrów | 2 automatyczne z Intervals, 6 po świadomym wskazaniu pliku przez zawodnika |

Wykonania wygenerowano na podstawie tego samego scenariusza 3 × 1000 m. Odbiornik nie wytwarza pliku z firmware. Nie ma dowodu transportowego wiążącego wykonanie z konkretną rewizją na urządzeniu. Zgodność oceniono na poziomie danych i trwałości, bez oceny sportowej.

## Próby planu

- Bez zgody planu brak pozycji w symulatorze. Po autoryzacji plan 12 kroków zawierał 1,5 km Z2 HR, 4 × 800 m po 4:05–4:15/km z trzema przerwami 200 m, dwa podbiegi po 75 s z jednym postojem 45 s i 7 minut schłodzenia Z1. Zachowano mtr jako metry, m jako minuty i brak dodatkowej przerwy po ostatnim powtórzeniu. Typ WORKOUT, dyscyplina Run, cel nadrzędny PACE. Nie potwierdzono wykonania mieszanych celów na urządzeniu.
- Edycja na 7,3 km i przesunięcie o dwa dni zachowały oba identyfikatory. Po odwołaniu wpis zniknął. Trzy utraty odpowiedzi po zapisaniu, ponowienia i restart zakończyły się jednym wpisem. Zmiana przed ponowieniem oraz odwołanie po kolejnej utracie odpowiedzi nie wskrzesiły treningu.
- Przy standardowej odpowiedzi cofnięcie zgody usuwało przyszły trening i zatrzymywało kolejne wysyłki. Po rozstaniu z trenerem sprawdzono kalendarz po 61 symulowanych minutach. Pozostał własny trening zawodnika.
- Dwie identyczne piątki uzyskały różne external_id. Powrót jednego biegu 4900 m nie przypisał go samodzielnie do żadnej. Anulowanie jednego planu pozostawiło drugi. Informacja rano / wieczorem ginie przy eksporcie.

## Wykonanie i brakujące odcinki

Plan kontrolny 3 × 1000 m po 5:00/km, dwa postoje po 60 s. Pełne wykonanie trwa 1020 s, częściowe po dwóch powtórzeniach 660 s. Oddzielny przypadek z brakującym rekordem LAP poniżej.

| Powrót | Metry dla 2/3 i 3/3 | Ruch w sekundach | Powiązanie |
|---|---|---|---|
| FIT, import z pliku | 2000 / 3000 | 600 / 900 | Po decyzji |
| GPX | 2000 / 3000 | brak | Po decyzji |
| TCX | 1997 / 2993 | brak | Po decyzji |
| Intervals | 2000 / 3000 | 600 / 900 | Automat, jedna jednostka |

Pliki przechodzą rzeczywiste funkcje lapy.mjs z widok-fit.mjs w Chromium offline i operację zapiszGpx. Potwierdzony zapis tylko po przewidzianym dopuszczeniu syntetycznej organizacji. Sama zgoda kalendarzowa dała prawidłowe 403. Kanał wewnętrzny gpx zachował zrodloImportu dla FIT i TCX. Powtórzenie zapisu bez duplikatu. Plik dodany bez planu celowo czeka na decyzję. Po dwóch takich samych decyzjach wykonanieTreningu i kolejnym restarcie powiązanie pozostało. Specjalistyczny importFit podlega osobnej próbie regresji. Dla TCX stwierdzono odchylenie na granicach syntetycznych segmentów, bez przypisywania go rzeczywistym plikom producentów.

## Priorytety i minimalne reprodukcje

1. **P0 do decyzji integratora — fałszywe usunięcie przy cofnięciu zgody.** Wysłać trening na dzień +3. Podstawić dla bulk-delete HTTP 200 i `{"eventsDeleted":0}` bez skasowania istniejącego wpisu. Wywołać planWylacz. One zwraca `planWlaczony:false, usuniete:true`, po 61 minutach wpis nadal istnieje. Analogicznie po anulowaniu One pokazuje 0 i brak błędu. Brak dowodu dalszego wysyłania po wyłączeniu. Problem dotyczy informacji o usunięciu wcześniej udostępnionego planu. OpenAPI dopuszcza ignorowanie nieistniejących pozycji, więc samo zero nie rozstrzyga stanu. W plan-zegarka.mjs sprawdzać odpowiedź i rozróżnić wyłączenie, oczekujące usunięcie i potwierdzony brak pozycji. Przy braku prawa do odczytu pokazać niepewność i sposób ręcznej kontroli. Nie rozszerzać samoczynnie zakresu. Symulator domyślnie zwraca deleted, dokumentacja wskazuje eventsDeleted. Ujednolicić kontrakt prób.
2. **P1 — fałszywe przyjęcie.** Włączyć eksport i zlecić 6600 m. Zwrócić tablicę jednego Event z identyfikatorem innego zlecenia. Po 61 min One nadal wskazuje jeden wpis bez błędu, symulator zawiera zero. W plan-zegarka.mjs po bulk porównać komplet unikalnych external_id z żądaniem i powiązać z bieżącą wersją. Przy braku zgodności pozostawić stan niepotwierdzony i użyć istniejącego ponowienia upsert.
3. **P1 — utrata rozróżnienia i celów.** Rano i wieczorem mają ten sam start 00:00:00, nazwę oraz opis. Zaznaczyć porę w nazwie lub opisie bez ustalania fikcyjnej godziny. Cel kadencji 174 przy tempie 5:00/km i Z3 HR pozostał w danych wejściowych, lecz nie znalazł się w opisie. Przed wysyłką ujawnić pominięte lub nieobsługiwane cele. Nie obiecywać jednoczesnego sterowania według obu parametrów.
4. **P1 — brak LAP może wyglądać jak przerwany trening.** Usunąć środkowy LAP z syntetycznego FIT, pozostawiając 3000 m w próbkach. Podgląd i zapis dają 2000 m, 1020 s, luka 420 s, HTTP 200. Widok udostępnia informację o luce. Zachować ostrzeżenie o rozbieżności źródeł także dla odbiorcy wykonania. Nie dopisywać kilometrów ani nie uznawać automatycznie niewykonania.
5. **P1 do przeglądu z Cloud II — znaczenie czasu.** W historii dla planu 3000 m pole sekundy wynosi 120, bo tylko postoje są zdefiniowane czasowo. Po powiązaniu pełnego biegu naCzas.sekundy wynosi 1020. Nie traktować sumy przerw jako czasu docelowego biegu. Rozdzielić parametry pracy i przerw przed interpretacją sportową.

## Odtworzenie

Node 24, Playwright dostępny przez require i Chromium pod /usr/bin/chromium albo w zmiennej CHROMIUM. W pełnym repozytorium z tej gałęzi uruchomić w katalogu rc14 polecenie `bash run.sh`. Wymagany loopback. Zestaw nie używa produkcyjnych danych dostępowych. Pojedyncza reprodukcja przez `node --test --test-name-pattern='reprodukcja' plan.test.mjs`. Wyciąg z publicznego OpenAPI odtwarza `python3 schema.py PLIK_OPENAPI.json`.

20 testów własnych i 38 istniejących. Zielony test reprodukcji oznacza, że zastano opisany defekt. Po poprawce należy odwrócić oczekiwania dotyczące obcego potwierdzenia, usuwania i utraty pól. Log plan.log pokazuje powiazano przed ręczną decyzją. Ostatnie asercje sprawdzają stan po decyzji. Dokumentację dostępu zawiera URZADZENIA.md, procedurę sprzętową ODBIOR.md.

ASTRA CLOUD III — NEVER LOSE A RUN • RC XIV
