# Wiarygodność: wzory, źródła, zakres i ograniczenia

Plik powstaje z rejestru metod (`metody.mjs`) poleceniem `node one/sport-science/odbior/generuj-sb2.mjs`. Nie edytuj go ręcznie.

**Jak czytać ocenę źródła.** *definicja*: wynika z definicji jednostki. *rekord wydawcy*: opis bibliograficzny i streszczenie potwierdzone w rekordzie wydawcy albo PubMed; pełnego tekstu pracy nie czytano. *źródło wtórne*: opis z opracowania. *niepotwierdzone w źródle*: liczba przypisywana pracy, której w niej nie znaleziono. *fragment wyszukiwarki*: opis i treść widziane tylko we fragmentach wyników wyszukiwania (strony wydawców były niedostępne), bez otwarcia rekordu i pełnego tekstu. *umowa BiegaMy*: decyzja produktu, nie wynik badań.

**Czego moduł nie robi.** Nie stawia diagnoz, nie ocenia zdrowia ani ryzyka urazu, nie zmienia planu i nie podaje prognozy jako pewnego wyniku. Liczby z modelu formy, monotonii i wzrostu kilometrów opisują trening; nie są progami bezpieczeństwa.

## Tempo, prędkość, czas i dystans (`tempo`)

**Wzór.** tempo = czas ÷ dystans; prędkość = dystans ÷ czas; czas = dystans × tempo

**Zakres zastosowania.** dowolny dystans od 10 m do 300 km; tempo od 2:00/km do 20:00/km, na odcinku do 400 m od 1:30/km

**Źródła.**

- definicja wielkości *(definicja)*

**Ograniczenia.**

- zapis jest zaokrąglony do sekundy; obliczenia idą na wartości dokładnej
- granice zakresu tempa są umową modułu chroniącą przed pomyłką w danych

**Funkcje, które z niej korzystają.** `tempo`, `czas`, `dystans`, `przelicz`, `miedzyczasy`, `okrazenia`, `porownaj`, `sprawdz_spojnosc`, `na_kilometr`, `na_stadionie`, `co_gdyby`, `do_celu`

## Mila, maraton, półmaraton, okrążenie (`jednostki`)

**Wzór.** 1 mi = 1609,344 m; maraton 42 195 m; półmaraton 21 097,5 m; okrążenie stadionu 400 m

**Zakres zastosowania.** przeliczenia jednostek

**Źródła.**

- międzynarodowe porozumienie o jardzie i funcie z 1959 r.: jard = 0,9144 m, więc 1760 jardów = 1609,344 m *(źródło wtórne)*
- World Athletics, opisy konkurencji: maraton 42,195 km, półmaraton 21,0975 km *(rekord wydawcy)*
- przepisy World Athletics dla bieżni 400 m: pierwszy tor mierzony 0,30 m od krawężnika *(źródło wtórne)*

**Ograniczenia.**

- 400 m dotyczy pierwszego toru; dalsze tory są dłuższe
- 26,2 mili (42 164,8 m) i 13,1 mili (21 082,4 m) to przybliżenia, a nie dystans maratonu i półmaratonu
- One uznaje półmaraton od 21 097 m (pełne metry): 0,5 m poniżej dystansu

**Funkcje, które z niej korzystają.** `przelicz`, `okrazenia`, `na_stadionie`

## Czas ruchu i czas całkowity (`ruch`)

**Wzór.** tempo w ruchu = czas ruchu ÷ dystans; postoje = czas całkowity − czas ruchu; tempo okresu = Σ czasu ÷ Σ dystansu

**Zakres zastosowania.** biegi z dystansem i czasem; tempo w ruchu tylko z biegów z pomiarem czasu ruchu

**Źródła.**

- definicja; reguły doboru podstawy: rodzaje.mjs (One) *(umowa BiegaMy)*

**Ograniczenia.**

- czas ruchu zależy od progu autopauzy urządzenia: dwa zegarki dają różne wartości dla tego samego biegu
- bez pomiaru czasu ruchu postoje są nieznane, a nie zerowe
- rekord i wynik startu liczą się zawsze z czasu całkowitego

**Funkcje, które z niej korzystają.** `statystyki`, `tempo_treningu`, `lata_wolniej`, `sezon_zmiana`

