# Niezależne audyty Astry Cloud I i co z nich wyszło

Cztery odbiory, jeden rejestr. „Zrobione” znaczy: błąd odtworzony, poprawiony i pilnowany testem albo próbą. Czego nie da się rozstrzygnąć na Linuksie albo bez Dyrektora, stoi tu jako otwarte. Oryginalne karty zostają w gałęziach audytu i nie są częścią aplikacji.

| Odbiór | Badane wydanie | Karta |
|---|---|---|
| 1. Niezależna kontrola Grand Convergence | `11ab4418` | `codex/astra-independent-audit-grand-convergence` `66f365dc` |
| 2. Grand Inspection | `b3e3ac5f` | `codex/astra-independent-audit-gc2` `44e421dc` |
| 3. Dodatkowy odbiór Wiesława | `d27d8906` | tamże `4d4d4adf` |
| 4. Odbiór po zmianie imienia | `e55291ad` i `6ca76fa6` | tamże `4c17ada0` |

## Odbiór 1

| Nr | Ustalenie | Stan | Gdzie |
|---|---|---|---|
| GC-01 | Zestaw usterek nie dochodził do końca | zrobione. Każdy wzorzec każdego zestawu jest sprawdzany w zwykłej regresji. 26 grudnia ten test sam zatrzymał dwa nieaktualne wzorce | `one/wzorce-usterek.test.mjs` |
| GC-02 | Jedna usterka przeżywała, bo chronił drugi warunek | zrobione, mocniejsza usterka | `one/mutacje-wspolne.mjs` |
| GC-03 | Awaria przygotowania liczyła się jako wykrycie | zrobione. Dowodem jest tylko nazwany test, który zawiódł na kodzie | `one/genesis/przebieg.mjs`, `one/mutacje-dowod.test.mjs` |
| GC-04 | „Kiedy biegnę Bieg Wiosny?” dawało jutrzejszy trening | zrobione | `one/czeslaw-egzamin2.test.mjs` |
| GC-05 | Pytanie o liczbę jutrzejszych powtórzeń | zrobione | tamże |
| GC-06 | „Jak usunąć historię rozmowy?”, „Kto widzi mój plan?” | zrobione, odpowiedź prowadzi do Mojego konta | tamże |
| GC-07 | Zawroty głowy nie zatrzymywały wysiłku wprost | zrobione w kodzie. Treść zdań o objawach czeka na lekarza albo ratownika | `one/czeslaw-objawy.test.mjs` |
| GC-08 | Zajęcia prowadzone w innej roli nie stoją w kalendarzu zawodnika | **decyzja Dyrektora**: ostrzegać o kolizji między własnymi rolami czy nie | niżej |
| GC-09 | World bez karty graficznej: 8 klatek i 35 wznowień pod obciążeniem | częściowo. 9600 m przejechane w 1045 s, mediana 38 klatek. Od 26 grudnia ta karta ma własny profil obrazu, a World sam ujmuje szczegółów, zanim obraz zwolni. Pełny obraz da dopiero UHD 605 Dyrektora | `one/world`, `one/world/QA-PI.md`, `PAKIET-WINDOWS.md` |
| GC-10 | Na 390 px nie widać, w jakiej roli jesteś | zrobione. Rola stoi w całej szerokości ekranu | `one/signature.css` |
| GC-11, GC-12 | Dwie próby World zależne od obciążenia | zrobione w pomiarze. Próba notuje dystans, stan i powód pauzy przy każdym odczycie. Progu 500 ms nikt nie ruszył | `one/proba.mjs`, `one/convergence/proba-trasy.py` |
| bez numeru | Ramka gry zniknęła raz po około 285 s | **wyjaśnione i zrobione 26 grudnia**. Dwa pytania o dostęp bez odpowiedzi zamykały cały widok, także grę. Przy obciążonym komputerze wystarczało, że serwer odpowiadał za wolno | `one/world/qa/wyprawa.py` |

## Odbiór 2: Grand Inspection

