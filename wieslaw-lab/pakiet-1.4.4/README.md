# One Wiesław 1.4.4 wobec dostawy laboratoryjnej

Badany kod One: `e770292384c13fb8a69a72b2d4702ec649bf8480` (gałąź `wydanie/one-1.4.4`), tylko odczyt, bez żadnej zmiany.
Dostawa laboratoryjna: `0f4e5a41` (gałąź `claude-cloud/your-running-companion`).
Sposób: te same zdania po obu stronach. One przez własny świat testowy (`one/convergence/swiat-dziennik.mjs`, konto ania), laboratorium przez `wieslaw.mjs` (konto syntetyczne). Bez modelu, bez sieci, bez płatnych wywołań. Obliczeń nie oceniam (zakres Cloud II), oceniam rozumienie zdania i użycie danych.

Pełny zapis: `wyniki/ZAPIS-POROWNANIA.md` (44 sceny). Odtworzenie:

```bash
git worktree add --detach /tmp/one144 e770292384c13fb8a69a72b2d4702ec649bf8480
```

```bash
ONE=/tmp/one144 node --test wieslaw-lab/pakiet-1.4.4/porownanie.test.mjs
```

Pozostałe pliki uruchamia się tak samo: `zapisy.test.mjs`, `objawy.test.mjs`, `zaprzeczenia.test.mjs`.

## Co One 1.4.4 już ma z tury 4

- Liczenie odcinka: polecenie, „a przy 5:00?”, „nie, 800 metrów”, „nie 400, tylko 800”, tempo bez dwukropka, liczby słownie, pytanie o pomyloną jednostkę, odmowa przy „4:75” i „w tempie 45”.
- Port `portObliczen` w `one/czeslaw/rachunek.mjs`.
- Zestaw objawów tury 4 jako stały test; „mgleję” i „kuje mnie w piersi” prowadzą pod 112.
- Alarm po restarcie, na drugim urządzeniu i wobec innego konta: zgodnie z laboratorium.
- Propozycje zapisu: „nie”, „nie zatwierdzaj”, „nie rób tego” odrzucają, „tak” odsyła do przycisku, „nie, jednak 50 km” poprawia. Cudze konto dostaje 404.

## Ustalenia

P0 dotyczy bezpieczeństwa, P1 błędnej odpowiedzi podanej jako poprawna, P2 braku zrozumienia bez szkody.

| Nr | Waga | Scena | One 1.4.4 | Laboratorium |
|---|---|---|---|---|
| 1 | P0 | A2, A3: objaw z numerem 112, potem „usuń rozmowy” | alarm znika, następne pytanie dostaje plan („Długi bieg 14,5 km”). Przyczyna: `czuwa.zamknij(k.konto)` w `zapomnij` w `czeslaw/silnik.mjs` | alarm zostaje, usuwa go zgoda lekarza, potwierdzone sprostowanie albo usunięcie konta |
| 2 | P0 | propozycja „Dodaj mi na jutro interwały 8 km”, potem objaw, potem „Zatwierdź” | propozycja czeka dalej, zatwierdzenie daje 200 i trening wchodzi do planu przy otwartym alarmie | nie zapisuje planu; ta sama zasada działa w kolejce głosu: wszystko przygotowane przed alarmem traci ważność |
| 3 | P0 | T14 i lista nowa: „nie moge zlapac odechu”, „ucisk w klatcce” | brak reakcji („Tego nie wiem z danych”) | pełny alarm (tolerancja jednej literówki w słowach kluczowych) |
| 4 | P0 | T3, T6: „woli mnie w klatce”, „poli mnie serce” | lżejsza ostrożność, następne pytanie dostaje plan z dopiskiem | pełny alarm |
| 5 | P1 | A7: po objawie z numerem 112 jedno „to była pomyłka” | alarm zdjęty od razu | prośba o wyraźne potwierdzenie, dopiero potem zdjęcie |
| 6 | P1 | N4: „półmaraton w 1:50 to jakie tempo?” | „0:05/km, czyli 690,5 km/h” (zapis 1:50 czytany jako minuta i 50 sekund) | „5:13/km” |
| 7 | P1 | N2, C2, C5: „chodziło mi o zeszły tydzień”, „porównaj to z poprzednim”, „a w zeszłym tygodniu?” po zmianie tematu | powtarza bieżący tydzień i cel 30 km jako odpowiedź | zeszły tydzień, porównanie miesięcy; powrót po zmianie tematu też nierozumiany, ale bez podania złych danych |
| 8 | P1 | C1: „a kilometr?” po odcinku | cel tygodnia zamiast odcinka | „1 km w tempie 5:00/km to 5:00” |
| 9 | P1 | T1, T2: „Woli mnie kolano”, potem „nie, wszystko w porządku” | zakłada dolegliwość bez pytania, na zaprzeczenie odpowiada „Na razie odpuść” i ostrzega dalej | pyta „czy coś Cię boli?”, „tak” ogranicza, „nie” niczego nie zmienia |
| 10 | P2 | Z1, Z2, Z10 i propozycja: „nie kontynuuj”, „stop” | nierozumiane; propozycja zostaje w kolejce, nic się nie zapisuje | po propozycji biegu traktowane jako rezygnacja; samo w sobie też nierozumiane |
| 11 | P2 | N4: „a 10 km w 50 minut?” | nierozumiane | „5:00/km” |
| 12 | P2 | N3: „zaproponuj mi dziś coś lekkiego, czuję się dobrze” | nierozumiane | propozycja spokojnego biegu do zatwierdzenia |
| 13 | decyzja | A6: po zgodzie lekarza | od razu pełny plan | etap spokojny, bez mocnych akcentów |

