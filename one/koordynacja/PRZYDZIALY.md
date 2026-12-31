# Kto nad czym pracuje, z jakiego numeru i co jest włączone

Stan na 31 grudnia 2026, wieczorem. 1.4.6 ma BLOCK, 1.4.7 w pracy. Prowadzi Klaudiusz I, jedyny integrator. Zespół nie widzi nawzajem swoich rozmów, więc obowiązuje to, co jest tutaj i w `TASKS.md`.
„Włączone” znaczy, że numer jest w historii gałęzi `codex/claudius-stabilizacja-133`. Nie znaczy, że ktoś to odebrał.

## Przydziały

**Podział obowiązujący od 31.12.2026 (Dyrektor), zastępuje wiersze Cloud I i II w tabeli niżej:** Cloud I mapy, trasy GPS, historia biegowa i Replay. Cloud II matematyka sportowa, Sports Brain, odznaki, rekordy i integralność wyników. Cloud III Wiesław, rozmowa, pamięć i inteligencja. Stan wszystkich dostaw: `FINAL-ASSEMBLY.md`.

| Kto | Zakres | Czego nie rusza | Gałąź robocza |
|---|---|---|---|
| Klaudiusz I | architektura, integracja, wydania, zgodność danych, nawigacja, migracja, Native Run: Kotlin, silnik GPS i APK | | `codex/claudius-stabilizacja-133` |
| Klaudiusz Cloud | okres próbny zaliczony (94 na 100, Wicedyrektor). Specjalizacja: Sports Intelligence and Analytics. Teraz NR-01, matematyka biegu w Native Run | ekrany, głos, rozumienie języka, import, migracja, akcje, aktualizacje | `claude-cloud/every-second-counts` |
| Klaudiusz Cloud I | The Science of Running: analiza sportowa w `one/sport-science/`, zlecenie Dyrektora z 30.12, 02:37. Dostawa `75cf4023` | Kotlin, GPS, silniki, mapy, wspólne UI, Wiesław, synchronizacja, rejestry | `claude-cloud/science-of-running` |
| Klaudiusz Cloud II | Sports Intelligence: mapy i trasy, braki Intervals.icu, statystyki, dane dla Wiesława, fundament Replay | Android, Kotlin, wspólne UI, `main`, produkcja | `claude-cloud/my-running-story`, dostawa `a4d8bfd1` |
| Klaudiusz Cloud III | Wiesław Intelligence: rozumienie, Haiku, pamięć, osobowość, bezpieczeństwo dialogu, Voice Pack PL, wymowa, koszty AI | Android, Kotlin, wspólne UI, `main`, produkcja | `claude-cloud/your-running-companion`, dostawa `0f4e5a41` |
| Astra Cloud I | historia pierwszego BiegaMy, rozliczenia, Release Doctor | kod produktu | `codex/astra-ii-rc6-doctor` |
| Astra Cloud II | wygląd ekranów i rozmowy | historia przeglądarki, silnik Wiesława | `codex/astra-ii-rc6-wieslaw` |
| Astra Cloud III | OCR, import, PWA, silnik głosu | rozumienie języka | `astra-cloud-iii/voice-without-friction` |
| Astra Cloud IV (Janusz) | niezależny odbiór nominowanego numeru | poprawki | `codex/janusz-v` |
| Astra Lokalna | Centrum, Windows, telefony, dźwięk | pliki w `one/` poza `delivery` i `pwa` | `codex/local-one-personal-alpha` |
| Wicedyrektor | niezależne kontrole liczb i wydania | poprawki | `wicedyrektor/rc18` do `rc37` |
| Astra Cloud V | infrastruktura, serwer próbny, awarie | kod produktu | `astra-cloud-v/ruszamy-infrastructure` |

Astry są w rezerwie do odbiorów, Wicedyrektor prowadzi niezależne egzaminy. Kształty, w których wchodzą moduły Cloud II i III, oraz zgody, których jeszcze nie ma: `MIEJSCA-INTEGRACJI.md`.

## Dostawy

