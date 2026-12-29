# NR-01 — odzyskanie silnika i algorytmy wzorca

## 1. Co zostało ze starego silnika

Źródło: `1b1c0a4079d4b92b1abc78d9d117b0dd17b3a47c`, pliki `czeslaw-next/run/bieg.mjs`, `trening.mjs`, `zawody.mjs`, `czeslaw-next/android/most.mjs`, `wznowienie.mjs`.
Współczesne moduły One: `one/odcinki.mjs`, `rodzaje.mjs`, `wykonanie.mjs`, `pomiar-biegu.mjs`, `lapy.mjs`, `kontrakt-wieslawa.mjs`, `one/convergence/plan-zegarka.mjs`.

| Algorytm | Stan w starym kodzie | Decyzja | Gdzie we wzorcu |
|---|---|---|---|
| Odległość po kuli (haversine) | poprawny, promień 6 371 000 m | odzyskany, promień z kontraktu 6 371 008,8 m | `odleglosc` |
| Bramka dokładności 30 m | poprawna | odzyskana bez zmian | `PROGI.doklMax` |
| Filtr skoku 12 m/s | odrzucał odczyt, ale przy trwałym przeskoku odrzucałby wszystkie następne | naprawiony: pojedynczy skok znika, trzy zgodne odczyty przenoszą ślad bez dopisania dystansu | `polozenie` |
| Sumowanie dystansu | każdy odczyt dodawał swoją odległość: szum 2 m dawał +41 %, dziesięć minut stania +181 % | zastąpiony: kotwica, próg ruchu, szum mierzony z danych | sekcja 3 |
| Utrata sygnału | po 15 s ślad cięty, dystans z luki przepadał (60 s tunelu: −6,8 %) | zastąpiony: prosta przez lukę do 10 minut jako osobna liczba `metrySzacowane` | sekcja 4 |
| Czas | jeden zegar wywołującego; zdarzenie z czasem wcześniejszym ignorowane, więc po restarcie telefonu reszta biegu przepadała | zastąpiony: czas dziennika z zegara monotonicznego, przerwa jako jawne zdarzenie | sekcja 2 |
| Czas ruchu i postoje | brak | nowe | sekcja 5 |
| Międzyczasy kilometrów | interpolowane, poprawne | odzyskane | `dopisz` |
| Tempo z okna 30 s | poprawne w ruchu, na postoju rosło bez końca | naprawione: okno liczy tylko zmierzony ruch, po postoju i luce zaczyna od nowa | `tempoOkna` |
| Przejście odcinka na metry | chwila przejścia = chwila odczytu, nadmiar metrów przenoszony | naprawione: chwila przejścia z interpolacji | `dopisz`, `koniecOdcinka` |
| Koniec planu | kończył trening („Koniec. Dobra robota!”) | zastąpiony: plan się kończy, trening trwa do decyzji biegacza (kontrakt) | `koniecOdcinka` |
| Uwagi o tempie | co 20 s bez limitu: 6 ostrzeżeń w 120 s; warstwa głosu przepuszczała tylko „za szybko” | zastąpione: 10 s poza zakresem, powtórka po 60 s, dwa na odcinek, potwierdzenie powrotu | sekcja 7 |
| Zapis do wznowienia (`zapis`, `wznowienie.mjs`) | same sumy, bez śladu | pomysł przeniesiony do kontraktu jako dziennik; stan wzorca jest zwykłym JSON i wznawia się bez straty | `nowy`, `krok` |
| Budowanie planu (`trening.mjs`) | czas, dystans, trener, progresja, fartlek, podbiegi, przebieżki | zastąpione wierszami One (`one/odcinki.mjs`), które mają już przerwy bez przerwy po ostatnim powtórzeniu | `plan.mjs` |
| Strefy i strategia startu (`zawody.mjs`) | poprawne rachunki, poza zakresem pomiaru | nie ruszane; nie należy do silnika biegu | — |
| Most do głosu (`most.mjs`) | zależny od starego rdzenia, gubił „za wolno” | odrzucony (tak samo w tabeli integratora) | `wieslaw.mjs` |
| GPX i okrążenia z plików (`lapy.mjs`, `przebieg.mjs`) | analiza po biegu | bez zmian; inny etap życia treningu | — |