## Przewyższenia i dystans równoważny (`przewyzszenia`)

**Wzór.** suma podejść: różnice wysokości od 2 m (plik trasy: od 3 m); dystans równoważny = dystans + 10 × metry w górę

**Zakres zastosowania.** planowanie startu i porównywanie tras; nie pomiar wysiłku

**Źródła.**

- umowa One (wyscig.mjs, przebieg.mjs): 10 m po płaskim za metr w górę, progi 2 m i 3 m *(umowa BiegaMy)*
- Naismith W.W. (1892), Scottish Mountaineering Club Journal 2(3):136: godzina na 2000 stóp podejścia, czyli 1 m podejścia jak 7,92 m *(źródło wtórne)*
- Scarf P. (2007). Route choice in mountain navigation, Naismith's rule, and the equivalence of distance and climb. J Sports Sci 25(6):719–726: rekordy biegów górskich dają 1:8 u mężczyzn i 1:10 u kobiet; bieżnia 1:3,3 *(rekord wydawcy)*
- Minetti A.E. i in. (2002). Energy cost of walking and running at extreme uphill and downhill slopes. J Appl Physiol 93(3):1039–1046: z wielomianu kosztu energii metr podejścia kosztuje tyle co około 6,0 m płaskiego przy nachyleniu 5%, 6,6 m przy 10%, 7,5 m przy 20% i 8,3 m przy 30% (przeliczenie własne modułu z opublikowanego wielomianu) *(rekord wydawcy)*

**Ograniczenia.**

- 1:10 jest ostrożniejsze niż reguły z literatury (1:8) i wyraźnie zawyża trud podejść na trasach biegowych o małym nachyleniu
- zbiegi nie są liczone wcale, choć strome zbiegi też spowalniają
- suma podejść zależy od progu wygładzania i od tego, czy wysokość pochodzi z barometru, GPS czy mapy: różnice kilkunastu procent są zwykłe
- nawierzchnia i wysokość nad poziomem morza nie są uwzględnione

**Funkcje, które z niej korzystają.** `przewyzszenia`

## Odcinki i przerwy (`interwaly`)

**Wzór.** czas odcinków = Σ dystans × tempo; czas przerw = (powtórzenia − 1) × przerwa; całość = odcinki + przerwy + podane przerwy między seriami

**Zakres zastosowania.** rozpis podany w pytaniu albo zapis z odcinkami

**Źródła.**

- definicja; podział zapisu na odcinki: interwaly.mjs (One) *(umowa BiegaMy)*

**Ograniczenia.**

- po ostatnim powtórzeniu nie ma przerwy
- przerwa w metrach truchtu bez tempa nie ma czasu
- przerwa między dwiema seriami musi być podana: moduł jej nie zakłada
- rozgrzewka i schłodzenie wchodzą tylko wtedy, gdy są w rozpisie

**Funkcje, które z niej korzystają.** `interwaly_plan`, `interwaly_wykonanie`

## Punkty obciążenia (`obciazenie`)

**Wzór.** punkty = minuty ruchu × waga rodzaju treningu (regeneracja 1, spokojny 1,5, długi 2,5, progresja 3, tempo 3,5, interwały 4,5, start 5)

**Zakres zastosowania.** porównywanie tygodni tej samej osoby

**Źródła.**

- skala BiegaMy (reguly-treningow.mjs) *(umowa BiegaMy)*
- idea iloczynu czasu i intensywności: Foster C. i in. (2001). A new approach to monitoring exercise training. J Strength Cond Res 15(1):109–115 (obciążenie sesji = odczuwany wysiłek × minuty) *(rekord wydawcy)*

**Ograniczenia.**

- wagi rodzajów są umową, nie pomiarem: ten sam „bieg spokojny” u dwóch osób to różny wysiłek
- to nie TRIMP z tętna ani obciążenie innych aplikacji: liczb nie wolno z nimi sumować ani porównywać
- trening bez rodzaju albo bez czasu nie ma punktów

**Funkcje, które z niej korzystają.** `statystyki`, `obciazenie`, `wyjasnij_jednostke`, `dlaczego`

## Forma, zmęczenie i świeżość (`forma`)

