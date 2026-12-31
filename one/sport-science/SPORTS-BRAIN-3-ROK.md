> **Zapis historyczny.** To raport z tamtego etapu, a nie instrukcja. Stan obecny: `MAPA-SILNIKA-SPORTOWEGO.md`.

# Sports Brain III — A Year With Your Coach

Raport Klaudiusza Cloud II. Ciąg dalszy `SPORTS-BRAIN-3.md` (commit `942e68d7`): analiza wielomiesięcznego i wieloletniego rozwoju zawodnika.
Zakres: tylko `one/sport-science/`. Wspólny silnik rozmów, audio, One, migracje i wersje bez zmian. Dane wyłącznie syntetyczne. Modelu nie uruchamiano, płatnych wywołań nie było.

Przeczytane raporty Wicedyrektora: RC XIX, XXIII, XXIV, XXV, XXVI (`wicedyrektor/rc26`, `567ec030`).

## Wynik w skrócie

| Etap | Stan | Dowód |
|---|---|---|
| I. Czas i statystyka | zrobione | niezależny wzorzec w Pythonie: 48 dzienników, 38 584 liczby, 0 różnic; zgodność podsumowań: 11 740 sprawdzeń, 0 różnic |
| II. Zawodnicy | zrobione | 27 dwuletnich historii (10 294 zapisy, 10 695 jednostek planu) + 21 ręcznych przypadków kalendarza i progów |
| III. Inteligentne pytania | zrobione | 7 nowych narzędzi, wariant „skrócenie”; wzorzec: 672 przypadki, 8 205 liczb, 0 różnic; cztery rodzaje twierdzeń |
| IV. Nauka | częściowo | pełnych tekstów nie dało się otworzyć (sieć); źródła oznaczone, heurystyki nazwane heurystykami |
| V. Ekonomia Haiku | zrobione, wynik słabszy niż poprzednio | nowe pytania: 21 z 37 trafionych od razu, pozostałe w katalogu; 0 nieosiągalnych |
| VI. Wydajność | zrobione | 500 osób, 190 214 zapisów: liczenie 19 ms/osobę, z pamięci 0,9 ms; 0 wyników różnych od świeżych |

Testy modułu: 152/152 (15 nowych). Szersza regresja z mapami, wyglądem i blizną 420: 161/161. Bramki: 0.

## Etap I — czas i statystyka

`okresy.mjs` wyznacza okresy i liczy podsumowania; `odbior/wzorzec-sb3-czas.py` liczy to samo niezależnie (kalendarz z biblioteki standardowej Pythona, własne wczytywanie dziennika).

| Okres | Definicja |
|---|---|
| rok kalendarzowy | 1.01–31.12; rok przestępny ma 366 dni |
| sezon | 1.11–31.10 (reguła One, `rekordy.mjs`) |
| tydzień ISO | od poniedziałku; tydzień 1 zawiera pierwszy czwartek roku; rok ma 52 albo 53 tygodnie |
| ostatnie 7, 28, 90, 365 dni | dziś i N−1 dni wstecz |
| dzień biegu | lokalny dzień startu w strefie zapisu; bieg przez północ liczy się w całości do dnia startu (zgodnie z RC XXVI) |
| zamknięcie okresu | północ czasu Europe/Warsaw po ostatnim dniu; wpis albo korekta zapisane później są liczone, a narzędzie mówi, ile ich było i o ile zmieniły dystans |

Zaokrąglenia: metry sumuje się jako liczby całkowite, sekundy dokładnie; zaokrągla dopiero zapis słowny. Porównanie ze wzorcem jest bez tolerancji dla liczb całkowitych.

Sprawdzone przypadki (każdy ma ręczny dziennik): 29 lutego i rok zwykły, sylwester 23:55 i 00:05, tydzień 2025-W01 zaczynający się w 2024 i 2026-W53 kończący się w 2027, obie noce zmiany czasu, granica sezonu o północy, zapis z innej strefy, ten sam bieg z dwóch urządzeń po obu stronach północy, korekta grudniowego biegu w styczniu, późny import, usunięcie, zapisy bez próbek, „5 km z 8”, pusty dziennik.

Zgodność podsumowań (`odbior/zgodnosc-sb3.mjs`), co do metra i sekundy:

- rok = suma miesięcy = suma tygodni ISO przyciętych do roku (dystans, czas, liczba biegów),
- ostatnie 365 dni = suma dni; 28 + 62 dni = 90 dni,
- granice tygodnia, miesiąca i roku oraz nazwa sezonu: moduł wobec `one/okres.mjs` i `one/rekordy.mjs`, dzień po dniu od grudnia 2023 do stycznia 2027,
- metry i liczba jednostek planu: moduł wobec raportu okresu One,
- rekord życiowy, roku i sezonu na 5 km, 10 km, półmaraton i maraton: moduł wobec `rekordy.zestaw` One,
- tygodnie analizy sezonu wobec tygodni ISO; podsumowanie okresu wobec wcześniejszego `statystyki.mjs`.

**Rozbieżności między One a modułem: brak.** Rozbieżności znalezione po drodze były moje i są poprawione:

| Nr | Co | Skutek | Stan |
|---|---|---|---|
| R-01 | bieżnię rozpoznawałem po nazwie terenu „Bieżnia”, One używa „Bieżnia mechaniczna” | bieg na bieżni z One nie byłby wyłączony z tempa biegów spokojnych | poprawione |
| R-02 | generator poprzedniego roku skalował dystans startów razem z objętością | „maraton” sprzed roku miał 36 km i nie był maratonem | poprawione |
| R-03 | wzorzec dawał „brak” zamiast 0% tygodni z biegiem w pustym okresie | błąd wzorca, nie modułu | poprawiony wzorzec |
| R-04 | wzorzec w Pythonie zostawiał pliki `.pyc`, które psułyby test blizny 420 | czerwona regresja po uruchomieniu wzorca | poprawione |
| R-05 | data liczona w środku pętli po biegach | trzy narzędzia po 15–19 ms na osobę | poprawione, około 5 razy szybciej |

Próba mutacji: 9 celowych błędów w okresach (rok tygodnia, przestępność, początek sezonu, N+1 dni, remis rekordu, zapas 3%, stan na zamknięcie, północ, godzina zamknięcia) — wszystkie wykryte.

## Etap II — zawodnicy

`profile-lata.mjs`: 27 historii od 23.12.2024 do 20.12.2026. Poprzedni rok to ten sam typ zawodnika z innym ziarnem, inną objętością i tempem; starty zachowują dystans.

| Grupa | Profile |
|---|---|
| początkujący | poczatek, skok |
| ambitni amatorzy | progresja, stadion, inaczej |
| maratończycy | maratonDwa, ultra |
| wracający po przerwie | kontuzja, cisza, urlop |
| nieregularni | nieregularny, opuszcza |
| bez zegarka | bezZegarka |
| dwa urządzenia | dwaZegarki |
| niepełne pomiary | niepelnePomiary, bezZegarka, bledy |
| późne importy i korekty | pozneImporty, poCzasie |
| biegi przez północ | nocne |

Pozostałe: bazaRowna, upal, trasa, zmianaTrenera, gory, bieznia, wieloboj, bezPlanu. Do tego 21 ręcznych dzienników w `przypadki-czasu.mjs` (12 kalendarza, 9 progów narzędzi).

## Etap III — inteligentne pytania

| Pytanie | Narzędzie | Co odpowiada |
|---|---|---|
| Czy robię postępy? | `lata_postep` | starty z 365 dni wobec wcześniejszych, tempo i tętno biegów spokojnych wobec tych samych dni rok wcześniej; gdy sygnały są rozbieżne, mówi to |
| Dlaczego ostatnio biegam wolniej? | `lata_wolniej` | najpierw sprawdza, czy to prawda; potem zmiany z tego samego czasu jako hipotezy |
| Czy ten rok był lepszy od poprzedniego? | `lata_porownanie` | ta sama część roku albo sezonu; podaje miary, nie wydaje oceny |
| Jak zmieniła się moja regularność? | `lata_regularnosc` | udział tygodni z biegiem, biegi na tydzień, przerwy, kwartały |
| Gdzie straciłem najwięcej? | `lata_strata` | miesiąc największego niedoboru wobec planu, najsłabszy miesiąc, przerwy z datami |
| Dlaczego trener zaplanował taki trening? | `rozmowa_dlaczego` (bez zmian) | fakty o jednostce; zamiaru autora planu w danych nie ma i narzędzie to mówi |
| Co zmieniłoby skrócenie dystansu? | `sezon_gdyby`, wariant `skrocenie` | dystans i czas na tydzień; bez podanej wielkości pyta, o ile |
| Rekord czy tylko wynik na podobnej trasie? | `lata_rekord` | rekord życiowy, roku, sezonu albo najlepszy wynik na tej samej trasie; różnice warunków |
| (podsumowanie okresu) | `okres_podsumowanie` | rok, sezon, tydzień ISO, miesiąc, ostatnie N dni, zmiany po zamknięciu |

