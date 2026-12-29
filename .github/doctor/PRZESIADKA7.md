# Czy można już odłożyć pierwsze BiegaMy?

**NIE.** Do nowego treningu można wypróbować One. Do kontroli starszych wyników, materiałów od trenera i rozliczenia akcji trzeba zachować uprawniony dostęp do źródła. Nie wpisywać tego samego treningu drugi raz dla porównania. Wszystkie liczby poniżej dotyczą danych syntetycznych. Nie znam zawartości prywatnych kont Filipa ani Kasi.

- [Macierz 196 pozycji](MACIERZ7.md) obejmuje 161 pierwotnych czynności i 35 dodatkowych kontroli. 116 ma dowód laboratoryjny o różnym zakresie, 41 pozostaje bez bieżącego rozstrzygnięcia, 32 oznaczono BRAK (31 dotyczy transferu i jedna wyłączonego push), 5 GORZEJ, po jednej LEPIEJ i TAK SAMO. Wiersze bywają powiązane. Nie sumować ich jako niezależnych wad.
- [30 konkretnych czynności wymagających zachowania źródła](PRZEWAGI6.md) zawiera pole, linię dawnego kodu, priorytet, proponowanego właściciela i warunek zamknięcia. W [logu](PROBY6.txt) sekcja gaps30 potwierdza wystąpienie klucza i powód pominięcia w podstawowej mapie. Nie wyklucza alternatywnej ścieżki za osobną zgodą.
- Pierwsze BiegaMy `51cdcf41e515ffefafd384bf5efecb4c2ace77b0`. One 1.3.5 `d3617f9e8ec7ee3351771a27522d618a5e8830f0`. Rejestry odczytano na `c26bd6a19c52c076313f540836af1a1dce5f6a26` i `3a7b9afd2684a808196708e57b094c91e5b86d86`. Wskazanie 1.3.3 nie kwalifikuje się jako kolejna nominacja. Wpis o 1.3.6 w dokumentacji nie wystarcza do zastąpienia bazy Dyrektora. Poprawki robocze, w tym odrębne 8/8 DEL4, są [opisane osobno](METRY5.md).

## Ranking dla integratora

Priorytet wynika z ryzyka utraty danych lub błędnej decyzji, potem z kosztu odtworzenia kontekstu. Poniżej 30 pozycji przekrojowych, w tym odnośniki H do numerów w tabeli 30 pozycji historycznych. To dwa spojrzenia na częściowo te same braki.

### Blokujące pełne przejście

1. **P0 DEL4 · K1**. Przy usuwaniu konta bez wcześniejszego odświeżenia licznika w czterech z ośmiu wariantów zostaje o 4257 m za dużo lub za mało. Dotyczy też odebrania roli. [deletion4.mjs](deletion4.mjs), log delete. Wymagać ośmiu zgodnych anonimowych sald bez ręcznego odświeżania.
2. **P0 RC3-AKCJA · K1**. Ręka, zegarek i Strava po 4257 m. One liczy 4257 m, stara akcja 12 771 m, czyli +8514 m również po domyślnym wyrównaniu. Dopiero jawna decyzja operatora w syntetycznej bazie przywraca 4257 m. Nie korygować historii w ciemno. Zachować trzy dowody źródłowe. [Rozliczenie](METRY5.md).
3. **P0 W5 · K1**. Po wycofaniu 0 m aktywnych w One i 5020 m w akcji. Przed przejściem wymagana jawna decyzja o zakwalifikowaniu i dowód po przywróceniu. Odróżnić historyczny wynik zamkniętej imprezy od bieżącego uczestnictwa.
4. **P0 S24 · K1**. Zachować oryginalny zamrożony wynik akcji albo uprawniony odczyt archiwum. Test ochrony zamkniętego licznika nie potwierdza przeniesienia pola wynik_zamrozony (schema, roles).

### Poważne utrudnienia i ryzyko błędnej interpretacji