**Wzór.** forma: średnia wykładnicza punktów ze stałą 42 dni; zmęczenie: stała 7 dni; świeżość = forma − zmęczenie

**Zakres zastosowania.** opis trendu obciążenia osoby z co najmniej 42 dniami ciągłej historii

**Źródła.**

- Calvert T.W., Banister E.W., Savage M.V., Bach T. (1976). A systems model of the effects of training on physical performance. IEEE Trans Syst Man Cybern SMC-6(2):94–102 *(rekord wydawcy)*
- Morton R.H., Fitz-Clarke J.R., Banister E.W. (1990). Modeling human performance in running. J Appl Physiol 69(3):1171–1177 *(rekord wydawcy)*
- stałe 42 i 7 dni: praktyka „Performance Manager” (A. Coggan, TrainingPeaks); to wartości umowne, nie zmierzona fizjologia *(źródło wtórne)*
- Hellard P. i in. (2006), J Sports Sci: krytyka modelu Banistera, duża niepewność parametrów *(źródło wtórne)*

**Ograniczenia.**

- model nie przewiduje wyniku ani urazu pojedynczej osoby
- stałe czasowe są takie same dla wszystkich, choć u ludzi różnią się kilkukrotnie
- progi opisu świeżości (−30, −10, 5, 15) są umową BiegaMy
- wartości nie są liczone przy ciszy ponad 14 dni, historii krótszej niż 42 dni i brakach w danych

**Funkcje, które z niej korzystają.** `obciazenie`

## Monotonia tygodnia (`monotonia`)

**Wzór.** monotonia = średnia dzienna ÷ odchylenie standardowe dziennych punktów z 7 dni (ograniczona do 4); „strain” = suma × monotonia

**Zakres zastosowania.** opis zróżnicowania tygodnia

**Źródła.**

- Foster C. (1998). Monitoring training in athletes with reference to overtraining syndrome. Med Sci Sports Exerc 30(7):1164–1168: definicje monotonii i „strain” *(rekord wydawcy)*
- próg 2,0 jako granica „mało zróżnicowanego tygodnia” *(niepotwierdzone w źródle)*

**Ograniczenia.**

- praca Fostera dotyczyła zespołu przetrenowania i chorób, nie urazów; progi były indywidualne
- próg 2 jest umową: w pracy źródłowej nie znaleziono go jako wartości ogólnej
- przy niemal jednakowych dniach wartość rośnie bez ograniczeń, stąd obcięcie do 4
- One porównuje z progiem wartość zaokrągloną do 0,1 (zgłoszone: SB2-01)

**Funkcje, które z niej korzystają.** `obciazenie`

## Szybki wzrost kilometrów (`wzrost`)

**Wzór.** sygnał, gdy kilometry z 7 dni przekraczają 1,3 × średnia z czterech poprzednich tygodni (przy średniej od 10 km)

**Zakres zastosowania.** opis zmiany objętości

**Źródła.**

- próg 1,3 i podstawa 10 km *(umowa BiegaMy)*
- Gabbett T.J. (2016). The training–injury prevention paradox. Br J Sports Med 50(5):273–280.; przedział 0,8–1,3 („sweet spot”) i granica 1,5 („danger zone”) są we fragmentach pracy widocznych w wyszukiwarce; pełnego tekstu nie czytano *(fragment wyszukiwarki)*
- Impellizzeri F.M. i in. (2020). Acute:chronic workload ratio: conceptual issues and fundamental pitfalls. Int J Sports Physiol Perform 15:907–913: brak dowodu przyczynowego *(rekord wydawcy)*
- Buist I. i in. (2008). Am J Sports Med 36(1):33–39: program ze stopniowym wzrostem około 10% tygodniowo nie zmniejszył liczby urazów u początkujących *(rekord wydawcy)*
- Nielsen R.O. i in. (2014). J Orthop Sports Phys Ther 44(10):739–747: związek szybkiego wzrostu dystansu z urazami zależny od rodzaju urazu, bez jednego progu *(rekord wydawcy)*

**Ograniczenia.**

- to nie jest próg bezpieczeństwa: badania nie dają progu, który przewiduje uraz u pojedynczej osoby
- sygnał nie pojawia się, gdy w którymś z czterech tygodni nie było biegu

