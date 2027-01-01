# FINAL ASSEMBLY: jeden produkt, jeden rejestr

Stan na 1 stycznia 2027, 00:30. Prowadzi Klaudiusz I. Punkt wyjścia: tablica Wicedyrektora `wicedyrektor/mission-assembly`, `2eda9fe0`. Gałęzie sprawdzone ponownie 1 stycznia o 00:20. Numery integracji to zapisy na `codex/claudius-stabilizacja-133`. Samo istnienie plików nie jest tu integracją, a demonstrator nie jest funkcją.

Podział od 31.12 (Dyrektor): **Cloud I** mapy, trasy, historia, Replay. **Cloud II** matematyka, Sports Brain, odznaki, rekordy. **Cloud III** Wiesław, rozmowa, pamięć.

## Zestaw do odbioru

| Część | Co to jest | Stan |
|---|---|---|
| BiegaMy One 1.4.7 | podstawowy produkt, Wiesław wyłączony | nominowane do odbioru: `4a26efa24c374c6832dfd71c248f0777e93240ae` |
| Native Run (Android) | osobna aplikacja na telefon, składana z tego samego numeru One | `9ff22dfc83342cc5f27809fb4989ec464fb867cd`, SHA-256 paczki bez podpisu `0b6c8133876c58589b39b0d8510aa8aed22bdc38575adb29865d349d2ffd7c75` |
| Wiesław | opcjonalny, w tym numerze wyłączony | ZABLOKOWANE, `WERDYKT-WIESLAW-1.4.7.md` |

## Dostawy

