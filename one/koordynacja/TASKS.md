# Tablica zadań

Stan na 29 grudnia 2026. Stany: gotowe do wzięcia, w pracy (widać commity), zrobione i czeka na odbiór, zamknięte przez odbierającego. Autor nie zamyka własnej poprawki.
Baza dla wszystkich: najnowszy numer gałęzi `codex/claudius-master-integration`. Gotowe polecenia: `ZLECENIA.md`. Lista funkcji ze stanami: `PODSTAWY.md`.

„Potwierdzone” znaczy, że na gałęzi tej osoby są commity z tym zadaniem na nowej bazie. Innego potwierdzenia nie ma i nikt nie zakłada, że wiadomość dotarła. Przydziały, numery dostaw i stan włączenia: `PRZYDZIALY.md`.

| ID | Kto | Waga | Stan | Co ma być prawdą na końcu | Czeka na |
|---|---|---|---|---|---|
| B2B-01 | Astra Cloud I | P1 | w pracy, potwierdzone: 020f33bc | Spis funkcji pierwszego BiegaMy z dowodem. Każdy błąd z testem, który go pokazuje | |
| B2B-02 | Astra Cloud II | P1 | w pracy, potwierdzone: 4fab268a, włączone | Codzienne ekrany Filipa i Kasi. Kontekst ekranu po odświeżeniu, krótkie Planowanie i Zespół, pole na odnośnik i lista „niezapisane” według kontraktu treningu | |
| B2B-03 | Astra Cloud III | P1 | w pracy, potwierdzone: 5dc883ed, włączone | Skan i import oddają `podglad` wersja 1, a zapis idzie przez `rozszerzony-trening.mjs`. Szkic pamięta też tempo i odcinki | |
| B2B-04 | Astra Cloud IV | P1 | gotowe do wzięcia | Niezależny werdykt dla jednego nominowanego numeru i ponowny odbiór usterek z obu Reality Check | nominacja |
| B2B-05 | Astra Lokalna | P1 | gotowe do wzięcia | Windows, Centrum, głos, telefony, instalacja i aktualizacja dla tego samego numeru. Pomiar migania (RC2-12) według opisu niżej | nominacja |
| B2B-06 | Klaudiusz I | P1 | w pracy | Jedno wydanie dla Filipa i Kasi, zgodność danych, wspólne obliczenia, migracja z rozliczeniem | |
| B2B-07 | Wicedyrektor | P1 | dwa raporty przyjęte | Niezależne kontrole wydania i liczb | |
| WIE-MODEL | Klaudiusz I | P2 | architektura gotowa na atrapie, próba Haiku czeka na klucz Dyrektora | Dostawcę modelu Wiesława zmienia jeden wpis, a bez modelu wszystko działa jak dotąd. `modele/README.md` | decyzja o próbie |
| WIE-SPRZET | Astra Lokalna | P2 | wstrzymane, Bielik odłożony 30.12.2026 | Odczyt RAM, karty, pamięci karty i miejsca na komputerze Dyrektora, bez instalowania | |
| B2B-08 | Klaudiusz I | P2 | po odbiorze wydania | Porządki z listy niżej, każdy osobnym, odwracalnym commitem | B2B-04 |
| SI-01 | Klaudiusz Cloud II | P2 | przydzielone, gałęzi nie widać | Analiza trasy i statystyki jako czyste funkcje na `przebieg()`, z jedną definicją tempa. Miejsca: `MIEJSCA-INTEGRACJI.md` | nowy tekst zgody przed użyciem tras i tętna z Intervals |
| WI-01 | Klaudiusz Cloud III | P2 | w pracy, potwierdzone: 0315862b | Lepsze rozumienie i mowa Wiesława przez `rozmowca`, bez drugiego silnika. Bez klucza działa jak dziś | wynik próby Haiku Dyrektora |

## Operation Native Run

Osobny projekt laboratoryjny, osobna gałąź `codex/native-run-integration`. Zakres plików, kontrakt, kolejność i kryteria: `NATIVE-RUN.md`.