**Funkcje, które z niej korzystają.** brak

## Prognoza wyniku (`prognoza`)

**Wzór.** T₂ = T₁ × (D₂ ÷ D₁)^k; przedział dla k = 1,06 i k = 1,091 (dystans do 2,2 raza inny) albo k = 1,15 (do 5 razy)

**Zakres zastosowania.** wynik z pełnego wysiłku, świeży (do 183 dni), z płaskiej trasy, czas od około 3,5 do 230 minut

**Źródła.**

- Riegel P.S. (1981). Athletic records and human endurance. American Scientist 69(3):285–290. PMID 7235349: prawo potęgowe dopasowane do rekordów świata, zakres 3,5–230 minut *(rekord wydawcy)*
- wykładnik 1,06: wartość spopularyzowana; w pracy z 1981 r. dopasowanie dla mężczyzn światowej klasy to około 1,077 *(niepotwierdzone w źródle)*
- dopasowanie do rekordów świata mężczyzn podawane za pracą z 1981 r.: t = 2,299 × d^1,07732 (opracowania wtórne); kalibracja w pracy Vickersa i Vertosick używa wykładnika 1,07 *(źródło wtórne)*
- Vickers A.J., Vertosick E.A. (2016). An empirical study of race times in recreational endurance runners. BMC Sports Sci Med Rehabil 8:26. doi:10.1186/s13102-016-0052-y: wzór trafny do półmaratonu, a w maratonie u połowy biegaczy rekreacyjnych daje czas o co najmniej 10 minut za szybki *(rekord wydawcy)*
- górny wykładnik 1,091 (mediana z wyników BiegaMy) i 1,15 (reguła dawnej aplikacji dla dalekiej ekstrapolacji) *(umowa BiegaMy)*

**Ograniczenia.**

- prognoza jest przedziałem i szacunkiem, nigdy obietnicą wyniku
- zakłada trening dopasowany do dystansu docelowego, płaską trasę i dobrą pogodę
- w maratonie u biegaczy rekreacyjnych wzór zwykle zawyża możliwości
- prognoza maratonu dłuższego niż 3 h 50 min wychodzi poza zakres pracy Riegela
- wynik z treningu albo z trasy z podejściami daje prognozę zaniżoną; wynik z trasy górskiej (od 30 m podejść na km) nie jest podstawą

**Funkcje, które z niej korzystają.** `prognoza`

## Rekordy (`rekordy`)

**Wzór.** najkrótszy czas całego biegu na dystansie pełnym w całych metrach albo do 2% dłuższym

**Zakres zastosowania.** cały bieg z dystansem i czasem całkowitym

**Źródła.**

- reguła One (rekordy.mjs) *(umowa BiegaMy)*

**Ograniczenia.**

- najszybszy fragment dłuższego biegu nie jest tu rekordem
- czas pochodzi z zapisu, nie z oficjalnego wyniku
- dystans z GPS bywa o 1–2% inny niż atestowana trasa
- bieżnia, World i starty treningowe nie wchodzą

**Funkcje, które z niej korzystają.** `rekordy`, `porownaj_start`, `lata_rekord`, `lata_postep`

## Realizacja planu (`realizacja`)

**Wzór.** realizacja jednostek = wykonane ÷ minione; realizacja dystansu = metry wykonane ÷ metry zaplanowane; klasy: częściowo do 70% włącznie, ponad plan od 130%

**Zakres zastosowania.** jednostki planu, które minęły

**Źródła.**

- reguły One (wykonanie.mjs, rodzaje.mjs) i ocena z wartości dokładnych (ocena.mjs) *(umowa BiegaMy)*

**Ograniczenia.**

- progi 70% i 130% są umową
- realizacja nie mówi, czy trening był dobrze dobrany ani czy trener jest zadowolony: zamiaru autora planu One nie przechowuje
- One porównuje z progami procent zaokrąglony do 0,1 (zgłoszone: XIX-02)

**Funkcje, które z niej korzystają.** `plan_wykonanie`, `ocena_wykonania`, `wyjasnij_jednostke`, `plan_trenera`, `dlaczego`

## Dryf tętna i efektywność tlenowa (`dryf`)

