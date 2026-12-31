# Audyt 144 odznak BiegaMy

Stan z 31.12.2026. Reguły i katalog w mojej gałęzi są identyczne z badaną nominacją. Audyt niczego nie przyznaje i nie wprowadza nowych zasad. Każda propozycja czeka na decyzję Dyrektora.

## Wynik

| | Liczba |
|---|---|
| Odznaki w katalogu | 144 |
| Mają działającą regułę | 111 (w tym 2 wrześniowe z zamkniętym oknem) |
| Nadała baza starej aplikacji | 2 |
| Bez reguły, nikt nie może ich zdobyć | 31 |
| Da się dziś zdobyć w One | 98 |
| Mają regułę, ale One nie podaje jej danych | 11 |

Wszystkie 111 reguł sprawdziłem uruchomieniem: historia spełniająca warunek daje odznakę, historia tuż pod progiem jej nie daje. To samo zrobiłem drogą, którą One podaje dane regułom. Dane były syntetyczne, bez kont zawodników.

## Najważniejsze ustalenia

1. **One nie może przyznać 11 odznak.** Ekran podaje regułom tylko cztery liczby: wysłane pojedynki, wygrane pojedynki, znajomych i obserwowanych. Brakuje odczuć, zapisu na zawody, komentarzy, wiadomości, przyjętych zaproszeń, wieku znajomości i daty urodzin. Odznaki zdobyte w starej aplikacji przechodzą do One mimo to.
2. **Galeria One pokazuje 31 odznak, których nie da się zdobyć,** z podpisem „Brak aktywnej reguły”. Stara aplikacja je ukrywa. Zawyżają też liczbę wszystkich odznak w gablocie.
3. **13 odznak biegowych stara aplikacja daje także za rower.** One liczy tylko biegi, więc tego błędu nie ma.
4. **26 odznak tygodniowych i miesięcznych zależy od otwarcia aplikacji w tym okresie.** Kto wejdzie dopiero później, nie dostanie ich mimo spełnionego warunku.
5. **Trening siłowy i rower podtrzymują serię dni w starej aplikacji, w One nie.** Ta sama osoba może mieć w One krótszą serię.
6. **Opis i reguła mówią co innego** przy kilku odznakach, między innymi `po_kontuzji`, `pierwszy_fan` i `coach_whisperer`. Szczegóły są w tabeli.

## 31 odznak bez reguły

| Grupa | Ile | Odznaki | Co z nimi |
|---|---|---|---|
| Powtarzają działającą odznakę | 3 | `2000km_total`, `wczesny_ptak`, `sowa` | Zostawić w archiwum |
| Wystarczy sam pomiar biegu | 4 | `maratonczyk`, `poranek_5`, `noc_marathon`, `ultra_mindset` | Najłatwiejsze do uruchomienia |
| One ma dane, trzeba je podłączyć | 17 | pogoda i temperatura (6), równe tempo (2), rekord (2), wpisy (2), wiadomości (2), brawa (2), ukończone zawody (1) | Do wyboru |
| Najpierw trzeba ustalić znaczenie albo zapis | 7 | `plan_ukonczony`, `silna_glowa`, `lider`, `cytat_dnia`, trzy za wyzwania | Nie uruchamiać bez definicji |

Wśród nich są cztery pary o tym samym warunku: deszcz, mróz, rekord i szybsza druga połowa. Z każdej pary wystarczy jedna.

Według pomiaru zapisanego w starym repozytorium 7.10.2026 nikt nie miał żadnej z tych 31 odznak. Tego pomiaru nie powtarzałem.

`upal` i `silna_glowa` radzę zostawić wyłączone, bo zachęcają do biegu w upale i mimo zmęczenia. To moja opinia trenerska, a nie wynik badania.

## Decyzje dla Dyrektora

1. Czy podłączyć w One brakujące dane dla 9 z 11 odznak? Zasady zdobywania zostają te same. Dwie radzę pominąć: urodzinową i ukrytą za klikanie logo.
2. Czy ukryć w One 31 odznak bez reguły, tak jak w starej aplikacji?
3. Które z 21 możliwych odznak uruchomić? Zacząłbym od `maratonczyk`.
4. Czy odznaki tygodniowe i miesięczne mają się liczyć także po fakcie?

## Pełna tabela

