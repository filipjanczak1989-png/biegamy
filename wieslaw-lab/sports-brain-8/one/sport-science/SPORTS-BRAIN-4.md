> **Zapis historyczny.** To raport z tamtego etapu, a nie instrukcja. Stan obecny: `MAPA-SILNIKA-SPORTOWEGO.md`.

# Sports Brain IV: trener, który rozumie pytanie

Klaudiusz Cloud II, 31.12.2026. Podstawa: `91455b15`. Dane zmyślone, bez płatnego AI, bez zmian poza `one/sport-science/`. Odbiór nominacji 1.4.6 jest osobno: `ODBIOR-1.4.6-NOMINACJA.md`.

## Decyzje Dyrektora

**Wszystkie cztery przyjęte 31.12.2026.** Opis wdrożenia dla integratora: `ZASADY-POMIARU.md`.

| Sprawa | Przyjęta zasada | Dlaczego |
|---|---|---|
| Który pomiar zostaje, gdy bieg zapisały dwa urządzenia | pełniejszy i z lepszego źródła, z podglądem i możliwością zmiany przez osobę | dziś wygrywa ten, który przyszedł pierwszy, więc rekord zależy od kolejności importu |
| Kiedy trening jest maratonem | próg 42 195 m bez zmian, a maraton oficjalny tylko z wyniku zawodów | tolerancja uznaje prawdziwych maratończyków, ale też tych, którzy nie dobiegli |
| Trzy pomiary jednego biegu w akcji i nagrodach | liczy się jeden; sporne czekają na organizatora | dziś jedna osoba może dostać 30 km za 10 km |
| Czas do rekordów i klasyfikacji | całkowity, z postojami; czas ruchu tylko do tempa spokojnego biegu | czas ruchu zmienia prawie całą kolejność i daje wyniki, których nikt nie pobiegł |

One jeszcze tak nie liczy. Do wdrożenia przez integratora działają zasady 1.4.6.

## Etap I i II: dobór narzędzi

**Bank.** 3 302 pytania: 2 702 robocze (sześciu autorów) i 600 zamrożonych (dwóch innych). Style: zwykły, potoczny, dyktowanie z błędami, bez ogonków, dopowiedzenia, zmiana tematu, niepełne dane. Autorzy znali tylko katalog narzędzi. Zamrożone zbiory zatwierdziłem w `0af824da`, przed zmianą mechanizmu, i nie czytałem ich treści: narzędzie pomiaru podaje dla nich same sumy. Mechanizm zatwierdziłem w `508a0183`, przed pomiarem końcowym, i po nim już go nie zmieniałem.

**Mechanizm.** Mała regresja na cechach zdania: rdzenie słów, pary słów, fragmenty liter (łączą słowa rozcięte przez dyktowanie), pojęcia biegowe, to, co podano (dystans, tempo, czas), i poprzednie narzędzie. Uczy się w kilkanaście sekund, wynik jest powtarzalny co do bajtu. Zgody działają przed wyborem.

| Miara | Słownik, zbiór 1 | Nowy, zbiór 1 | Słownik, zbiór 2 | Nowy, zbiór 2 |
|---|---|---|---|---|
| pierwszy wybór trafny | 33,7% | **96,3%** | 31,7% | **94,7%** |
| przedział 95% | 28,6–39,2 | 93,6–97,9 | 26,7–37,1 | 91,5–96,7 |
| właściwe narzędzie w pakiecie | 62,0% | 100% | 59,3% | 98,7% |
| osiągalne (pakiet albo katalog) | 100% | 100% | 100% | 100% |
| zbędne dopytanie | 6,1% | 0% | 6,8% | 1,1% |
| narzędzie do pytania nie na temat | 57,1% | 0% | 47,6% | 0% |
| opisy narzędzi w turze, szacunek tokenów | 2 479 | 1 296 | 2 482 | 1 414 |
| katalog reszty, szacunek tokenów | 2 667 | 2 784 | 2 664 | 2 754 |

Łącznie tura kosztuje o około 20% mniej tokenów. Bez zdań, które autorzy obu części napisali identycznie, wynik to 96,5% i 94,2%. Najsłabsze: dopowiedzenia w zbiorze 1 (87,2%), zmiana tematu w zbiorze 2 (88,0%).