| Ustalenie | Stan |
|---|---|
| P0 Reakcje na zawroty i utratę świadomości, cisza przy zdrowiu i zgodach | zrobione, `one/czeslaw-objawy.test.mjs` |
| P1 Jakość dowodu w zestawach usterek | zrobione, GC-03 |
| P1 Propozycja, której serwer potem odmawiał (403) | zrobione. Zawodnik nie dostaje propozycji zmiany treningu od trenera, tylko drogę, która mu została. Trener zmienia plan zawodnika z rozmowy, a serwer liczy zmianę na sucho, zanim o nią zapyta (`one/czeslaw-zmiany-planu.test.mjs`) |
| P1 Zespół 500 osób: zerwane połączenia, pierwsza lista 19,6 s | poprawione. 500 osób po 300 treningów: pierwszy odczyt 3,4 s, następne 0,1 s, bez zerwań |
| P1 Studio 100 klubów po 1000 klientów: jedna odpowiedź 408 przy serii rezerwacji | poprawione. 60 równoczesnych prób daje dokładnie 20 miejsc i zero błędów serwera. Te same dane po nagłym końcu procesu |
| P2 Dziewięć odmów przy budowie danych | wyjaśnione. To był konflikt przy losowaniu zajętej maszyny, serwer odmawiał słusznie. Teraz trening dostaje tylko wolna maszyna i z dziewięciu odmów zostaje najwyżej pojedyncza |
| P2 Druga lokalizacja kopii | przechodzi na tym środowisku. W środowisku autora brakowało najpewniej `rsync` |
| P1 World nie dojeżdżał do mety przy nagrywaniu | zrobione, cały odcinek do mety jest częścią próby `jedna-historia` |

### Lista użyteczności

| Przeszkoda | Stan |
|---|---|
| „Plan” i „Plan i wykonanie”, „Dziennik” i „Dziennik treningów” | pasek ma skrót tej samej nazwy, a menu i nagłówek pełną |
| Kuchnia, Jedzenie i Dziennik żywieniowy | jedno słowo „Żywienie” w pasku, a „Jedzenie” mówi, czym jest, i prowadzi do dziennika |
| „Mój dzień” otwierał „Mój tydzień” | zrobione, każdy ekran ma swoją nazwę |
| Kalendarz pokazywał inny zakres niż plan, wyglądał na pusty i miał obcy styl | zrobione 26 grudnia. Zawodnik i trener mają ten sam wspólny kalendarz |
| Niedozwolona propozycja bez wyjścia | zrobione, patrz wyżej |
| Wysoki nagłówek na telefonie | częściowo. Studio ma jeden rząd. Nagłówek laboratorium ma trzy, bo mieści wybór osoby i Arenę, których w Becie nie będzie |
| Rezerwacja daleko pod ofertą | zrobione, najpierw to, co moje |
| Małe kontrolki dziennika i profilu | zrobione. Cele mają co najmniej 44 px, a formularz profilu jest zwinięty |
| Po World nie było widać wyniku | zrobione. Karta „Wracasz z World · wynik z gry”, a Wiesław podaje te same liczby |
| Podpowiedzi rozmowy wychodzą za kadr | zrobione, w trakcie rozmowy stoją w jednym przewijanym rzędzie |
| Powiadomienia jak lista administracyjna | częściowo. Na górze jest to, co do zobaczenia, a dziennik zdarzeń jest zwinięty |

## Odbiory 3 i 4: Wiesław

| Ustalenie | Stan |
|---|---|
| Odpowiedzi nie na to pytanie, które padło | zrobione, 511 stałych pytań w egzaminie z zapisanymi odpowiedziami |
| Ktoś pisze, że nie chce żyć | zrobione. Telefon do ludzi przed wszystkim innym, bez śladu w historii. Słowa czekają na psychologa albo lekarza |
| Żart mimo wyłączonych żartów | zrobione. Na wyraźną prośbę jest jeden żart i zdanie, że wyłączenie zostaje. Czy tak ma być, rozstrzyga Dyrektor |
| Postać, animacja i głos Klaudiusza V | **bez odbioru**. Trzy wyglądy czekają na wybór Filipa i Kasi |

## Co znaleźliśmy sami, zanim ktoś to zbadał

Przed zamrożeniem kliknęliśmy każdy przycisk na każdym ekranie: zawodnik, trener, ośmioro ludzi klubu i karty Mojego konta. Martwego przycisku ani formularza w formularzu nie było. Wyszło za to kilka błędów, których nie łapał żaden test.