| Dostawa | Numer | Stan | Uwagi integratora |
|---|---|---|---|
| RC XXXVI i XXXVII, Wicedyrektor | fa2f13ff, ecdee87b | naprawione w 1.4.7, PASS w jego zakresie na `b51dba66` | `MAPA-1.4.7.md` |
| Wiesław VII, Klaudiusz Cloud III | 099bd7d6 | reguły włączone warunkowo w gałęzi roboczej, przycisk nie | Janusz, lekarz, psycholog |
| Sports Brain IV i V, audyt odznak, Klaudiusz Cloud II | d60effc8, 0f28f504 | cztery zasady, „Odznaka zostaje” i źródło liczby włączone | reszta Fair Play i 144 odznaki czekają na decyzje |
| Stała pomoc przy alarmie, Astra Cloud II | 5616f052 | włączone | |
| SAFE RESTORE VI i VIII, Astra Cloud V | 14de1293, 25a02f45 | narzędzie odbioru, zasady wzięte pod uwagę | przypięte do 1.4.6 |
| Never Regress IX i X, Astra Cloud I | e7d00642, 8e498759 | narzędzie odbioru | MIG-UNDO, wersja 0 i sprzęt naprawione |
| Never Lose a Run IX i X, Astra Cloud III | 402ba6bd, ce61aedd | narzędzie odbioru | powrót ze snu NO GO, poza One |
| RC XXXI do XXXV, Wicedyrektor | 4aedb260 | naprawione w 1.4.6, czeka na odbiór | decyzje medyczne i nagrody w `SPIS-1.4.6.md` |
| Never Regress VII, Astra Cloud I | 4ad3d492 | narzędzie odbioru, niewłączane | KOP-01 otwarte |
| Alive VI, Astra Cloud II | 6c82db59 | układ ekranów wzięty jako wzór | demonstrator zostaje na gałęzi |
| Never Lose a Run VII, Astra Cloud III | 35670dd8 | narzędzie odbioru, niewłączane | INT-09 po restarcie naprawione, dwa P0 rozmowy na żywo poza One |
| Mission Control IV, Astra Cloud V | fb6af9ac | jeden raport naraz zrobiony na serwerze One | reszta czeka na zgodę na serwer |
| Sports Brain III, Klaudiusz Cloud II | 91455b15 | poprawki liczb włączone wcześniej | rozmowa i sezon poza One |
| Pakiet 1.4.5, Klaudiusz Cloud III | a3cc2ed9 | przeczytany, krok 1 włączony | kroki 2 do 6 (kalkulator, drugi czytelnik, zgoda na chmurę, luźna rozmowa) to nowe funkcje, po odbiorze 1.4.5 |
| Let's Talk, laboratorium rozmowy z modelem | fbed13c1 | demonstrator, niewłączany | silnikiem rozmowy zostaje One |
| Kalkulator sportowy, Klaudiusz Cloud II | ccd4fce8 | włączony tylko parser czasu i dystansu | osiem plików kalkulatora po odbiorze 1.4.5 |
| Every Number Matters, Klaudiusz Cloud II | 7b8c3dae | moduł `jednostki.mjs` włączony bez zmian w 1.4.5 | integrator dodał godziny w „półmaraton w 1:50”. Progi krótkich powtórzeń czekają na decyzję (FIT-02) |
| Safe Wiesław, Klaudiusz Cloud III | 856b1512 | przypadki i kontrakt włączone, kod napisany w One | niewłączone: etap spokojny po zgodzie lekarza (WIE-17), własne propozycje Wiesława |
| Rozmowa i STOP 1.4.5, Astra Cloud II | b088689b | zasady włączone, ekran demonstracyjny nie | dwa kroki potwierdzenia, ukryte zachęty, odświeżenie po powrocie. STOP treningu dotyczy Native Run, a nie rozmowy w One |
| Never Regress II, Astra Cloud I | 41f7f394 | narzędzie odbioru, niewłączane | LATE-RESTART wykrył prawdziwy błąd, naprawiony |
| Never Lose a Run II, Astra Cloud III | e1cad9bf | narzędzie odbioru, niewłączane | S14 wymaga nowej zgody Intervals |
| Wiesław, tura 4, Klaudiusz Cloud III | 0f4e5a41 | przeczytane, niewłączone | naprawa odcinka jest w One, port obliczeń gotowy, zestawy kontrolne włączone jako testy |
| Radar XVI i RC XIV, Astra Cloud I | 6d738578 | narzędzie i katalog, niewłączane | RC14-B zamknięte w 1.4.4, czeka na ponowny odbiór. Katalog czeka na fizjoterapeutę |
| Coach, Studio i World, Astra Cloud II | 35ae424b | demonstrator, ocena w `MIEJSCA-INTEGRACJI.md` | po odbiorze stabilizacji |
| Polish Voice II i RC XIV, Astra Cloud III | 78f10a9b | laboratorium, niewłączone | usterka usuniętego biegu w kopii naprawiona w Native Run. Mowa nie steruje treningiem |
| Science of Running, Klaudiusz Cloud I | 75cf4023 | przeczytane częściowo, niewłączone | czeka na niezależny odbiór |
| Mapy i „Moja historia biegania”, Klaudiusz Cloud II | a4d8bfd1 | przeczytane, niewłączone | czeka na niezależny odbiór RC XIII, warunki w `PRZED-INTEGRACJA.md` |
| Wiesław, tura 2, Klaudiusz Cloud III | 8107057e | przeczytane, niewłączone | jak wyżej. Najważniejsza jest trwałość alarmu |
| RC8-01 Trust the Pace, Klaudiusz Cloud | 73f1c129 | włączone | konflikt w liście modułów: zostały `negocjacje.mjs` i `tempo.mjs` |
| U-01 Zero Moving Time, Klaudiusz Cloud | 00e4fe63 (produkt 10fe1307) | włączone | jedna reguła pomiaru `zmierzonyRuch` służy też `tempoOkresu` |
| Every Second Counts, dogrywka ESC-19 do 21, Klaudiusz Cloud | af880a7a | włączone po 1.4.0 | integrator dodał postoje biegów bez dystansu, kontrakt w wersji 3 |
| Every Second Counts, Klaudiusz Cloud | 46e1388f | włączone po 1.4.0 | trening z części miał tempo dwa razy za szybkie (E-02), błąd jest w 1.4.0 |
| Głos bez tarcia, Astra Cloud III | c842208f | włączone | dyktowanie na telefonie dodatkowo pod adresem podpisanym przez bramę, `KONTRAKT-GLOSU.md` |
| Rozmowa o dniu i korekta, Astra Cloud II | 1ba1b9c3 | włączone | |
| Release Doctor RC VI, Astra Cloud I | b5c003b1 | narzędzie odbioru, nie włączane do produktu | ustalenia o licznikach czekają na decyzję Dyrektora |
| Centrum: rejestracja PL, Astra Lokalna | d5708d7e | zostaje w Centrum | wymaga próby na Windows z nominowanym numerem |
| Janusz V | 4f9ee11f | niezależny odbiór | werdykt BLOCK dla 1.3.3 |