**Wzór.** efektywność = prędkość ÷ tętno; dryf = spadek tego stosunku między połowami biegu

**Zakres zastosowania.** biegi ciągłe od 20 minut, w podobnych warunkach

**Źródła.**

- praktyka trenerska (J. Friel, TrainingPeaks: „decoupling”, granica około 5%); autorzy sami zaznaczają brak twardej podstawy badawczej progów *(źródło wtórne)*
- Smyth B. i in. (2022). Sports Med 52(9):2283–2295: w dużej próbie maratończyków mały dryf szedł w parze z lepszym wynikiem (inna definicja niż w module) *(rekord wydawcy)*

**Ograniczenia.**

- zależy od temperatury, nawodnienia, terenu, kofeiny i błędu czujnika
- granica 5% jest umową trenerską
- moduł nie mierzy zużycia tlenu: to nie jest ekonomia biegu w sensie laboratoryjnym

**Funkcje, które z niej korzystają.** brak

## Okresy: rok, sezon, tydzień ISO, ostatnie N dni (`okresy`)

**Wzór.** rok kalendarzowy 1.01–31.12; sezon 1.11–31.10; tydzień ISO od poniedziałku, tydzień 1 zawiera pierwszy czwartek roku; ostatnie N dni = dziś i N−1 dni wstecz; bieg należy do lokalnego dnia startu

**Zakres zastosowania.** podsumowania dziennika w dowolnym okresie od 1900 do 2200 roku

**Źródła.**

- ISO 8601: numeracja tygodni (tydzień 1 zawiera 4 stycznia; rok ma 52 albo 53 tygodnie) i kalendarz gregoriański (rok przestępny: podzielny przez 4, lata setne tylko podzielne przez 400); normy nie czytano, wynik sprawdzono z biblioteką standardową Pythona (date.isocalendar) *(definicja)*
- sezon od 1 listopada: reguła One (one/rekordy.mjs); bieg przez północ liczony w całości do dnia startu: reguła One potwierdzona w raporcie RC XXVI *(umowa BiegaMy)*
- zamknięcie okresu = północ czasu Europe/Warsaw po ostatnim dniu; wpis późny = zapisany po tej chwili; bez pola zapisano przyjmuje się koniec biegu *(umowa BiegaMy)*

**Ograniczenia.**

- ostatnie 365 dni to nie rok kalendarzowy: w roku przestępnym rok ma 366 dni
- tydzień ISO z przełomu roku należy do roku, w którym leży jego czwartek, więc suma tygodni ISO nie równa się rokowi kalendarzowemu bez przycięcia
- dziennik One nie ma dziś pola zapisano (zgłoszone: SB3-02): bez niego późnego importu nie da się odróżnić od wpisu na czas
- dzień biegu zależy od strefy czasowej zapisu

**Funkcje, które z niej korzystają.** `okres_podsumowanie`, `lata_porownanie`, `lata_regularnosc`, `lata_strata`

## Porównanie rok do roku (`rokDoRoku`)

**Wzór.** okres bieżący do dziś wobec tej samej części okresu poprzedniego (ten sam dzień liczony od początku okresu); 90 dni wobec tych samych dni przesuniętych o 364 dni (52 tygodnie)

**Zakres zastosowania.** opis zmian między dwoma okresami tej samej długości

**Źródła.**

- porównanie tej samej części okresu i przesunięcie o 52 tygodnie (te same dni tygodnia); wymagane pokrycie dziennika: pierwszy zapis najpóźniej 13 dni po początku wcześniejszego okresu *(umowa BiegaMy)*
- werdykt postępu: zgodność dwóch sygnałów (najlepsze starty na tym samym dystansie; tempo biegów spokojnych z progiem 3 s/km przy tętnie nie wyższym o 3 ud./min); to heurystyka bez walidacji *(umowa BiegaMy)*

**Ograniczenia.**

- moduł nie ocenia, czy okres był lepszy: nie zna celu osoby
- więcej kilometrów nie znaczy lepiej
- pora roku wpływa na tempo i objętość; przesunięcie o 52 tygodnie ogranicza ten wpływ, ale go nie usuwa
- gdy dziennik nie obejmuje całego wcześniejszego okresu, różnica może być brakiem zapisów