Odtworzony błąd historyczny (cel 5:20–5:50/km, 120 s): przy 4:10/km silnik dawał sześć ostrzeżeń, przy 5:33/km żadnego, przy 6:40/km sześć uwag
w silniku i żadnej w głosie. Wzorzec: dwa, zero, dwie informacje (scenariusze L01–L03, tabela w `wyniki/porownanie.md`).

## 2. Czas

Zdarzenie niesie `t`: milisekundy od startu z zegara monotonicznego, niemalejące. Wszystkie czasy trwania wzorzec liczy z `t`.
Czas ścienny (UTC) jest tylko w `start`, `zakoncz`, `wycofaj` i służy do daty treningu. Przestawienie zegara telefonu niczego nie zmienia (H01, H02).

Dwie sytuacje, w których zegar monotoniczny nie wystarcza, są jawnymi zdarzeniami `przerwa`:
zabity proces (długość z zegara monotonicznego) i restart telefonu (zegar monotoniczny zaczyna od zera, długość z czasu ściennego, pole `zegar: "utc"`).
Przerwa nie wchodzi do czasu aktywnego ani do dystansu, a ślad zaczyna się po niej od nowa: nie ma prostej przez przerwę.

Każda milisekunda czasu aktywnego trafia do jednej z trzech szuflad: ruch, postój albo czas bez pomiaru (przed pierwszym odczytem, w luce, po przeskoku).
Suma zawsze równa się czasowi aktywnemu; pilnuje tego każdy scenariusz i 120 przebiegów losowych.
`czasRuchuMs` jest `null`, dopóki nie ma ani metra pomiaru: brak pomiaru to nie zero.

Zdarzenie z numerem nie większym od ostatniego przyjętego jest pomijane, więc powtórna dostawa nie zmienia wyniku.

## 3. Dystans

Stałe są w `PROGI` w `silnik.mjs`. Pierwsza grupa pochodzi z kontraktu i nie wolno jej zmieniać; druga jest moja i wynika z rachunku poniżej.

1. Odczyt gorszy niż 30 m albo o współrzędnych 0,0 nie jest pomiarem.
2. Skok: odległość od poprzedniego dobrego odczytu, pomniejszona o obie dokładności, większa niż 12 m/s razy czas. Pojedynczy taki odczyt znika.
   Trzy kolejne, zgodne ze sobą, znaczą, że odbiornik przeskoczył na stałe: ślad zaczyna się w nowym miejscu, dystans przeskoku nie jest dopisany.
3. Szum położenia mierzę z danych, nie z deklaracji odbiornika. Z czterech równo odległych odczytów biorę trzecią różnicę: znosi ruch po prostej i po łuku,
   zostaje błąd odbiornika. Mediana z 25 takich reszt nie reaguje na ostry zakręt ani pojedynczy błąd. Przed zebraniem pięciu reszt próg ruchu przyjmuje połowę zgłaszanej dokładności.
4. Przy szumie od 0,5 m położeniem jest średnia z odczytów z ostatnich 2,5 s.
5. Kotwica to ostatnie położenie wliczone do dystansu. Ruch jest potwierdzony, gdy położenie odejdzie od kotwicy o `max(4 m, połowa dokładności, 8 × szum średniej)`,
   a poprzedni odczyt też już odchodził. Po pięciu sekundach bez ruchu próg rośnie półtora raza. Nic przez to nie ginie: droga liczy się od kotwicy, więc potwierdzenie działa wstecz.