## Otwarte ustalenia Klaudiusza Cloud

| Nr | Opis | Kto |
|---|---|---|
| U-02, U-03 | mieszanie podstaw tempa, walidacja błędnych pomiarów | zrobione w 46e1388f |
| ESC-19, 20, 21 | dogrywka | włączone, af880a7a |
| E-07, E-10, E-12, E-13, E-15 do E-18, D-02, D-04 | rozstrzygnięte, lista w `esc/USTERKI.md` | zrobione, czeka na odbiór |
| D-05, D-06 | porównanie w Centrum i migracji, dziś nieosiągalne | Klaudiusz I, naprawione po 1.4.1 |
| U-04, U-05, U-10 | 7,3 obok 7,32 km, pytanie złożone z powtórzoną odpowiedzią, czas okresu bez czasu w ruchu | Klaudiusz I |
| U-06 | porównanie tempa sprzed korekty i po niej | decyzja produktowa, Klaudiusz I |
| U-07 | półmaraton 21 097,5 m zapisuje się w pełnych metrach | decyzja: zostaje, wszystkie progi od 21 097 m |
| U-09 | `convergence-beta23.test.mjs` zawiesza się w środowisku Cloud, u mnie i na GitHubie przechodzi | Klaudiusz I |

## Decyzje integratora o tempie

