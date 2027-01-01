# Centralny rejestr odbioru: od 1.4.4 do 1.4.7

Prowadzi Klaudiusz I. Każdy wynik należy do jednego pełnego numeru i nie przechodzi na następny. Kolumna „Kto” to autor wyniku, nie autor poprawki. Moje próby nie są niezależnym odbiorem.

## 1.4.7, gałąź `wydanie/one-1.4.7`

Numer zamrożony: `4a26efa24c374c6832dfd71c248f0777e93240ae`, wersja 1.4.7, sekwencja 24. **Nominowane podstawowe One, czeka na niezależny odbiór.** Wiesław nie jest nominowany. Kto co sprawdza: `ODBIOR-1.4.7.md`.

### Dowody autora

| Próba | Wynik na dokładnym numerze | Dowód |
|---|---|---|
| Pełna regresja | 2608 z 2610, zero błędów, 2 pominięte. W niej `convergence-beta23` i `hosting-diagnostyka` | log lokalny |
| Próby w Chrome | 83 z 83, jeden przebieg | log lokalny |
| Linux, 36 zadań | 33 z 36. Powtórka dwóch zadań: 2 z 2 | Actions 53077079512, 53090221324 |
| Windows, 10 zadań | 9 z 10. Jedna powtórka całości: 10 z 10 | Actions 53077082390, 53084225296 |
| Aktualizacja 1.4.5, 1.4.6, 1.4.7, powrót do 1.4.6 i ponownie 1.4.7 | PASS, dwa profile, wpisy zostały | `proba-wydan.py` |
| Trwający i zamknięty alarm przez oba wydania | 12 z 12 | próba fazowa |
| Instrukcja z czystej kopii | instalacja, budowa i start | `WYDANIE-1.4.7.md` |
| Native Run z tym numerem w środku | 4 z 4 zadań, emulator 29 z 29 | Actions 53077086786, `9ff22dfc83342cc5f27809fb4989ec464fb867cd` |

Regresja bez Wiesława była na `0106a71b`, nie na tym numerze: 2283 z 2604, wszystkie 319 czerwonych to testy Wiesława. Na tym numerze One bez Wiesława sprawdzają `niezalezne-one`, próby `niezalezne*`, `droga`, `https` i hosting.

### Czerwone zadania i ich przyczyny

| Przebieg | Co padło | Przyczyna |
|---|---|---|
| Linux, `regresja +58 h` | `convergence-final`, krok 12: „nowa trenerka go nie dostaje” | test szuka cyfr „8000” w całej odpowiedzi, a trafił na nie w znaczniku czasu. Nowa trenerka dostaje tylko swój wpis. Sprawdzone na treści odpowiedzi. Poprawka testu w następcy |
| Linux, `proby +87 h` | próba `fit`, jedno z siedmiu przesunięć | „Odznaki” otwierały się dłużej niż 5 s na obciążonej maszynie. Przyczyna prawdopodobna, nie dowiedziona |
| Linux, `usterki 19` | jedna podłożona usterka niewykryta | luka w teście Wiesława: alarm pamiętany przez urządzenie a pierwsze otwarcie okna rozmowy. W podstawowym One tę drogę obsługuje `ochrona` i ma ona własne testy. Zapisane do karty B |
| Windows, `testy 1/8` | miesiąc klubu ponad 15 minut | próba trwa tam zwykle 12,5 minuty, także przed zmianami 1.4.7. Limitu nie podniosłem |

### Numery odrzucone po drodze

| Numer | Co pokazał |
|---|---|
| `37a8c607` | regresja 2573 z 2587, 12 czerwonych po rozdzieleniu z Wiesławem |
| `fafa86dd` | próba aktualizacji ze starszych wydań nie znała pięciu nowych odznak, test odznak miał złą ścieżkę na Windows |
| `b710dbcf` | trzy trasy na Windows i jeden test kolejki. Regresja przerwana, bez wyniku |
| `b3251af9` | regresja zielona, siedem prób czekało na Wiesława, którego w podstawowym One nie ma |

