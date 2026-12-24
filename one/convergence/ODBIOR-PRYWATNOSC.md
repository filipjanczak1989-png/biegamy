# Operation One, Privacy & Security: odbiór etapu 1

Dla Astry Cloud. Niezależny odbiór istniejących mechanizmów prywatności w BiegaMy One. Zakres wyznaczył Dyrektor: najpierw dowody, potem poprawki. W tym etapie nie zmieniłem ani jednej linii kodu produktu. Dochodzi jeden plik prób i ten raport.

| | |
|---|---|
| Sprawdzone złożenia | `4c83754563f010cf7afe143fd209e147f94a0915` (RC3 z fazą II) oraz `8bf4ccf94cbad1c4e2637e455d42dc948dc92b30` (głowa `claude/sweet-hamilton-fh9lie` z 24.12.2026, po etapach 1 do 3 Klaudiusza III) |
| Gałąź | `codex/one-privacy-security`, od `8bf4ccf9` |
| Próby | `one/privacy-odbior.test.mjs` |
| Środowisko | Node 24.12.0, prawdziwy serwer HTTP One w trybie Bety z tekstami zgód, dane wyłącznie syntetyczne |
| Wynik etapu 1 | 10 prób: 8 zielonych, 2 oznaczone `todo` (ustalenia F1 i F2). Identyczny na obu złożeniach. Oba ustalenia zamknięte w fazie II, opisanej niżej |

## Faza II (24.12.2026, po decyzji Dyrektora)

Złożenie: `052fe703478fb2aacb92cef415c42c27442734c2`. Gałąź `codex/one-privacy-security` stoi na nim. Wszystko poniżej ma próby w `privacy-odbior.test.mjs` (16 prób) i `brama-ai.test.mjs` (10 prób). Pełny zestaw One: 891 prób, 884 zielone, 4 czerwone, 3 pominięte. Cztery czerwone to brak lokalnych plików Czesław Next i pakietu Android w kontenerze, te same co przed moimi zmianami.

### Korekta do etapu 1

W etapie 1 napisałem, że nowe polecenie wpada w przegląd samo. Dla złożenia `8bf4ccf9` to nie była prawda: przegląd nie widział poleceń, które moduły dokładają do klubu (`polecenia:{...}`), czyli notatek trenera, analizy, raportów, regeneracji, warsztatu i żywienia. Wyszło to na próbie mutacyjnej w tej fazie. Dla RC3 (`4c837545`) wynik etapu 1 stoi, bo tych modułów tam nie było. Przegląd czyta teraz każdy moduł One, ma kształty żądań z datą i woła 1809 poleceń na sesję zamiast 1056. Odbiór 1 sprawdza, że te polecenia są na liście.

### F1 naprawione: zakres zdrowotny w Genesis jest warunkiem

- Serwer: `zakresyTrenera.odczucia` liczy się tak samo jak tętno i żywienie. Trener dostaje ocenę i notatkę tylko wtedy, gdy zawodnik dał mu zakres Odczucia, ma ważną zgodę na przechowywanie odczuć i oznaczył wpis „dla trenera”.
- Ekran: formularz oceny dostaje `wgladTrenera` z tej samej funkcji co serwer i mówi zawodnikowi wprost, że trener oceny nie zobaczy, dopóki nie dostanie zakresu.
- Zgody sprzed zmiany nie rozszerzają się: kto dał plan i treningi, ten nie dał odczuć. Także przycisk zgody w One oddaje tylko plan i treningi.
- Dowód: odbiór 7 (ekran zgód, formularz, serwer i analiza formy mówią to samo przed zgodą, po niej i po cofnięciu), odbiór 4, trzy wzorce w `mutacje-zgod.mjs` (42 do 44, wszystkie wykryte).
- Skutek dla istniejących prób: wspólny świat prób ma teraz zakres odczuć jawnie. Jedną próbę Klaudiusza III (`convergence-okres`) uzupełniłem o jawną zgodę na odczucia po pełnym cofnięciu.
- Czego nie sprawdziłem: ekranu w przeglądarce. Zmiana w formularzu to jeden akapit, ale prób Chromium nie uruchamiałem.