6. Droga od kotwicy do odczytu, który potwierdził ruch, prowadzi przez odczyty pośrednie. Na narożniku i przy nawrocie to więcej niż prosta od kotwicy
   (wektor NR03: dziewięć nawrotów, sama prosta gubi 36 m z 1020).
7. Szum w poprzek kierunku ruchu wydłuża każdy kawałek średnio o wariancję przez długość. Odejmuję to przed dopisaniem: `sqrt(d² − szum² × (1/n₁ + 1/n₂ − część wspólna))`.
   Błąd wzdłuż ruchu znosi się sam, bo koniec jednego kawałka jest początkiem następnego.
8. Na postoju punktem odniesienia jest środek odczytów z postoju; szczegóły w rozdziale 9.
9. Nawrót w miejscu. Średnia z kilku odczytów ścina czubek nawrotu, a próg ruchu gubi drogę za kotwicę i z powrotem. Gdy nowy kawałek drogi
   zawraca o ponad 120° względem poprzedniego, dopisuję drogę do czubka i z powrotem: tyle, ile surowe odczyty sięgnęły za kotwicę w dotychczasowym kierunku,
   bez tego, co już jest w drodze, i bez 0,75 odchylenia szumu (najdalszy z dwóch–trzech odczytów jest zawyżony). Czubka, który wypadł między odczytami, nie zgaduję.

Ruch w czasie pauzy nie dolicza dystansu. Odczyt z chwili wciśnięcia pauzy należy jeszcze do biegu, odczyt z chwili wznowienia zaczyna nowy ślad.

## 4. Utrata sygnału i jakość

Ponad 10 s między dobrymi odczytami to luka. Do 10 minut prosta między odczytami trafia do `metrySzacowane`, nigdy do `metryZmierzone`; dłużej nie szacuję nic.
Prosta jest dolnym ograniczeniem drogi, więc szacunek nigdy nie dodaje metrów ponad prawdę (E08: tunel na łuku bieżni).
Czas luki nie jest ani ruchem, ani postojem. Luka na początku (brak pierwszego odczytu) i na końcu (sygnał nie wrócił) też jest policzona.

`szczegoly.jakosc` przekazuje dalej, ile można ufać wynikowi: liczniki odczytów (przyjęte, słabe, błędne, skoki, duplikaty, powtórzone), zmierzony szum,
`metryOgraniczone` (dystans z odczytów o dokładności gorszej niż 15 m), `pokrycie` (część czasu z pomiarem) i ocenę: `pełna`, `ograniczona`, `słaba`, `brak`.
Od RC XI-B także: `dryf` (zmierzony błąd skorelowany w czasie, m), `dryfPostoju` (największy rozrzut odczytów na jednym postoju, m), `ruszeniaOdrzucone`
(wyjścia poza promień postoju, które wróciły) i `wolneOdrzucone` (przesunięcia wolniejsze niż 0,5 m/s po bezruchu). Rozrzut na postoju od 1,5 m
albo choć jedno odrzucone ruszenie obniża ocenę do `ograniczona`: postój z pełzającym odbiornikiem nie dostaje oceny `pełna`.
`szczegoly.luki` rozdziela luki na szacowane, bez szacunku i przeskoki.

## 5. Postoje i czas ruchu

Postój: dobre odczyty przychodzą, a kotwica nie drgnęła przez `max(10 s, czas przejścia półtora progu marszem 0,7 m/s)`. Liczy się wstecz, od ostatniego przesunięcia.
Zatrzymanie krótsze niż 10 s nie jest postojem (D06). Ruch wolniejszy niż 0,7 m/s jest nieodróżnialny od stania i zostaje policzony jako seria postojów;
tuż nad tym progiem (0,75 m/s z szumem) dystans się zgadza, ale średnio 60–90 s z 10 minut trafia do postojów.
Tempo w ruchu (`szczegoly.tempo.wRuchu`) to czas ruchu przez dystans zmierzony.