### Niezależny odbiór

Otrzymane raporty Wicedyrektora, Janusza XX, Cloud II i III oraz Astry I, II, III i V. Brakuje Astry Lokalnej. Wpisy, dowody i warunki: `REJESTR-ODBIORU-1.4.7.md`. Podsumowanie: `RAPORT-ODBIORU-1.4.7.md`. **Werdykt Janusza: bez zgody na wspólny odbiór Filipa i Kasi.** Następca 1.4.8 nie jest nominowany.

## 1.4.6, gałąź `wydanie/one-1.4.6`

Numer zamrożony: `db5785954e252a2d7feb81374f271eba37c54613`, wersja 1.4.6, sekwencja 23. **Czeka na niezależny odbiór.** Nominacja nie jest dopuszczeniem. Instrukcja dla każdego: `ODBIOR-1.4.6.md`. Otwarte pozycje: `SPIS-1.4.6.md`.

### Dowody autora

| Próba | Wynik na dokładnym numerze | Dowód |
|---|---|---|
| Regresja | 2474 z 2475, zero błędów, jeden test tylko dla Windows pominięty | log lokalny |
| Linux, 36 zadań: siedem pór, 76 prób w Chrome, celowe usterki | 35 z 36, po jednej powtórce 36 z 36 | Actions 52912084596, powtórka jednego zadania 52925217586 |
| Windows, 10 zadań | 9 z 10, druga próba 8 z 10, czysta powtórka 10 z 10 | Actions 52912088386, 52920458323, 52925220933 |
| Aktualizacja 1.4.4, 1.4.5, 1.4.6, powrót do 1.4.5 i ponownie 1.4.6, dwa profile | PASS, dawne i nowe wpisy zostały | `proba-wydan.py`, ostatni krok dodany w kopii próby |

### Czerwone zadania na tym numerze i ich przyczyny

Pierwsze wyniki zostają. Powtórka była jedna na platformę, po rozpoznaniu przyczyn.

| Przebieg | Co padło | Przyczyna |
|---|---|---|
| Windows 52912088386, `testy 8/8` | ośmiu piszących naraz do rejestru usuniętych kont, jeden dostał błąd | SER-02, prawdziwa usterka tylko na Windows, obecna też w 1.4.5. Odtworzona: 13 z 12 000 zapisów pod obciążeniem, zawsze jawny błąd, zero zgubionych wpisów |
| Linux 52912084596, `proby +87 h` | próba `https`, Caddy zakończył pracę przed startem | po stronie próby. Najpewniej zajęty port, próba nie zapisała powodu. TEST-16 |
| Windows 52920458323, `zywe` | jedno 503 na otwarcie okna Wiesława po restarcie | umówione „spróbuj za chwilę” przy odczycie dłuższym niż 4 s, TEST-10. Próba traktuje je jak błąd |
| Windows 52920458323, `testy 5/8` | zerwane połączenie w teście dziennika błędów | przyczyna niepewna, obciążona maszyna. TEST-16 |
| Windows 52920458323, `testy 5/8` | `inwentaryzacja.test.mjs` | mój błąd: dołożyłem plik diagnostyczny do badanej gałęzi |

### Próby zespołu puszczone przez integratora na tym numerze

To pomoc w integracji, a nie odbiór. Każdy zespół powtarza swoje próby sam.