### F2 naprawione: usunięcie konta nie zmniejsza wyniku akcji

- Port akcji ma księgę: jedna suma na akcję z wkładem osób, które usunęły konto. Bez numeru konta, bez dat, bez pojedynczych biegów. Obok leży pokwitowanie: skrót jednorazowego znaku usunięcia, bez metrów, osobny dla każdej akcji.
- Wkład liczy się po korektach, bez wycofanych treningów, bez powtórzeń, bez biegów spoza okna i w dziennym limicie osoby. Kamienie liczą się od pełnej sumy.
- Dowód: odbiór 6a do 6f. Korekty, duplikaty i limit (6d). Ponowione usunięcie, restart i kopia sprzed oraz po usunięciu (6e). Sześć mutacji, wszystkie wykryte.
- Ograniczenia, o których trzeba wiedzieć:
  - Port akcji nadal nie jest podłączony do serwera, więc usuwanie konta nie ma dziś kogo wołać. Próba 6f pada w dniu, w którym ktoś podłączy licznik bez drugiej połowy.
  - Odtworzenie kopii sprawdziłem na pliku bazy z księgą, nie na pełnej drodze `hosting/kopie.mjs`. Zasada jest ta sama co przy pierwszym usunięciu: ponowione usunięcie musi zawołać `zachowaj` z tym samym znakiem z rejestru usunięć, zanim skasuje dane. Do wpięcia razem z podłączeniem portu.
  - Między zachowaniem wkładu a zdjęciem osoby z listy uczestników suma przez chwilę liczy ją dwa razy. Usuwanie zawsze dochodzi do końca, więc to okno jest krótkie, ale istnieje.

### Odbiór funkcji z etapów 1 do 3

| Funkcja | Wynik | Dowód |
|---|---|---|
| Notatki trenera | DZIAŁA, z jedną decyzją (F4) | odbiór 8: nikt poza autorem ich nie czyta, także nowy trener po zmianie. Odbiór 10: znikają z usunięciem zawodnika i z usunięciem trenera |
| Bloki, grupy, rekordy | DZIAŁA | odbiór 8 i 10 |
| Dziennik żywieniowy | DZIAŁA | odbiór 8: trener bez zakresu żywienia nie widzi posiłków ani kuchni. Są tu dwie niezależne warstwy kontroli: zepsucie jednej nie otwiera danych, dopiero obu |
| Regeneracja | DZIAŁA, zamknięta tam, gdzie obowiązują zgody | odbiór 9: zapis odrzucony (428), dopóki nie ma kategorii i tekstu. Odbiór 10: trener nie dostaje jej żadną drogą |
| Analiza formy i raporty | DZIAŁA | odbiór 7 i 10: bez zakresu odczuć analiza nie zdradza ocen, a regeneracji nie zdradza nigdy |
| Kopia danych | DZIAŁA | odbiór 10: komplet nowych danych Ani, nic z danych drugiej osoby. Kopia trenera ma jego notatki, bez posiłków i regeneracji podopiecznych |
| Usunięcie | DZIAŁA | odbiór 10: pliki baz co do bajtu, dane drugiej osoby zostają |

### F4. Notatki trenera trafiają do kopii danych zawodnika

Zawodnik nie widzi notatek trenera w aplikacji (403), ale dostaje je w kopii swoich danych. To jest do obrony, bo to dane o nim. Trener jednak nigdzie nie jest o tym uprzedzony, a próba Klaudiusza III nazywa się „notatki widzi tylko ich autor”. Do decyzji: zostawić i napisać to trenerowi przy polu notatki oraz w polityce prywatności (rekomenduję), albo wyłączyć notatki z kopii zawodnika.

### Brama AI: fundament na atrapach