**Funkcje, które z niej korzystają.** `lata_porownanie`, `lata_regularnosc`, `lata_postep`

## Zmiana tempa biegów spokojnych i współwystępujące zmiany (`wolniej`)

**Wzór.** tempo = suma czasu ÷ suma dystansu biegów spokojnych (bez bieżni) w ostatnich N dniach i w N dniach wcześniej; zmiana od 3 s/km; hipotezy: temperatura o ponad 5°C, podejścia o ponad 5 m/km, objętość albo długość biegu o ponad 20%, inne urządzenie, przerwa ponad 14 dni, niższe tętno o 3 ud./min

**Zakres zastosowania.** sprawdzenie, czy osoba biega spokojne biegi wolniej, i lista zmian w danych z tego samego czasu

**Źródła.**

- progi 3 s/km, 5°C, 5 m/km, 20%, 14 dni, 3 ud./min i minimum 3 biegów spokojnych w każdym okresie: heurystyka bez walidacji *(umowa BiegaMy)*
- kierunek wpływu ciepła na wynik: Ely i in. (2007), El Helou i in. (2012) — patrz metoda „warunki”; prace dotyczą maratonów, nie biegów spokojnych *(fragment wyszukiwarki)*

**Ograniczenia.**

- współwystępowanie nie jest przyczyną: każda taka zmiana jest podawana jako hipoteza
- biegi spokojne rozpoznaje się po rodzaju wpisanym w dzienniku
- samopoczucia, snu, wiatru i nawierzchni nie ma w danych
- moduł nie ocenia zdrowia i nie wiąże wolniejszego tempa z chorobą ani przetrenowaniem

**Funkcje, które z niej korzystają.** `lata_wolniej`, `lata_postep`

## Rekord a wynik na tej samej trasie (`rekordTrasa`)

**Wzór.** rekord: najkrótszy czas startu na dystansie z listy (od pełnego dystansu do 2% ponad) — życiowy, roku kalendarzowego, sezonu; ta sama trasa: ta sama nazwa bez roku i dystans zmierzony różny najwyżej o 2%

**Zakres zastosowania.** starty zapisane w dzienniku One

**Źródła.**

- zakres dystansu rekordu i klasy wyników (zawody, trening, bieżnia): reguła One (one/rekordy.mjs) *(umowa BiegaMy)*
- rozpoznanie trasy po nazwie i dystansie: heurystyka; moduł nie porównuje śladów GPS ani profilu *(umowa BiegaMy)*

**Ograniczenia.**

- rekord dotyczy tylko zapisów w dzienniku: wcześniejszych startów i czasów oficjalnych moduł nie zna
- trasa o tej samej nazwie mogła się zmienić
- zegarek mierzy dystans z błędem kilku procent, więc start tuż poniżej pełnego dystansu nie wejdzie na listę
- różnicy warunków nie przelicza się na sekundy

**Funkcje, które z niej korzystają.** `lata_rekord`

## Sezon: regularność i progresja (`sezon`)

**Wzór.** trend = nachylenie prostej najmniejszych kwadratów przez tygodniowe dystanse; zmienność = odchylenie standardowe tygodni ÷ średnia; przerwa = najwięcej kolejnych dni bez biegu

**Zakres zastosowania.** dziennik z co najmniej 8 tygodniami; biegi wiarygodne

**Źródła.**

- regresja liniowa metodą najmniejszych kwadratów i współczynnik zmienności: definicje statystyczne *(definicja)*
- okno 52 tygodni, tygodnie od poniedziałku, próg 8 biegów spokojnych na 56 dni dla trendu tempa *(umowa BiegaMy)*
- Feely C., Smyth B., Caulfield B., Lawlor A. (2023). Estimating the cost of training disruptions on marathon performance. Front Sports Act Living 4:1096124: w zapisach 292 323 biegaczy przerwy w treningu trwające 7 dni i dłużej szły w parze z czasem maratonu gorszym o 5–8% niż u tej samej osoby przy przerwach krótszych niż 7 dni; przyczyna przerwy nieznana; operacyjnej definicji przerwy nie zweryfikowano *(fragment wyszukiwarki)*

**Ograniczenia.**