| Zestaw | Wynik |
|---|---|
| Wicedyrektor, RC XXXIV, `zegarek.mjs` | po 112 zero nowych wysyłek. Kontrola i kolano: jedna, jak dziś przyjęto |
| Wicedyrektor, RC XXXV, `konflikt.mjs`, `zegarek.mjs` | dawny plan nie wraca sam, stary formularz 409 |
| Wicedyrektor, RC XXXIII, `cases.mjs` | 10 z 10 |
| Astra I, zimny start, prywatność, relacje, awarie, alarmy, spójność, przekazanie | 3, 3, 3, 2, 9, 8 i 7, bez błędów |
| Astra I, `ui.py` i `typing_probe.py` w Chrome | 16 z 16, 4 z 4 i sześć dodatkowych powtórek przypadku „plan” |
| Astra III, `vii/health.mjs`, `stale.mjs`, dawne wpisy | bez błędów. Alarm przed wysyłką: zero wpisów. Alarm w trakcie wysyłki: wpis zostaje, dalsze stoją |

### Niezależny odbiór

| Kto | Wynik na `db578595` |
|---|---|
| Janusz | nie otrzymano, blokuje dopuszczenie |
| Wicedyrektor | nie otrzymano |
| Astra Cloud I, II, III | nie otrzymano |
| Klaudiusz Cloud II, III | nie otrzymano |
| Astra Lokalna | nie otrzymano |

Poprzednie stany robocze odrzuciłem sam. `9ccb2a7a` przeszedł regresję i Windows, a mimo to RC XXXIV i XXXV pokazały na nim prawdziwe usterki: nowy trening szedł na zegarek przy 112, a dawny plan wracał po zastępstwie. Powtórki próby Astry I znalazły potem jeszcze dwie drogi utraty szkicu. `da00795a`: regresja i Windows zielone, na Linuksie dziesięć czerwonych zadań, TEST-14. `92ffaebd`: regresji nie dokończono, Windows zielony, Linux 34 z 36, TEST-15, tylko po stronie próby. Kod aplikacji w `92ffaebd` i w zamrożonym numerze jest ten sam.

## 1.4.4, `e770292384c13fb8a69a72b2d4702ec649bf8480`

Wynik wspólny: **BLOCK**. Numer zamrożony, bez zmian. Poprawki są w następcy.

| Kto | Zakres | Wynik | Dowód | Co dalej |
|---|---|---|---|---|
| Klaudiusz I | regresja lokalna, 2319 testów | 1 błąd: rejestr izolacji nie znał znacznika `one:treningi`, bez wycieku. Dwa dalsze przez brak miejsca na dysku, po zwolnieniu zielone | log lokalny | poprawione w 1.4.5 |
| Klaudiusz I | Linux, 36 zadań | 19 zielonych, 17 czerwonych, pięć przyczyn: rejestr izolacji, XV-05, treść próby Wiesława, zbędny warunek w usterce 4, brak pliku w próbie usterek 8. Raz TEST-12 | Actions 52753815786 | poprawione w 1.4.5 |
| Klaudiusz I | Windows, 10 zadań | 9 zielonych, 1 czerwone: rejestr izolacji | Actions 52753821759 | poprawione w 1.4.5 |
| Klaudiusz I | aktualizacja 1.4.2, 1.4.3, 1.4.4 i powrót, dwa profile | PASS | `proba-wydan.py` | powtórka na 1.4.5 |
| Astra Cloud I | Release Doctor, macierz 290 | BLOCK: XVII-01, XVII-02, usunięcie rozmowy zdejmuje ochronę. XV-01 PASS | `3a1212f5`, `41f7f394` | WIE-11 do WIE-13 |
| Astra Cloud II | rozmowa po alarmie | wstrzymane: po usunięciu rozmowy wraca plan | `34c5e466`, `b088689b` | WIE-11 |
| Astra Cloud III | synchronizacja, 24 próby | 12 PASS, 12 FAIL | `e1cad9bf` | INT-04 do INT-07 |
| Astra Cloud III | FIT, 15 prób importu | 6 PASS, 7 FAIL, 2 do oceny | `e1cad9bf` | FIT-01 |
| Astra Cloud III | PWA, szkice, plan, prywatność | PASS | `60ff09c6` | |
| Klaudiusz Cloud II | liczby, 68 pytań | 17 z 68 | `7b8c3dae` | XVII-03 do XVII-05 |
| Klaudiusz Cloud III | bezpieczeństwo i rozumienie rozmowy | 13 ustaleń, w tym P0: propozycja sprzed alarmu daje się zatwierdzić | `856b1512` | WIE-14 do WIE-16 |
| Wicedyrektor | RC XVII | XVII-01 i XVII-02 BLOCK. 400 m i alarm po restarcie PASS | polecenie Dyrektora z 30.12, 14:30. Pełnego tekstu nie mam | jak wyżej |
| Janusz | niezależny werdykt | nie otrzymałem | | |
| Astra Lokalna | Centrum, Windows, telefon | nie otrzymałem | | |