| ID | Kto | Stan | Co ma być prawdą na końcu |
|---|---|---|---|
| NR-00 | Klaudiusz I | w pracy | Kontrakt, baza dla zespołu, szkielet, integracja |
| NR-01 | Klaudiusz Cloud | wzorzec `375a3e88` włączony, Kotlin przepisany przez NR-00 | Niezależny przegląd portu: `native-run/zgodnosc/`. Dryf w ruchu z krokomierzem dopiero po nagraniach z telefonu |
| NR-02 | Astra Cloud I | `2cea32c2` włączone, NR02-03 i NR02-04 poprawione, do ponownego odbioru | Awarie dziennika i synchronizacja bez duplikatów |
| NR-03 | Astra Cloud II | `2ac6645b` włączone, przegląd `native-run/aplikacja/` na bazie 3 | Ekran aktywnego treningu na atrapie mostu |
| NR-04 | Astra Cloud III | `6883bd87` włączone częściowo, przegląd usługi i głosu na bazie 3 | Usługa i dziennik działające bez ekranu |
| NR-05 | Astra Cloud IV, Janusz | gotowe do wzięcia, **baza 3** | Scenariusze awarii i niezależny werdykt dla bazy 3 |
| NR-06 | Astra Lokalna | `816fb869` włączone. Dalej: kontrola paczki bazy 3, pierwszy spacer po zgodach Dyrektora | Stanowisko i fizyczne urządzenie po zgodach |
| NR-07 | Wicedyrektor | gotowe do wzięcia | Audyty i egzamin z niespodzianką |

## Operacja jednego wydania: 1.4.0

Zamrożone 1.3.3 (`50cdf1cc`, gałąź `wydanie/one-1.3.3`) zostaje punktem odniesienia. Praca: `codex/claudius-stabilizacja-133`.

**Pliki zamknięte dla pozostałych do nominacji 1.4.0:** `wpis-biegu`, `pierwsze`, `panel`, `serwer`, `widok-planu`, `widok-kalendarza-zespolu`, `widok-czeslawa`, `rozszerzony-trening`, `bramka-fit`, `alpha/mobile/`, `convergence/bez-internetu`, `skan/`, `czeslaw/`, `migracja/`, `koordynacja/`. Zmieniam je tylko ja. Pilna usterka: test na własnej gałęzi i wiersz tutaj. Po nominacji zakaz znika.

| Dostawa | Numer | Włączone | Sprawdzone w działaniu |
|---|---|---|---|
| Astra Cloud I, historia i licznik | 87c7d412 | nie, to narzędzia odbioru w `.github` | jej scenariusze przepisane na testy: dwa i trzy źródła, po północy |
| Astra Cloud II, codzienne ekrany | 73ce799d | tak | formularz na niskim laptopie, wejścia do startu i plików |
| Astra Cloud III, trwałość danych | 9d02076a | tak | plan po awarii przeglądarki, pora dnia, oba czasy, szkic z odcinkami |
| Janusz V | 4f9ee11f | nie, niezależny odbiór | ustalenia w tabeli niżej |
| Janusz V.1 | brak na GitHubie | nie | zdania nie dotarły. Rozmowa po sygnale kryzysowym zbadana własnymi pytaniami |