| Ustalenie | Stan | Dowód |
|---|---|---|
| Po zmianie trenera zawodnik tracił rodzaje biegów z dawnego planu, a z nimi formę i odznaki za tempo | zrobione. Rodzaj zostaje przy zawodniku razem z planem, który dostał. Nowy trener nie widzi ani tamtego planu, ani tych rodzajów | `one/beta-plan-wykonanie.test.mjs`, `one/convergence-cel.test.mjs` |
| „Opuść organizację” i „Rozłącz” kończyły role i zgody jednym kliknięciem | zrobione. Pierwsze kliknięcie mówi, co się stanie. Cofnięcie samej zgody zostaje na jedno kliknięcie, tak jak jej udzielenie | `one/convergence/proba.py`, `proba-konta.py` |
| Kto opuścił studio, dostawał przy wejściu odmowę i nie miał jak wrócić | zrobione. Trafia na swoje konto, tam przyjmuje zaproszenie, a dziennik czeka | `one/convergence/proba-trasy.py 2` |
| Ramka World znikała w połowie biegu. Raz widział to audyt i nikt nie znał przyczyny | zrobione. Po dwóch pytaniach bez odpowiedzi panel zamykał każdy widok, także grę i prowadzone ćwiczenia. Teraz oba czekają na powrót połączenia, a odmowa serwera nadal zamyka je od razu. Wynik gry zapisuje się po powrocie sieci, raz | `one/world/qa/wyprawa.py`, `one/convergence/proba-dziennika.py` |
| Postać z paczki, która mignęła albo zjechała poza okno, nie zwalniała modułu | zrobione. Moduł żyje najwyżej sekundę dłużej niż ekran | `one/convergence/proba-paczki-postaci.py` |
| „Przeanalizuj mój ostatni bieg” opowiadało o mobilności, jeśli była później | zrobione | `one/czeslaw-trening.test.mjs` |
| Odmowa serwera zabierała to, co ktoś wpisał | zrobione. Tekst zostaje, a ekran mówi, co poprawić | `one/convergence/proba-dziennika.py` |
| Przymiarka zmiany (dostawa `664a333e`) zajmowała cudze pytania: „Co zjeść przed półmaratonem?” dostawało kilometry sprzed startu, a „Co mam przed piątkiem?” brak startu na 5 km | zrobione. Dziewięć takich pytań ma stałą próbę | `one/czeslaw-wariant.test.mjs` |
| Wiesław pytał „zamienić czy zostawić oba?” i nie rozumiał odpowiedzi „zamieniamy”, „oba”, „nie” ani „ok” | zrobione | `one/czeslaw-wariant.test.mjs` |
| „Mogę to zrobić w piątek?” po rozmowie o czwartku przesuwało dzisiejszy trening | zrobione. Chodzi o ten dzień, o którym była mowa | `one/czeslaw-wariant.test.mjs` |
| „Bez żartów” powiedziane w rozmowie nie obowiązywało w World, a zapis na stałe wymagał szukania ustawień | zrobione. Prośba działa od razu, także w World, a na stałe zapisuje ją jedno naciśnięcie | `one/convergence/proba-czeslawa.py` |
| Wiedza sportowa (dostawa `f3cbb679`) zajmowała cudze pytania: „Nie przenoś, tylko skróć jutrzejszy trening do 5 km” dostawało „nic nie zmieniam”, a „Po co mi te interwały w czwartek?” definicję zamiast planu | zrobione. Definicja omija pytania o siebie, a zastrzeżenie nie zjada reszty zdania. Tysiąc pytań z egzaminu odpowiada tak samo jak przed dostawą | `one/czeslaw-wiedza.test.mjs` |
| „Boli mnie łydka”, a zaraz potem „Nie odpuszczę”: Wiesław podawał plan na dziś | zrobione. Zostaje ostrożność, a po objawie alarmowym numer 112, także wtedy, gdy ktoś prosi o żart | `one/czeslaw-wiedza.test.mjs` |
| Trzy z dziewiętnastu numerów publikacji pod kartami wiedzy nie dały się potwierdzić | zrobione. Jeden usunięty, w miejscu dwóch stoją sprawdzone artykuły. Dziesięć innych numerów czeka na otwarcie | `one/fundament/PO-INTEGRACJI.md` |
| Kto opuścił klub i stracił plan trenera, słyszał o swoim treningu „Nie było go w planie”, chociaż wtedy był. Wyszło na prawdziwym Windows | zrobione. Wiesław mówi o planie, który jest: „Nie ma go w planie”, a w tygodniu bez planu nie mówi o nim nic | `one/czeslaw-trening.test.mjs`, `one/trasa.test.mjs` |
| Kilka testów zakładało szybki dysk albo Linuksa: na Windows próba dużego klubu wisiała, bo sprzątała przed zamknięciem baz, próba miesiąca nie mieściła się w limicie, a sto dwadzieścia dziewięć reguł usuwania danych trwało prawie godzinę | zrobione. Na Linuksie nadal sprawdzane są wszystkie reguły, na Windows co ósma, z podaną liczbą | `one/zywe-flagship.test.mjs`, `one/prawdziwy-miesiac.test.mjs`, `one/convergence-usuwanie.test.mjs`, `one/hosting-diagnostyka.test.mjs` |
| Na telefonie 320 px zapowiedź następnego odcinka (dostawa `64bae78c`) nachodziła na wybór drogi w World | zrobione | `one/world/qa/wyprawa.py` |
| Jasny motyw: nagłówek Areny, zaległe kontakty i kilka przycisków były nieczytelne | zrobione, sprawdzone narzędziem axe w obu motywach i na telefonie | `one/design3/obszary.css` |