<!-- tabela -->
| Id | Nazwa | Warunek z katalogu | Reguła w kodzie | Dostępna w One | Co wykazał audyt | Propozycja (do decyzji) |
|---|---|---|---|---|---|---|
| pierwszy_krok | Pierwszy krok | Zapisz pierwszy trening | zawodnik.html:15230 | tak | zgodna z opisem | bez zmian |
| wracam_do_gry | Wracam do gry | Powrót po 7 dniach przerwy | zawodnik.html:15373 | tak | zgodna z opisem | bez zmian |
| 3_z_rzedu | 3 z rzędu | 3 dni treningów z rzędu | zawodnik.html:15276 | tak | zgodna z opisem | bez zmian |
| pierwsze_10km | Pierwsze 10 km | 10 km łącznie | zawodnik.html:15233 | tak | zgodna z opisem | bez zmian |
| plan_ukonczony | Plan ukończony | Ukończ swój pierwszy plan | **brak** | nie: brak reguły | Nie ustalono, kiedy plan jest ukończony. | Najpierw ustalić, jaka część planu wystarcza. |
| streak_7 | Streak 7 | 7 dni treningów z rzędu | zawodnik.html:15277 | tak | zgodna z opisem | bez zmian |
| streak_30 | Streak 30 | 30 dni treningów z rzędu | zawodnik.html:15278 | tak | zgodna z opisem | bez zmian |
| streak_100 | Streak 100 | 100 dni treningów z rzędu | zawodnik.html:15279 | tak | zgodna z opisem | bez zmian |
| nie_zatrzymuje | Nie zatrzymuję się | 10 zapisanych treningów | zawodnik.html:15280 | tak | zgodna z opisem | bez zmian |
| rutyna_mistrza | Rutyna mistrza | 4 treningi/tydzień przez 4 tygodnie | zawodnik.html:15595 | tak | zgodna z opisem | bez zmian |
| dystans_50 | 50 km | 50 km łącznie | zawodnik.html:15234 | tak | zgodna z opisem | bez zmian |
| dystans_100 | 100 km | 100 km łącznie | zawodnik.html:15235 | tak | zgodna z opisem | bez zmian |
| dystans_250 | 250 km | 250 km łącznie | zawodnik.html:15236 | tak | zgodna z opisem | bez zmian |
| dystans_500 | 500 km | 500 km łącznie | zawodnik.html:15237 | tak | zgodna z opisem | bez zmian |
| dystans_1000 | 1000 km | 1000 km łącznie | zawodnik.html:15238 | tak | zgodna z opisem | bez zmian |
| dystans_2000 | 2000 km | 2000 km łącznie | zawodnik.html:15239 | tak | zgodna z opisem | bez zmian |
| dystans_5000 | 5000 km — LEGEND | 5000 km łącznie | zawodnik.html:15240 | tak | zgodna z opisem | bez zmian |
| tempo_killer | Tempo killer | Ukończ trening tempowy | zawodnik.html:15265 | tak | zgodna z opisem | bez zmian |
| interwalowiec | Interwałowiec | 5 treningów interwałowych | zawodnik.html:15266 | tak | zgodna z opisem | bez zmian |
| nowy_rekord | Nowy rekord | Pobij rekord życiowy | **brak** | nie: brak reguły | Obie mają ten sam warunek. One ma rekordy z podziałem na zawody, trening i bieżnię. | Uruchomić najwyżej jedną z pary, najlepiej „nowy_rekord”; drugą zostawić w archiwum. Ustalić, czy tylko zawody. Pierwszy wynik nie jest poprawą. |
| negative_split | Negative split | Druga połowa szybciej | **brak** | nie: brak reguły | Obie mają ten sam warunek. One zna przebieg biegu tylko z pliku zegarka. | Uruchomić najwyżej jedną z pary, najlepiej „negative_split”; drugą zostawić w archiwum. Tylko biegi z przebiegiem z zegarka. |
| nocny_wojownik | Nocny wojownik | Trening po 22:00 (z zegarka) | zawodnik.html:15366 | tak | Liczy się od 22:00 do 1:59. Trening o 0:30 daje też „early_bird”. | Do decyzji, czy trening o 0:30 ma dawać obie. |
| early_bird | Early bird | Trening przed 6:00 (z zegarka) | zawodnik.html:15367 | tak | Liczy się od północy. Trening o 0:30 daje też „nocny_wojownik”. | Do decyzji, czy trening o 0:30 ma dawać obie. |
| nie_ma_wymowek | Nie ma wymówek | Trening w deszczu | **brak** | nie: brak reguły | Obie mają ten sam warunek. One ma pogodę wpisaną przez zawodnika przy treningu. | Uruchomić najwyżej jedną z pary, najlepiej „deszcz”; drugą zostawić w archiwum. |
| lodowy_biegacz | Lodowy biegacz | Trening poniżej 0°C | **brak** | nie: brak reguły | Obie mają ten sam warunek. One ma temperaturę wpisaną przy treningu. | Uruchomić najwyżej jedną z pary, najlepiej „mroz”; drugą zostawić w archiwum. |
| silna_glowa | Silna głowa | Trening mimo zmęczenia | **brak** | nie: brak reguły | Nie ustalono, czym jest „mimo zmęczenia”. | Raczej nie uruchamiać: zachęca do biegu mimo zmęczenia. |
| bez_wymowek | Bez wymówek | 5 dni bez pominięcia | zawodnik.html:15560 | tak | zgodna z opisem | bez zmian |
| powrot_silniejszy | Powrót silniejszy | Powrót po 14 dniach przerwy | zawodnik.html:15374 | tak | zgodna z opisem | bez zmian |
| tydzien_mocy | Tydzień mocy | 3 treningi w tygodniu | zawodnik.html:15308 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| 5_dni_ruchu | 5 dni ruchu | 5 dni z treningiem w tygodniu | zawodnik.html:15309 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| weekend_runner | Weekend runner | 2 treningi w weekend | zawodnik.html:15311 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| szybki_tydzien | Szybki tydzień | 2 akcenty w tygodniu: tempo lub interwały | zawodnik.html:15318 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| interwalowy_tydz | Interwałowy tydzień | 2 treningi interwałowe | zawodnik.html:15319 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| mieszany_ogien | Mieszany ogień | Easy + tempo + interwał | zawodnik.html:15320 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| 20km_tydzien | 20 km / tydzień | 20 km w jednym tygodniu | zawodnik.html:15321 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| 40km_tydzien | 40 km / tydzień | 40 km w jednym tygodniu | zawodnik.html:15322 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| 60km_tydzien | 60 km / tydzień | 60 km w jednym tygodniu | zawodnik.html:15323 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| 80km_tydzien | 80+ km / tydzień | 80 km w jednym tygodniu | zawodnik.html:15324 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| bez_skipa | Bez skipa | 4 dni treningu w tygodniu, bez przerwy ponad 2 dni | zawodnik.html:15341 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| 3_dni_pod_rzad | 3 dni pod rząd | 3 dni treningów z rzędu | zawodnik.html:15331 | tak | Ten sam warunek co „3_z_rzedu”. Tylko gdy otworzysz aplikację w tym okresie. | Zostawić zdobyte. Do decyzji, czy w One pokazywać obie. |
| forma_rosnie | Forma rośnie | 4 treningi w tygodniu | zawodnik.html:15310 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| 50km_miesiaca | 50 km miesiąca | 50 km w jednym miesiącu | zawodnik.html:15352 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| 100km_miesiaca | 100 km miesiąca | 100 km w jednym miesiącu | zawodnik.html:15354 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| 200km_miesiaca | 200 km miesiąca | 200 km w jednym miesiącu | zawodnik.html:15357 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| 300km_miesiaca | 300+ km miesiąca | 300 km w jednym miesiącu | zawodnik.html:15358 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| 15_treningow | 15 treningów | 15 treningów w miesiącu | zawodnik.html:15359 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| 20_treningow | 20 treningów | 20 treningów w miesiącu | zawodnik.html:15360 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| 25_treningow | 25 treningów | 25 treningów w miesiącu | zawodnik.html:15361 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| maraton_m | Maraton miesiąca | 42 km łącznie w miesiącu | zawodnik.html:15351 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| ultra_m | Ultra miesiąca | 150 km w miesiącu | zawodnik.html:15355 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| pierwszy_koment | Pierwszy komentarz | Napisz swój pierwszy komentarz | zawodnik.html:15403 | nie: One nie podaje regułom danych (komentarz do treningu) | zgodna z opisem | Podłączyć dane w One, reguła bez zmian. Najpierw ustalić, co w One jest komentarzem do treningu. |
| motywator | Motywator | 10 reakcji od innych | **brak** | nie: brak reguły | One ma jeden rodzaj reakcji: brawo. Różni je tylko próg 10 i 20. | Można uruchomić po podłączeniu liczby braw od innych. |
| lider | Lider | Top tygodnia | **brak** | nie: brak reguły | Nie ustalono, w czym i wśród kogo. One nie ma tygodniowego rankingu. | Najpierw ustalić ranking albo zostawić w archiwum. |
| wsparcie | Wsparcie | 20 lajków od innych | **brak** | nie: brak reguły | One ma jeden rodzaj reakcji: brawo. Różni je tylko próg 10 i 20. | Można uruchomić po podłączeniu liczby braw od innych. |
| bez_dnia_przerwy | Bez dnia przerwy 30 | 30 dni bez przerwy | zawodnik.html:15378 | tak | Ten sam warunek co „streak_30”. | Zostawić zdobyte. Do decyzji, czy w One pokazywać obie. |
| ultra_mindset | Ultra mindset | 6h biegu / ultra | **brak** | nie: brak reguły | Opis podaje dwa warunki: 6 godzin albo ultra. Ultra ma już własną odznakę. | Można uruchomić jako bieg od 6 godzin. |
| granice | Granice nie istnieją | 250 km w miesiącu | zawodnik.html:15356 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| swiateczny | Świąteczny biegacz | Trening w Święta | zawodnik.html:15390 | tak | zgodna z opisem | bez zmian |
| nowy_rok | Nowy rok — nowy ja | Trening 1 stycznia | zawodnik.html:15393 | tak | zgodna z opisem | bez zmian |
| letnia_forma | Letnia forma | Trening w lecie | zawodnik.html:15392 | tak | zgodna z opisem | bez zmian |
| zimowy_wojownik | Zimowy wojownik | Trening zimą | zawodnik.html:15391 | tak | zgodna z opisem | bez zmian |
| 7_dni_challenge | 7 dni challenge | 7 dni bez przerwy | zawodnik.html:15396 | tak | Ten sam warunek co „streak_7”. | Zostawić zdobyte. Do decyzji, czy w One pokazywać obie. |
| 14_dni_challenge | 14 dni challenge | 14 dni bez przerwy | zawodnik.html:15397 | tak | zgodna z opisem | bez zmian |
| 30_dni_challenge | 30 dni challenge | 30 dni bez przerwy | zawodnik.html:15398 | tak | Ten sam warunek co „streak_30”. | Zostawić zdobyte. Do decyzji, czy w One pokazywać obie. |
| sub_5min_km | Sub 5:00/km | Trening ze średnim tempem poniżej 5:00/km | zawodnik.html:15529 | tak | zgodna z opisem | bez zmian |
| sub_4min_km | Sub 4:00/km | Trening ze średnim tempem poniżej 4:00/km | zawodnik.html:15530 | tak | zgodna z opisem | bez zmian |
| sub_3_30_km | Sub 3:30/km | Trening ze średnim tempem poniżej 3:30/km | zawodnik.html:15531 | tak | zgodna z opisem | bez zmian |
| tempo_negatyw | Negative split | Druga połowa szybsza od pierwszej | **brak** | nie: brak reguły | Obie mają ten sam warunek. One zna przebieg biegu tylko z pliku zegarka. | Uruchomić najwyżej jedną z pary, najlepiej „negative_split”; drugą zostawić w archiwum. Tylko biegi z przebiegiem z zegarka. |
| mistrz_tempa | Mistrz tempa | 5 treningów tempo w miesiącu | zawodnik.html:15605 | tak | zgodna z opisem | bez zmian |
| pierwsza_5tka | Pierwsza piątka | Pierwsze 5 km w jednym treningu | zawodnik.html:15501 | tak | zgodna z opisem | bez zmian |
| dwucyfrowy | Dwucyfrowy | Pierwszy bieg 10 km+ | zawodnik.html:15502 | tak | zgodna z opisem | bez zmian |
| half_marathon | Półmaratończyk | 21 km w jednym treningu | zawodnik.html:15503 | tak | zgodna z opisem | bez zmian |
| maratonczyk | Maratończyk | 42 km w jednym treningu | **brak** | nie: brak reguły | Zatrzymana świadomie z powodu braku grafiki i polskiego znaku w dawnym id. Id już poprawiono. | Najprostsza do uruchomienia: bieg od 42 km albo 42,195 km, do wyboru. Potrzebna grafika. |
| ultra | Ultra | 50 km+ w jednym treningu | zawodnik.html:15504 | tak | zgodna z opisem | bez zmian |
| 2000km_total | 2000 km | 2000 km łącznie | **brak** | nie: brak reguły | Ten sam warunek co działająca „dystans_2000”. | Nie uruchamiać. Zostawić w archiwum. |
| wczesny_ptak | Wczesny ptak | Trening przed 6:00 | **brak** | nie: brak reguły | Ten sam warunek co działająca „early_bird”. | Nie uruchamiać. Zostawić w archiwum. |
| sowa | Sowa | Trening po 22:00 | **brak** | nie: brak reguły | Ten sam warunek co działająca „nocny_wojownik”. | Nie uruchamiać. Zostawić w archiwum. |
| poranek_5 | Poranek | 5 treningów przed 7:00 | **brak** | nie: brak reguły | Godzina jest pewna tylko z zegarka. Wpis ręczny dostaje umowną godzinę. | Można uruchomić z godziny zegarka. |
| noc_marathon | Nocny maratończyk | 10 treningów po 22:00 | **brak** | nie: brak reguły | Godzina jest pewna tylko z zegarka. Nazwa mówi „maratończyk”, warunek dotyczy 10 treningów. | Można uruchomić z godziny zegarka. |
| mroz | Lodowate stopy | Trening w temp. poniżej 0°C | **brak** | nie: brak reguły | Obie mają ten sam warunek. One ma temperaturę wpisaną przy treningu. | Uruchomić najwyżej jedną z pary, najlepiej „mroz”; drugą zostawić w archiwum. |
| upal | Wojownik upału | Trening w temp. powyżej 30°C | **brak** | nie: brak reguły | One ma temperaturę wpisaną przy treningu. | Raczej nie uruchamiać: zachęca do biegu w upale. |
| deszcz | Deszczowy bohater | Trening w deszczu | **brak** | nie: brak reguły | Obie mają ten sam warunek. One ma pogodę wpisaną przez zawodnika przy treningu. | Uruchomić najwyżej jedną z pary, najlepiej „deszcz”; drugą zostawić w archiwum. |
| snieg | Śnieżny żołnierz | Trening w śniegu | **brak** | nie: brak reguły | One ma pogodę wpisaną przy treningu. | Można uruchomić z pogody wpisanej przez zawodnika. |
| pierwszy_kumpel | Pierwszy kumpel | Pierwsza zaakceptowana znajomość | zawodnik.html:15612 | tak | zgodna z opisem | bez zmian |
| krag_5 | Krąg 5 | 5 znajomych | zawodnik.html:15613 | tak | zgodna z opisem | bez zmian |
| krag_25 | Krąg 25 | 25 znajomych | zawodnik.html:15614 | tak | zgodna z opisem | bez zmian |
| krag_50 | Krąg 50 | 50 znajomych | zawodnik.html:15615 | tak | zgodna z opisem | bez zmian |
| pierwsza_wiad | Pierwsza wiadomość | Pierwsza wiadomość do trenera | **brak** | nie: brak reguły | One ma rozmowy z trenerem. | Można uruchomić po podłączeniu liczby własnych wiadomości, bez treści. |
| gadula | Gaduła | 100 wiadomości łącznie | **brak** | nie: brak reguły | One ma rozmowy z trenerem. | Można uruchomić po podłączeniu liczby własnych wiadomości, bez treści. |
| pierwszy_post | Pierwszy post | Dodaj pierwszy post na profilu | **brak** | nie: brak reguły | One ma wpisy w społeczności. | Można uruchomić po podłączeniu wpisów. |
| 10_postow | 10 postów | 10 postów na profilu | **brak** | nie: brak reguły | One ma wpisy w społeczności. | Można uruchomić po podłączeniu wpisów. |
| cytat_dnia | Filozof | Dodaj 5 cytatów | **brak** | nie: brak reguły | One nie ma cytatów dodawanych przez zawodnika. | Zostawić w archiwum. |
| tydzien_50km | Tydzień 50 km | 50 km w jednym tygodniu | zawodnik.html:15553 | tak | zgodna z opisem | bez zmian |
| tydzien_100km | Tydzień 100 km | 100 km w jednym tygodniu | zawodnik.html:15554 | tak | zgodna z opisem | bez zmian |
| tydzien_150km | Tydzień 150 km | 150 km w jednym tygodniu | zawodnik.html:15555 | tak | zgodna z opisem | bez zmian |
| streak_50 | Streak 50 | 50 dni z rzędu | zawodnik.html:15561 | tak | zgodna z opisem | bez zmian |
| streak_365 | Rok bez przerwy | 365 dni z rzędu | zawodnik.html:15562 | tak | zgodna z opisem | bez zmian |
| 4_w_tygodniu | 4 razy w tygodniu | 4 treningi w jednym tygodniu | zawodnik.html:15556 | tak | Ten sam warunek co „forma_rosnie”. | Zostawić zdobyte. Do decyzji, czy w One pokazywać obie. |
| 6_w_tygodniu | 6 razy w tygodniu | 6 treningów w jednym tygodniu | zawodnik.html:15557 | tak | zgodna z opisem | bez zmian |
| po_kontuzji | Phoenix | Powrót po 30 dniach przerwy | zawodnik.html:15585 | tak | Opis mówi o 30 dniach przerwy, reguła daje ją po 29 dniach bez treningu. | Poprawić opis albo próg. |
| kiepski_dzien | Mimo wszystko | Trening po oznaczeniu nastroju jako "źle" | zawodnik.html:15574 | nie: One nie podaje regułom danych (odczucie po treningu) | zgodna z opisem | Podłączyć dane w One, reguła bez zmian. Odczucie zostaje prywatne. |
| 7_usmiechow | Optymista | 7 treningów z nastrojem "dobrze" | zawodnik.html:15575 | nie: One nie podaje regułom danych (odczucie po treningu) | zgodna z opisem | Podłączyć dane w One, reguła bez zmian. Odczucie zostaje prywatne. |
| pierwsze_wyzwanie | Pierwsze wyzwanie | Ukończ pierwsze wyzwanie | **brak** | nie: brak reguły | One pokazuje bieżące wyzwania tygodnia i miesiąca, ale nie zapisuje, ile ich ukończono. | Najpierw zapis ukończonych wyzwań, potem reguła. |
| 5_wyzwan | Łowca wyzwań | Ukończ 5 wyzwań | **brak** | nie: brak reguły | One pokazuje bieżące wyzwania tygodnia i miesiąca, ale nie zapisuje, ile ich ukończono. | Najpierw zapis ukończonych wyzwań, potem reguła. |
| 10_wyzwan | Mistrz wyzwań | Ukończ 10 wyzwań | **brak** | nie: brak reguły | One pokazuje bieżące wyzwania tygodnia i miesiąca, ale nie zapisuje, ile ich ukończono. | Najpierw zapis ukończonych wyzwań, potem reguła. |
| 100km_wrzesien_2026 | 100 km dla Kasi | 100 km między 1 a 20 września 2026 | zawodnik.html:15254 | tylko historia, okno zamknięte 20.09.2026 | zgodna z opisem | bez zmian |
| razem_wrzesien_2026 | Razem | Przebiegnij choć 1 km dla Kasi | zawodnik.html:15254 | tylko historia, okno zamknięte 20.09.2026 | zgodna z opisem | bez zmian |
| pierwszy_start | Pierwszy start | Zapisz się na pierwsze zawody | zawodnik.html:15621 | nie: One nie podaje regułom danych (zapis na zawody) | zgodna z opisem | Podłączyć dane w One, reguła bez zmian. Źródło: starty zawodnika. |
| 5_startow | Bywalec startów | Ukończ 5 zawodów | **brak** | nie: brak reguły | Stara aplikacja znała tylko zapisy. One ma stan „ukończenie” dla startów z historii. | Można uruchomić dla startów z potwierdzonym ukończeniem. |
| pb_run | Nowy rekord | Pobicie życiówki | **brak** | nie: brak reguły | Obie mają ten sam warunek. One ma rekordy z podziałem na zawody, trening i bieżnię. | Uruchomić najwyżej jedną z pary, najlepiej „nowy_rekord”; drugą zostawić w archiwum. Ustalić, czy tylko zawody. Pierwszy wynik nie jest poprawą. |
| gorace_tempo | Gorące tempo | Bieg 5+ km poniżej 5:00/km | zawodnik.html:15422 | tak | Stara aplikacja daje ją też za rower. One liczy tylko biegi. | W starej aplikacji ograniczyć regułę do biegów. |
| sub_25 | Sub-25 | 5 km poniżej 25 minut | zawodnik.html:15431 | tak | Stara aplikacja daje ją też za rower. Liczy się tylko trening od 5 do 5,99 km: 10 km w 40 minut jej nie da. | Ograniczyć do biegów. Do decyzji, czy liczyć 5 km wewnątrz dłuższego biegu. |
| sub_50 | Sub-50 | 10 km poniżej 50 minut | zawodnik.html:15438 | tak | Stara aplikacja daje ją też za rower. Liczy się tylko trening od 10 do 10,99 km. | Ograniczyć do biegów. Do decyzji, czy liczyć 10 km wewnątrz dłuższego biegu. |
| sub_2 | Sub-2 | Półmaraton poniżej 2 godzin | zawodnik.html:15445 | tak | Liczy się tylko bieg od 21 do 22,09 km. | bez zmian |
| sub_4 | Sub-4 | Maraton poniżej 4 godzin | zawodnik.html:15452 | tak | Stara aplikacja daje ją też za rower. Liczy się tylko trening od 42 do 43,69 km. | W starej aplikacji ograniczyć regułę do biegów. |
| maszyna_biegania | Maszyna do biegania | 10 treningów < 5:00/km | zawodnik.html:15459 | tak | Stara aplikacja daje ją też za rower. One liczy tylko biegi. | W starej aplikacji ograniczyć regułę do biegów. |
| pierwszy_fan | Pierwszy fan | Pierwszy follow | zawodnik.html:15701 | tak | Nazwa sugeruje, że ktoś obserwuje Ciebie. Reguła daje ją, gdy Ty obserwujesz kogoś. | Poprawić opis: zacznij kogoś obserwować. |
| stary_druh | Stary druh | 1 rok obserwacji znajomego | zawodnik.html:15721 | nie: One nie podaje regułom danych (wiek znajomości) | zgodna z opisem | Podłączyć dane w One, reguła bez zmian. One zna datę znajomości. |
| coach_whisperer | Coach Whisperer | 50 wiadomości do trenera | zawodnik.html:15730 | nie: One nie podaje regułom danych (liczba wiadomości do trenera) | Opis mówi o wiadomościach do trenera, reguła liczy całą rozmowę, także odpowiedzi trenera. | Podłączyć dane w One, reguła bez zmian. Liczyć tylko własne wiadomości albo poprawić opis. |
| spam_friend | Spam Friend | 100 wiadomości do znajomego | zawodnik.html:15743 | nie: One nie podaje regułom danych (liczba wiadomości do jednej osoby) | zgodna z opisem | Podłączyć dane w One, reguła bez zmian. Sama liczba, bez treści. |
| pliszka | Pliszka | Pierwsza akceptacja zaproszenia | zawodnik.html:15710 | nie: One nie podaje regułom danych (przyjęte zaproszenia) | zgodna z opisem | Podłączyć dane w One, reguła bez zmian. One zna przyjęte zaproszenia. |
| pierwszy_pojedynek | Pierwszy pojedynek | Wyzwij znajomego 1v1 | zawodnik.html:13827 | tak | zgodna z opisem | bez zmian |
| zwyciezca_pojedynku | Zwycięzca pojedynku | Wygraj 1v1 | zawodnik.html:13668 | tak | zgodna z opisem | bez zmian |
| mistrz_pojedynkow | Mistrz pojedynków | Wygraj 10 razy 1v1 | zawodnik.html:13672 | tak | zgodna z opisem | bez zmian |
| maraton_dni | Maraton dni | 1 trening dziennie 26 dni | zawodnik.html:15463 | tak | zgodna z opisem | bez zmian |
| mr_13 | Mr/Ms 13 (ukryta) | 13 km w piątek 13. | zawodnik.html:15469 | tak | Stara aplikacja daje ją też za rower. One liczy tylko biegi. | W starej aplikacji ograniczyć regułę do biegów. |
| pi_day | Pi day (ukryta) | 3.14 km dokładnie | zawodnik.html:15474 | tak | Stara aplikacja daje ją też za rower. One liczy tylko biegi. | W starej aplikacji ograniczyć regułę do biegów. |
| maraton_tygodnia | Maraton tygodnia | 42 km w tygodniu | zawodnik.html:15476 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| polmaraton_tydz | Półmaratoński tydzień | 21 km w tygodniu | zawodnik.html:15478 | tak | Tylko gdy otworzysz aplikację w tym okresie. | bez zmian |
| setka_dokladna | Setka (ukryta) | Dokładnie 100 km łącznie ±0.5 | zawodnik.html:15480 | tak | Tylko gdy otworzysz aplikację przy sumie od 99,5 do 100,5 km. Kto przeskoczy, nie dostanie jej nigdy. | Do decyzji: zostawić jako rzadką albo sprawdzać całą historię. |
| easy_rider | Easy Rider | 20 treningów typu "Spokojny" | zawodnik.html:15483 | tak | zgodna z opisem | bez zmian |
| rakieta | Rakieta | Szybsze tempo niż w poprzednim tygodniu | zawodnik.html:15641 | tak | Stara aplikacja daje ją też za rower. One liczy tylko biegi. Tylko gdy otworzysz aplikację w tym okresie. | W starej aplikacji ograniczyć regułę do biegów. |
| czterolistna_koniczyna | Czterolistna koniczyna (ukryta) | 4 treningi 4 dni z rzędu | zawodnik.html:15643 | tak | zgodna z opisem | bez zmian |
| solo_artist | Solo Artist | Trening dłuższy niż 2 godziny | zawodnik.html:15650 | tak | zgodna z opisem | bez zmian |
| tylko_jeden | Tylko jeden (ukryta) | Trening dokładnie 1 km | zawodnik.html:15655 | tak | Opis mówi „dokładnie”, reguła przyjmuje od 0,95 do 1,05 km. | Poprawić opis: około 1 km. |
| dzien_kobiet | Dzień Kobiet (ukryta) | Bieg 8 marca | zawodnik.html:15660 | tak | Stara aplikacja daje ją też za rower. One liczy tylko biegi. | W starej aplikacji ograniczyć regułę do biegów. |
| walentynki_solo | Walentynki solo (ukryta) | Bieg 14 lutego | zawodnik.html:15665 | tak | Stara aplikacja daje ją też za rower. One liczy tylko biegi. | W starej aplikacji ograniczyć regułę do biegów. |
| urodzinowy_run | Urodzinowy run (ukryta) | Bieg w dniu urodzin | zawodnik.html:15675 | nie: One nie podaje regułom danych (data urodzin) | Stara aplikacja daje ją też za rower. One liczy tylko biegi. | One nie zna daty urodzin. Nie zbierać jej tylko dla odznaki: zostawić zdobyte. |
| easter_egg | Easter Egg (ukryta) | Kliknij logo BiegaMy 7 razy w 5 sekund | zawodnik.html:13858 | nie: One nie podaje regułom danych (kliknięcia logo) | zgodna z opisem | One celowo odrzuca to polecenie. Zostawić zdobyte. |
| pierwsza_z_pierwszych | Pierwsza z pierwszych (ukryta) | Konto z pierwszych miesięcy BiegaMy | nadaje baza | tylko przeniesiona ze starej aplikacji | Przyznana jednorazowo w bazie starej aplikacji. | bez zmian |
| pionier_biegamy | Pionier BiegaMy (ukryta) | Konto założone w 2026 — pierwszym roku BiegaMy | nadaje baza | tylko przeniesiona ze starej aplikacji | Przyznana jednorazowo w bazie starej aplikacji. Brak grafiki. | bez zmian |
| wieczny_optymista | Wieczny optymista (ukryta) | 10 treningów oznaczonych "good feel" | zawodnik.html:15682 | nie: One nie podaje regułom danych (odczucie po treningu) | zgodna z opisem | Podłączyć dane w One, reguła bez zmian. Odczucie zostaje prywatne. |
| swiety_mikolaj | Święty Mikołaj (ukryta) | Bieg 6 grudnia | zawodnik.html:15687 | tak | Stara aplikacja daje ją też za rower. One liczy tylko biegi. | W starej aplikacji ograniczyć regułę do biegów. |
| dzien_biegacza | Dzień Biegacza (ukryta) | Bieg 1 czerwca | zawodnik.html:15692 | tak | Stara aplikacja daje ją też za rower. One liczy tylko biegi. | W starej aplikacji ograniczyć regułę do biegów. |
<!-- koniec tabeli -->

## Czego nie sprawdziłem

- Prawdziwych kont ani liczby osób z daną odznaką.
- Obecności grafik w internetowym magazynie.
- Wyglądu galerii na telefonie.
- Odznak akcji spoza katalogu 144 (`akcja-…`, `bieg-…`): po przeniesieniu są w historii zawodnika w One.

Powtórzenie: `TZ=Europe/Warsaw node one/sport-science/odbior/audyt-odznak.mjs`