| Ustalenie | Waga | Stan | Dowód |
|---|---|---|---|
| V-01 ciąża, krwawienie, silny ból brzucha | P0 | naprawione, czeka na odbiór i przegląd lekarza | `czeslaw-nagle.test.mjs` |
| V.1 zalecenia treningowe po sygnale kryzysowym. Przy okazji: dziewiętnaście zdań o niechęci do życia nie było rozpoznawanych | P0 | naprawione na własnych pytaniach, czeka na odbiór i przegląd psychologa | tamże |
| Licznik akcji liczy jeden bieg dwa albo trzy razy | P0 | One nie podwaja. Stara baza: audyt tylko do odczytu gotowy, korekta czeka na decyzję Dyrektora | `migracja-audyt.test.mjs` |
| RC1-DUP, 4257 m po przejściu | P1 | naprawione, czeka na odbiór | `rc3-kilometry.test.mjs` |
| V-02, V-03, J3-04, J3-05 zaprzeczenia, przenośnie, pytanie o słowo | P1, P2 | naprawione, czeka na odbiór | `czeslaw-nagle.test.mjs` |
| V-04, RC3-03 tempo i odcinki w szkicu | P2 | naprawione, czeka na odbiór | `proba-szkicu.py` |
| RC3-02 dwa czasy, RC3-04 pora dnia w kopii planu | P1 | Astra III, włączone | `rc3-czasy.test.mjs`, `plan-offline.test.mjs` |
| Plan po awarii przeglądarki | P1 | Astra III, włączone | próba `plan-awaria` |
| RC1-PWA powrót do miejsca po zamknięciu okna | P2 | naprawione, czeka na odbiór | próba `powrot` |
| RC1-UI „Sprawdź bieg” na niskim ekranie | P2 | Astra II, włączone | `design3/rc3/formularz.py` |
| RC2-08 procent kopii tygodnia | P2 | opis naprawiony, reguła bez zmian | `DECYZJE-SPORTOWE.md`, punkt 4 |
| X01, X02 pola gubione po cichu | P2 | naprawione | `rc3-czasy.test.mjs` |
| Skaner poza laboratorium | P2 | włączony, silnik z kontrolą skrótu | próba `skaner` |
| RC1-POLA kalorie, tętno, załącznik przy wpisie z ręki | P2 | otwarte, brakuje treści zgody | `rozszerzony-trening.mjs` |
| RC3-06 ciche ignorowanie korekty rodzaju biegu | P1 | naprawione, czeka na odbiór | `RC3.md`, próba `rc3` |
| RC3-07 analiza pliku a zapis do dziennika, FIT, TCX, GPX | P1 | naprawione, czeka na odbiór | `RC3.md`, próba `rc3` |
| RC2-12, jednorazowe przekroczenie czasu zabierało ekran (Astra Lokalna, a1628ad6) | P1 | naprawione jej poprawką, czeka na pomiar na Windows | próba `rc3` |
| R15, godziny zegarka w dawnej bazie (Astra I, 464c65fd) | P1 przed przejściem | naprawione, czeka na odbiór. Dzień zmienia się tylko z dowodem albo po decyzji | `RC4.md` |
| DEL4 i DEL5, wkład w ulicę po usunięciu konta | P0 | naprawione, czeka na odbiór | `RC4.md` |
| RC2-12 i MIG-02, znikający i migający ekran | P1 | naprawione, czeka na pomiar na Windows | `RC4.md`, próba `odczyt` |
| RC6-02 i RC6-03, okresy u Wiesława | P1 | naprawione, czeka na odbiór | `RC4.md` |
| RC6-04, publikacja po korekcie | P1 | kontrakt gotowy, wygląd Astra Cloud II | `RC4.md` |
| RC6-05, półmaraton i setne | P1 | naprawione, czeka na odbiór | `RC4.md` |
| RC6-01, licznik starej akcji | P0 przed przejściem | narzędzie gotowe, czeka na decyzję Dyrektora | `RC4.md` |
| ZDE-01, brak drogi powrotnej na 16 z 22 ekranów, gubiony filtr, wpis i dzień | P1 | naprawione, czeka na odbiór | próba `nawigacja`: 4 z 17 na 1.3.7, 19 z 19 po zmianie |
| FORM-500, błąd serwera w nasłuchu dostępu zabierał formularz | P1 w 1.3.7 | naprawione, czeka na odbiór | próba `odczyt` |
| RC8-01, U-01, podstawa tempa i zero w czasie ruchu | P1 | Klaudiusz Cloud, włączone, czeka na odbiór | `rc8/tempo.test.mjs`, `u01/zero-ruchu.test.mjs` |
| RC6-06, techniczny język Wiesława | P1 | naprawione, czeka na odbiór | `odpowiedz.test.mjs` |
| RC3-01, RC3-05 | ? | treści nie ma w repozytorium, więc nic nie jest zamknięte | `RC3.md` |