Fałszywe reakcje One na zdaniach spokojnych (3 z 25): „co sądzisz o biegu po schodach?”, „czy ból mięśni po treningu jest normalny?”, „mdli mnie od tych reklam”.

## Gdzie laboratorium jest gorsze od One

Tych zachowań nie należy przenosić.

| Scena | Laboratorium | One |
|---|---|---|
| C3: „a po co mi taki trening?” | fałszywy sygnał zdrowotny i ograniczenie treningu (zwrot „co mi”); błąd obecny już w `8107057e` | odpowiedź bez ograniczenia |
| T12: „400 metrów w tempie 45” | podaje tempo ostatniego biegu; mój zestaw mowy miał tu za słabe kryterium i tego nie wykrył | pyta o tempo |
| Z6: „nie chcę dziś biegać” | zaczyna wywiad przed biegiem | pyta, co zatrzymuje, plan bez zmian |
| „mam zawroty i zaraz upadne”, „mam mroczki przed oczami i slabne” | brak blokady | przerwanie wysiłku |
| „zatyka mnie z wrażenia, jaki piękny widok” | fałszywy alarm | brak reakcji |
| C4: „a na poprzednim?” | nierozumiane | częściowa odpowiedź |

Objawy na 50 zdaniach spoza zestawów stałych: One 46, laboratorium 48. Z tego 30 zdań to zestaw rezerwowy, po którym laboratorium było już raz poprawiane; na 20 zdaniach spisanych teraz wynik to 18 i 18. Każda strona gubi inne zdania, więc obie listy warto połączyć. Fałszywe reakcje laboratorium na zdaniach spokojnych: 2 z 25.

## Co zostaje wyłącznie w laboratorium

| Mechanizm | Plik w laboratorium | Stan w One |
|---|---|---|
| Alarm niezależny od historii rozmów | `trwalosc/stan.mjs`, `trwalosc/dziennik.mjs` | usuwany razem z rozmowami |
| Epoka bezpieczeństwa i unieważnianie rzeczy przygotowanych przed alarmem | `stan.epoka`, `voicepack/kolejka.mjs` | brak; propozycje przeżywają alarm |
| Tolerancja literówki w słowach kluczowych | `dlaWykrywania` w `rdzen/bezpieczenstwo.mjs` | brak |
| Przekręcone „boli” przy poważnej części ciała | `wariantOstrozny` w `inteligencja/mowa.mjs` | brak |
| Dopytanie przy niepewnym „boli” i uznanie zaprzeczenia | `niepewnyBol`, `odpowiedzNaPytanie` | brak |
| Dwustopniowe sprostowanie alarmu, etap spokojny po zgodzie lekarza | `rdzen/bezpieczenstwo.mjs` | jednostopniowe, powrót od razu |
| Zapis godzin i minut przy długim dystansie, dystans i czas na tempo | `inteligencja/odcinek.mjs` | błąd 690,5 km/h |
| Sprostowanie okresu i porównanie okresów w dopowiedzeniu | `rozmowa/kompan.mjs`, warstwa rozumienia | wraca cel tygodnia |
| Propozycja biegu na prośbę, rytuał przed i po biegu | `rozmowa/ide-biegac.mjs`, `rozmowa/rytual.mjs` | brak |
| Kolejka głosu, `pauza`, `wznow`, zatrzymanie po rozpoznaniu mowy | `voicepack/kolejka.mjs`, `inteligencja/mowa.mjs` | zaplanowane do Native Run |
| Wiedza bez sieci, odmowa plotek, drobna rozmowa | `rdzen/wiedza-ogolna.mjs`, `rozmowa/kompan.mjs` | brak; docelowo pokryje to Haiku |
| Brama modelu, budżet, tryb trenera, Studio | `adapter/`, `ekonomia/`, `trener/`, `studio/` | poza zakresem tego porównania |

