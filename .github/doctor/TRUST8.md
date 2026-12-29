# Trust Every Number · Reality Check VI

**BLOCK dla uzgodnienia ksiąg.** Dla Fabianka to historyczna akcja w PostgreSQL. Ulica Fabianka to osobna funkcja One z osobną zgodą i anonimizacją. Żaden wynik metrów nie jest kwotą ani potwierdzeniem wpłaty. Nie sumować ksiąg. Wszystkie operacje na izolowanych danych syntetycznych.

Badany kod kandydata 1.3.6 z manifestem sekwencji 15 to `0b7b19c182ebc90972280793eb5a30a73c1f9093`. Oddzielna kontrpróba na późniejszym `e46f13ae0e5ebf5f99c7102df5c9304a5df502f3`. W trakcie kontroli ten drugi commit opisywał w STAN wydanie 1.3.6, ale REJESTR-WYDAN.json wciąż wskazywał 50cdf1cc. Bramka nominacji nie przyjęła nowszego wydania. Nie przypisuję Wicedyrektorowi konkretnego SHA na podstawie samego numeru. Narzędzia `c3383543022c35fc667f75392163c30a495719dc`.

## Dla Klaudiusza

W [dowodzie kandydata](RCVI-136.json) i [kontrpróbie](RCVI-tip.json) każdy wiersz rozróżnia surowe metry, oczekiwanie po decyzji, dziennik One i faktyczne zaliczenie do starej akcji. Delta to akcja minus oczekiwanie, unsettled to akcja minus One. Distribution pokazuje różnice okresów. Precision sygnalizuje niezależny problem precyzji raportu. Pomiar powtórzeń dotyczy konkretnego zestawu kontrolnego, nie jest automatem do oceniania tożsamości dowolnych biegów.

Próba undo · jedna osoba, 18 XII 2026 08:00Z, 4257 m, 1337 s, manual, Intervals, Strava. Tło pozostałych osób wynosi 1 186 850 m. Porównujemy wyłącznie wkład badanej osoby.

Etap | One m | Dla Fabianka m | Akcja minus One m
---|---:|---:|---:
Przed migracją | — | 12771 | —
Po imporcie, jeszcze przed decyzją | 4257 | 12771 | +8514
Po wskazaniu zegarka i powtórce | 4257 | 12771 | +8514
Dwa wyrównania zostaw | 4257 | 12771 | +8514
Jawne wylacz, dwa przebiegi i reimport | 4257 | 4257 | 0
Zmiana odpowiedzi na trzy osobne wpisy, dwie kolejne próby wyrównania i importu | 12771 | 4257 | −8514
Ponowne wskazanie jednego i powtórki | 4257 | 4257 | 0

Odpowiedź „trzy” to celowe wymuszenie przeciwnej decyzji na tych samych syntetycznych rekordach. Nie ustala rzeczywistej liczby treningów. Każdy odczyt otwiera ponownie One i sesję, a potem zamyka bazy. To kontrola trwałości po ponownym otwarciu, bez restartu systemu operacyjnego.