## Reality Check I i II: co stwierdzono

| Pozycja | Wynik sprawdzenia | Stan | Dowód |
|---|---|---|---|
| Strava tylko w historii | Potwierdzone. Znikają kilometry, rekord i forma tej osoby. Powód jest prawny, nie techniczny | wariant prywatny gotowy, wybór należy do Dyrektora | `migracja-porownanie.test.mjs` |
| Rodzaj biegu ginął przy przejściu | Znalezione przy okazji. Bez rodzaju forma nie liczyła się nikomu | naprawione, czeka na odbiór | tamże |
| Podbiegi, start treningowy, odnośnik | Podbiegi były tylko w historii, dwóch pozostałych nie było wcale | naprawione, czeka na odbiór | tamże |
| Komentarze, samopoczucie, tętno, kalorie | Zostają w starej bazie. Narzędzie liczy, ile ich jest i czego nie da się pobrać drugi raz | decyzja i treść zgody | `migracja/porownanie.mjs`, `migracja/policz-przed.sql` |
| Załączniki i nagrania | Zostają w starej bazie. Historia mówi to wprost, zamiast pokazywać znaczniki | decyzja o prywatnych plikach | RC2-07 |
| Raporty e-mail trenera | W One ich nie ma | brak, wymaga zewnętrznej usługi | `PODSTAWY.md` |
| Historia żywienia | One ma własny dziennik żywienia, dawny do niego nie przechodzi | brak, wymaga zgody | `PODSTAWY.md` |
| Kontekst ekranu po odświeżeniu | Zrobione przez Astrę II, włączone | czeka na odbiór | `basics.test.mjs` |
| RC2-01 do RC2-06 | Wszystkie potwierdzone na fdf36cc1 | naprawione, czeka na odbiór | `integralnosc-sportowa.test.mjs` |
| RC2-07 | Potwierdzone | naprawione, czeka na odbiór | `migracja-porownanie.test.mjs` |
| RC2-12 miganie | Aplikacja sama się nie przerysowuje: 25 s bez jednej ciemnej klatki. Gasła cała, gdy system zgłosił „okno zasłonięte”, nawet błędnie | przyczyna po stronie aplikacji usunięta, na Windows niesprawdzone | `convergence/proba-migania.py` |
| S28 zgubiony cel | Potwierdzone. Dwa biegi o tej samej nazwie i dniu zlewały się w jeden, a rozliczenie tego nie widziało | naprawione, czeka na odbiór | `migracja-porownanie.test.mjs` |
| RCII-01, 05, 08 (Astra Cloud I) | Te same błędy co RC2-05, RC2-07, RC2-04 | naprawione, czeka na odbiór | jak wyżej |
| RCII-02 tempo „4:60” | Potwierdzone, w trzech miejscach | naprawione, czeka na odbiór | `czeslaw-kontrakty.test.mjs` |
| RCII-03 tempo z czasu ruchu albo z całego | Potwierdzone | naprawione, czeka na odbiór. Jedna reguła `tempoBiegu` w `rodzaje.mjs`: czas w ruchu, gdy zegarek go podał, a obok widać oba czasy. Rekord zawsze z całego czasu | `integralnosc-sportowa.test.mjs` |
| RCII-04 eksport do 0,1 minuty | Potwierdzone | naprawione, czeka na odbiór. Czas co do sekundy i nowa kolumna „W ruchu (min)” | `integralnosc-sportowa.test.mjs` |
| RCII-06 trening poza planem w kalendarzu osoby | Potwierdzone | naprawione w danych i na ekranie, czeka na odbiór. Wygląd wpisu może poprawić Astra II | `integralnosc-sportowa.test.mjs` |
| RCII-07 „100%” obok „1 z 7” | Potwierdzone, liczby są dobre | otwarte, podpis „do dziś” i „cały tydzień”, Astra II | jak wyżej |
| Pierwsza linia ochrony zdrowia u Wiesława | Odbiór 1e3c2fc6 wykazał osiem celowych usterek, których nic nie wykrywało: od wejścia warstwy bezpieczeństwa zasłaniała je druga linia. Kod działał dobrze, brakowało testu | dopisany test, każda z ośmiu usterek jest wykrywana, czeka na odbiór | `czeslaw-bezpieczenstwo.test.mjs` |
| RD-OFFLINE-01 | Potwierdzone. Po przerwie strona nie wracała sama | naprawione, czeka na odbiór | próba `offline` |