5. **P1 R15 · K1**. Poniedziałek 00:15 staje się niedzielą 23:15. Dwa tygodnie mają 9200 i 0 zamiast 6000 i 3200 m. Wymagać zgodności godzin i tygodni także w obu wystąpieniach 02:15. [Próba mieszana](METRY4.md).
6. **P1 D5 · K1**. Korekta daty tego samego ID po pierwszym imporcie. 8/11 obserwacji z równą sumą i błędnym rozkładem. Rozstrzygnąć dzień albo ujawnić konflikt przed rozliczeniem (meter5 date).
7. **P1 AM4 · K1**. Rano i wieczorem po 4257 m. Drugi oczekuje. Pokazać brakujące 4257 m i decyzję. Potwierdzono odwracalne 2 → 1 → 2. Brak dowodu trwałej utraty.
8. **P1 M5 · K1**. 5021 m wraca jako 5020 m przez zaokrąglenie do setnych km. Zachować metr lub wykazać różnicę w raporcie (meter5 edit).
9. **P1 S13 · K1**. Beta wyłącza powiadomienia telefoniczne (extra). Zachować dotychczasowy kanał, dopóki syntetyczna subskrypcja z odwołaniem nie przejdzie na urządzeniu.
10. **P1 Z04 · K3**. Stadion zwiększa przebieg bieżni o 4257 m.
11. **P1 Z05 · K3**. Ulica zwiększa przebieg trenażera o 40 000 m. Dla obu przypadków ustawiono domyślność * dla dwóch rodzajów. one/sprzet.mjs wiersze 5–12 dobierają każdy rodzaj według grupy. Jawny wybór samych butów lub roweru daje zero na urządzeniu stacjonarnym. Wymaganie audytowe do decyzji integratora — wykluczyć konflikt z terenem lub poprosić o wybór. Nie stwierdzono podwojenia kilometrów sportowych w tej próbie. [Reprodukcja obu](equipment7.mjs).
12. H04 Odczytać komentarz trenera przy dawnym treningu.
13. H02 Dokończyć wniosek o przełożenie treningu.
14. H03 Sprawdzić kto zmienił datę.
15. H01 Otworzyć wcześniejsze notatki w roli uprawnionego trenera.
16. H05 Odtworzyć samopoczucie po konkretnym biegu.
17. H06 Porównać wcześniejsze tętno.
18. H07 Pobrać własny dawny załącznik.
19. H22 Odczytać międzyczasy bez ponownego łączenia urządzenia.
20. H21 Obejrzeć dawną trasę z zachowaniem prywatności.
21. H08 Wrócić do historii kontuzji.
22. H10 Obejrzeć regenerację przed korektą obciążenia.
23. H11 Sprawdzić dawne posiłki.
24. H13 Odczytać oryginalny raport za okres.
25. H29 Uzgodnić historyczne cegiełki akcji.

### Brakujące udogodnienia

26. H16 Zachować porę porannego komunikatu.
27. H17 Odnaleźć ulubiony przepis.
28. H27 Rozpoznać dawne zawody po okładce.
29. H19 Odzyskać kolejność playlisty.
30. H30 Odczytać polubione pozycje radia.

### Co zyskują

Bezpośredni dowód przewagi One to kalkulator R03. Przy 5 km w 24:59 pierwsza aplikacja pokazuje 4:60, One poprawnie zaokrągla do 5:00. W drugą stronę obie zwracają 22:30 przy 4:30/km. W One potwierdzono również wygodne archiwum sprzętu, jednoznaczne oddzielenie bieżni od prognoz i spójność korekt zawodów. Nie przesądzam wyłączności tych możliwości.

## Co sprawdzono