- trend opisuje przeszłość: nie jest prognozą
- prosta przez tygodnie nie widzi cykli: sezon z dwoma szczytami może mieć trend bliski zera
- tempo biegów spokojnych zależy od trasy, pogody i urządzenia; jego zmiana nie dowodzi zmiany formy
- przerwa w zapisach nie musi być przerwą w bieganiu: bieg bez zegarka nie zostawia śladu
- wynik pracy o przerwach dotyczy grupy; moduł nie przelicza przerwy osoby na stratę czasu

**Funkcje, które z niej korzystają.** `lata_regularnosc`, `sezon_przeglad`, `sezon_zmiana`

## Przygotowanie do startu (`przygotowania`)

**Wzór.** 12 tygodni liczonych wstecz od startu; schodzenie = średnia tygodni 1–2 ÷ średnia trzech największych tygodni 3–12

**Zakres zastosowania.** starty z dziennika, które mają co najmniej 84 dni wcześniejszych zapisów; krótszy dziennik daje wynik częściowy

**Źródła.**

- długość bloku 84 dni i miara schodzenia *(umowa BiegaMy)*
- Bosquet L., Montpetit J., Arvisais D., Mujika I. (2007). Effects of tapering on performance: a meta-analysis. Med Sci Sports Exerc 39(8):1358–1365: 27 ze 182 prac; największy efekt przy schodzeniu przez 2 tygodnie i zmniejszeniu objętości o 41–60% bez zmiany intensywności i częstotliwości *(fragment wyszukiwarki)*

**Ograniczenia.**

- porównanie mówi, czym różniły się przygotowania; nie mówi, która różnica wpłynęła na wynik
- metaanaliza opisuje średni efekt w badaniach zawodników: nie jest zaleceniem dla osoby i moduł nie ocenia, czy schodzenie było „dobre”
- rodzaj treningu pochodzi z oznaczenia w dzienniku, nie z analizy tętna ani tempa

**Funkcje, które z niej korzystają.** `sezon_przygotowania`

## Wynik a warunki (`warunki`)

**Wzór.** warunki porównywalne, gdy: dystans zmierzony do 1%, podejścia do 5 m/km, temperatura do 5°C, ten sam teren; tempo równoważne po płaskim = czas ÷ (dystans + 10 × podejścia)

**Zakres zastosowania.** dwa starty na tym samym dystansie (do 2%) z dystansem i czasem

**Źródła.**

- progi porównywalności i reguła 10 m za metr podejścia *(umowa BiegaMy)*
- Ely M.R., Cheuvront S.N., Roberts W.O., Montain S.J. (2007). Impact of weather on marathon-running performance. Med Sci Sports Exerc 39(3):487–493: wyniki maratonów pogarszają się stopniowo wraz ze wzrostem WBGT od 5 do 25°C, mocniej u wolniejszych biegaczy; streszczenie nie podaje jednej wartości na stopień *(fragment wyszukiwarki)*
- El Helou N. i in. (2012). Impact of environmental parameters on marathon running performance. PLoS ONE 7(5):e37407: 1 791 972 wyniki; zależność prędkości od temperatury jest krzywą z optimum zależnym od poziomu biegacza; wartości optimum i straty na stopień nie zweryfikowano *(fragment wyszukiwarki)*
- Gilgen-Ammann R., Schweizer T., Wyss T. (2020). Accuracy of distance recordings in eight positioning-enabled sport watches. JMIR Mhealth Uhealth 8(6):e17118: średni błąd bezwzględny dystansu 3,2–6,1% zależnie od zegarka (wszystkie tereny razem); zaniżenie w mieście i lesie, do 9%; na stadionie 6 z 8 zegarków lekko zawyżało *(fragment wyszukiwarki)*
- Minetti A.E. i in. (2002). Energy cost of walking and running at extreme uphill and downhill slopes. J Appl Physiol 93(3):1039–1046: koszt biegu rośnie z nachyleniem (wielomian potwierdzony w pracy Minettiego i Paveiego z 2018 r.) *(źródło wtórne)*

**Ograniczenia.**