`brama-ai.mjs`, niepodłączona do serwera, bez sieci, bez żadnego zewnętrznego modelu.

| Zasada | Jak działa | Próba |
|---|---|---|
| Domyślna odmowa | nieznany cel, nieznany dostawca albo cokolwiek innego niż dosłowne „tak” od uprawnień zatrzymuje wywołanie. Dostawca, który nie jest lokalną atrapą, nie zostanie przyjęty | 1 |
| Minimalizacja | cel ma zamkniętą listę pól z kontrolą kształtu. Do modelu nie idzie numer konta, nazwa ani nic spoza listy | 2, 3 |
| Zakres przed każdym wywołaniem | osobne pytanie o cel i o każdą kategorię zdrowia, za każdym razem od nowa | 4 |
| Cudze dane | rekord innej osoby zatrzymuje całość | 5 |
| Dziennik bez danych | cel, dostawca, wynik i liczby. Bez numeru konta, treści i odpowiedzi modelu | 6 |
| Cofnięcie w trakcie | po odpowiedzi modelu drugie pytanie o zgodę. Jeśli zniknęła, odpowiedź przepada | 7 |
| Oznaczenie | wynik zawsze niesie znacznik treści wygenerowanej, zamrożony | 8 |
| Zgody z Genesis | bez drugiego systemu zgód. Zgody na AI w Genesis jeszcze nie ma, więc domyślnie brama odmawia wszystkim. Z nią obowiązują zgody zdrowotne i zakresy trenera | 9 |
| Kontrola integracji | żaden plik One nie ma adresu ani biblioteki dostawcy modeli, brama nie ma sieci i nic poza próbami jej nie woła | 10 |

Piętnaście mutacji bramy, wszystkie wykryte.

Czego brama jeszcze nie ma: zgody na AI w Genesis (wymaga zatwierdzonego tekstu), limitów i kosztów, kolejki, obsługi zdjęć poza samym wzorem pola, podłączenia do Czesława. Obowiązujący tekst zgód mówi, że danych nie przekazujemy modelom AI, więc brama musi zostać zamknięta do zmiany tego tekstu.

### Teksty do zatwierdzenia

`convergence/PROJEKT-ZGODY-FAZA2.md`: nowe wersje Odczuć i Żywienia, nowa kategoria Regeneracja, uwaga o bólu, szkic zgody na AI, notatki trenera. Plik jest nieaktywny i niczego w One nie zmienia.

### Czego ta faza nie dowodzi

- Warsztatu trenera i szkiców nie podkładałem znacznikami. Są w przeglądzie jako polecenia.
- Studia, zapisów i karnetów nadal nie sprawdzałem poza izolacją organizacji.
- Zdjęć posiłków i plików poza bazami nie sprawdzałem.
- Ekranów w przeglądarce nie uruchamiałem.

## Jak sprawdzałem

W danych jednej osoby (Ania) leżą znaczniki, których nie ma nikt inny: dwa biegi z ręki, pływanie, notatka pokazana trenerowi, dwie notatki tylko dla siebie, odpowiedź trenera, produkt w kuchni, bieg z pliku z tętnem. Potem sesja, która nie powinna ich widzieć, woła każde polecenie, jakie da się znaleźć w źródłach serwera, platformy, tożsamości i Heritage, w kilku kształtach żądania. Znacznik w którejkolwiek odpowiedzi to przeciek.

Lista poleceń jest wyciągana ze źródeł przy każdym uruchomieniu, więc nowe polecenie wpada w przegląd samo. Na `4c83754` było to 1020 żądań na sesję, na `8bf4ccf9` już 1056.

Dwie rzeczy, na których przegląd mógł się po cichu wyłożyć, i co z nimi zrobiłem:

- Polecenie `wyjdz` kończy sesję. W pierwszym przebiegu wszystko po nim dostawało 401 i przegląd Genesis oraz Heritage był pusty, choć zielony. Teraz `wyjdz` jest pominięte, a próba pada, jeśli ponad ćwierć odpowiedzi to 401.
- Polecenie `obserwuj` czeka 25 sekund. Idzie osobno, raz na sesję.

