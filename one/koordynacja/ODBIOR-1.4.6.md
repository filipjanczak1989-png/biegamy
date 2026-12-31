# Odbiór One 1.4.6, sekwencja 23

Opis wydania, mapa funkcji i uruchomienie: `WYDANIE-1.4.6.md`. Spis ustaleń P0 do P3: `SPIS-1.4.6.md`.

Pełny numer wydania stoi w `REJESTR-WYDAN.json` w polu `kandydat`, a jego gałąź to `wydanie/one-1.4.6`. Nominacja nie jest dopuszczeniem. Werdykt wystawia Janusz. Autor poprawek nie odbiera ich sam.

## Dwie osobne gotowości

| | Podstawowe One | Eksperymentalne AI |
|---|---|---|
| Co to jest | dziennik, plan, zespół, zegarek, okno Wiesława z regułami | One Button, głos ciągły, drugi czytelnik, Haiku, pamięć swobodna |
| Czy jest w 1.4.6 | tak | **nie.** Zero wywołań modelu. W `modele/` leży z 1.4.1 opis dostawców, którego serwer nie wczytuje |
| Kto odbiera | Janusz, Wicedyrektor, Astry | osobno, na gałęziach Cloud III i Astry II |
| Co blokuje | pozycje w „Znane ograniczenia” | druga karta w One Button IV (P0 demonstratora) i warunki z `INTEGRACJA-ONE-BUTTON.md` |

## Zakres zmian wobec 1.4.5

| Obszar | Było | Jest |
|---|---|---|
| Alarm po odświeżeniu strony | obok odmowy pytania o plan i formę, bez telefonu | słowa ochrony, „Zadzwoń · 112”, żadnych zachęt |
| Rozpoznawanie | ciąża z wtrąceniem, objawy opisane potocznie i podzielone na wiadomości omijały ochronę | część z nich działa. Reguły mogą tylko podnieść ocenę |
| Przegląd zespołu | po 15 minutach, ośmiu wyszukiwaniach albo restarcie ginęła osoba | komplet osób dla 1 do 1000. Gdy zmienił się skład zespołu i kolejność zginęła: wyraźne „przejrzyj od pierwszej strony” |
| Plan na zegarek | „wysłane” po samej odpowiedzi serwera | wysłano, potwierdzono albo wymaga sprawdzenia, z porównaniem treści |
| Utrata sesji w trakcie pisania | plan, ból i wiadomość ginęły | szkic dla tego samego konta, osoby i ekranu, bez samoczynnego zapisu |
| Trening częściowy | 5 z 8 km jako 100% | „w tym częściowo 1”, realizacja 62,5% |
| Trening wpisany po czasie | omijał filtr | osobny sygnał z dniem treningu i dniem zapisu |
| Niedostępność | kalendarz grupy milczał | ostrzeżenie bez przyczyny |
| Progi 70% i 130% | liczone z zaokrąglonego procentu | liczone dokładnie |
| Dawne wpisy w Intervals.icu | usuwane po samym numerze | tylko wpisy naszej aplikacji, reszta zostaje z prośbą o sprawdzenie |
| FIT | cofnięty licznik i luka bez słowa | ostrzeżenie z miejscem i liczbą, dwie godziny startu przy wyborze |
| Liczby Wiesława | gubione sekundy, 18 km zamiast 15, podział z rozgrzewką | poprawione, moduły Cloud II |
| Pulpit trenera po odświeżeniu | pierwsza osoba | ta sama osoba i strona listy |
| Drugi trener dla tej samej osoby | odmowa, która i tak zapisywała relację i zatrzymywała serwer | odmowa przed zapisem. Uszkodzona baza startuje i czeka na rozłączenie |
| Zgoda na treningi | bez informacji | zawodnik widzi, co dostał trener. Reguła bez zmian |

Baza bez zmian: te same tabele i kolumny co w 1.4.5. Powrót do 1.4.5 nie wymaga niczego więcej niż przycisk. Po powrocie 1.4.5 wyśle plan na zegarek jeszcze raz pod tymi samymi numerami, czyli bez kopii.

Trener może teraz pobrać własny klucz szkicu (`kluczSzkicu`), tak jak wcześniej zawodnik. Klucz szyfruje tylko jego wpisane pola. Zakres zgód się nie zmienił.

## Znane ograniczenia