- **P0 VI-01**. Domyślne zostaw chroni starszą historię zgodnie z kontraktem. Decyzja zawodnika nie jest decyzją operatora. Zamknięcie wymaga udokumentowanej decyzji i salda bez niewyjaśnionych metrów, także po ponowieniu. W audycie nie zlecać automatycznej zmiany publicznej sumy.
- **P0 VI-02**. Po odwróceniu decyzji wcześniejsze wyłączenie nadal skutkuje niedoborem 8514 m. W round3-2 widać trzy pozycje One i jedną zaliczoną. Sprawdzić obsługę znacznika powtorzenie na oryginalnych wierszach w one/migracja/licznik.mjs i biegi.mjs. Wymagać odwracalnego rozliczenia albo jawnej blokady do ponownej decyzji operatora. Brak upoważnienia do automatycznego przywracania.
- **P1 VI-03**. SQL zaokrągla oszacowanie do 8,51 km. Raport operatora sumuje kilometry po zaokrągleniu każdego wpisu do setnych w licznik.mjs, stąd 8,52 km. Wzorzec to 8514 m. Różnice względem dokładnej wartości wynoszą −4 i +6 m. Nie odejmować żadnej z zaokrąglonych liczb. Przechowywać saldo w metrach, zaokrąglać dopiero opis.
- **P1 VI-04**. Fizyczne usunięcie u źródła po imporcie jedynego zapisu usuwa 4257 m ze starej akcji. W One po dwóch importach pozostaje 4257 m. Brak w migawce nie uprawnia do usunięcia kopii. Wymagana informacja o wycofaniu lub konflikt do rozstrzygnięcia.
- **P0 W5 / P1 M5 / D5**. Korekta na 5021 m daje 5020 m w starym zapisie po wyrównaniu. Wycofanie daje 0 i 5020 m, przywrócenie ponownie 5021 i 5020 m. W date zmiana daty źródłowej tego samego ID powoduje różnicę okresów bez zmiany salda. Zamknięcie wymaga zgodności dnia, tygodnia, miesiąca, roku, osoby i jawnego rozliczenia każdego metra. Rozszerzenie okna akcji w date dotyczy wyłącznie lokalnej próbki.
- **P0 DEL4 dotyczy wyłącznie nowej Ulicy**. Identyczny test dodania i wycofania 4257 m przed usunięciem konta, z odebraną rolą i bez, z odświeżeniem i bez. Kandydat 4/8, późniejszy kod 8/8. Nie przenosić wyniku na starą akcję.
- **Mikołajki**. Na każdym etapie porównywana jest suma zamkniętej akcji do początkowej. Dodatkowo counters6 porównuje funkcję serwerową, niezależne limity na osobę i dzień oraz audyt SQL. Kontrola równości sum brutto nie potwierdza unikalności. Zakres obejmuje oba dostępne liczniki próbne, bez danych innych historycznych wydarzeń.

## Uruchomienie

Z czystej gałęzi narzędzi ustawić D, przejść do osobnej, czystej kopii produktu po przygotowaniu zależności. Wymagane Node 24.12.0, Git i lokalne binaria PostgreSQL 17 dla konta nieuprzywilejowanego (BM_PG_BIN). Katalog wyniku musi być nowy, poza repozytorium. Nie podawać parametrów połączenia z bazą. Próby zakładają własny tymczasowy klaster.

```bash
D="$PWD/.github/doctor"
node "$D/sport8.mjs" "$D/sample8.json"
node --test "$D"/*.test.mjs
cd "$KOPIA_PRODUKTU"
S=0b7b19c182ebc90972280793eb5a30a73c1f9093
node "$D/trust8.mjs" "$S" "$HOME/rcvi-136"
```

Wynik summary.json oraz osobne logi. Kod 0 dla zgodności, 1 dla blokady, 2 przy wykrytej niekompletności grup. Brak kompletnego raportu lub przerwanie oznacza INCOMPLETE. Pole bad w surowym logu zlicza obserwacje z różnicą lub utratą precyzji, także przed decyzją. Nie jest liczbą usterek. Minimalna próba cofnięcia to `node "$D/meter5.mjs" "$S" undo`. Alternatywy edit, date, remove i triple. Odbiór kolejnej zarejestrowanej nominacji przez `node "$D/next.mjs" --once "$HOME/nowy-odbior" "$S"` z katalogu narzędzi i nowym SHA. Nie pozostawiono monitora.

## Kalkulator dla Janusza i Klaudiusza

[sport8.mjs](sport8.mjs) przyjmuje [syntetyczny JSON](sample8.json) i zwraca oczekiwania, bez logiki One, zewnętrznych usług i zegara systemowego. Plik zawiera próbkę granic okresów, a nie historię człowieka. Własne przypadki należy zapisać osobno.

