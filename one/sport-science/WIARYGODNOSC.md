# Wiarygodność: wzory, źródła, zakres i ograniczenia

Plik powstaje z rejestru metod (`metody.mjs`) poleceniem `node one/sport-science/odbior/generuj-sb2.mjs`. Nie edytuj go ręcznie.

**Jak czytać ocenę źródła.** *definicja*: wynika z definicji jednostki. *rekord wydawcy*: opis bibliograficzny i streszczenie potwierdzone w rekordzie wydawcy albo PubMed; pełnego tekstu pracy nie czytano. *źródło wtórne*: opis z opracowania. *niepotwierdzone w źródle*: liczba przypisywana pracy, której w niej nie znaleziono. *umowa BiegaMy*: decyzja produktu, nie wynik badań.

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

**Funkcje, które z niej korzystają.** `statystyki`, `tempo_treningu`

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
- Gabbett T.J. (2016). The training–injury prevention paradox. Br J Sports Med 50(5):273–280.; progów 0,8–1,3 i 1,5 nie potwierdzono w tekście pracy *(niepotwierdzone w źródle)*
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

**Funkcje, które z niej korzystają.** `rekordy`, `porownaj_start`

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

## Stan wiedzy o zawodniku (`stanWiedzy`)

**Wzór.** obszar jest dostępny, częściowy (z pokryciem) albo go brak (z powodem)

**Zakres zastosowania.** wybór narzędzi i treść odmowy

**Źródła.**

- reguły modułu (stan-wiedzy.mjs) na stanach One *(umowa BiegaMy)*

**Ograniczenia.**

- brak pomiaru nie jest zerem
- moduł nie ocenia jakości czujnika ani śladu GPS

**Funkcje, które z niej korzystają.** brak