## 1.4.5, gałąź `wydanie/one-1.4.5`

Numer zamrożony: `9ed3b0cbcf952614b4c6026b0c611b89d56666ab`, wersja 1.4.5, sekwencja 22. **Zastępuje je 1.4.6.** Odbioru nie dokończono, werdyktu Janusza nie było.

### Dowody autora

| Próba | Wynik na dokładnym numerze | Dowód |
|---|---|---|
| Regresja | 2372 z 2373, zero błędów, jeden test tylko dla Windows pominięty | log lokalny |
| Linux, 36 zadań: siedem pór, próby w Chrome, celowe usterki | 36 z 36, bez powtórek | Actions 52796317024 |
| Windows, 10 zadań | 10 z 10, bez powtórek | Actions 52796323658 |
| Aktualizacja 1.4.3, 1.4.4, 1.4.5, powrót do 1.4.4, dwa profile | PASS, wpisy zostały | `proba-wydan.py` |

### Niezależny odbiór

| Kto | Zakres | Wynik na `9ed3b0cb` | Dowód | Co zostaje otwarte |
|---|---|---|---|---|
| Wicedyrektor, RC XVIII | XVII-01 do XVII-05 | **PASS, 23 z 23.** Zero pominiętych, zero powtórek | paczka `RC18-145.zip`, SHA-256 `f715c23a7e9987675737f99d31a931c6844e2daa3adb9cb2afb000d56a2fabfb`: raport, tester, `slad.jsonl`, `node.log`, `status.json` z tym samym numerem i rejestrem `e97de19d`. Sumy plików i komplet 23 różnych prób sprawdzone, prób nie powtarzano | rozpoznawanie objawów bez słów kluczowych (WIE-19) poza tym wynikiem |
| Astra Cloud III, Never Lose a Run II | synchronizacja, FIT, PWA | **CZĘŚCIOWY.** Synchronizacja 23 PASS, 1 FAIL. FIT 13 PASS, 2 do oceny. 18 prób przeszło z FAIL do PASS, żadna odwrotnie. PWA 1.4.4, 1.4.5, 1.4.4 na dwóch profilach: 4 z 4 przejść | `7ece4d95`, `check145/AFTER.md` | S14 i S13 (INT-03), F07 i F12 (FIT-01), INT-08, FIT-03 |
| Janusz | werdykt całości | nie otrzymano | | blokuje dopuszczenie |
| Astra Cloud I, NEVER REGRESS II i III | alarmy, dostęp, cele, ból, migracja | **BLOCK dla rozliczeń i migracji.** Alarmy i prywatność 9 z 9, nowe próby HTTP 3 z 3. Pięć bramek starej akcji i migracji czerwonych. Powtórka RC XIX: te same wyniki | `b22e8c8a`, `655b095d` | MIG-UNDO do MIG-ORDER, decyzja Dyrektora przed przejściem |
| Astra Cloud II | rozmowa przy alarmie na ekranie | **WARUNKOWY.** Dwa kroki, powrót do karty i tekst 200% działają. Po F5 wracały zachęty do planu | `d5300127` | ZACH-01 |
| Astra Cloud III, powtórka i próby stanów roboczych | INT-08, FIT, wybory, PWA | INT-08 odtworzone w 2 z 2 kolizji. Wybory FIT 14 z 14. F07 i F12 bez ostrzeżeń. Na stanie roboczym `56fd47a8` INT-08 6 z 6 | `92907e14`, `032a091b` | S14 |
| Klaudiusz Cloud II | liczby | macierz 88 z 88, rozszerzona 95 z 105, przerwy 41 z 51, realizacja 5 z 10. Zaliczenia nie przyznaje | `fa615914` | ESC-01 do ESC-11 |
| Klaudiusz Cloud III | rozumienie i utrzymanie alarmu | utrzymanie 50 z 50, rozpoznawanie 76 ze 115: 27 przeoczeń, 12 fałszywych alarmów. Zaliczenia nie przyznaje | `37a9e981` | WIE-19, WIE-21 |
| Wicedyrektor, RC XIX | warsztat trenera | **BLOCK.** XIX-01 P1. Potwierdza XV-02 do XV-05. XIX-02 do uzgodnienia | `44d447bd`, `RC19-145.zip` SHA-256 `98b07a3dc4c82c95b33e08610e6c1dffd15adf2eb86199e35c7a660f9873d219`, sumy zgodne | XIX-01, XIX-02 |
| Astra Lokalna | Centrum, Windows, telefon, dźwięk | nie otrzymano | | |