1. **Reguły nie rozumieją każdego opisu objawu (WIE-19).** Na zestawie, którego autor reguł nie znał, przepuszczają 41 groźnych zdań ze 156 przypadków, wobec 47 w 1.4.5. Fałszywych alarmów jest tyle samo. Wiesław nie zastępuje człowieka ani numeru 112.
2. Bieg sprzed zgody dopisany po niej trafia do trenera, także nowego (RC15-04, XXIV-01). Czeka na decyzję o treści zgody.
3. Pora dnia nie trafia do zegarka (INT-03, S14). Potrzebna nowa zgoda.
4. Rozliczenie starej akcji i migracja mają pięć otwartych bramek (MIG). Nie dotyczą codziennego One, blokują przejście ze starej aplikacji.
5. Po zgodzie lekarza plan wraca od razu (WIE-17). Decyzja medyczna.
6. Gdy serwer cofnie się z 1.4.5 lub 1.4.6 do 1.4.4 i starszych, kopia danych i usunięcie konta czekają na powrót do nowszego wydania. Tak ma być: starsze wydanie nie zna nowych tabel i nie udaje, że wszystko oddało.
7. Podział na powtórzenia bez okrążeń nie zawsze się udaje. Mówimy wtedy, że go nie znamy.
8. Odtworzenie starszej kopii przywraca zgody dla trenera cofnięte po niej (KOP-01). Przed prawdziwym serwerem to trzeba naprawić.
9. Niesprawdzone: fizyczne telefony, dźwięk i mikrofon na Windows, prawdziwe Intervals.icu i zegarek, prawdziwy serwer. Wszystkie próby na danych zmyślonych.

## Dowody autora, nie odbiór

Plik jest częścią zamrożonego numeru, a próby biegną po zamrożeniu. Dlatego wyniki stoją w `ODBIOR.md`, w części 1.4.6, na gałęzi `codex/claudius-master-integration`.

## Instrukcja niezależnego odbioru

1. `git fetch origin codex/claudius-master-integration wydanie/one-1.4.6`. Numer weź z pola `kandydat` w `one/koordynacja/REJESTR-WYDAN.json` i porównaj z `git rev-parse origin/wydanie/one-1.4.6`. Mają być równe. Wpisz go w raporcie w całości.
2. Pracuj na odłączonej, czystej kopii tego numeru. Node 24, dane syntetyczne, bez sieci. W świeżej kopii raz `node one/instaluj.mjs`.
3. Uruchom własny zestaw, jeden raz. Timeout i brak pliku to INCOMPLETE, a nie PASS. Pierwszy wynik zostaje w raporcie także wtedy, gdy powtórka jest inna.
4. Nie poprawiaj kodu. Usterka: kroki, co jest, co powinno być, priorytet.
5. Wynik na własnej gałęzi. Do `ODBIOR.md` przepisuje go integrator.

| Kto | Co odebrać | Czego nie powtarzać |
|---|---|---|
| Janusz | werdykt całości. Najpierw alarm po odświeżeniu, warianty objawów, brak drogi zamknięcia alarmu zdaniem | |
| Wicedyrektor | RC XIX na nowym numerze: `powtorz.sh` z nowym numerem. Warianty: restart, wyparcie kolejności i zmiana składu zespołu, pole `odNowa`. RC XXIV do RC XXX: `transfer.mjs`, `session.mjs`, `order.mjs`, `devices.mjs` i powrót z RC XXX | RC XVIII |
| Astra Cloud I | `nr6/after6.py`, w tym XXV-01 w Chrome, VI-M09 do VI-M12, IV-SHARED, IV-FULL i COLD-LIST | macierz ręczna |
| Astra Cloud II | rozmowa przy alarmie: F5, powrót do karty, rezygnacja, tekst 200%, telefon 360 px. Karta „Masz niezapisany szkic” i trzy stany planu na ekranie Zegarek | ekran One Button |
| Astra Cloud III | `v/outbound.mjs`, `v/inbound.mjs`, `vi/calendar.mjs`, `nothing/sport.py`, `nothing/more.py`: INT-08, INT-09, FIT, PWA 1.4.5, 1.4.6, 1.4.5 | dźwięk rozmowy |
| Klaudiusz Cloud II | `odbior-146`, `postoje-145`, `realizacja-145`, `przebieg-146` | |
| Klaudiusz Cloud III | nowy, niewidziany zestaw zdań. D, E i F są już znane | rozmowa na żywo |
| Astra Lokalna | Centrum, Windows, Samsung M12. Dwie karty: cofnij zgodę w trakcie pisania i wróć na to samo konto | |
| Filip i Kasia | osobisty odbiór, po werdykcie Janusza | |
