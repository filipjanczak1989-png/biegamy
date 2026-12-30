# Trust Every Number II · BLOCK dla odłączenia historii

One 1.4.2 `8298b089ea2d4cc7e4c4f8bb3104ffb1903a3ef7`. Wyłącznie syntetyczny PostgreSQL i One SQLite. Dla Fabianka oznacza starą akcję. Nie sumować z Ulicą Fabianka. Dystans nie jest deklaracją sponsora ani potwierdzeniem wpłaty. Nie uzgadniano pieniędzy.

## Trzy niezależne księgi

1. [Źródło i One](run/order4.txt). 18 XII 2026, 4257 m, 1337 s. Ręka, Intervals i Strava w sześciu kolejnościach. Paczka i dogrywki dały po jednym biegu we wszystkich 12 próbach, także po powtórzeniu. Przy czterech dogrywkach inny wpis reprezentuje bieg niż przy imporcie jednoczesnym. Dotyczy kolejności, w których Intervals nie było pierwsze. To ryzyko odtwarzania pochodzenia i korekt, nie dowód zgubienia dystansu. Przykład manual → intervals → strava. Paczka wskazuje intervals/i990002, dogrywka biegamy/UUID kończący się 990001. Potrzebny trwały związek wszystkich źródeł z decyzją.
2. [Dla Fabianka](run/trust/undo.log). Po odjęciu 1186850 m tła źródło surowe ma 12771 m. VI-01 po wyborze jednego i dwóch wyrównaniach zostaw nadwyżka 8514 m. Jawne wyłączenie sprowadza ją do zera. VI-02 wymuszona decyzja trzy osobne daje 12771 w One i 4257 w akcji po dwóch wyrównaniach. Niedobór względem tej decyzji 8514 m. Powrót do jednego ponownie uzgadnia sumę. To kolejne stany tych samych danych. Nie dodawać różnic. Wariant zostaw chroni archiwum zgodnie z polityką. Brakuje uzgodnienia, nie upoważnienia do automatycznej zmiany. VI-03 częściowo naprawione. Operator ma 8514 m (licznik.mjs 30–34), audyt-licznikow.sql 44–46 podaje 8,51 km. Różnica prezentacji 4 m. Nie korygować na podstawie zaokrąglonego wydruku.
3. [Ulica Fabianka](evidence/deletion4.txt). 8/8 w próbach operatora, utraty roli, z odświeżeniem i bez, z dodaniem i wycofaniem. Oczekiwane anonimowe 4257 lub 0 m. [Odrębne próby](evidence/suite.txt) zgody, pauzy i zamknięcia ulicy. [Mikołajki](evidence/counters6.txt) zachowały 219330 m przy dogrywce. Tych wyników nie przenosić na starą akcję.

## Korekty i granice

- [W5 i M5](run/trust/edit.log). 4257 → 5021 m i zmiana czasu do 1501 s. Wyrównanie zapisuje 5020 m. Źródło zaokrąglenia w one/migracja/biegi.mjs:14. Po wycofaniu 0 w One i 5020 w akcji. Po przywróceniu pozostaje niedobór 1 m.
- [VI-04](run/trust/remove.log). Fizyczne zniknięcie wpisu u źródła, dwie dogrywki, akcja 0 i One 4257 m. Potrzeba jawnej decyzji o wycofaniu, sam brak w paczce nie oznacza zgody na skasowanie.
- [D5](run/trust/date.log). Zmiana logged_at przy stałym ID. 8/11 obserwacji z różnym rozkładem mimo sumy 4257. Przejście z 18 XII 2026 na 31 XII 2025 22:40Z przenosi wkład między dniami, tygodniami od 14 XII 2026 i 29 XII 2025, miesiącami i latami. Przywrócenie pierwotnej daty kończy różnicę. [Testy czasu](evidence/suite.txt) zachowały poniedziałek po północy oraz dwa wysiłki w powtórzonej godzinie. [Osobna próba](evidence/sport.txt) zachowała poranne i wieczorne 5 km. Nie jest to dowód wszystkich stref.

## Cztery syntetyczne osoby

[49 wpisów na osobę od grudnia 2022 do grudnia 2026](run/history9.txt). Import, powtórka, zmiana 4258 → 5021, dogrywka, otwarcie kopii po zmianie i oddzielny powrót z kopii sprzed niej. Dla trzech osób w dzienniku odpowiednio 209769, 209818 i 209916 m. Po zmianie tylko środkowa ma 210581. Zero metrów różnicy ze wzorcem na wszystkich sześciu etapach. Kontrola identyfikatorów źródłowych, dostawcy, UTC, czasu, dnia Warszawy, poniedziałku, miesiąca i roku dla aktywnych wpisów. [Zamiana osób](run/people7.txt) wykryta mimo identycznych sum.

[Pierwsza próba](evidence/first.txt) zakładała widoczność wszystkich trzech kont i dała 6 niezgodności. Identyfikatory trzeciej osoby były zachowane. Stan czeka po braku udokumentowanej zgody na trenera (wczytaj.mjs 67 i 328). Dodano czwartą osobę oraz ścisłe sprawdzenie wszystkich 49 oczekujących wpisów po ID, dacie, UTC, metrach, czasie i źródle oraz zerowej widoczności. 209867 m pozostaje do decyzji. Nie kwalifikować jako utraty. Kopia to zamknięty katalog sceny. Próba powrotu do starego PostgreSQL i odporności na powtórzenie pochodzi odrębnie z migracja-powrot.test.mjs w suite. Nie odtwarzano zewnętrznego systemu kopii.

[Duża historia](evidence/years6.txt) 1800 aktywności 2020–2026. 622 biegi, 2587827 m, 806 innych aktywności, 372 wyłącznie w historii, w tym syntetyczne etykiety Rytmy, Podbiegi i Fartlek. Nie dowodzi to obsługi tych nazw w starym formularzu. 2533 i 1026 ms w pierwszej parze. Dla niebiegowych kontrola daty, typu, czasu i przewidzianego dystansu. Nie porównano wszystkich detali pomiarowych i wszystkich liczników dla każdej osoby.

## Procedura decyzji

Zachować źródło i archiwum. Na izolowanej kopii sprawdzić identyfikatory, podstawy zgód i wszystkie okresy na osobę. Oddzielić oczekujące od wykluczonych, anulowanych i potwierdzonych. Rozliczyć z operatorem każdą różnicę w metrach, zapisać powód, wersję decyzji i jej odwrócenie. Powtórzyć po restarcie i powrocie do kopii. Zamkniętych zbiórek nie przeliczać bez odrębnej decyzji. Wymagać braku niewyjaśnionych różnic, także przy identycznej sumie. Ten pakiet nie łączy się z rzeczywistymi bazami.