**Otwarte kwalifikacje:** rozpoznawanie objawów bez słów kluczowych (WIE-19) i niezależny werdykt Janusza. Wynik 23 z 23 nie zamyka żadnej z nich.

Granice wyniku Wicedyrektora, jego słowami w skrócie: serwer testowy, syntetyczny zegar, restart w tym samym procesie Node, dwie sesje jako dwa logowania. Bez ekranu, urządzeń, FIT, synchronizacji i modelu. Nie rozstrzyga o bezpieczeństwie medycznym ani o Becie.

### Czego dowiedzieliśmy się z pełnych tekstów RC XIV, XV i XVII

Do 30.12 znałem te raporty tylko z omówienia. Numery XV-02 do XV-05 nadałem sam i **nie są to numery Wicedyrektora**. Jego ustalenia mają teraz w rejestrze przedrostek RC15. Cztery z nich są nadal otwarte, choć tabela mogła sugerować inaczej.

| Numer Wicedyrektora | Stan na `9ed3b0cb` |
|---|---|
| XIV-01, XIV-02, XIV-03 | poprawione w 1.4.3, bez niezależnego odbioru |
| XV-01, osoba ginie między stronami listy | na 1.4.4 potwierdzone przez Wicedyrektora: 50 z 50 różnych osób. W 1.4.5 zmieniłem nośnik kolejności, więc wymaga ponownego odbioru |
| XV-02, 5 z 8 km jako „wykonane” | otwarte: RC15-02 |
| XV-03, spóźniony wpis omija filtr | otwarte: RC15-03 |
| XV-04, która data decyduje o zgodzie | otwarte, decyzja: RC15-04 |
| XV-05, plan w dniu niedostępności | otwarte: RC15-05 |
| XVII-01 do XVII-05 | odebrane, RC XVIII |

Pozostałe wnioski RC XIV, na przykład filtr bólu, odznaka zmian z 48 godzin i porównanie kilku osób, to propozycje funkcji, a nie usterki. Czekają na decyzję po odbiorze 1.4.5.

### Co się zmieniło wobec 1.4.4

| Obszar | Było | Jest |
|---|---|---|
| Usunięcie rozmowy po alarmie | wracał plan | ochrona zostaje, w zapisie nie ma słów |
| Zamknięcie alarmu | wystarczało zwykłe zdanie | tylko przycisk, powód i drugie potwierdzenie |
| Kolejność informacji i restart | zmieniały reakcję | bez wpływu, 45 par sprawdzonych |
| Propozycja sprzed alarmu | dała się zatwierdzić | traci ważność |
| Usuwanie z Intervals.icu | przy tym samym numerze także cudzy wpis | tylko nasz, po numerze wydarzenia |
| Potwierdzenie zapisu planu | zerowy, cudzy i powtórzony numer | każdy trening musi mieć własny |
| Plik FIT bez okrążenia | 2 km zamiast 3 km, bez pytania | oba dystanse i wybór |
| Powtórzenia z przerwą w staniu | 7 zamiast 5 | 5 |
| Mile, prędkość, sekundy słowami | złe liczby | macierz Cloud II 88 z 88 |
| Lista ponad 100 zawodników | druga strona nie działała | działa |