Cztery rodzaje twierdzeń — każdy wynik nowych narzędzi ma pole `twierdzenia`:

| Rodzaj | Znaczenie | Przykład |
|---|---|---|
| fakt | stoi w zapisie albo w planie | „w miesiącu 2026-02 jest zgłoszona niedostępność” |
| obliczenie | policzone z jawnej definicji | „biegi spokojne z ostatnich 28 dni wobec poprzednich 28: wolniej” |
| hipoteza | współwystępuje ze zmianą, przyczyny dane nie dowodzą | „możliwe wyjaśnienie: było cieplej o 6°C; …dane nie dowodzą przyczyny” |
| brak | tego w danych nie ma | „samopoczucia, snu, wiatru i nawierzchni nie ma w danych” |

Zasady pilnowane testem na wszystkich 48 dziennikach: hipoteza zawsze zaczyna się od „możliwe”, pozostałe rodzaje nie spekulują, żadne twierdzenie nie mówi o zdrowiu i niczego nie zaleca. Gdy pytanie zakłada coś, czego dane nie potwierdzają („biegam wolniej”, a różnica to 0,4 s/km), narzędzie mówi to i nie szuka przyczyn. Gdy nic nie tłumaczy zmiany, mówi „brak”, a nie zgaduje.

Model dostaje twierdzenia w polu `t` pakietu jako `[rodzaj, treść]`; instrukcja ma nowe zdanie o hipotezie i braku. Dla starszych narzędzi te same rodzaje daje `twierdzeniaWyniku(wynik)`.

Korekty wieloturowe: „chodziło mi o sezon”, „o ostatnie 60 dni”, „o zeszły rok” przeliczają wynik przez `rozmowa_popraw` i unieważniają poprzedni.

Wzorzec `odbior/wzorzec-sb3-lata.py`: 14 wywołań na dziennik, 672 przypadki, 8 205 liczb, werdykty i zestaw hipotez — 0 różnic. Próba mutacji: pierwsza seria wykryła tylko 4 z 10 celowych błędów (w profilach żadna hipoteza nie padała), więc dopisałem 9 przypadków na progach; druga seria wykryła 10 z 10. Testy strażnicze: z 11 celowych błędów 8 wykryto od razu, 1 (klucz pamięci bez zgody zdrowotnej) przeszedł przez źle ułożony test; po poprawieniu testu wykryty razem z 2 kolejnymi.

## Etap IV — nauka

Pełnego tekstu żadnej pracy nie przeczytałem: sieć tego środowiska nie dopuszcza wydawców, PubMed, Europe PMC ani Crossref. Sprawdzenie zrobiono na fragmentach z wyszukiwarki, więc nic nie awansowało ponad oznaczenie „fragment wyszukiwarki”.

| Twierdzenie w `metody.mjs` | Wynik sprawdzenia |
|---|---|
| Gabbett 2016: 0,8–1,3 i 1,5 | „sweet spot” około 0,8–1,3 widoczny we fragmencie; „danger zone” od 1,5 tylko w źródłach wtórnych |
| Feely 2023: przerwy a maraton | 292 323 biegaczy i 5–8% zgodne; poprawiłem opis: porównanie z przerwami krótszymi niż 7 dni, nie z brakiem przerw |
| Gilgen-Ammann 2020: błąd zegarków | 3,2–6,1% zgodne; doprecyzowałem: zakres dotyczy wszystkich terenów, zawyżenie na stadionie u 6 z 8 zegarków |
| Bosquet 2007, Ely 2007, El Helou 2012 | fragmenty zgodne z opisem; wartości optymalnej temperatury nadal niezweryfikowane |
| Riegel 1981: wykładnik 1,06 | nie potwierdzone w pracy źródłowej; bez zmian w oznaczeniu |
| Foster 1998: monotonia powyżej 2 | progu 2,0 we fragmencie streszczenia nie ma; w module pozostaje „umowa” |
| stałe 42 i 7 dni | źródłem jest dokumentacja TrainingPeaks, nie praca recenzowana; bez zmian w oznaczeniu |
| tydzień ISO 8601 | normy nie czytano; wynik zgodny z biblioteką standardową Pythona dla lat 1900–2200 |