- moduł nie przelicza temperatury na sekundy: literatura nie daje jednej wartości na stopień, a efekt zależy od poziomu biegacza i wilgotności
- temperatura w zapisie pochodzi z urządzenia albo wpisu: to nie jest WBGT
- próg 1% dla dystansu jest węższy niż typowy błąd zegarka (kilka procent): różnica „dystansu zmierzonego” może być błędem pomiaru, a nie inną trasą
- wiatr, nawierzchnia, tłok i samopoczucie nie są w danych
- reguła 10 m jest ostrożniejsza niż literatura i nie liczy zbiegów: tempo równoważne służy do pokazania kierunku, nie do rankingu wyników

**Funkcje, które z niej korzystają.** `lata_rekord`, `sezon_starty`

## Odchylenia od planu i ich przyczyny w danych (`odchylenia`)

**Wzór.** jednostka: zgodnie (ponad 70% i poniżej 130% celu), częściowo (do 70% włącznie), ponad plan (od 130%), niewykonana; przyczyna = fakt z danych w tym samym dniu albo oknie

**Zakres zastosowania.** jednostki planu, które minęły; starty z planu nie są rozliczane

**Źródła.**

- progi 70% i 130% (reguły One) na wartości dokładnej; okna: zgłoszenie do 2 dni wstecz, przeniesienie o 1 dzień, start do 2 dni; przerwa w bieganiu dłuższa niż 14 dni jest liczona osobno jako opis danych, nie przyczyna *(umowa BiegaMy)*
- raporty Wicedyrektora RC XIX (XV-02, XV-03, XIX-02) i RC XXIV (XXIV-01): realizacja jednostek osobno od dystansu, data biegu osobno od daty wpisu, wartość dokładna na progu, biegi sprzed zgody poza widokiem trenera *(umowa BiegaMy)*

**Ograniczenia.**

- współwystępowanie nie jest przyczyną: moduł mówi „w danych jest”, nie „dlatego”
- powodu, którego nikt nie zapisał, moduł nie zna: nazywa to „brak przyczyny w danych”
- zgłoszenie z dziennika odczuć jest faktem o danych, używanym tylko przy zgodzie na dane o zdrowiu; nie jest oceną zdrowia
- bieg wykonany innego dnia niż plan liczy się jako przeniesienie tylko o jeden dzień i tylko w dniu bez innej jednostki

**Funkcje, które z niej korzystają.** `lata_strata`, `sezon_przygotowania`, `sezon_odchylenia`, `sezon_gdyby`

## Wiarygodność zapisów (`wiarygodnosc`)

**Wzór.** wykluczenie: tempo poza 2:00–20:00/km (do 400 m od 1:30/km), czas ruchu dłuższy od całkowitego o ponad 1 s, zerowy dystans albo czas, nakładanie się zapisów z jednego urządzenia; oznaczenie: tętno poza 30–230, ponad 300 m podejść na km, wpis ręczny, wpis po 48 h, bieg bez dystansu

**Zakres zastosowania.** każdy zapis biegu w dzienniku

**Źródła.**

- progi wiarygodności *(umowa BiegaMy)*
- Gilgen-Ammann R., Schweizer T., Wyss T. (2020). JMIR Mhealth Uhealth 8(6):e17118: błąd dystansu zegarków 3,2–6,1%, w mieście i lesie zaniżenie do 9% *(fragment wyszukiwarki)*

**Ograniczenia.**

- progi łapią oczywistą pomyłkę zapisu, a nie błąd pomiaru rzędu kilku procent
- zapis wykluczony nie jest usuwany z dziennika: nie wchodzi tylko do analiz sezonu
- moduł nie ocenia jakości czujnika ani śladu GPS

**Funkcje, które z niej korzystają.** `okres_podsumowanie`, `sezon_przeglad`, `sezon_odchylenia`, `sezon_dane`

## Stan wiedzy o zawodniku (`stanWiedzy`)

**Wzór.** obszar jest dostępny, częściowy (z pokryciem) albo go brak (z powodem)

**Zakres zastosowania.** wybór narzędzi i treść odmowy

**Źródła.**

- reguły modułu (stan-wiedzy.mjs) na stanach One *(umowa BiegaMy)*

**Ograniczenia.**

- brak pomiaru nie jest zerem
- moduł nie ocenia jakości czujnika ani śladu GPS

**Funkcje, które z niej korzystają.** brak