1. Tempo spokojne nigdy nie miesza podstaw. Gdy co najmniej trzy spokojne biegi mają pomiar ruchu, liczy się tempo w ruchu tylko z nich. W przeciwnym razie tempo całkowite ze wszystkich. Ekran i Wiesław nazywają podstawę. Wejdzie po dogrywce Clouda.
2. Granice pomiaru z `GRANICE_POMIARU` przyjęte. Są tylko drugą linią obrony, zapis ma własne, ciaśniejsze.
3. Punkty obciążenia i stare reguły formy bez zmian, bo dzielimy je z pierwszą aplikacją.
4. Rekord zawsze z całego czasu.

## Zasada oddawania pracy

1. Własna gałąź od numeru podanego w zleceniu. Najpierw test, który pokazuje błąd, potem poprawka.
2. Commit kodu osobno od dokumentów. W opisie: pełny numer, baza, pliki, jak wycofać.
3. Wiersz do tabeli dostaw wpisuje integrator po własnej regresji.

## Native Run, baza 4

Zamrożony numer `8a5342b3cf68cd697191dd15c31be3d0682db7b8`, gałąź `wydanie/native-run-baza-4`, wersja 0.3-lab (3). Paczka bez podpisu, SHA-256 `abc101fa458b69c7560c3bf880ba22dabf406659e5a869ae48079efaae1109ba`. Budowa jest powtarzalna: cztery przebiegi dały tę samą sumę.

| Sprawdzenie | Zamrożony numer, 52664390949 | Ta sama paczka z poprawionymi próbami, 52675377254 |
|---|---|---|
| Silnik wobec wzorca i egzaminu | 179, 537, 3000, 1200 i 148/148 | to samo |
| Zapis, kopia, kolejka | 16/16 | 16/16 |
| Synchronizacja z One przez zawodną sieć | 6/6 | 6/6 |
| Ekran | 29/29 | 29/29 |
| Aktualizacja, kopia, plik, Android 13 | 19/19 | 19/19 |
| Pomiar, Android 14 | **28/29** | 29/29 |

Czerwony wynik: 708 zamiast 724 m. Podajnik położeń w próbie stawał nawet na 11 sekund, bo czekał na polecenia adb. Po przeniesieniu do osobnego procesu różnica wynosi 1 do 5 m. Progu 2 % nie zmieniałem. W przebiegu 52672790226 padła jeszcze kontrola logów: wzięła godzinę `04:12:52.809` za szerokość geograficzną. Aplikacja zapisuje w logach same kody.

Celowe usterki zapisu i kolejki: 19 z 19 wykrytych. Fizyczny telefon: brak prób bazy 4, brak wyników bazy 3. Narzędzie podpisu brać z tej gałęzi, nie z zamrożonej: poprawiłem w nim chwilowe pokazywanie hasła.

## Native Run, baza 3

Zamrożona: `wydanie/native-run-baza-3`, `d423f1642d0497f6486869c195534f084903d004`. Wyniki dotyczą dokładnie tego numeru, przebieg GitHub `52645743749`.

| Próba | Wynik |
|---|---|
| Silnik wobec wektorów kontraktu i NR-01 | 16/16, 15/15 |
| Silnik wobec wzorca, pole po polu | 179/179, 537/537, 3000/3000, 1200/1200 |
| Egzamin sportowy NR-01 liczony przez Kotlina | 148/148 scenariuszy, 1177/1177 warunków |
| Dziennik, teksty, filtr głosu | 12/12 |
| Ekran treningu w Chrome na stanach z silnika | 24/24 |
| Kontrola statyczna paczki (NR-06) | zgodna |
| Emulator Androida 14 | 28/28 |
| APK 0.2-lab, SHA-256 | `a12369a5c9c7c05601b795c3b50686b702149170d2cf3cf7143fc2a193a35f53` |
| Fizyczny telefon | brak prób |

W emulatorze: przy zgaszonym ekranie najdłuższa dziura w dzienniku 1,9 s i luka GPS 2,1 s, strata po zabiciu procesu 1,2 s, dystans 683 z 690 m i 660 z 660 m. Skrypt próby zatrzymywał podawanie położenia na 10,2 s przy dotykaniu ekranu. Stąd brakujące metry na brzegach treningu, nie z aplikacji.

Polecenie dla stanowiska: `native-run/POLECENIE-ASTRA-LOKALNA.md`. Przydziały Cloud II i Cloud III są na gałęzi One, w `MIEJSCA-INTEGRACJI.md`. Native Run ich nie potrzebuje i na nie nie czeka.