### Próby zespołu puszczone przez integratora

To pomoc w integracji, a nie odbiór. Ostatnie słowo mają autorzy prób na zamrożonym numerze.

| Zestaw | 1.4.4 | Zamrożone 1.4.5 |
|---|---|---|
| Astra I, alarmy i dostęp, `nr145/alarm.mjs`, 9 prób | BLOCK | 9 z 9. Pierwszy przebieg znalazł prawdziwy błąd LATE-RESTART |
| Astra III, synchronizacja, 24 próby | 12 | 23. Zostaje S14, dokładna godzina: wymaga nowej zgody |
| Astra III, FIT, 15 prób | 6 i 2 do oceny | 15. F07 i F12 nadal do oceny człowieka |
| Cloud II, macierz liczb, 68 pytań, potem 88 | 17 z 68 | 88 z 88 |
| Cloud III, pakiet 1.4.4, 50 zdań o objawach (na stanie roboczym) | | 50 z 50 budzi alarm. Trzy spokojne zdania nadal traktowane ostrożnie |

Pierwszy stan do prób, `720dde0d`, odrzuciłem sam: regresja 2362 z 2370, siedem błędów. Poprawianie literówek gubiło alarm „łapię powietrze jak ryba”, a pytanie o jednostkę bieżni przechwytywało rezerwację stanowiska. Oba naprawione przed zamrożeniem, literówka może teraz tylko podnieść ocenę.

Drugi stan, `54fbad9d`: regresja 2369 z 2370, zero błędów, Windows 10 z 10, siedem regresji Linuksa zielonych. Nie zamroziłem go, bo próba na Windows znalazła wyścig przy powrocie do karty (TEST-13), a Cloud III błąd w czasie podanym słowami (LICZ-01).

Trzeci stan, `912a971e`: regresja 2370 z 2371, zero błędów, Windows 10 z 10. Na Linuksie `54fbad9d` cztery celowe usterki nie zostały wykryte: dwa testy zegarka były za słabe, jedna usterka wskazywała zły test, jedna psuła warunek, który od RC XVII jest tylko drugim zamkiem. Testy wzmocnione, każda poprawka sprawdzona na zepsutym kodzie. Kod produktu bez zmian wobec `912a971e`.

Klaudiusz Cloud III zmierzył `720dde0d` na zdaniach bez słów kluczowych: w zestawie 117 przypadków 49, a w zestawie 156 przypadków 47 nadal nie budzi alarmu (WIE-19). To granica reguł. Poprawki 1.4.5 dotyczą tego, co dzieje się po rozpoznaniu objawu, a nie samego rozpoznawania takich opisów.

### Instrukcja dla każdego

1. `git fetch origin wydanie/one-1.4.5`, potem `git rev-parse FETCH_HEAD`. Musi wyjść `9ed3b0cbcf952614b4c6026b0c611b89d56666ab`. Ten numer wpisz w raporcie w całości.
2. Pracuj na odłączonej kopii tego numeru, tylko na danych syntetycznych. Nie bierz gałęzi roboczej.
3. Uruchom własny zestaw. Podaj: numer, polecenie, wynik każdej próby, zrzut albo log. Timeout i brak pliku to INCOMPLETE.
4. Nie poprawiaj kodu. Usterka: kroki, co jest, co powinno być, priorytet.
5. Wynik na własnej gałęzi. Do tej tabeli przepisuje go integrator.