| Kto, dostawa | Gałąź i źródło | Stan | Gdzie w One | Przyjęte | Pominięte i dlaczego | Warunek odbioru | Wycofanie |
|---|---|---|---|---|---|---|---|
| Cloud II, 9 odznak i 26 okresowych | `claude-cloud/science-of-running`, `307a5c1a` | ZINTEGROWANE | `8a223bf7` | łatki 01 i 02 | cztery odznaki z danymi o samopoczuciu: OCZEKUJE NA DECYZJĘ (prywatność) | Cloud II, Astra I | wyłącznik przeliczenia i `przed-powrotem`, bez zmiany baz 1.4.6 |
| Cloud II, zegar przestawiony | ta sama, `802c4da9` | ZINTEGROWANE | `8b58834c` | łatka 03 w całości, z opisem „około” Astry III | nic | Wicedyrektor, Astra III na zamrożonym numerze | cofnięcie zapisu. Wpisy z decyzją „osobny” zostają |
| Cloud II, Sports Brain VIII | ta sama, `f4bc22a4` | ZINTEGROWANE | `add8fc5c` | łatki 04 (zegarek przy godzinie z domu), 05 (31 odznak bez reguły ukryte, posiadacz widzi swoją), 06 (podpis czasu w CSV), 07 (odznak z samopoczucia i komentarzy nie widzą inni) | osiem pytań Cloud II: OCZEKUJE NA DECYZJĘ. Zgodę na 04 i 05 Dyrektor potwierdził 1 stycznia, 00:40 | Cloud II, Wicedyrektor RC XL | `git apply -R` w kolejności 07 do 04. 07 nie cofać: wraca przeciek |
| Cloud II, Fair Play | ta sama, `ZASADY-FAIR-PLAY.md` | CZĘŚCIOWO ZINTEGROWANE | 1.4.7 | cztery zasady Dyrektora, sprzeczny ślad FIT bez automatycznego rekordu (F16, F20) | prędkość, rower, przeliczanie zamkniętych akcji: OCZEKUJE NA DECYZJĘ | Cloud II | znacznik `doWyjasnienia`, starsze wydanie go pomija |
| Wicedyrektor RC XXXVI do XXXIX | `wicedyrektor/rc36` do `rc39`, `d22b940c` | ZINTEGROWANE | `b51dba66` do `8b58834c` | świadek decyzji, planów i wpisów, wyjaśnienie alarmu bez rozmowy, wariant po 30 dobach | wybór wariantu: OCZEKUJE NA DECYZJĘ | Wicedyrektor, jeden zamrożony numer | świadek leży poza bazami, starsze wydanie go nie czyta |
| Astra V, Mission Control VI do VIII | `astra-cloud-v/ruszamy-infrastructure`, `6a45129c` | CZĘŚCIOWO ZINTEGROWANE | `8b58834c` | zasady uzgadniania, jedna odpowiedź na jeden klucz, oddzielny zapis ograniczeń, planów i wpisów | odbudowa przyrostowa bloków i sejf: narzędzie laboratoryjne, wymaga wspólnej epoki pięciu baz. ODŁOŻONE do prawdziwego serwera. Niczego nie instalujemy na Maszynie3 | Astra V na izolowanej maszynie | nie dotyczy |
| Astra I, NR XI | `astra-cloud-i/nothing-left-behind-II`, `b08bf059` | ZINTEGROWANE jako narzędzie odbioru | 20 spraw niżej | lista spraw i bramki | kod nie wchodzi do produktu | jeden pełny AFTER po nominacji | nie dotyczy |
| Astra II, stała pomoc przy alarmie | `astra-cloud-ii/alarm-147`, `5616f052` | ZINTEGROWANE | 1.4.7 | układ z numerem poza przewijaniem | nic | Astra II | cofnięcie zapisu |
| Astra II, One Beautiful Product | `astra-cloud-ii/one-beautiful-product`, `b180a861` | CZĘŚCIOWO ZINTEGROWANE | `add8fc5c` | układ „Dzisiaj”, formularze, kontrast 112, wejście do pomocy z „Dzisiaj” (`obszary.css`, `pierwsze.mjs`) | `po-03.patch` z godzinami obu startów: GOTOWE DO INTEGRACJI w następnym wydaniu, zmienia odczyt importów | telefon 360 px i komputer Dyrektora | cofnięcie dwóch plików |
| Astra III, XI | `astra-cloud-iii/never-lose-a-run`, `8a26078d` | CZĘŚCIOWO ZINTEGROWANE | 1.4.7 | F16 i F20 bez automatycznego rekordu, opis pytania | głos: poza One | `after.sh` na zamrożonym numerze | jak Fair Play |
| Mapy i trasy, Astra I | `astra-cloud-i/maps-replay-one`, `d0034efb`. Źródła Cloud I: `438744a0`, `a4d8bfd1` | ODŁOŻONE, pierwsza praca po 1.4.7 | brak `one/mapy` w One | nic | siedem brakujących połączeń i ich właściciele: `PLAN-MAPY.md` | Astra III, telefon M12 | odwrócenie jednej łatki, bez bazy |
| Cloud I, historia i Replay | `claude-cloud/my-running-story`, `a4d8bfd1` | ODŁOŻONE | brak | nic | opcjonalne. Nie blokuje zapisu treningu | po mapie | moduł na wyłączniku |
| Cloud III, towarzysz i Wiesław XII | `claude-cloud/your-running-companion`, `1cd0df7c` | ZABLOKOWANE (J17-01) | `WERDYKT-WIESLAW-1.4.7.md` | kontrakt: ostrzeżenia, ich zamykanie i zatwierdzanie należą do One | łatka trzech plików (`pomocnik/latka/one-1.4.7.patch`), osobny proces, zgody na osobę. Powód: „Łatka Wiesława” niżej | Janusz, lekarz, psycholog | Wiesław jest domyślnie wyłączony |
| Astra II, Alive VIII | `astra-cloud-ii/alive-viii`, `a31e5294` | OCZEKUJE NA DOSTAWĘ | nic | nic | przypina rdzeń `2c5dc664`, a jest już `1cd0df7c`. Patrz „Zgodność Wiesława” | para o jednym rdzeniu | poza One |
| Klaudiusz I, Native Run | `codex/native-run-integration` | ZINTEGROWANE z numerem One zapisanym w `native-run/zgodnosc/one.json` | osobna aplikacja | cały kandydat One, paczka zna jego numer | wysyłka przez sieć: aplikacja nie ma dostępu do internetu, więc One chowa łączenie kodem i przyjmuje podsumowanie z pliku. Trasa: `PLAN-MAPY.md` | Astra III, potem telefon Filipa | poprzednie APK |
| Astra Lokalna, Centrum i telefony | `codex/local-one-personal-alpha` | OCZEKUJE NA DOSTAWĘ | poza drzewem One | nic | uruchamia zamrożony numer | dwa telefony, Windows, dźwięk | „Przywróć wersję” |
| Janusz | `codex/janusz-xvii-odbior-146`, `1886f82c` | OCZEKUJE NA DOSTAWĘ | J17-01 do J17-05 | uwagi z XVII | raportów XVIII i XIX nie ma na GitHubie | werdykt na zamrożonym numerze | nie dotyczy |
| World, Studio OS, Heritage | w drzewie One | ZINTEGROWANE, World i Studio jako laboratorium | jak w 1.4.6 | bez rozszerzeń | publiczne akcje i urządzenia | osobny odbiór | wyłącznik modułu |