- asOf to chwila odcięcia ze strefą liczbową albo Z, zone to strefa IANA, person to syntetyczny identyfikator jednej osoby. Dzień wynika z chwili rozpoczęcia. Gdy wiadomo tylko, który to dzień, użyć day zamiast utc. Nie zgadywać godziny. W razie podania obu muszą się zgadzać. Dzień bez godziny liczy się w całości. Próbki mają opisywać stan dostępny na chwilę odcięcia, bez późniejszych rewizji.
- entries zawiera id, person, source, version od 1, effort jako rozstrzygnięty identyfikator wysiłku, state, kind, m w pełnych metrach, cs w setnych sekundy lub null. Źródło identyfikuje dostawcę, np. FIT, manual lub organizator. Jedna ostatnia wersja na źródło i ID. Sprzeczne wersje i dwa potwierdzenia jednego wysiłku tego samego rodzaju zatrzymują obliczenie. Kolejne odcinki wymagają osobnych identyfikatorów. Decyzje o tożsamości dostarcza autor próby. Nie deduplikować według samych metrów.
- Do wartości wchodzi tylko confirmed. Osobno ignored dla pending, withdrawn, deleted, duplicate, DNS, DNF, planned i przyszłych. Nie sumować biegu World, bieżni, spaceru ani roweru jako biegu terenowego. Do przebiegu wlicza się run. Race i personal oznaczają wynik zawodów lub wpis rekordu, split oznacza odcinek. Osobne klasy rekordów dla treningu, zawodów, treadmill i world. Zawody bez wpisu dziennika nie tworzą kilometrów. Czas nieznany daje null w sumie czasu i tempie. Średnie tempo liczone z czasu łącznego i metrów. Najlepszy wynik porównywany w setnych, pełne sekundy w górę. Źródło, data, numer rewizji i ID pozostają przy wyniku. Rekordy z gotowych odcinków, bez odtwarzania śladu GPS. Wartości graniczne według decyzji sportowych One, w tym 21 097 m i zapas do 2%. Dla rekordu z zawodów podać nominalny dystans startu.
- periods zawiera today, yesterday, thisWeek, previousWeek, last7, last14, last30, last90, miesiące, lata, history oraz dowolne ranges z name, from i to włącznie. Dodatkowe months to lista YYYY-MM, years to lista lat. Okna ruchome zawierają dzisiaj, tydzień od poniedziałku do niedzieli. Granice pełnych okresów mogą wykraczać poza asOf, dane przyszłe są pomijane. Dzień zmiany czasu nie jest definiowany jako ostatnie 24 godziny.
- Próbka kontrolna w metrach powinna dać dziś 100, wczoraj 200, ten tydzień 100, poprzedni 1400, ostatnie 7/14/30/90 dni odpowiednio 700/3100/12700/51100. Dla 23–24 III wynik 1200. Rok 2025 daje 76800, rok 2026 daje 25500. Odrębny [test porównawczy](compare8.mjs) zapisuje trzy biegi w próbnym One i porównuje dzień, wczoraj, tydzień, poprzedni tydzień i źródło wyniku 5 km. Zgodność wyniosła 5000, 5000, 10000, 4257 m i 1450 s na obu SHA. Nie badano odpowiedzi językowych Wiesława. Pozostałe okresy są wzorcem dla dalszego odbioru.

## Dowody i ograniczenia

[Wyciąg z logów](DOWODY8.txt). Na obu SHA bramki zakończone BLOCK. 157/157 prób narzędzi, w tym dziewięć kalkulatora. Osobno na 0b7b19c1 testy produktu integralnosc-sportowa i zawody 19/19, migracja-audyt i migracja-licznik 10/10. Przeciwpróba poranny i wieczorny bieg przechodzi 2 → 1 → 2. Nie zastępuje testu ze znacznikami wyłączenia w PostgreSQL. Zamknięte Mikołajki przez wszystkie przebiegi 219330 m. SQL na obu bazach kontroluje sumę brutto. Osiem z jedenastu obserwacji date ma różnice okresów. Nie sumować różnic między wariantami.

Pierwsza próba jednostkowa kalkulatora 8/9. Oczekiwanie dla poprzedniego tygodnia omyłkowo pomijało niedzielę 29 III. Poprawiono wzorzec z 12 na 14 jednostek, a próbkę przeskalowano z 1000 na 100 m na jednostkę. Instalacja późniejszego kodu początkowo niekompletna przy rozpakowaniu Three.js. Drugi przebieg wykrył trzy braki. Odłożono niekompletny katalog zależności tej kopii i ponowiono instalację w oddzielnej pamięci podręcznej, 42 składniki, 0 błędów. Obie końcowe bramki używają niezmienionych drzew kodu. Nie jest to pełna regresja produktu ani decyzja o dopuszczeniu wydania.

🔵 ASTRA CLOUD I — PRODUCT PARITY & RELEASE DOCTOR

OPERATION ONE EXPERIENCE — TRUST EVERY NUMBER