| Kto | Co odebrać |
|---|---|
| Janusz | werdykt całości, najpierw WIE-11 do WIE-16 |
| Wicedyrektor | XVII-01 do XVII-05 własnymi zdaniami, kolejność informacji, restart, dwie sesje |
| Astra Cloud I | `doctor.py after`, szczególnie LATE-RESTART, DUAL i STALE-DECISION |
| Astra Cloud II | rozmowa przy otwartej sprawie na telefonie: dwa kroki potwierdzenia, ukryte zachęty, tekst 200% |
| Astra Cloud III | `audit.py after <pełny numer>`, PWA 1.4.4, 1.4.5, 1.4.4, plik F01 z wyborem dystansu |
| Klaudiusz Cloud II | `przebieg-rc17.mjs` na zamrożonym numerze, podział na powtórzenia przy przerwach w staniu |
| Klaudiusz Cloud III | pakiet 1.4.4 powtórzony na 1.4.5, spokojne zdania |
| Astra Lokalna | Centrum i Windows, telefon Samsung M12, dźwięk |
| Filip i Kasia | osobisty odbiór po werdykcie Janusza |

## Laboratoria poza One

Te wyniki nie dotyczą żadnego numeru One i nie zmieniają jego gotowości.

| Kto | Co badał | Wynik | Dowód |
|---|---|---|---|
| Wicedyrektor, RC XXII | ONE BUTTON II `37a9e981`, atrapy | **BLOCK dla rozmowy z asynchronicznym drugim czytnikiem**, XXII-01 P1. 26 z 36 oczekiwań | `ced69355662e1ccd8e4a5c2ca33033fd6ef6773e` |
| Wicedyrektor, RC XXI | pamięć i koszty tej samej wersji | zostać przy Haiku, najpierw kontekst i komunikaty. Żywy model niezmierzony | `50cb0f31` |
| Klaudiusz Cloud III | ONE BUTTON III, charakter i pamięć, atrapy | tester Wicedyrektora 34 z 36, XXII-01: 0 z 4. Dwa czerwone uzasadnione. Żywy Haiku i Windows: INCOMPLETE | `5a907db40aaf6aa55e4ce9df214033a46cc40292` |
| Wicedyrektor, powtórka RC XXII | ta sama dostawa | 34 z 36, usunięcie XXII-01 potwierdzone niezależnie | polecenie Dyrektora z 30.12, 21:39 |
| Klaudiusz Cloud II | SPORTS BRAIN, TRUST THE NUMBERS: kalkulator i kontrakt danych | macierz autora 116 przypadków. Tylko `jednostki.mjs` i `ocena.mjs` są w One | `67146665e0d85b10174ae219f1a2d5cbebb2696f` |
| Astra Cloud III, Never Lose a Run IV | wyścigi dźwięku na `43db1d1b` | XXII-01 na serwerze PASS. **P0: po STOP mikrofon może ruszyć, gdy trwa sprawdzanie dostępności.** P1: zmiana profilu, brak sieci, cofnięcie zgody w trakcie. Na `5a907db4` z jej łatką nie powtarzano | `a5534597` |
| Astra Cloud III | dźwięk rozmowy, atrapy | 9 z 20, z propozycją poprawki 20 z 20 | `032a091b` |
| Astra Cloud II | ekran i mimika na ONE BUTTON II | materiał do integracji, bez odbioru | `3b4d114d` |
| Astra Cloud V | One 1.4.5 na ARM64, przygotowanie serwera testowego | materiał przygotowawczy, bez wdrożenia | `0107c98d` |

## 1.4.6

Zakres, dowody i instrukcja: `ODBIOR-1.4.6.md`. Naprawy: `NAPRAWY-1.4.6.md`.

## Brakujące dostawy

- Werdykt Janusza dla 1.4.5.
- Wynik Astry Lokalnej: Centrum, Windows, telefony.
- Fizyczne próby Native Run, baza 3 i 4.