Próby uruchomiono lokalnie. Oryginalny moduł Dziś i funkcje kalkulatora pierwszej aplikacji działały w izolowanym Chromium. Nie badano całego dawnego konta z usługami zewnętrznymi. One działało na serwerze laboratoryjnym. 20 wejść W i 9 D w rozmiarze 390 × 844 nie jest testem 29 kompletnych procesów. Journey5 szuka właściwych kontrolek siedmiu ekranów i kalendarza. Telefoniczny zapis, archiwizacja, opuszczenie ekranu, powrót, przywrócenie i F5 sprzętu przeszły. Na ekranach pełnoekranowych potrzebny był „Wróć do tygodnia”. Nie było testów na fizycznym telefonie, zegarku ani w produkcji.

Wyniki selektywne, bez sumowania. Pierwsze BiegaMy old 324/324, old2 116/117 (brak supabase/migrations/20261285_wizytowka_relacji.sql). One suite 112/113 przy nieudanym powrocie Caddy, osobna powtórka rollback 1/1 i suite2 113/113 z osobnym zapisywalnym HOME. Roles 132/132, privacy 39/39, extra 127/127, gear 28/28, races7 10/10. Race7 dodatkowo sprawdza własny wynik, zakaz obcej korekty i identyczne ponowienie. 2710 → 2650 → DNF → 2700 sekund w rekordzie, analizie, widoku trenera i źródle prognozy. Nie zmieniano wyniku potwierdzonego przez organizatora. Dla dawnych zawodów races7 rozróżnia czas oficjalny i zgłoszony. Gablota i odznaki mają próby restartu, kontrola 144 ID nie poświadcza każdej grafiki.

Przy każdej wielkości historii uruchomiono import oraz powtórkę po ponownym otwarciu bazy. Metry dotyczą rozpoznanych biegów. Nie porównywać tych czasów z pracą na komputerze Dyrektora.

Wpisy | Biegi | Metry | Różnica | Import ms | Powtórka ms
---|---|---|---|---|---
48 | 20 | 80380 | 0 | 2126 | 220
480 | 170 | 703355 | 0 | 1687 | 450
1800 | 622 | 2587827 | 0 | 2888 | 971

Największa historia 12 XII 2020 – 19 XII 2026, 29 etykiet. 806 innych aktywności, 372 wpisy wyłącznie w historii. Nie traktować ich jako 372 utraconych treningów. Szczyt procesu Node 449172 KiB bez PostgreSQL. Dwaj zawodnicy po 20 456 m po powtórzeniu. Kontrolowana zamiana wyników w kopii porównania pozostawia identyczne sumy indywidualne i grupowe. Doctor wykrywa przesunięcia po 1714 m na osobę, w dniach, tygodniach, miesiącach i latach. To walidacja detektora, nie zaobserwowana zamiana osób w One.

Kontrola SQL w counters2 potwierdza na syntetycznym PostgreSQL 219330 m zamkniętej akcji i 1186850 m Dla Fabianka. Po rowerze bez zmiany. Bieg 60 km i spacer 60 km dodają łącznie 100 km po limicie. Zgodność SQL z księgą brutto nie potwierdza unikalności. Zobacz [procedurę tylko do odczytu](ODCZYT5.md). Wyniki METRY4 i METRY5 na tym samym SHA są wcześniejszymi próbami, nie powtórzono wszystkich ich wariantów w tym przebiegu.

## Zmiana kontekstu i nieudane próby

D09 · P1 A2. Dzisiaj → Dodaj aktywność → F5. W ciągu dziewięciu czynności po Ja wróciło Ja. W [trzech świeżych sesjach](return7.py) bez poprzedniego widoku, po Ja i po analizie wróciły nagłówki dnia. Panel zniknął za każdym razem. Pusty panel nie dowodzi utraty szkicu. Kryterium audytowe do potwierdzenia to odzyskanie kontekstu lub widoczna droga wznowienia. To dodatkowa obserwacja poza rankingiem, bez porównania identycznego odświeżenia w pierwszej aplikacji.