**Cel 90% jest osiągnięty na zamrożonym banku, ale nie jest udowodniony na ludziach.** Autorami banku były osobne przebiegi modelu językowego, więc ich polszczyzna jest do siebie podobna. Sprawdziłem to na dwóch dawnych zestawach. Pisałem je sam przed tym bankiem i nie użyłem ich do uczenia:

| Dawny zestaw | Słownik, pierwszy wybór | Nowy, pierwszy wybór | Nowy, w pakiecie |
|---|---|---|---|
| „A Year With Your Coach”, 37 pytań (wcześniejsze 21 z 37 to trafienia w pakiecie, przy innych zgodach) | 10 | **27 (73%)** | 35 |
| wcześniejszy, 44 pytania; część oznaczeń sprzed narzędzi wieloletnich | 32 | **35 (80%)** | 39 |

Na innym autorze należy więc liczyć raczej na 75–80% pierwszych wyborów. Dlatego katalog zostaje w każdej turze, a `pierwsze` jest podpowiedzią. Następny krok to pytania od prawdziwych osób, za ich zgodą i bez danych osobowych.

Oznaczenia poprawnych odpowiedzi nadawał jeden autor na zbiór, bez drugiego sędziego.

## Etap III: kontrakt dla Cloud III

`kontrakt-sports-brain-4.json`, generowany z kodu. Uzupełnia kontrakt z Sports Brain III.

| Zdarzenie | Co traci ważność | Co robi sterownik |
|---|---|---|
| późny import, korekta zegarka, ukrycie biegu | tydzień, miesiąc, sezon i rok dnia **wykonania**, także zamknięte, oraz rekordy | liczy od nowa i mówi, że dane się zmieniły |
| korekta daty | okresy obu dni | jak wyżej |
| cofnięta zgoda | wyniki osoby w pamięci i wpisy z tego zakresu w rozmowie | woła `wycofanoZgode`, nie powtarza dawnej liczby |
| zmiana klubu | wyniki policzone dla dawnego trenera | woła `zakonczonoRelacje`; nowy trener zaczyna od zera |
| nowy dzień | okna „ostatnie N dni” | liczy od nowa |

Dzień wykonania decyduje, **do którego okresu** należy bieg. Chwila zapisu mówi, **czy okres był już zamknięty** i co było wtedy wiadomo. Test dodaje bieg po czasie i sprawdza 32 okresy: zmieniają się dokładnie wskazane.

Poprawiłem przy tym własny brak: pamięć wyników nie rozróżniała trenerów. Po zmianie klubu nowy trener mógł dostać wynik policzony dla starego. Teraz klucz zawiera relację, a bez niej wynik trenera nie trafia do pamięci.

## Etap IV: RC XXVII i XXXII

Na niezmienionej nominacji: gdy pierwszy przyjdzie zegarek (42 195 m), jest maraton; gdy telefon (42 192 m), nie ma. Trzy urządzenia oznaczone jako duplikaty dają 10 000 m, a jako osobne biegi 30 030 m (30 000 m z limitem dnia).

**Który pomiar zostaje**

| Zasada | Zależy od kolejności importu | Słabość |
|---|---|---|
| pierwszy (dziś) | tak, w 6 z 6 przypadków | ten sam bieg raz jest rekordem, raz nie |
| najdłuższy | nie | wygrywa skok GPS 45 100 m |
| **pełniejszy i z lepszego źródła** | nie | przy 42 192 m z zegarka maratonu nadal nie ma |

**Próg maratonu.** Symulacja 10 000 osób na wariant; błąd urządzenia średnio −0,5%, 0 albo +0,5% to moje **założenie**, nie pomiar zegarków.

| Zasada | Maratończycy uznani | Uznani, choć przebiegli 41,5–42,1 km |
|---|---|---|
| **pełny dystans (dziś)** | 4,6% / 49% / 95% | 0,05% / 2,7% / 21% |
| tolerancja 0,5% | 49% / 95% / 100% | 2,7% / 22% / 54% |
| tolerancja 1% | 95% / 100% / 100% | 22% / 54% / 85% |
| tylko wynik zawodów | 0 z treningu | 0 |

Sam zegarek nie rozstrzyga trzech metrów. Dlatego oficjalny maraton powinien pochodzić z wyniku zawodów, gdzie dystans jest nominalny. To już jest w One.

**Akcje i nagrody.** 500 osób, jedna ma trzy pomiary jednego biegu na 10 km:

| Zasada | Wkład | Miejsce |
|---|---|---|
| suma osobnych (dziś) | 30 000 m | 1 |
| **jeden bieg w jednym czasie, sporne do organizatora** | 10 010 m, dwa czekają | 3 |

