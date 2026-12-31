# Przewodnik autora banku pytań

Piszesz pytania, które polski biegacz (albo trener) zadaje Wiesławowi, asystentowi biegowemu. Do każdego dopisujesz, które narzędzie powinno na nie odpowiedzieć.
Dane wyłącznie zmyślone, bez nazwisk. Bez pytań o zdrowie, ból i leki.

## Zapis: jeden JSON na linię (JSONL)

{"t":"tekst pytania","ok":["najlepsze_narzedzie","inne_dopuszczalne"],"poprz":null,"kat":"parametry","styl":"zwykly","niepelne":false}

- `ok`: pierwsze narzędzie to najlepszy wybór. Kolejne wpisz tylko wtedy, gdy rozsądny człowiek uznałby je za równie dobrą pierwszą odpowiedź. Zwykle jedno, najwyżej trzy.
- Pytanie, na które żadne narzędzie nie odpowiada (pogoda, powitanie, buty, dieta, plotki, podziękowanie): `ok` = ["(katalog)"].
- `poprz`: nazwa narzędzia, które odpowiedziało w poprzedniej turze, albo null, gdy to początek rozmowy. Dopowiedzenia, korekty i zmiana tematu MUSZĄ mieć `poprz`.
- `kat`: parametry (tempo, czas, dystans, interwały, międzyczasy, przeliczenia, prognoza, przewyższenia), historia (dziennik, rekordy, plan, obciążenie, jeden trening), korekta (dopowiedzenia, poprawki, odniesienia), sezon, lata (porównania wieloletnie, postęp, regularność), poza (nic nie pasuje).
- `styl`: jeden z: zwykly, potoczny (slang, skróty myślowe, „dycha”, „połówka”, „zdechłem”), dyktowanie (błędy rozpoznawania mowy: zlepione i rozcięte słowa, liczby słowami, przekręcone wyrazy, brak interpunkcji), bezogonkow (bez polskich znaków), dopowiedzenie (bardzo krótkie, 1–5 słów, z `poprz`), zmiana_tematu (z `poprz` z zupełnie innej dziedziny niż pytanie), niepelne (brakuje danej potrzebnej do rachunku albo okresu; narzędzie i tak jest właściwe, bo samo dopyta).
- `niepelne`: true, gdy w pytaniu brakuje danej, o którą narzędzie musi dopytać.

## Granice między podobnymi narzędziami

- Rachunek na liczbach z pytania: kalkulator_tempo, _czas, _dystans, _przelicz, _miedzyczasy, _okrazenia, _interwaly_plan, _porownaj, _przewyzszenia, _sprawdz_spojnosc. Prognoza wyniku z innego wyniku albo z formy: kalkulator_prognoza.
- kalkulator_statystyki: ile biegałem w krótkim okresie (tydzień, miesiąc, ostatnie dni). okres_podsumowanie: cały rok, sezon albo podsumowanie zamkniętego okresu. Przy miesiącu i 30–90 dniach oba są dopuszczalne.
- sezon_przeglad: ogólnie „jak wygląda mój sezon”, trend i regularność w jednym. lata_regularnosc: jak ZMIENIŁA się regularność. lata_porownanie: ten rok albo sezon wobec poprzedniego. sezon_zmiana: co się zmieniło między dwoma krótszymi okresami (ostatni miesiąc wobec poprzedniego, teraz i wiosną).
- lata_postep: „czy robię postępy”, ogólnie. lata_wolniej: „czemu ostatnio wolniej”. sezon_starty: dwa starty na tym samym dystansie i warunki. rozmowa_porownaj_start: sama różnica wyniku wobec poprzedniego startu. lata_rekord: czy ten start to rekord, czy tylko dobra trasa. kalkulator_rekordy: jakie mam rekordy.
- lata_strata: gdzie i kiedy ubyło kilometrów albo dni. sezon_odchylenia: dlaczego i jak często wypadają jednostki planu. kalkulator_plan_wykonanie: ile procent planu zrobiłem w okresie. rozmowa_plan_trenera: to samo, gdy osoba mówi o planie od trenera. kalkulator_ocena_wykonania: jedna jednostka, zrobione wobec planu.
- rozmowa_dlaczego i kalkulator_wyjasnij_jednostke: po co ten trening. Są równoważne: wpisz oba.
- sezon_gdyby: „co gdyby” na dzienniku (częściej, rzadziej, bez opuszczania, krótsze biegi). rozmowa_co_gdyby: „co gdyby” na poprzednim wyliczeniu (10 sekund wolniej, 5% szybciej); wymaga `poprz` z rachunku.
- rozmowa_popraw: osoba poprawia siebie („nie, 47:40”, „chodziło mi o sezon”). kalkulator_dopowiedz: osoba dodaje albo zmienia parametr tego samego rachunku („a 5 km?”, „w 45 minut?”) albo odpowiada na pytanie zwrotne („sekundy”). rozmowa_na_kilometr, rozmowa_na_stadionie, rozmowa_do_celu: patrz opisy. Przy krótkich dopowiedzeniach można dopuścić dwa narzędzia, jeśli oba są naprawdę dobre.
- Dopowiedzenie do pytania o historię („a w zeszłym roku?” po podsumowaniu roku): to samo narzędzie co poprzednio albo rozmowa_popraw.
- kalkulator_obciazenie: forma, zmęczenie treningowe, świeżość, „czy nie za dużo”. kalkulator_tempo_treningu: tempo i postoje jednego biegu. kalkulator_interwaly_wykonanie: jak wyszły interwały z dziennika. sezon_dane: czego brakuje i co jest niewiarygodne w danych.