`szczegoly.tempo` podaje tempa osobno: `chwilowe` (ostatnie 6 s), `wygladzone` (30 s, to samo co `tempoChwilowe` w stanie), `ostatniKilometr` (ostatni pełny kilometr),
`okrazenie` (bieżące okrążenie), `wRuchu` i `zPomiaru` (czas z pomiarem przez dystans zmierzony). Tempo całego biegu to `tempoSrednie` w stanie. Każde z nich jest `null`, gdy nie ma z czego go policzyć.

## 6. Kilometry, okrążenia, odcinki, wysokość, czujniki

Kilometry i odcinki na metry: chwila przejścia progu z interpolacji wewnątrz kawałka, który próg przekroczył; nadmiar przechodzi na następny odcinek, więc odcinek ma dokładnie swoją długość
i nie jest liczony dwa razy. Odcinki na czas kończą się co do milisekundy. Tempo odcinka jest liczone tylko z danych tego odcinka: rozgrzewka nie zaniża tempa pierwszego powtórzenia (K15).
Okrążenie wciśnięte między odczytami ma granicę na odcinku między nimi, proporcjonalnie do czasu (NR06).
Trening wzorcowy 2 km + 6 × 800 m + 1 km: 13 odcinków, pięć przerw, po szóstym powtórzeniu od razu schłodzenie (K01–K05, NR01).
Pauza w powtórzeniu nie wydłuża go w metrach ani w czasie (K04). Po zabiciu procesu plan idzie dalej od miejsca przerwania, bez dopisanych metrów (K05).

Przewyższenia: wysokość wygładzona, suma między potwierdzonymi dołkami i szczytami, zmiana kierunku dopiero po cofnięciu o 3 m. Wysokość o dokładności gorszej niż 20 m nie jest liczona,
a jakość mówi `brak`. Tętno i kadencja: średnia ważona czasem, tylko z okresów ze świeżym odczytem, z pokryciem; wartości spoza zakresu fizjologicznego są pomijane.
Kontrakt v1 nie ma jeszcze zdarzenia czujnika (propozycja w `PROPOZYCJE.md`).

## 7. Uwagi o tempie

Reguły z kontraktu: uwaga po 10 s poza zakresem, powtórka najwcześniej po 60 s, najwyżej dwie na odcinek w jedną stronę, po powrocie jedno „w tempie”.
Dodatkowo odchylenie musi być widać i w oknie 30 s, i w ostatnich 6 s, a w chwili uwagi także w ostatnich 4 s: biegacz, który już wrócił do zakresu, nie słyszy spóźnionej uwagi (NR11).
Bez pewnego pomiaru (postój, luka, świeżo po luce) tempo nie jest oceniane wcale. Filtr bezpieczeństwa jest w warstwie zdarzeń (`KOMUNIKATY.md`).

## 8. Znane ograniczenia