Nowe metody (`okresy`, `rokDoRoku`, `wolniej`, `rekordTrasa`) są w `WIARYGODNOSC.md`. Progi narzędzi wieloletnich — 3 s/km, 5°C, 5 m/km, 20%, 14 dni, 3 uderzenia na minutę, minimum 3 biegi spokojne, „ta sama trasa” po nazwie i 2% dystansu — są **heurystykami bez walidacji** i tak są oznaczone („umowa BiegaMy”). Żadna metoda nie ocenia zdrowia.

Do pełnej weryfikacji potrzebny byłby dostęp sieciowy do `api.crossref.org`, `pubmed.ncbi.nlm.nih.gov`, `pmc.ncbi.nlm.nih.gov` i `www.ebi.ac.uk`.

## Etap V — ekonomia Haiku

| Co model dostaje | Szacowane tokeny |
|---|---|
| wszystkie 42 narzędzia, pełne opisy | 21 603 |
| wszystkie, zwięzłe | 17 608 |
| dobór z limitem 6 (średnio 4,7 narzędzia) | 1 645 |
| dobór z limitem i katalogiem reszty | 4 294 |
| sam katalog (nazwa i jedno zdanie) | 2 986 |
| wynik narzędzia wieloletniego: pełny / pakiet normalny / krótki | 2 477 / 345 / 223 |

Tokeny są szacunkiem z długości tekstu, nie pomiarem tokenizera.

Dobór na 37 nowych sformułowaniach (`odbior/pytania-sb3-lata.mjs`, napisane po regułach, przed pomiarem):

| Pomiar | Trafione od razu | W katalogu | Nieosiągalne |
|---|---|---|---|
| pierwszy, bez zmian | 21 z 37 | 15 | 0 |
| po zmianie mechanizmu (miejsca dzielone między pasujące grupy) | 23 z 37 | 13 | 0 |
| zestaw z poprzedniego etapu (44 pytania), przed i po | 37 z 44 | 7 | 0 |

Wniosek: reguły słownikowe słabo przenoszą się na nowe sformułowania („siadło”, „zawaliłem”, „uciekło”). Słownika nie stroiłem pod te pytania, bo wynik przestałby cokolwiek mierzyć. Drugi wiersz nie jest niezależnym pomiarem zmiany. Zalecenie dla Cloud III: zawsze dosyłać katalog — każde chybione narzędzie było w nim osiągalne po nazwie.

Zgody: bez zgody na dane sportowe model dostaje 19 narzędzi, w tym 0 czytających dziennik; dobór wybiera tylko z nich. Trener nie dostaje biegów sprzed zgody także w porównaniu rok do roku. Instrukcja urosła z 524 do 717 znaków (limit w teście podniesiony z 600 do 760 — to jedyna zmieniona wartość oczekiwana, powód: nowa reguła o hipotezie).

## Etap VI — wydajność

`odbior/obciazenie-lata.mjs`: 500 osób z dwuletnią historią, 190 214 zapisów, 198 481 jednostek planu, 14 narzędzi na osobę, 7 000 wyników, 0 błędów wywołania. Jeden proces Node, jeden wątek.

| Droga | Mediana na osobę | 95. centyl | Razem 500 osób |
|---|---|---|---|
| liczenie od nowa | 19,2 ms | 27,7 ms | 9,6 s |
| drugi raz bez pamięci wyników | 18,3 ms | 26,5 ms | 9,2 s |
| z pamięci wyników (z liczeniem odcisku) | 0,9 ms | 1,6 ms | 0,45 s |
| po korekcie jednego biegu | 20,4 ms | 29,0 ms | 10,2 s |