## Wynik punkt po punkcie

| Punkt Dyrektora | Wynik | Dowód |
|---|---|---|
| Izolacja zawodników, trenerów, organizacji i studiów | DZIAŁA | odbiór 2: inna zawodniczka, trenerka bez relacji, właścicielka organizacji, trener i właściciel obcej organizacji. 5 sesji, ponad 5000 żądań, zero znaczników, zero błędów 500. Obca organizacja nie dostaje nawet identyfikatora ani nazwy Ani. Nikt z piątki nie zmienił jej danych |
| Dostęp trenera bez zgody i po cofnięciu | DZIAŁA | odbiór 3: zakres treningów bez zakresu tętna daje notatkę, bez tętna. Po cofnięciu zakresów otwarta strona trenera dostaje 401 albo 403, a nowa sesja nie dostaje niczego żadnym poleceniem. Po cofnięciu zgody zdrowotnej na odczucia notatka znika, bieg zostaje |
| Zmiana trenera i ponowne nadanie zgody | DZIAŁA, ostrzej niż zakładałem | odbiór 3 i 4: były trener traci wszystko, nowy nie dziedziczy niczego. Wpis ma adresata z okresu zgody, w którym powstał, więc ani nowy trener, ani ten sam trener po ponownej zgodzie nie widzi historii sprzed zmiany. Widzi dopiero to, co powstanie później |
| Usunięcie konta i wszystkich danych | DZIAŁA | odbiór 5: po usunięciu przez HTTP żaden plik bazy (z plikami pomocniczymi) nie zawiera znacznika, żadna tabela nie ma wiersza konta, żeton i ponowne logowanie nie działają, także po restarcie. Druga osoba nie traci niczego. Odpowiedź trenera pod notatką Ani znika razem z nią |
| Odtworzenie kopii bez wskrzeszania kont | DZIAŁA | odbiór 5b: kopia sprzed usunięcia, odtworzona w pustym katalogu, nie zawiera Ani. Także wtedy, gdy operator poda pusty rejestr usunięć albo żadnego. Do tego 35 istniejących prób (`convergence-duchy`, `hosting-kopie`, `convergence-usuwanie`), wszystkie zielone |
| Liczniki akcji po usunięciu uczestnika | **BRAK dla akcji trwającej** (F2) | odbiór 6a, 6b, 6c |
| Kompletność eksportu | DZIAŁA w zakresie sprawdzonym | odbiór 5: kopia danych zawiera wszystkie znaczniki Ani razem z odpowiedzią trenera i tętnem, nie zawiera niczego z danych drugiej osoby, a cudzej kopii nie da się pobrać (403) |

## Ustalenia

### F1. Zakres „odczucia” dla trenera nie jest sprawdzany

Ekran zgód pokazuje Ani, że trener ma zakres `odczucia` wyłączony. Mimo to trener z samym zakresem treningów czyta jej samopoczucie i notatkę, jeśli Ania ma własną zgodę zdrowotną na odczucia i zaznaczyła przy wpisie „dla trenera”. O widoczności decydują więc dwie rzeczy (zgoda zdrowotna i znacznik przy wpisie), a trzecia, którą widać na ekranie, nie ma skutku. `convergence/tozsamosc.mjs`: `zakresyTrenera.odczucia` bierze się z `zdrowie.wazna(cel,'odczucia')`, nie z zakresu w Genesis. To samo `PARYTET.md` zapisał wcześniej o zakresie `zywienie`.

To nie jest przeciek wbrew woli: osoba sama wskazuje wpis. Jest to rozjazd między tym, co ekran obiecuje, a tym, co działa. Wymaga decyzji przed etapem 2, bo nowe kategorie (sen, HRV, ból, notatki trenera) pójdą tą samą drogą.