[Logi](PROBY6.txt) są wyciągami, pominięto lokalne ścieżki, treści rozmów i część stosów. Nazwy sekcji identyfikują osobne uruchomienia. Status na końcu starszych prób jest zapisem kodów zakończenia, nie końcowym werdyktem. Pierwszy calc133 nie wczytał zależności odczucia, calcretry sprawdził oba kierunki. X03 w gaps133 ma nieaktualny wzorzec kodu (6/7). Próba działania draft przeszła niezależnie. Journey i journey2 przekroczyły 6500 ms przy szukaniu menu na pełnym ekranie. Po użyciu powrotu do tygodnia journey3 i journey4 przeszły, journey5 wymaga konkretnych elementów. First48 źle odczytał tabelę typów, people błędnie oczekiwał przesunięcia tygodnia przy kompensujących się zamianach. Y48 i people2 to osobne poprawione próby narzędzia. Self7 wykrył brak szczegółowego ID przy dwóch dowodach. Uzupełniono odsyłacze, bez zmiany asercji.

## Ponowienie dla Klaudiusza

Na czystej gałęzi narzędzi, z historią Git, Node 24.12.0, PostgreSQL 17 dla konta nieuprzywilejowanego, zapisywalnym katalogiem domowym, Pythonem z Playwright, Chromium i zależnościami One, uruchomić poniższe polecenia. W razie niestandardowych ścieżek ustawić BM_PG_BIN i BM_CHROMIUM. Katalog dowodów ma leżeć poza repozytorium i nie zawierać jeszcze podkatalogu z tym SHA.

```bash
D="$PWD/.github/doctor"
node --test "$D"/*.test.mjs
node "$D/next.mjs" --check
node "$D/next.mjs" --once "$HOME/odbior-nowy" "$NOMINOWANY_PELNY_SHA"
```

Alternatywnie `node "$D/next.mjs" --wait "$HOME/odbior-nowy"` odpyta dwa rejestry co pięć minut do nominacji. Nie pozostawiono działającego monitora. Po udanej identyfikacji Doctor zakłada osobną kopię. DYREKTOR.md, summary.json i logi trafiają do katalogu SHA. Wymagany przegląd błędów przed decyzją. Kontrole sprzętu i F5 są niezależnymi wymaganiami audytowymi. Nie stanowią zatwierdzonej zmiany kontraktu produktu.

Minimalne próby po ustawieniu D jak wyżej i przejściu do gotowej, czystej kopii 1.3.5. Uruchamiać osobno i zachować kody wyjścia, również niezerowe.

```bash
S=d3617f9e8ec7ee3351771a27522d618a5e8830f0
node "$D/people7.mjs" "$S"
node "$D/race7.mjs" "$S"
node "$D/equipment7.mjs" "$S"
python3 "$D/journey7.py" "$S"
python3 "$D/return7.py" "$S"
node "$D/deletion4.mjs" "$S"
node "$D/counters6.mjs" "$S"
node "$D/meter5.mjs" "$S" triple
node "$D/meter5.mjs" "$S" edit
node "$D/meter5.mjs" "$S" date
node "$D/coverage6.mjs" "$S"
```

Coverage6 ręcznie sygnalizuje też zmiany polityki transferu, w tym możliwe poprawki. Nie wliczać zgodności listy pominięć jako pozytywnego wyniku produktu. [Porównanie 14 grup](base135.json) z [bazą 1.3.3](base133.json) nie wykazało spadku liczby prób ani nowych błędów tych grup. Sprawdza pochodzenie plików Git, bez poświadczenia zewnętrznego instalatora. Wynik ogólny pozostaje BLOCK. Nie uruchomiono pełnej bramki nowej nominacji, pełnych testów usług zewnętrznych ani rzeczywistej migracji. Wycofanie narzędzi polega na powrocie do wcześniejszego checkpointu audytowego. Produkt pozostał nienaruszony.

🔵 ASTRA CLOUD I — PRODUCT PARITY & RELEASE DOCTOR

OPERATION ONE EXPERIENCE — ZERO DEAD ENDS

Czy Filip i Kasia mogą już odłożyć pierwsze BiegaMy bez utraty istotnych możliwości? **NIE.**
