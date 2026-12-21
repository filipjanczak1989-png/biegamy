# Ponowny odbiór Fable

## Nowszy punkt odbioru • 27025352e2deaca9ddb41bed6adccdb2f54ca938

[Historia korekt](widoki/fable-czas.jpg) • zrzut z próby roboczej. W Porównaniu importów rozstrzygnij duplikat, rozwiń Telefon. Zapisz nazwę i czas. Przy czasie 1700 s odrzuć 1800 s ruchu, zaakceptuj 1500 s i sprawdź czas w raporcie trenera. Puste pole ruchu wyłącza obliczenie tempa. Nazwa jest częścią historii udostępnianego raportu. Wycofanie udostępnienia blokuje przyszły dostęp. Zmiana rewizji podczas oceny odznak przerywa zapis kodem 409. Pierwotne próbki nadal wyznaczają tożsamość i porównanie przedziałów czasowych.

Dwa różne ID telefonu sprawdzono w dzienniku w pamięci. SQLite i interfejs korzystają nadal z pary próbnej. Test trwałości otwiera ponownie dwie bazy i odczytuje raport uprawnionego trenera. Test Chrome używa danych tymczasowych. Nie kwalifikuje zewnętrznego adaptera.

Windows, Node 24.12.0, Chrome 159.0.8154.112. 69 testów celowanych, 27 składników, trzy procesy SQLite. Przed poprawką oba nowe testy korekt nie przeszły, a odrębna próba wykazała brak odrzucenia zapisu po zmianie zgody podczas oczekiwania. Pierwszą próbę kwalifikacji wstrzymał próg RAM. Katalog roboczy dał 5173/6/1. Kontrole 123, 213, 214, 395, 420, 484 skanują też starsze kopie pod one/.odbior lub lokalne binaria, w tym one/serie-lokalne.sqlite. Bez kasowania danych i bez zmiany asercji świeży lokalny klon tego samego SHA dał 5179/0/1 w 742 s (103 zestawy, pominięta migracja gry). Mutacje 32/32 oraz 132/132, Chrome --biegi --fit i pełna próba klubowa OK. Wymuszona pauza gry po 699,5 ms. Dwie pełne trasy poniżej odnoszą się do 2d3b5e69.

W poleceniach poniżej podstaw ten nowszy SHA, dodaj node one/mutacje.mjs, a jako testy celowane wykonaj

```powershell
node --test --test-concurrency=1 one/archiwum.test.mjs one/korekta-importu.test.mjs one/korekty.test.mjs one/dziennik.test.mjs one/klub.test.mjs one/postep.test.mjs one/lapy.test.mjs one/przypiecia.test.mjs one/world/test.mjs
```


## P0 • Pages