- Wariant A: zakres w Genesis staje się warunkiem. Trener bez zakresu `odczucia` nie zobaczy notatki nawet oznaczonej „dla trenera”. Zgodne z ekranem, jedna zasada dla wszystkich kategorii zdrowotnych.
- Wariant B: zostaje jak jest, a z ekranu zgód znikają zakresy, które niczego nie otwierają.

Rekomenduję A. Próba `odbiór 7` jest gotowa i czeka jako `todo`.

### F2. Akcja trwająca: suma spada, gdy uczestnik usuwa konto

Licznik trwającej akcji w One to port biblioteczny (`heritage/akcje.mjs`), jeszcze niepodłączony do HTTP. Liczy sumę na żywo z aktywności obecnych uczestników. Próba: dwoje uczestników, 7 km i 3 km, razem 10 km. Po usunięciu pierwszego odczyt pada, a po zdjęciu go z listy suma wynosi 3 km. Akcja zamknięta jest odporna, bo bierze licznik końcowy organizatora.

Rekomendacja: zanim akcje trafią do HTTP, usunięcie konta zostawia w akcji jedną liczbę bez osoby (suma metrów usuniętych uczestników na akcję). Bez imienia, bez daty biegu, bez numeru konta. Rozliczenie zostaje prawdziwe, a po człowieku nie zostaje nic, co go wskazuje. Próba `odbiór 6b` czeka jako `todo`.

### F3. Obserwacje bez wady

- Właściciel organizacji może odebrać zawodnikowi członkostwo poleceniem `odwolaj`. Właściciel obcej organizacji nie może. Po odebraniu trener przestaje widzieć zawodnika. Sprawdzone w odbiorze 2.
- Cofnięcie zgody zdrowotnej usuwa dane tej kategorii także samej osobie. Tak mówi tekst zgody. Warto, żeby ekran mówił to równie wyraźnie przed kliknięciem.

## Próby mutacyjne

Pięć celowych uszkodzeń kodu, każde cofnięte po próbie.

| Uszkodzenie | Złapane przez |
|---|---|
| Notatka widoczna trenerowi bez adresowania | odbiór 3 |
| Aktywności bez adresata okresu zgody | odbiór 3 i 4 |
| Trener ma każdy zakres bez zgody | odbiór 3 |
| Zakres zdrowotny bez ważnej zgody zdrowotnej | nie przez moje próby. Łapią to istniejące `convergence-zdrowie` i `beta-odczucia` (2 czerwone) |
| Odtworzenie kopii nie ponawia usunięć | odbiór 5b |

## Czego ten odbiór nie dowodzi

- Przegląd łapie dane, które sam podłożyłem. Funkcje dodane po RC3 (notatki trenera, warsztat, grupy, regeneracja, rekordy) są w przeglądzie jako polecenia, ale nie mają jeszcze podłożonych znaczników. To pierwsza rzecz w etapie 2.
- Większość odpowiedzi w przeglądzie to 400 i 403. Przegląd nie zna poprawnego kształtu każdego żądania, więc polecenie, które przecieka tylko przy bardzo konkretnym kształcie, może mu umknąć.
- Studia: sprawdzona izolacja między organizacjami. Zapisów na zajęcia i karnetów Ani nie podkładałem.
- Zdjęcia posiłków i pliki poza bazami: polegam na istniejących próbach usuwania.
- Prawdziwy Supabase, prawdziwy serwer, telefon i zegarek: poza zakresem, jak w `PARYTET.md` sekcja 8.

## Jak powtórzyć

```bash
git fetch origin codex/one-privacy-security && git checkout codex/one-privacy-security
node --version                      # 24.x
node --test one/privacy-odbior.test.mjs
```

node --test one/brama-ai.test.mjs
```

Oczekiwany wynik po fazie II: `pass 16` i `pass 10`, bez `fail` i bez `todo`. Około minuty.

```bash
node one/convergence/mutacje-zgod.mjs 42-44   # trzy wzorce F1, wszystkie wykryte