- Pamięć wyników (`pamiec-wynikow.mjs`) jest około 21 razy szybsza od liczenia.
- Wynik z pamięci różny od świeżo policzonego: 0 z 7 000. Wynik oddany z pamięci po korekcie: 0 z 7 000.
- Korekta zmieniła wynik u 500 z 500 osób; koszt po korekcie to 1,07 liczenia od nowa (unieważnianie jest zgrubne: cała osoba).
- Pamięć: 7 000 wyników to 42 MB tekstu; proces zajmował 536 MB.

Bezpieczeństwo ponownego użycia: klucz to osoba, narzędzie, argumenty, odbiorca i zgody; odcisk to dzień „dziś” i wszystkie wersje zapisów, plan, niedostępności i zgłoszenia. Zmiana zgody albo odbiorcy to inny klucz. Po wycofaniu zgody `wycofanoZgode` usuwa wszystkie wyniki osoby. Pamięć żyje w procesie, nic nie zapisuje.

Pomiar z poprzedniego etapu (SB3-01: formater dat w `kluczDaty`, 4 GB pamięci w `stanWiedzy`) pozostaje aktualny; tu `stanWiedzy` nie mierzono.

## Lista zmian dla integratora (Klaudiusz I)

Nic z poniższego nie zostało zastosowane we wspólnym kodzie.

| Nr | Propozycja | Po co |
|---|---|---|
| SB3-04 | podłączyć 7 narzędzi wieloletnich i wariant `skrocenie` — wchodzą przez istniejące `narzedziaDlaModelu` i `krok`, bez zmian w silniku rozmów | osiem pytań z zamówienia |
| SB3-02 (ponownie) | pole `zapisano` w dzienniku One | bez niego późnego importu nie da się odróżnić od wpisu na czas; dziś moduł przyjmuje koniec biegu |
| SB3-05 | licznik zmian danych osoby (rewizja) z One | zastąpiłby odcisk liczony z danych (1 ms na osobę) i uprościł unieważnianie |
| SB3-06 | identyfikator trasy albo startu cyklicznego | „ta sama trasa” jest dziś heurystyką po nazwie i dystansie |
| SB3-07 | cel osoby (czas, dystans, data) | bez celu moduł nie oceni, czy rok był „lepszy”, i tak ma zostać, dopóki celu nie ma |
| SB3-08 | dostęp sieciowy do Crossref i PubMed dla weryfikacji źródeł | etap IV |
| otwarte | SB3-01, SB3-03, SB2-01…05, XIX-02 | bez zmian |

## Kontrakt dla Cloud III

`kontrakt-sports-brain-3-lata.json` (generowany z kodu, pilnowany testem): definicje okresów, narzędzia ze schematami, rodzaje twierdzeń, pola pakietu, instrukcja, korekty, pamięć wyników, osiem pytań z gotowym pakietem i odpowiedzią na dwóch poziomach, lista profili.

Najważniejsze dla sterownika:

1. Hipotezę (`t` z rodzajem `h`) wolno powiedzieć tylko jako możliwość. Braku (`b`) nie wolno wypełniać.
2. Narzędzia nie wydają oceny „lepszy rok” i nie mówią o zdrowiu; model ma tego nie dopowiadać.
3. Przy doborze narzędzi dosyłać katalog.
4. Pamięć wyników jest opcjonalna; po wycofaniu zgody trzeba wołać `wycofanoZgode`.

## Ograniczenia

- Dane są syntetyczne; progi narzędzi nie były sprawdzane na prawdziwych zawodnikach.
- Źródła naukowe sprawdzono tylko na fragmentach z wyszukiwarki.
- Dobór narzędzi trafia od razu w 57–62% nowych sformułowań.
- Czasy zmierzono w kontenerze; nie są prognozą serwera ani telefonu.
- „Ta sama trasa” to nazwa i dystans, nie ślad GPS.
- Moduł i wzorzec napisała ta sama osoba; niezależność dotyczy języka, bibliotek kalendarza i kodu, nie autora.

## Jak powtórzyć

```bash
node --test one/sport-science/*.test.mjs
```

```bash
node one/sport-science/odbior/odbior-sb3-czas.mjs
```

```bash
node one/sport-science/odbior/odbior-sb3-lata.mjs
```

```bash
node one/sport-science/odbior/zgodnosc-sb3.mjs
```

```bash
node --expose-gc one/sport-science/odbior/obciazenie-lata.mjs
```