Dwa prawdziwe biegi jednego dnia dają 18 000 m w każdym wariancie, więc nikt uczciwy nie traci.

**Czas.** 500 osób na 10 km, 116 z postojem: przejście na czas ruchu zmienia 497 miejsc, najwięcej o 80. Dziesięć osób schodzi poniżej 45 minut wyłącznie w czasie ruchu, na przykład 45:33 całkowitego i 44:37 ruchu.

## Etap V: źródła

**W tym etapie nie przeczytałem w całości żadnej publikacji.** Próba otwarcia pięciu stron (Riegel 1981, badanie zegarków, dwie strony Stravy, karta Welsh Athletics) skończyła się odmową sieci. Poniżej jest to, co pokazała wyszukiwarka.

| Teza | Co widziałem | Status |
|---|---|---|
| Riegel 1981, *American Scientist* 69(3), 285–290; zakres około 3,5–230 minut ([kopia](https://nku.edu/~longa/classes/mat375/docs/CrossCountry/riegel.pdf)) | opis i fragment | wykładnika 1,06 w fragmencie nie było: **niepotwierdzony w oryginale** |
| Foster 1998: monotonia to średnia podzielona przez odchylenie; choroby wiązano z progami **indywidualnymi** ([rekord](https://scilit.com/publications/e31bb6480eb258196e899f1d8de4d3d2)) | streszczenie | próg 2 nie pada: w One to **heurystyka** |
| Błąd zegarków: 0,6–1,9% na biegu 56 km ([wpis autora badania](https://trainingpeaks.com/blog/how-accurate-is-your-gps-watch)); 0,8% w otwartym terenie, 1,2% w mieście, 6,2% w lesie ([praca](https://pmc.ncbi.nlm.nih.gov/articles/PMC7381051)) | fragmenty | wskazówka, nie podstawa progu |
| Oficjalny jest zwykle czas od strzału ([Welsh Athletics](https://welshathletics.org/image/Documents/Licences/Licensing%20Portal%20docs/Race%20Director%20resources%20with%20WA%20logo/race-director-fact-sheet-number-9-race-timing-and-results.pdf)); ułamki sekundy w górę ([IAAF 2009](https://www.bcathletics.org/Content/iaaf-competition-rules-for-road-races/44/)) | fragmenty, wydanie z 2009 | obecnego przepisu nie potwierdziłem |
| Strava: rekordy, segmenty i zawody według czasu całkowitego ([pomoc](https://support.strava.com/en-us/articles/15401804)) | fragment | zgodne z rekomendacją; to praktyka firmy, nie przepis |

**Podział twierdzeń w tym raporcie**

- **Fakty:** zachowanie nominacji, wyniki zestawów, definicje jednostek.
- **Obliczenia:** trafność doboru, symulacje progu, akcji i czasu.
- **Hipotezy:** trafność u prawdziwych osób; wielkość i kierunek błędu ich zegarków.
- **Heurystyki:** próg monotonii 2, wykładnik 1,06, górna granica dystansu +2%, łączenie startów do 120 s, „pełny zapis” od 98% czasu.

Prognoza maratonu wolniejszego niż 3:50 wychodzi poza zakres opisany przez Riegla. Proponuję mówić przy niej o większej niepewności.

## Propozycje dla integratora

1. **Cloud III:** podłączyć `wybierzNarzedzia` zamiast `ograniczNarzedzia`. Kształt wyniku ten sam, dochodzą `pierwsze` i `pewnosc`.
2. **Klaudiusz I:** dołączyć `zapisano` do opisu treningu dla mostu (SB3-02). One ma tę datę w środku, ale nie podaje jej w odpowiedzi.
3. **Klaudiusz I:** zgłaszać sterownikowi zmianę zgody i zmianę klubu jako zdarzenia.
4. **Klaudiusz I:** przyjęte zasady w dzienniku, rekordach i akcjach, według `ZASADY-POMIARU.md`. Wzorcem jest `wedlugZasad` w `pomiary.mjs`.
5. Usterki SB4-01 do SB4-05 z odbioru nominacji.

## Czego nie zrobiono

Nie uruchamiano modelu językowego, nie mierzono prawdziwych tokenów (szacunek z długości tekstu), nie badano pytań od ludzi ani prawdziwych zegarków. Plik wag ma 1,2 MB i działa tylko po stronie serwera.