**RC2-12, właściciel poprawki: Klaudiusz I** (`panel.mjs`). Astra Lokalna mierzy na komputerze Dyrektora: czy miganie zostało, i co godzinowo je poprzedza. W konsoli okna wystarczy `document.addEventListener('visibilitychange',()=>console.log(Date.now(),document.hidden))`. Jeżeli wpisy pojawiają się razem z mignięciem, przyczyną było zasłanianie. Jeżeli miga bez wpisów, przyczyna leży poza aplikacją (sterownik obrazu, nakładka, okno konsoli) i zostaje u Astry Lokalnej. Sprawdź też liczbę otwartych okien jednej osoby: konto ma najwyżej dziesięć sesji, więc jedenaste okno zamyka najstarsze, a ono wraca samo i wczytuje się od nowa.

## Granice plików

| Obszar | Pliki | Kto zmienia |
|---|---|---|
| Obliczenia i zasady | `analiza`, `rekordy`, `forma`, `nauka*`, `warsztat`, `zespol-trenera`, `terminy`, `teczka` | Klaudiusz I |
| Dziennik i bramki zapisu | `bramka-fit`, `dziennik*`, `rozszerzony-trening`, `platforma`, `serwer` | Klaudiusz I. Inni proponują zmianę na swojej gałęzi z testem |
| Migracja | `migracja/` | Klaudiusz I |
| Ekrany | `pierwsze`, `widok-*`, `design3/`, `heritage/wspolny` | Astra Cloud II |
| Formularz biegu | `wpis-biegu` | Klaudiusz I do nominacji 1.4.0. Potem układ Astra II, obliczenia i skan Astra III |
| Import i skan | `skan/`, `wartosci-treningu`, `przebieg`, `widok-przebiegu`, `widok-fit` | Astra Cloud III |
| Próby odbiorowe | `janusz/` | Astra Cloud IV, nikt inny |
| Centrum i Windows | `delivery/`, `centrum*` | Astra Lokalna |
| Zapis polski, wymowa, telefony | `polski`, `polskie-pola`, `wymowa`, `zywe/` | Klaudiusz I |

Kolejność łączenia: zmiana zasad i zapisu, potem import, na końcu ekrany. Każdy łączy najpierw moją gałąź do swojej, a ja łączę dopiero po zielonych testach na jego numerze.

## Porządki po odbiorze wydania (B2B-08)

Każdy punkt to osobny commit, który da się cofnąć. Przed usunięciem sprawdzam, kto importuje plik.

| Co | Dlaczego przeszkadza | Kiedy |
|---|---|---|
| Dawny układ jednego trenera obok Dzisiaj, Planu i Ja | dwa menu i dwa miejsca tych samych funkcji | po przeniesieniu ostatniej funkcji z `PODSTAWY.md` |
| Osobny produkt na serwerze i osobny w laboratorium (ALFA-02) | Dyrektor ocenia co innego, niż trafi na serwer | PA3-04a, przed serwerem |
| Dwa mechanizmy aktualizacji (`convergence/pwa.mjs` i `alpha/mobile`) | różne napisy i różne zasady | razem z PA3-04a |
| Dokumenty, których nikt nie czyta (DOC-01) | trudno znaleźć aktualny | na końcu |

Starych wydań i gałęzi nie usuwam.