## Cztery pliki Native Run z tablicy Wicedyrektora

Osiem plików Native Run jest zgodnych z 1.4.6, cztery różnią się od 1.4.7. To nie konflikt, tylko starsza wersja: gałąź Native Run nie zmienia w `one/` niczego po swojemu.

| Plik | Co znaczy różnica |
|---|---|
| `one/telefon.mjs` | jeden nagłówek bez imienia Wiesława |
| `one/convergence/bieg-z-telefonu.mjs` | wybór „nowy pomiar” przy pytaniu o ten sam bieg |
| `one/convergence/centrum.mjs` | to samo pytanie na ekranie, różnica godzin, odsyłacz do pomocy |
| `one/bramka-fit.mjs` | zamiana pomiaru, zmiana u dostawcy, przestawiony zegar, sprzeczny ślad |

Rozwiązanie: scalam zamrożony numer One do gałęzi Native Run w całości. Nic ze starszej kopii nie wraca. APK niesie pełny numer One.

## Droga użytkownika, sprawdzona w Chrome

Próba `droga` (`one/convergence/proba-drogi.py`) przechodzi ją na danych zmyślonych, od „Dzisiaj” do trenera:

| Krok | Gdzie | Działa |
|---|---|---|
| Centrum i logowanie | Centrum Astry Lokalnej na komputerze, konto i role: próba `konta` | w próbach. Centrum na Windows: Astra Lokalna |
| Dzisiaj, plan | One | tak |
| Rozpoczęcie pomiaru GPS | **osobna aplikacja „BiegaMy Bieg” na Androida.** „Dzisiaj” → „Zmierz bieg telefonem” mówi to wprost | droga tak. Pomiar na prawdziwym telefonie niepotwierdzony |
| Zapis offline | aplikacja, bez internetu | emulator |
| Przeniesienie do One | „Podsumowanie do pliku” → „Dodaj bieg z pliku”. Automatycznej synchronizacji nie ma | tak |
| Ten sam bieg z zegarka | One pyta, zostaje jeden wpis | tak |
| Dziennik, analiza | One. Wpis z telefonu nie ma trasy, więc analiza pokazuje dystans, czas i postoje | tak |
| Kontakt z trenerem | wiadomość, trener widzi biegi według zgód | tak |

Łączenie telefonu kodem jest schowane na laboratoriach, dopóki aplikacja nie ma dostępu do internetu. Serwer odmawia wtedy także wydania kodu.

## Sprzeczny ślad GPS (F16, F20): wpływ po kolei

| Co | Zachowanie | Test |
|---|---|---|
| Dziennik, suma tygodnia, statystyki | liczy się jak każdy bieg | `fit-calosc` |
| Rekord | sam go nie ustanawia. Otwiera go poprawka dystansu przez człowieka albo świadomy wpis | `fit-calosc` |
| Odznaka za dystans | **przyznaje się od razu i zostaje**, także po poprawce w dół | `fit-calosc` |
| Wkład do akcji i klasyfikacji | liczy się, a poprawka od razu go zmienia | `fit-calosc` |
| FIT przypisany do treningu z planu | znacznika nie ma, więc rekord powstaje jak dawniej. Otwarte, P2, F16-PLAN | brak |

Trwała odznaka z niepewnego pomiaru to decyzja 8 na końcu. Zasady nie zmieniłem sam.