## Narzędzia

- kalkulator_tempo: Tempo i prędkość z dystansu i czasu. Przykład: 10 km w 46:40.
- kalkulator_czas: Czas biegu albo odcinka z dystansu i tempa. Przykład: 400 m przy 8:00 na milę.
- kalkulator_dystans: Dystans z czasu i tempa. Przykład: 45 minut po 5:30/km.
- kalkulator_przelicz: Przeliczenie jednostek: dystans (m, km, mile, okrążenia) albo tempo i prędkość (min/km, min/mi, km/h, mph, m/s). Podaj dokładnie jedno pole.
- kalkulator_miedzyczasy: Międzyczasy na dystansie: z czasu końcowego albo z tempa, co zadany odcinek (domyślnie co 1 km). Strategie inne niż równe tempo liczy wyscig.mjs.
- kalkulator_okrazenia: Liczba okrążeń, czas okrążenia i międzyczasy co okrążenie dla dystansu i tempa albo czasu.
- kalkulator_interwaly_plan: Czas odcinków, czas przerw i czas całego treningu z rozpisu interwałów. Trzy osobne liczby.
- kalkulator_interwaly_wykonanie: Wykonane interwały z dziennika: tempo powtórzeń, rozrzut, czasy odcinków, przerw i całości. Bez id i dnia: ostatni trening z odcinkami. Wymaga dziennika osoby.
- kalkulator_prognoza: Prognoza wyniku jako przedział, z założeniami. Z wyniku podanego w pytaniu (wynik i cel) albo z dziennika (bez pola wynik; wymaga danych).
- kalkulator_plan_wykonanie: Plan kontra wykonanie w okresie: realizacja jednostek i realizacja dystansu jako dwie osobne liczby, także przy wykonaniu częściowym. Wymaga dziennika osoby.
- kalkulator_statystyki: Statystyki okresu: dystans, czas całkowity i w ruchu, tempo całkowite i w ruchu, najdłuższy bieg, obciążenie. Opcjonalnie zmiana wobec poprzedniego okresu tej samej długości. Wymaga dziennika osoby.
- kalkulator_rekordy: Rekordy na dystansach z dziennika albo z rejestru rekordów One, z tempem i źródłem. Wymaga dziennika osoby.
- kalkulator_obciazenie: Obciążenie treningowe i trendy: 7 dni, 7 dni wobec czterech tygodni, zmęczenie, forma, świeżość, monotonia, trend tempa spokojnych biegów. Wymaga dziennika osoby.
- kalkulator_tempo_treningu: Tempo całkowite, tempo w ruchu i postoje jednego treningu, także przy niepełnych albo sprzecznych pomiarach. Z dnia w dzienniku (wymaga danych) albo z podanych pomiarów w metrach i sekundach.
- kalkulator_porownaj: Porównuje dwa wyniki albo dwa tempa: który szybszy i o ile. Liczy na wartościach dokładnych, więc dwa zapisy „4:40/km” mogą się różnić. Każda strona to dystans i czas albo samo tempo.
- kalkulator_przewyzszenia: Przewyższenia trasy: metry w górę na kilometr, średnie nachylenie, dystans równoważny po płaskim według umowy One (metr w górę jak 10 m), a z czasem także tempo równoważne i prędkość wznoszenia.
- kalkulator_ocena_wykonania: Ocena jednej jednostki względem planu: czy trening się odbył i ile planu zrobiono (częściowo, wykonany, ponad plan). Z liczb w pytaniu (plan i wykonanie) albo z planu osoby (dzien albo ostatnia miniona jednostka; wymaga danych).
- kalkulator_wyjasnij_jednostke: Fakty do pytań „dlaczego akurat to?”, „po co ten trening?”: cel jednostki, waga rodzaju, miejsce w tygodniu, obciążenie, a po wykonaniu realizacja. Pole nieWiadomo mówi, czego One nie wie (na przykład uzasadnienia autora planu). Bez dnia: najbliższa jednostka od dziś. Wymaga dziennika osoby.
- kalkulator_sprawdz_spojnosc: Sprawdza, czy podany dystans, czas i tempo zgadzają się ze sobą. Przy sprzeczności pokazuje, co wynika z każdej pary.
- kalkulator_dopowiedz: Dopowiedzenie do poprzedniego obliczenia albo odpowiedź na pytanie zwrotne kalkulatora. Podaje się tylko to, co osoba zmieniła albo dodała (zmiany), a liczby z poprzedniego wyniku wskazuje się nazwą (odniesienia), bez przepisywania. Poprzednie obliczenie dołącza gospodarz rozmowy.
- rozmowa_na_kilometr: Tempo na kilometr (oraz na milę i czas okrążenia) z dokładnych liczb wcześniejszego obliczenia. Dla pytań „a ile to wychodzi na kilometr?”.
- rozmowa_na_stadionie: Liczba okrążeń i czas okrążenia dla wcześniejszego obliczenia. Dla pytań „a na stadionie?”, „ile to okrążeń?”.
- rozmowa_co_gdyby: Wariant „co by było, gdyby” liczony od wyniku wcześniejszego obliczenia. Gdy osoba nie podała liczby („trochę wolniej”), nie wpisuj własnej: pomiń pole o, a narzędzie odda pytanie i trzy przykłady.
- rozmowa_popraw: Korekta wcześniejszego obliczenia: poprawiona liczba (zmiany) albo inny okres (okres: słowami albo {od, do}). Poprzednie obliczenie przestaje być ważne.
- rozmowa_do_celu: Różnica między wynikiem a celem w liczbach: tempo, czas, okrążenie. Dla pytań „co muszę poprawić?”, „ile mi brakuje?”. Bez celu oddaje pytanie; nie doradza treningu.
- rozmowa_porownaj_start: Porównanie dwóch ostatnich startów na tym samym dystansie albo wyniku z rozmowy z ostatnim startem na tym dystansie. Czasów z różnych dystansów nie porównuje. Wymaga dziennika albo planu osoby.
- rozmowa_plan_trenera: Realizacja planu ułożonego przez trenera: jednostki i dystans. Własny plan osoby nie jest tu liczony. Bez okresu liczy ostatnie 28 dni i mówi o tym. Wymaga dziennika albo planu osoby.
- rozmowa_dlaczego: Fakty do pytań „dlaczego dziś spokojnie?”, „po co ten trening?”: jednostka z dnia, jej miejsce w tygodniu i obciążenie. Zamiaru autora planu One nie przechowuje i wynik mówi to wprost. Wymaga dziennika albo planu osoby.
- sezon_przeglad: Sezon w liczbach: dystans, regularność (tygodnie z biegiem, najdłuższa przerwa, zmienność), progresja (trend tygodniowego dystansu, zmiana tempa biegów spokojnych). Bez okresu liczy ostatnie 52 tygodnie. Wymaga dziennika albo planu osoby.
- sezon_przygotowania: 12 tygodni przed startem w liczbach i porównanie z przygotowaniem do poprzedniego startu. Bez daty bierze ostatni start. Nie mówi, która różnica wpłynęła na wynik. Wymaga dziennika albo planu osoby.
- sezon_starty: Dwa starty na tym samym dystansie: różnica wyniku oraz to, czy warunki (dystans zmierzony, podejścia, temperatura, teren) były porównywalne, różne czy nieznane. Dla pytań „czy się poprawiłem?”. Wymaga dziennika albo planu osoby.
- sezon_odchylenia: Realizacja planu i odchylenia z przyczynami, które są w danych: zgłoszona niedostępność, przeniesienie na sąsiedni dzień, start, inna aktywność, zapis niewiarygodny. Reszta to „brak przyczyny w danych”. Wymaga dziennika albo planu osoby.
- sezon_zmiana: Co się zmieniło między dwoma okresami: dystans i biegi na tydzień, najdłuższy bieg, udział jakości, tempo i tętno biegów spokojnych, podejścia, realizacja planu. Bez okresów: ostatnie 28 dni wobec poprzednich 28. Wymaga dziennika albo planu osoby.
- sezon_gdyby: Rachunek „co by było, gdyby”: wariant wykonane (opuszczone jednostki planu zrobione) , czestosc (inna liczba biegów w tygodniu) albo skrocenie (krótsze biegi: procent albo doMetrow). Liczy objętość, czas i realizację, nie wynik sportowy. Wymaga dziennika albo planu osoby.
- sezon_dane: Czego w danych brakuje i co jest niewiarygodne: zapisy wykluczone i oznaczone, pokrycie pomiarów (czas ruchu, tętno, wysokość, temperatura), wpisy ręczne i dopisane po czasie. Wymaga dziennika albo planu osoby.
- okres_podsumowanie: Podsumowanie okresu: rok kalendarzowy, sezon od 1 listopada, tydzień ISO, miesiąc, ostatnie N dni albo daty. Mówi też, co dopisano i poprawiono po zamknięciu okresu. Bez okresu: bieżący rok. Wymaga dziennika albo planu osoby.
- lata_porownanie: Rok do roku albo sezon do sezonu: ten okres do dziś wobec tej samej części poprzedniego. Dystans, biegi, regularność, starty, najlepsze wyniki. Podaje miary; nie ocenia, czy rok był „lepszy”. Wymaga dziennika albo planu osoby.
- lata_regularnosc: Jak zmieniła się regularność: udział tygodni z biegiem, biegi na tydzień, najdłuższa przerwa, zmienność tygodni — teraz i w poprzednim okresie, oraz kwartał po kwartale. Wymaga dziennika albo planu osoby.
- lata_strata: Gdzie ubyło najwięcej: miesiąc o największym niedoborze wobec planu, najsłabszy miesiąc wobec typowego i najdłuższe przerwy z datami. Liczy dystans i dni, nie formę. Wymaga dziennika albo planu osoby.
- lata_wolniej: Czy biegi spokojne są ostatnio wolniejsze i co jeszcze się zmieniło (temperatura, podejścia, objętość, długość biegów, urządzenie, tętno). Zmiany współwystępujące są hipotezami, nie przyczyną. Wymaga dziennika albo planu osoby.
- lata_rekord: Czy start jest rekordem życiowym, roku albo sezonu w dzienniku, czy tylko najlepszym wynikiem na tej samej trasie, i czy warunki były porównywalne. Bez daty: ostatni start. Wymaga dziennika albo planu osoby.
- lata_postep: Czy widać postępy: wyniki startów z ostatnich 365 dni wobec wcześniejszych, tempo i tętno biegów spokojnych wobec tych samych dni rok wcześniej, dystans. Gdy sygnały są rozbieżne, mówi to wprost. Wymaga dziennika albo planu osoby.