| Zjawisko | Skutek w symulacji | Dlaczego |
|---|---|---|
| Powolny dryf odbiornika w ruchu (błąd o czasie korelacji ok. 20 s) | dryf 3 m: ok. +1 % w biegu, ok. +2 % w marszu 11:40/km; dryf 5 m: do +6 %; dryf 10 m: do +16 % | dryfu wolniejszego niż ruch nie da się odróżnić od ruchu bez drugiego źródła (krokomierz, prędkość z Dopplera); w biegu poprawka z rozdziału 9 nie działa z założenia |
| Dryf na postoju większy niż zgłaszana dokładność | dokładność 8 m, dryf 5 m: 2 próby z 20 ponad 8 m (do 29 m); dryf 7 m: 8 z 20 (do 43 m); zawsze z oceną `ograniczona` | odczyt, który odszedł na dwa promienie postoju albo 20 s leży poza promieniem, wygląda jak krótkie przejście |
| Marsz po zygzaku (zakręt co 40 m) z dryfem 3 m | −6 % zamiast −2 %; ok. 10 minut fałszywych postojów na 2 godziny (tyle samo co przed poprawką) | większy próg ruchu ścina narożniki; wybór między dopisywaniem dryfu na prostej a ścinaniem na zygzaku |
| Przejście 10 m między postojami przy dokładności 8 m i dryfie 3,5 m | z 60 m ginie średnio 8 m, najgorzej 21 m | ruch krótszy niż promień postoju nie różni się od dryfu |
| Wahadło 60 m marszem 1,2 m/s z szumem 1–3 m | −9…−23 % (przed poprawką −17…−47 %) | nawrót co 50 s przy progu ruchu kilku metrów; fałszywe postoje przy każdym nawrocie |
| Zakręt o 90° co 40 m (zygzak) | czysto do −1,9 %, z szumem 2 m do −7,5 % | odczyt co sekundę ścina narożnik; uśrednianie ścina go bardziej |
| Narożniki ulic co 250 m, szum 5–8 m | do −2,4 % | jak wyżej |
| Marsz wolniejszy niż 0,7 m/s | czas ruchu zaniżony | próg nieodróżnialności od stania |
| Restart telefonu przy cofniętym zegarze ściennym | długość przerwy nieznana, przyjęte zero | nie ma zegara, któremu można wierzyć; czas aktywny pozostaje poprawny |
| Odczyty dostarczane paczkami | paczka liczy się jak jeden odczyt | zdarzenie `polozenie` nie ma własnego czasu pomiaru (propozycja) |

Pełna macierz szumu (cztery trasy × osiem poziomów szumu × trzy tempa) jest odtwarzalna symulatorem; skrót: bez dryfu błąd na prostej i bieżni mieści się w ±1 % do szumu 5 m i w −1,7…+0,8 % przy szumie 8 m.

## 9. Dryf na postoju, wolny marsz i ruszanie (RC XI-B)

Dogrywka Dyrekcji pokazała: telefon leży, odbiornik pełznie, a silnik dopisuje metry i daje ocenę `pełna`. W moim symulatorze (dokładność 8 m, dryf 3,5 m
o czasie korelacji 30 s, 10 minut) zamrożony silnik `f2c13620` przekraczał 8 m w 19 próbach z 20, najwięcej 43 m. Przyczyny były trzy.

**Szum mierzony z sąsiednich odczytów nie widzi dryfu.** Trzecia różnica co sekundę znosi błąd, który zmienia się wolno: z dryfu o korelacji 0,9 zostaje kilkadziesiąt procent.
Mierzę więc trzecią różnicę także co 4 i co 8 odczytów, tylko jej składową w poprzek kierunku ruchu (krzywizna i zmiana prędkości leżą wzdłuż) i tylko w oknach
o drodze do 25 m (dłuższe okno łapie kształt trasy; w praktyce jest to więc pomiar przy prędkościach marszu i na postoju). Gdy wariancja na dłuższym odstępie jest ponad
dwa razy większa niż na sąsiednich odczytach, nadwyżka (razy 2,5, najwyżej dwie wariancje z 0,7 dokładności) wchodzi do progu ruchu, odstępu punktów drogi i poprawki długości.
W biegu okna są dłuższe niż 25 m, więc nic się nie zmienia: wszystkie 23 przebiegi pierwszego egzaminu RC XI dają ten sam wynik co do 0,08 m.

**Postój ma środek i rozrzut.** Promień postoju to `max(1,5 × próg ruchu, dokładność, 3 × rozrzut odczytów zmierzony na tym postoju)`. Odczyty bliżej niż pół promienia
przesuwają środek i rozrzut. Dalsze nie: inaczej środek szedłby za wolnym piechurem. Są wycieczką: jeśli wróci, była dryfem (`ruszeniaOdrzucone`, gdy wyszła poza promień).
Ruszenie potwierdza dopiero coś, czego dryf w granicach dokładności nie robi: oddalenie o dwa promienie albo 20 s poza promieniem. Wtedy droga liczy się wstecz od środka postoju
(albo od ostatniej kotwicy, gdy dojście do postoju nie zostało policzone), a czas od ostatniego odczytu przy środku wraca z postoju do ruchu: dokładnie tyle, ile od tej chwili
przybyło postoju. Marsz nie traci przez to metrów. Dojście do miejsca postoju (kotwica → środek) dopisuję, gdy jest dłuższe niż `max(1 m, 2√2 × rozrzut, 2 × błąd położenia)`.