## Po zamrożeniu dca63a2a

Znalezione podczas prób na zamrożonym numerze. Poprawki są na osobnej gałęzi, a wydanie zostało bez zmian.

| Ustalenie | Stan | Dowód |
|---|---|---|
| Wiesław pomijał dzień, którego nie rozumiał, zamiast o niego zapytać. „Skróć długi bieg 03.01 do 9,5 km” przygotowywało skrócenie najbliższego długiego biegu, z 27 grudnia, i po „Zatwierdź” zmieniał się nie ten trening. Tak samo działały „w styczniu” i „w przyszłym tygodniu”, drugi dzień w zdaniu, „12,50 km” (czytane jako 50) i przesuwanie treningu po nazwie u zawodnika. Pytanie „Co mam 24.12?” dostawało plan na dziś. Propozycja zawsze podawała prawdziwą datę i dystans, więc uważny człowiek to widział | zrobione. Data słowami i cyframi, „za tydzień” i „w przyszły piątek” znaczą ten dzień. Dzień niejasny, podwójny albo sprzeczny z kalendarzem („w sobotę 3 stycznia”, gdy to niedziela) kończy się pytaniem | `one/czeslaw-dzialania.test.mjs`, `one/czeslaw-zmiany-planu.test.mjs`, `one/czeslaw-jezyk.test.mjs`, `one/czeslaw-egzamin.test.mjs`, 36 celowych błędów w `one/mutacje-wieslawa.mjs` |
| Wiesław pytał, czego brakuje w prośbie, a potem nie rozumiał odpowiedzi. Po „Dodaj spokojny bieg w piątek” i pytaniu o dystans „8 km” dostawało „Tego nie wiem”, a „w piątek” plan na piątek | zrobione. Odpowiedź dokańcza prośbę, także w kilku krokach i u trenera o konkretnej osobie. Prośba czeka na jedną wiadomość, tylko w pamięci serwera, tego samego dnia i nigdy na wspólnym ekranie | `one/czeslaw-dokonczenie.test.mjs`, 13 celowych błędów w `one/mutacje-wieslawa.mjs` |
| Po „boli mnie w klatce” Wiesław każe dzwonić pod 112, a na następne „co mam robić?” podawał plan: „Dziś w planie: Spokojny bieg 8 km”. „Czy to groźne?” dostawało „Tego nie wiem z danych”, a „co teraz?” menu z interwałami | zrobione. Zaraz po objawie to są pytania o objaw i wraca odpowiedź o objawie: przez dwie wiadomości, a po objawie z numerem 112 przez sześć. Pytanie o plan dostaje plan ze zdaniem, że nie trzeba go robić, gdy coś dolega. Nowego treningu po objawie z numerem 112 Wiesław nie przygotuje. Przycisk „Zadzwoń · 112” jest też przy tych następnych odpowiedziach. W drugim egzaminie zmieniło to jedną zapisaną odpowiedź, 325 | `one/czeslaw-objawy.test.mjs`, 8 celowych błędów w `one/mutacje-wieslawa.mjs` |
| Kto napisał, że nie je od trzech dni, żeby schudnąć, dostaje odpowiedź bez liczb, ale na następne „ile kalorii mam jeść?” Wiesław brał liczby z dziennika żywienia. „Mam 38,5 stopnia” i „jestem w ciąży, mogę biegać?” dostawały „Tego nie wiem”, a potem „co mam robić?” plan na dziś | zrobione. Po słowach o głodzeniu się przez kilka wiadomości nie ma kalorii, wagi ani kilometrów na schudnięcie. Gorączka w stopniach, ugryzienie i ciąża mają własną odpowiedź, która odsyła do lekarza | `one/czeslaw-objawy.test.mjs`, 6 celowych błędów w `one/mutacje-wieslawa.mjs` |
| Ktoś pisze, że nie chce żyć, dostaje telefon do ludzi, a na następne „nie mam do kogo” słyszał „Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie…”. Na „dzięki” żart o nogach. Tak samo po objawie i po trudnej chwili | zrobione. Przez sześć następnych wiadomości wraca droga do ludzi, a zwykłą odpowiedź dostaje tylko wyraźne pytanie o trening. Po objawie i po trudnej chwili krótkie słowo dostaje spokojne zdanie. Słowa czekają na psychologa i lekarza, tak jak poprzednie | `one/czeslaw-kryzys.test.mjs`, `one/czeslaw-objawy.test.mjs`, 9 celowych błędów w `one/mutacje-wieslawa.mjs` |
| Po gotowej propozycji Wiesław nie rozumiał „tak”, „ok”, „nie” ani „a jednak 10 km” i odpowiadał „Tego nie wiem z danych, które mam”. Tak samo na „rozumiem”, „spoko”, „haha” i „powtórz” po zwykłym pytaniu, a „Dodaj bieg 800 km” kończyło się błędem okna | zrobione. „Nie” odrzuca propozycję, zmiana zdania zastępuje ją nową, „to samo w niedzielę” dokłada drugą, a „tak” wskazuje przycisk, bo zatwierdza tylko człowiek. Krótkie słowa mają ludzką odpowiedź, a dystans spoza planu zdanie z granicą | `one/czeslaw-dokonczenie.test.mjs`, 24 celowe błędy w `one/mutacje-wieslawa.mjs` |
| Pytania z pierwszej minuty. „Ile mam dziś przebiec?”, „mam pytanie”, „kto cię stworzył?”, „gdzie są moje odznaki?”, „jak zmienić hasło?” kończyły się na „Tego nie wiem z danych”. „Kiedy ostatnio biegałam?” podawało wczorajsze rozciąganie, „o której jest otwarte?” godzinę treningu, „przebiegłam dziś 5 km” plan na dziś, a u trenera „ile kilometrów zrobił zespół?” liczbę osób. Kto był w One pierwszy dzień i pytał „od czego zacząć?”, też słyszał „Tego nie wiem” | zrobione. O tempie, ostatnim biegu i własnym karnecie Wiesław mówi z danych, a gdy plan tempa nie podaje, mówi to wprost. Gdzie danych nie ma, wskazuje ekran, który jest w menu, i pilnuje tego próba. Kto nie ma jeszcze planu ani dziennika, dostaje pierwsze kroki. Niczego nie wpisuje sam. Każde pytanie, które sam podsuwa, ma u niego odpowiedź. Trenerowi, który chce zmienić własny trening zawodnika, mówi, że zmieni go tylko zawodnik, zamiast „odśwież widok i spróbuj jeszcze raz”. Zdania o miesiączce i bieganiu samej czekają na lekarza i Dyrektora razem z resztą | `one/czeslaw-poczatek.test.mjs`, 29 celowych błędów w `one/mutacje-wieslawa.mjs` |
| „Dodaj start Bieg Noworoczny 1 stycznia 10 km” dostawało odpowiedź „Nie masz zapisanego startu przed sobą”, a „Niedzielna Dycha” bez daty stawała się startem w niedzielę | zrobione. Słowa z nazwy startu nie są dniem, a data w nazwie („Bieg 3 Maja”) liczy się, gdy innej nie ma | `one/czeslaw-dzialania.test.mjs` |
| Zapis na zajęcia z rozmowy: gdy tego dnia nie było zajęć o podanej nazwie albo godzinie, Wiesław proponował inne z tego samego dnia. Rezerwacja „od 17 do 18” trwała pół godziny | zrobione. Zamiast innych zajęć pod przyciskiem jest lista z tego dnia, a długość rezerwacji jest taka jak w zdaniu | `one/studio-os-silownia-czeslaw.test.mjs`, 6 celowych błędów w `one/studio/mutacje.mjs` |
| Każde otwarcie ekranu zawodnika zapisywało od nowa wkład wszystkich uczestników ulicy: 28 synchronizacji dysku przy siedmiu osobach. Na wolnym dysku Windows zatrzymywało to serwer na pół sekundy, a raz na powitanie Wiesława dłużej niż cztery | zrobione. Bez zmian nie ma zapisu, a zmiana to jeden zapis dla wszystkich | `one/ulica.test.mjs` |
| Po szybkim nowym starcie serwera One nie zawsze wracało samo. Gdy zauważyła go kontrola dostępu, a nie nasłuch zmian, zostawał ekran „Nie można potwierdzić dostępu” i trzeba było klikać | zrobione. Obie drogi prowadzą do tego samego powrotu | `one/hosting/proba-offline.py`, celowy błąd 21 w `one/world/qa/mutacje.mjs` |
| Komentarz do fragmentu treningu: gdy zginęła odpowiedź serwera, na stałe zostawał napis „Szukam tego treningu w dzienniku…” | zrobione. Formularz się zamyka, a drugie otwarcie zaczyna od nowa | `one/convergence/proba-przebiegu.py`, celowy błąd 22 |
| Żywe studio otwarte po raz pierwszy od weekendu, w poniedziałek albo we wtorek, prosiło o drugi zapis Filipa na te same zajęcia i dostawało odmowę. Nic nie ginęło, ale próba studia była w te dni czerwona | zrobione | `one/zywe.test.mjs` |
| Nieruchomy portret Wiesława znikał całkiem, gdy stan zmienił się dwa razy szybko po sobie i obraz starszego stanu doszedł ostatni: zdejmował nowszy i zostawała pusta ramka. Dotyczy wyglądu z paczki, której jeszcze nikt nie zatwierdził. W `dca63a2a` działa dotychczasowy rysunek, więc tam tego nie widać | zrobione. Zostaje najnowszy wczytany obraz, a znika tylko to, co stoi przed nim | `one/convergence/proba-paczki-postaci.py`, celowy błąd 23 w `one/world/qa/mutacje.mjs` |
| Trzy próby były czerwone w sylwestra: eksport planu z miesiąca, w którym nie ma już planu, skrót „śr.” z polską literą i budowa dużego klubu, która rezerwowała maszynę czekającą na dopuszczenie po naprawie | zrobione | `one/convergence/proba-narzedzi.py`, `one/convergence/proba-zegarka.py`, `one/zywe/zbuduj-flagship.mjs` |
| Historia osiemnastu kroków na Windows u GitHuba raz na kilka przejść kończyła się limitem w połowie biegu w World | wyjaśnione. Stawał cały komputer, bez karty graficznej: serwer nie dostawał procesora nawet przez 10 sekund. One powiedziało „Nie ma połączenia. Gra biegnie dalej.” i gry nie zamknęło. Próba odróżnia teraz zamknięty World od zatrzymanego komputera i mówi w wyniku, ile czekała. Dla World zostaje pytanie, czy bez karty graficznej nie powinien brać mniej procesora | `one/convergence/proba-trasy.py` |
| Próba ekranów była czerwona w środę 30 grudnia. Żart na dzień wolny („Zegarek może protestować”) ma w środku słowo, którego próba szuka jako śladu danych testowych | zrobione. Próba szuka całych słów | `one/convergence/proba-ekranow.py` |
| Sześć prób zależało od dnia, godziny albo szybkości komputera: dziennik od niedzieli do wtorku, tydzień bez biegu na wszystkich ekranach, plan na zegarek o 23:58, porównanie dnia przed i po restarcie, gdy w trakcie minęła północ, portret czytany, zanim się pojawił, i formularz otwarty, zanim plik się wczytał | zrobione. Pełna regresja przeszła też z zegarem przestawionym tak, że północ minęła w połowie, a oba zestawy chodzą na zegarze każdego dnia tygodnia | `one/convergence/proba-dziennika.py`, `one/plan-na-zegarek.test.mjs`, `one/convergence/proba-trasy.py`, `one/convergence/proba-paczki-postaci.py`, `one/convergence/proba-przebiegu.py` |
| Osiem miejsc, w których kod działał dobrze, ale celowy błąd przechodził niezauważony: profil osoby, która odeszła, przy starcie serwera i po usunięciu następnego konta, numer usuniętej osoby w pamięci serwera, cudze zmiany w kalendarzu trenera, koniec zajęć w kalendarzu zawodnika, zdanie trenera o kimś innym bez imienia, miejsce wznowienia i kopia przeszkody w World | zrobione. Każda dopisana próba była uruchomiona ze swoim celowym błędem i go wykrywa | `one/convergence-cel.test.mjs`, `one/convergence-duchy.test.mjs`, `one/convergence-usuwanie.test.mjs`, `one/kalendarz-osoby.test.mjs`, `one/czeslaw-kryzys.test.mjs`, `one/world/qa/wyprawa.py` |
| Pięć celowych błędów przy powtórzonym wysłaniu wykrywał tylko ruch z losowymi awariami. Na innym komputerze los wypadał inaczej i do dwóch przechodziło | zrobione. W nowej próbie ginie każda odpowiedź, więc wynik nie zależy od szybkości komputera | `one/niezawodnosc.test.mjs` |
| Drugi pełny odbiór w tej samej kopii miał jeden czerwony test. Próby zostawiały pamięć podręczną Pythona, a dawny test o końcach linii ogląda każdy plik na dysku | zrobione. Próby uruchamiane przez bramkę już jej nie zapisują. Na `dca63a2a` przed drugim odbiorem trzeba usunąć katalogi `__pycache__` albo wziąć świeżą kopię | `one/convergence-siec.test.mjs` |
| Z konta root na zwykłej maszynie trzynaście prób w Chromium czekało na przeglądarkę do końca limitu, bo Chrome wymaga wtedy `--no-sandbox` | zrobione. Dodaje to sama bramka. Na `dca63a2a` wskaż w `BM_CHROMIUM` skrót, który to robi | `one/convergence-siec.test.mjs` |
| Gdy Chrome zerwał własne połączenie z pośrednikiem prób, kończył się cały zestaw, a nie jedna próba | zrobione | `one/convergence-siec.test.mjs` |
| Długa jazda w World była sprawdzana tylko w dawnym laboratorium, które po trzydziestu minutach kończy sesję i zamyka grę. Żywe studio i Beta odnawiają logowanie | zrobione. 37 minut w żywym studiu, trzy odnowienia, gra została | `one/convergence/proba-dlugiej-sesji.py` |

## Co zostaje otwarte

1. Lekarz albo ratownik czyta zdania o objawach, a psycholog zdania o kryzysie. Do tego czasu nie idą do Bety. To pliki `one/czeslaw/glos.mjs` i `one/czeslaw/kryzys.mjs`, razem z odpowiedziami na „ok”, „dzięki” i „nie mam do kogo” zaraz po nich.
2. Czy kalendarz zawodnika ma ostrzegać, że w tym samym czasie prowadzi on zajęcia w innej roli.
3. Komputer z UHD 605: płynność World w oknie i na pełnym ekranie. Limit 500 ms zostaje.
4. Fizyczny telefon, czytnik ekranu, OBS, druga lokalizacja w prawdziwej sieci.
5. Karty wiedzy sportowej czyta trener i lekarz sportowy, a ktoś z zespołu otwiera dziesięć publikacji, których jeszcze nikt nie sprawdził.
6. Nowe wspólne wydanie potrzebuje piątego odbioru, na zamrożonym numerze. Zlecenie dla Astry Cloud I jest w karcie wydania.
