# Operation One, Privacy & Security: odbiór etapu 1

Dla Astry Cloud. Niezależny odbiór istniejących mechanizmów prywatności w BiegaMy One. Zakres wyznaczył Dyrektor: najpierw dowody, potem poprawki. W tym etapie nie zmieniłem ani jednej linii kodu produktu. Dochodzi jeden plik prób i ten raport.

| | |
|---|---|
| Sprawdzone złożenia | `4c83754563f010cf7afe143fd209e147f94a0915` (RC3 z fazą II) oraz `8bf4ccf94cbad1c4e2637e455d42dc948dc92b30` (głowa `claude/sweet-hamilton-fh9lie` z 24.12.2026, po etapach 1 do 3 Klaudiusza III) |
| Gałąź | `codex/one-privacy-security`, od `8bf4ccf9` |
| Próby | `one/privacy-odbior.test.mjs` |
| Środowisko | Node 24.12.0, prawdziwy serwer HTTP One w trybie Bety z tekstami zgód, dane wyłącznie syntetyczne |
| Wynik | 10 prób: 8 zielonych, 2 oznaczone `todo` (ustalenia F1 i F2 poniżej). Identyczny na obu złożeniach |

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

Oczekiwany wynik: `pass 8`, `fail 0`, `todo 2`. Około 40 sekund.