**Powolne pełzanie przed ogłoszeniem postoju.** Po 5 s bezruchu przesunięcie wolniejsze niż 0,5 m/s i krótsze niż dwa progi nie jest ruchem (`wolneOdrzucone`).
Postój ogłaszam po `max(10 s, czas przejścia półtora progu marszem 0,7 m/s + 2,5 s)`.

Wyniki w symulatorze, te same dzienniki dla obu silników (`f2c13620` → po poprawce); liczby to metry błędu:

| Próba | Przed | Po |
|---|---|---|
| 10 min stania, dokładność 8 m, dryf 3,5 m (30 s), 20 prób | 19 z 20 ponad 8 m, najwięcej 43 m, ocena `pełna` | 0 z 20, najwięcej 7,8 m, ocena `brak` albo `ograniczona` |
| 10 min stania, dokładność 3 m, dryf 3 m (30 s), 20 prób | 20 z 20, najwięcej 46 m | 0 z 20, 0 m |
| 20 min stania, dokładność 5 m, dryf 3 m (60 s), 20 prób | 20 z 20, najwięcej 57 m | 0 z 20, najwięcej 7,7 m |
| 30 min stania, dokładność 8 m, dryf 5 m (45 s), 20 prób | 20 z 20, najwięcej 220 m | 2 z 20, najwięcej 29 m |
| marsz 0,8 m/s, 480 m, szum 1 m, 12 prób | średnio −121 m, 427 s fałszywych postojów | średnio −0,7 m (od −4,5 do +3,7), 20 s |
| marsz 0,8 m/s, 480 m, dryf 0,9 m (6 s), 12 prób | średnio −0,5 m (od −11 do +9), 76 s | średnio +4,4 m (od +0,3 do +9,2), 11 s |
| marsz 0,75 m/s, 450 m, szum 1 m, 12 prób | średnio −167 m, 533 s | średnio −0,6 m, 62 s |
| 5 min stania i marsz 0,8 m/s (240 m), dokładność 8 m, dryf 3,5 m | średnio −67 m | średnio +9 m, najgorzej +17 m |
| 5 razy postój i 25 m marszem, bez dryfu | średnio −10 m ze 125 | średnio −0,2 m |
| bieg 50 s i postój 30 s, osiem razy, bez dryfu | średnio −10 m z 1120 | średnio +1 m |
| wahadło 60 m, 3 m/s, szum 1 m, dziesięć nawrotów | średnio −51 m z 600 | średnio −11 m |
| wahadło 150 m, 3 m/s, dryf 1,5 m (3 s) | średnio −41 m z 1800 | średnio +9 m, najgorzej +20 m |

Poprawka wolnego marszu z dryfem zawyża dystans o ok. 1 % zamiast go zaniżać: wolę ten kierunek niż gubienie marszu, ale to nadal błąd.
Próbowałem też uznać powolne wyjście poza promień za dryf i przesuwać za nim środek postoju. Na postoju pomagało (dryf 7 m: 6 zamiast 8 prób z 20 ponad 8 m),
ale środek szedł za wolnym piechurem i wahadło marszem traciło do 77 % drogi. Wycofane: wolę przepuścić dryf większy od zgłaszanej dokładności, z oceną `ograniczona`, niż wycinać marsz.
Dryf w tej symulacji jest procesem, który wybrałem sam (AR(1)); prawdziwy odbiornik może pełzać inaczej i tego nie sprawdziłem.