## Łatka Wiesława

Przeczytana: `wieslaw-lab/pomocnik/INTEGRACJA.md` i łatka z `1cd0df7c`. Budowa jest dobra: osobny proces, brak zmiennej oznacza brak pomocnika, pomocnik może ochronę tylko podnieść. Do 1.4.7 jej nie biorę z trzech powodów:
1. zmienia `klub.mjs` i `serwer.mjs`, czyli kod ochrony podstawowego One, dla funkcji, która i tak jest wyłączona i ma BLOCK,
2. pięciu osobnych zgód nie ma jeszcze na ekranie (Astra II),
3. usunięcie konta może czekać w pliku pomocnika, a kopia danych i mapa danych One go nie znają.

Wejdzie razem z wersją Wiesława, która przejdzie odbiór B. Zależność jest jednostronna: One niczego od Cloud III nie potrzebuje.

## Mapa treningu: jedno miejsce

One ma już ekran trasy z pliku: `one/widok-przebiegu.mjs`, dane przygotowuje `one/przebieg.mjs`. Trasa zostaje w przeglądarce i nigdzie się nie zapisuje. **To jest jedyne miejsce, w które wejdzie mapa**: zastąpi rysunek kształtu trasy, a dane weźmie z `przebieg.mjs`. Drugiego zapisu trasy nie ma i nie powstanie. Podkład z internetu tylko po zgodzie. Minimum na pierwszy bieg jest już dziś: kształt trasy, tempo, wysokość i okrążenia, bez podkładu.

Nie wchodzi do 1.4.7, bo to nowa duża funkcja w wydaniu stabilizacyjnym. Bez niej zapis treningu działa.

## Zgodność Wiesława

Warunki dla Cloud III i Astry II, zanim cokolwiek wróci do One:
1. jeden numer rdzenia przypięty w obu paczkach. Dziś są trzy: Alive VIII na `2c5dc664`, osobny Alive Astry II na `af9e65eb`, a najnowszy rdzeń to `1cd0df7c`,
2. kontrakt `wieslaw-towarzysz-v1`, bez operacji zmieniającej plan, zgodę albo trening,
3. sterownik głosu jako osobna część: brak mikrofonu albo głosu nie zatrzymuje rozmowy tekstem,
4. wybudzenie po śnie kończy się ciszą (Astra III, XI) na tej samej parze numerów,
5. nic z tego nie warunkuje podstawowego One.

## Odzyskiwanie danych, warstwami

| Co | Jak chronione | Granica |
|---|---|---|
| Ograniczenia: zgody, relacje, alarmy | świadek poza bazami, zapis przy każdej decyzji | gdy zginie razem z bazami, serwer nie wstaje, dopóki człowiek nie uzgodni stanu |
| Plany | świadek, 90 dni | przy sporze trening stoi do zapisu trenera |
| Treningi, poprawki, aktywności, wiadomości | świadek, 90 dni, od 1.4.7 | ostatni zapis tuż przed zabiciem procesu może nie zdążyć do świadka. Starsze niż 90 dni tylko z kopii |
| Odznaki | liczone na nowo z treningów | dawne zostają w swojej bazie |
| Oceny, notatki, ból, jedzenie, starty, siłownia, studio, społeczność | kopia co 6 godzin | przepada to, co powstało po ostatniej kopii |
| Zdjęcia | kopia | jak wyżej |
| Cała maszyna | druga lokalizacja dostaje kopie i rejestr usunięć | świadek jeszcze tam nie wychodzi. Gdy maszyna cofnie się cała, razem z bazami i świadkiem, One nie ma z czym się porównać i samo tego nie wykryje. Warunek prawdziwego serwera |

Mission Control VIII Astry V odbudowuje stan z bloków przyrostowych. Jego granice, które przenoszę tu wprost: pięć baz musi mieć wspólną epokę, operacje muszą być powtarzalne bez skutku ubocznego, a ograniczenia potrzebują niezależnego magazynu z zapisem synchronicznym. One ma dziś dwa pierwsze tylko częściowo i nie ma trzeciego. To praca na izolowanej maszynie Astry V, nie na Maszynie3.