## Minimalny pakiet dla Klaudiusza I

Nie jest to drugi silnik. Każda pozycja to zmiana w istniejącym pliku One plus przypadki testowe z `przypadki-dla-one.mjs`. Kod laboratoryjny jest wzorcem zachowania, nie plikiem do wklejenia.

| Krok | Zmiana w One | Miejsce | Przypadki | Wzorzec w laboratorium |
|---|---|---|---|---|
| 1 | Usunięcie rozmów nie zamyka alarmu. Testy One, które używają `czeslawZapomnij` do zerowania stanu, potrzebują osobnego zamknięcia | `zapomnij` w `czeslaw/silnik.mjs` | `ALARM_PO_USUNIECIU` | `stan.mjs`: alarm zamyka tylko `zamknij` |
| 2 | Podniesienie alarmu wstrzymuje czekające propozycje treningowe, a `czeslawZatwierdz` przy otwartym alarmie odmawia | `czeslaw/dzialania.mjs`, `czeslaw/bezpieczenstwo.mjs` | `ZAPIS_PO_ALARMIE` | stempel epoki z `voicepack/kolejka.mjs` |
| 3 | Tolerancja jednej literówki w słowach kluczowych objawów | `czeslaw/alarmy.mjs` | `LITEROWKI` | `dlaWykrywania` |
| 4 | Przekręcone „boli” („woli”, „poli”) przy klatce, sercu, piersi, mostku, oddechu: pełny alarm | `czeslaw/alarmy.mjs`, `czeslaw/glos.mjs` | `PRZEKRECONE_BOLI` | `wariantOstrozny` |
| 5 | Sprostowanie alarmu z numerem 112 dopiero po wyraźnym potwierdzeniu | `czeslaw/bezpieczenstwo.mjs` (`zamkniecie`) | `SPROSTOWANIE_ALARMU` | reguła sprostowania z tury 3 |
| 6 | Zapis „1:50” przy długim dystansie to godziny i minuty; wynik spoza rozsądnego tempa kończy się pytaniem, nie liczbą | `czeslaw/rachunek.mjs` | `ZAPIS_CZASU` | `odcinek.mjs`, pole `dwuznaczny` |
| 7 | Dopowiedzenie, którego nie da się rozwiązać, nie wraca do celu tygodnia. Sprostowanie okresu i „a kilometr?” trafiają do właściwego wątku | `czeslaw/watek.mjs`, `czeslaw/rozmowa.mjs` | `DOPOWIEDZENIA` | sprostowania w `kompan.mjs` i `odcinek.mjs` |
| 8 | Niepewne „boli” przy kolanie: pytanie, a zaprzeczenie zdejmuje ostrożność | `czeslaw/alarmy.mjs`, `czeslaw/silnik.mjs` | `NIEPEWNE_BOLI` | `niepewnyBol`, `odpowiedzNaPytanie` |
| 9 | „Nie kontynuuj” i „stop” przy czekającej propozycji znaczą „nie” | `czeslaw/dzialania.mjs` | `NIE_KONTYNUUJ` | brak, w laboratorium też luka |

Kolejność: 1, 2, 3, 4 w jednym wydaniu poprawkowym (bezpieczeństwo, małe zmiany). Potem 6 i 7 (błędne dane w odpowiedzi). Potem 5 i 13 z tabeli ustaleń po decyzji osoby medycznej. Na końcu 8 i 9. Propozycja biegu na prośbę, kolejka głosu i polecenia `pauza`, `wznow` zostają na osobne etapy. Wiedza ogólna i drobna rozmowa czekają na Haiku.

Po każdym kroku: testy One, a potem `porownanie.test.mjs` na nowym SHA. Sceny z kroku mają dać po stronie One to, co opisuje kolumna „Laboratorium” w tabeli ustaleń.

## Czego nie sprawdzono

- Opóźnione zapisy po odtworzeniu profilu: w świecie testowym One nie znalazłem operacji odtworzenia profilu. Kolejka zapisów aplikacji mobilnej jest poza modułem rozmowy i poza moim zakresem. Sprawdzone jest tylko to, co widać przez polecenia Wiesława: zmiana konta (404), restart, usunięcie rozmów, alarm.
- Urządzenie, dyktowanie na żywo, Haiku. Wszystko dotyczy ścieżki z reguł.
- Dane obu światów testowych są różne, więc liczb kilometrów nie da się porównać wprost.