Osobny [PR #10](https://github.com/filipjanczak1989-png/biegamy/pull/10) z bazy a6d4c09e. Przed scaleniem wymagaj pełnego testu tests/blizna-319*.js w Linux z rsync również na kandydacie łączącym obie zmiany. Sprawdź artefakt i próbę negatywną, bez deployu. Nie scalaj #9 przed wdrożeniem ochrony. Ochrony gałęzi nie zmieniano.

## P1 • kontrola zawartości

node one/przypiecia.mjs porównuje siedem plików produkcji z one/wersje.json. Tekst normalizuje CR jak dotychczas, PNG sprawdza bajtowo. node one/przygotuj.mjs zatrzymuje kwalifikację po rozbieżności, sprawdza także World i Next. Niezależnie pozostają licencja Three, dystrybucja Gradle oraz identyfikatory syntetycznych próbek FIT. Nie aktualizuj tych wartości poleceniem dla produkcji.

W razie zmiany przejrzyj git diff względem ostatniego zatwierdzonego SHA dla wskazanego pliku. Odnotuj wpływ na reguły, 144 identyfikatory, dotychczasowe przyznania, granice okien i uprawnienia. Bez przeglądu nie zmieniaj manifestu. Po sprawdzeniu uruchom dla pojedynczej ścieżki

```powershell
node one/przypiecia.mjs sprawdzono-reguly PLIK STARA_SHA256 NOWA_SHA256
```

Skrypt odrzuca inną wersję i wypisuje tylko propozycję jednej pozycji. Przenieś ją do manifestu w osobnym przeglądanym diffie. Polecenie nie zatwierdza samodzielnie zmian. Uruchom node one/przygotuj.mjs i node --test one/przypiecia.test.mjs one/odznaki.test.mjs one/los-medalu.test.mjs, potem pełną regresję. Id historycznej reguły w zapisach medali pozostaje skrótem strony z momentu decyzji. Zmiana innych reguł wymaga oddzielnej decyzji wersjonowania, sam skrót strony jej nie opisuje.

## P2 • FIT

[Garmin FIT SDK](https://github.com/garmin/fit-javascript-sdk/blob/main/src/profile.js) i [odpowiedź Garmin o kadencji](https://forums.garmin.com/developer/fit-sdk/f/discussion/288454/fractional-cadence-values/1391870). Wymagana jedna sesja 18 z polem sport 5 równym 1, lap 19 z polem 25 pustym lub wskazującym bieg. Pole 17 to cykle/min. Pole 80 dodaje ułamek skali 128. Kroki/min = 2 × (17 + 80/128), gdzie liczby oznaczają wartości pól. Dla 74 i 64 wynik to 149. Brak podstawowej kadencji nie daje wyniku. Nie przeliczamy nieokreślonych jednostek. Rower jest odrzucany przez importer biegowy.

Zapis wcześniejszych dziewięciu pól zachowano. Dziesiąte przenosi opcjonalny niezerowy ułamek. Stare zapisy nie zawierają części ułamkowej. Ponowienie starego pliku, którego znormalizowane dane zmieniły się po uwzględnieniu ułamka, może dać konflikt. Nie nadpisuj historii. Źródło lokalne nie poświadcza urządzenia.

## P3 • granica HTTP

Konta zwracały 200 bez sesji. Teraz konta i podgladKorekty zwracają 403 z pustym obiektem. Stałe persony testowe w panelu są publiczne, bez pobierania spisu z serwera. Dostęp do próby chronionej nadal wymaga kodu. Podgląd pozostaje potrzebny wewnątrz klub.koryguj. RaportSerii wymaga bieżącej rewizji, brak lub zły typ daje 409, aktualna rewizja bez zgody daje 403. Odtworzenie po restarcie i ponownym udzieleniu zgody w postep.test.mjs. MASTER_REQUIREMENTS jest historycznym odsyłaczem do jednego rejestru BIEGAMY_MASTER_REQUIREMENTS.

## Dowody • kod i pełna regresja 2d3b5e695c73b8b3f67ea52863b6333bbfcf0876

Start 9a166b782901b8cc4aed8d580efbc2ec7979efd8. Zmiany One wyłącznie w one/. P1 c1d62304, P2 56c3b917, P3 1b5802c3, P4 2d3b5e69. P0 jest osobno w 19646d4c7d830059e7e0451423016efdf2ece3ba. [Linux CI](https://github.com/filipjanczak1989-png/biegamy/actions/runs/50869014783/job/157010642060) potwierdziło wykonanie rsync i wersjonowania, zachowanie zasobów publicznych oraz odmowę skażonego artefaktu. Windows bez rsync, kontrole 319, 47 i 421 przed commitem 18 zaliczonych, 1 pominięta. Trzy nowe testy wykazały brak ochrony przed poprawką. Nie wykonano rollbacku ani wdrożenia. Workflow #9 nadal wymaga ochrony z #10 przed scaleniem. Kontrola odtwarza etap z YAML w tymczasowej lokalizacji, nie korzysta z sekretów.

Windows, Node 24.12.0, Chrome 159.0.8154.112. Nowa kopia Git z lokalnym magazynem obiektów --shared, odłączony HEAD, zależności skopiowane przez kopiuj-zaleznosci.mjs, bez nowego pobrania z npm. Przygotowanie 27 składników bez błędu. SQLite w trzech procesach OK, także zmiana tygodnia, stara sesja, izolacja i odtworzenie wizyty. Testy celowane 54/54. Pełna regresja 5177 zaliczonych, 0 błędów, 1 pominięcie (baza gry, migracja poza commitem), 103 zestawy, 1703,4 s. Poprzedni kod b219bbf8 miał 5174/0/1. Wykryte 132/132 mutacje. Stan klonu czysty po regresji. Przed poprawką konta zwracały 200 zamiast 403. Nowy test World początkowo nie znajdował wzorzec(). Przed pierwszym startem Chrome FIT w klonie kontrola pamięci zwróciła kod 2. Ponowienie po zwolnieniu RAM przeszło bez zmiany limitu.

Chrome • --biegi --fit, --telefon oraz pełna próba bez przełączników zaliczone. [Kadencja syntetycznego FIT](widoki/fable-kadencja.jpg) w wersji roboczej przed commitem P2. Identyczną asercję tekstu sprawdzono w klonie. Kontrola dwóch kart, cofnięcia zgody, odmowy logowania, historii i powrotu do sesji offline. To próby WWW. Bez kwalifikacji Androida, instalacji na Samsungu, zegarka, OBS lub fizycznego odsłuchu.

### WORLD-706 • diagnostyka otwarta

[Ślady źródłowe](PERFORMANCE_REPORT.md). W teście zegarów odtworzono odcinki poprzedzające pauzy. Przy 613 m krok 516,1 ms po 30 pominięciach renderera, RAF i wejścia co 16,6 ms. Poprzednia logika i render 0,6 i 3,9 ms. Przy 197 m realny odstęp 675,8 ms i zwłoka 642,7 ms. Przy 198 m RAF 648,7 ms, realnie 6,8 ms, logika i render 0,2 i 1,5 ms. Test sprawdza pauzę bez punktów i metrów. To odtworzenie zegarów, bez reprodukcji obciążenia GPU. Wartość wzorzec w canvas.dataset.pomiar opisuje relacje czasowe. Czas wywołania renderera nie wskazuje czasu pracy GPU. Próba Chrome oczekuje na gotowość przed startem do 8 s dłużej. Próg w grze pozostał 500 ms.

Dwa osobne przejścia --meta, 800 m, 660 pkt, zapis, ponowny start. Widoczna karta bez utraty WebGL. P95 17 ms w obu. Osobno w scenariuszu klubowym kontrolne opóźnienie 650 ms przy 32 m dało 699 ms między krokami, RAF 665,8 ms, wejścia 664,8 ms, logika 0,2 ms, render 4 ms. Potwierdzono klasyfikację przerwy między wywołaniami. Nie ustalono źródła historycznych przestojów w systemie lub sterowniku. Poniżej końcowe pomiary z dwóch niezależnych uruchomień.


```json
[
  {
    "m": 800,
    "pkt": 660,
    "pauza": "",
    "silnik": {
      "klatki": 12136,
      "pominiete": 2123,
      "ponad150": 0,
      "maxRaf": 50,
      "maxKrok": 99.89999999999964,
      "seria": 0,
      "maxSeria": 4,
      "wzorzec": null,
      "slad": []
    },
    "stan": "Twój wynik w grze · 800 m · 03:22 · 660 pkt · obręcze 16 · bramki 4",
    "utrata": false,
    "czas": "03:22",
    "pamiecPo": 12467964,
    "klatki": 12136,
    "luki": 0,
    "max": 50,
    "pamiec": 23540144,
    "widocznosc": [
      [
        3591.2999999523163,
        "visible"
      ]
    ],
    "dlugieZadania": [],
    "doMs": 95064,
    "czasWatkuS": 46.822732,
    "czasProbyS": 202.3513523
  },
  {
    "m": 800,
    "pkt": 660,
    "pauza": "",
    "silnik": {
      "klatki": 12127,
      "pominiete": 2641,
      "ponad150": 0,
      "maxRaf": 66.63400000000001,
      "maxKrok": 99.89999999999964,
      "seria": 0,
      "maxSeria": 3,
      "wzorzec": null,
      "slad": []
    },
    "stan": "Twój wynik w grze · 800 m · 03:22 · 660 pkt · obręcze 16 · bramki 4",
    "utrata": false,
    "czas": "03:22",
    "pamiecPo": 13196402,
    "klatki": 12127,
    "luki": 0,
    "max": 66.63400000000001,
    "pamiec": 18505392,
    "widocznosc": [
      [
        3985.7000000476837,
        "visible"
      ]
    ],
    "dlugieZadania": [
      [
        22961,
        61
      ]
    ],
    "doMs": 4018,
    "czasWatkuS": 45.440145,
    "czasProbyS": 202.2210761
  }
]
```

### Powtórzenie • osobny klon Windows

Przygotuj zależności zgodnie z [ODBIOR.md](ODBIOR.md) na wskazanym SHA. Każdy krok wykonuj osobno. Przerwij kwalifikację po błędzie.

```powershell
git switch --detach 2d3b5e695c73b8b3f67ea52863b6333bbfcf0876
git status -sb
node one/przypiecia.mjs
node one/przygotuj.mjs
node one/odbior-restart.mjs
node --test --test-concurrency=1 one/przypiecia.test.mjs one/odznaki.test.mjs one/los-medalu.test.mjs one/lapy.test.mjs one/rejestr-fit.test.mjs one/port.test.mjs one/postep.test.mjs one/korekta-importu.test.mjs one/world/test.mjs
node --test --test-concurrency=1 'tests/*.test.js' 'one/*.test.mjs' one/world/test.mjs one/next/test.mjs
node one/mutacje-ix.mjs
$env:BM_CHROMIUM='C:/Program Files/Google/Chrome/Application/chrome.exe'
$env:BM_PROBA_LOKALNA='1'
$env:BM_ZRZUT='bez-zapisu'
node one/proba.mjs --biegi --fit
node one/proba.mjs --telefon
node one/proba.mjs
node one/proba.mjs --meta
git status -sb
```

Powtórz ostatnią próbę trasy w nowej sesji. Na osobnej kopii PR #10 na Linuxie z bash i rsync wykonaj `node --test tests/blizna-319*.js`. Sprawdź brak pominięć i wynik kontroli skażenia. Nie uruchamiaj workflow wdrożenia.