Nie deklaruję zerowej utraty. Próba RC XXXIX bez zmian w testerze: po każdym z pięciu powrotów jest od razu 1500 z 1500 treningów. Wcześniej najstarsza kopia oddawała 500.

## Dwadzieścia spraw Astry I

| Nr | Sprawa | Odpowiada | Stan w 1.4.7 | Decyzja wydaniowa |
|---|---|---|---|---|
| 1 | dwa razy 02:10 | Cloud II, K1 | naprawione | do odbioru |
| 2 | cofnięcie całej maszyny | Astra V, K1 | otwarte | blokuje prawdziwy serwer, nie blokuje prób |
| 3 | rozmowa o nagłych objawach | Cloud III | wyłączona | blokuje Wiesława |
| 4 | biegi po starszej kopii | K1 | naprawione do 90 dni | do odbioru |
| 5 | ukryte 5021 m w starej akcji | Dyrektor | OCZEKUJE NA DECYZJĘ | blokuje przejście ze starej aplikacji |
| 6 | 8514 m nadwyżki do wyrównania | K1, Dyrektor | raport różnic jest | blokuje przejście |
| 7 | przesunięty bieg z dawnej paczki | K1 | w One jest wybór, w paczce przejścia nie | blokuje przejście |
| 8 | dowód historycznych klasyfikacji | organizator | niepełny | archiwum zostaje w starej aplikacji |
| 9 | notatki, odpowiedzi, historia planu | Dyrektor, prawnik | OCZEKUJE NA DECYZJĘ | blokuje przejście |
| 10 | dawne zdjęcia, odcinki, trasy | K1, Astra III | ODŁOŻONE | stara aplikacja działa dalej |
| 11 | dawne samopoczucie, urazy, żywienie | Dyrektor, prawnik | OCZEKUJE NA DECYZJĘ | blokuje przejście |
| 12 | kody produktów | K1 | ODŁOŻONE | nie blokuje |
| 13 | powiadomienia i e-mail | Dyrektor (M-9) | wyłączone | nie blokuje |
| 14 | alarm po 30 dobach | Dyrektor, lekarz, prawnik | gotowe dwa warianty | OCZEKUJE NA DECYZJĘ przed prawdziwą osobą |
| 15 | trening wysłany przed alarmem | Dyrektor, Astra III | osoba widzi listę | nie blokuje |
| 16 | dwa telefony, głos, praca w tle | Astra Lokalna | niesprawdzone | warunek codziennego użycia |
| 17, 18 | radio, gra, okładki | Dyrektor | zostają w starej aplikacji | nie blokuje |
| 19 | Native Run w tej samej instalacji | K1, Astra III | osobna aplikacja | osobny odbiór |
| 20 | World, Arena, strona akcji | Astra III | laboratorium | osobny odbiór |

## Decyzje, których nie podejmę za Dyrektora

1. **30 dób po alarmie:** `wraca` (dziś) albo `potwierdz`. Radzę `potwierdz`. Potrzebny lekarz i prawnik.
2. **Silny ból z formularza (XXXIV-03):** czy ma sam wstrzymywać trening. Dziś mówi, gdzie to zrobić.
3. **Świadek wpisów:** czy tętno i treść wiadomości mogą leżeć 90 dni także u świadka (`dokumenty/RETENCJA.md`).
4. **Bieg sprzed zgody (RC15-04):** co widzi trener.
5. **Miejsce uruchomienia dla Filipa i Kasi:** domowy komputer albo prywatny serwer. Od tego zależy prawdziwe codzienne użycie.
6. **Przejście ze starej aplikacji:** ukryty bieg, nadwyżka 8514 m, dawne dane o zdrowiu.
7. **Klucz podpisu APK:** tworzony lokalnie przez Dyrektora.
8. **Odznaka z niepewnego pomiaru.** Dziś bieg ze sprzecznym śladem GPS daje trwałą odznakę za dystans. Radzę wstrzymać ją do wyjaśnienia, jak rekord.
9. **Mapa przy wpisie (M4):** wskazywanie pliku za każdym razem albo lokalna pamięć śladu w przeglądarce.
