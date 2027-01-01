# Czy jutro otworzyłabym One?

**Tak do dziennika i współpracy z trenerem. Nie poleciłabym jeszcze samodzielnego pierwszego wyjścia z telefonem.** Filip widzi konkretny trening i potrafi go zapisać. Polecenie „Zmierz bieg telefonem” prowadzi jednak do instrukcji o osobnej aplikacji. Gdy plan jest wstrzymany, po odświeżeniu widzę blokadę, ale muszę odszukać pomoc. To ostatnie wymaga poprawy w pierwszej kolejności.

[Galeria offline · 68 plansz](Galeria.html) · [Próba z portretem](twarz/Wieslaw.html) · [Odbiór fizyczny](LOKALNA.md) · [Dowody](dowody/)

**BEFORE** — wydanie/one-1.4.7, numer 24, dokładnie `4a26efa24c374c6832dfd71c248f0777e93240ae`. Oddzielne drzewo Git, bez własnych zmian. Chromium na Linuksie. Wyłącznie lokalne konta i pliki syntetyczne. Role wybierałam w Director. Ekran wyboru roli jest narzędziem próby. Niezależnie przeszła próba prawdziwego formularza logowania z lokalnym wydawcą testowym, drugim składnikiem, odświeżeniem, odebraniem sesji i kopią konta. W profilu Kasi wylogowanie wróciło do wyboru ról. Centrum Windows oraz fizyczny Android **NOT TESTED**.

## Co zrobiłam w pierwszej sesji

To rekonstrukcja zadań na pierwszy kwadrans, bez obserwacji ludzi i bez pomiaru czasu nauki. Liczę aktywacje od wskazanego miejsca, bez wpisywania wartości, wyboru pliku przez system i gestów przewijania. Osobno zaznaczam konieczność przewijania. Playwright sam przewija do celu, więc liczba ruchów kciuka byłaby zgadywaniem.

|Osoba i cel|Droga przez nominację|Wynik|
|---|---|---|
|Filip rano|Dzisiaj → Trening (1). Dzisiaj → Zmierz bieg telefonem (1)|Rytmy 8,5 km, odcinki w rozwinięciu. Przy 360 × 800 start sekcji pomiaru y=1262,4. Nad menu dostępne ok. 740 px. Co najmniej 566 px przesunięcia, żeby odsłonić cały przycisk. LAB y=593,3, ten sam jeden wybór i bez przewijania.|
|Bez zegarka|Dodaj aktywność → Sprawdź bieg → Zapisz bieg ręczny → Zobacz trening (4 główne akcje)|8,4 km w 41 min, 4:53/km, 98,8% planu. Formularz zamknięty w trakcie, ponownie otwarty i odzyskany. Odrębnie poprawiłam rodzaj istniejącego biegu na Progresję. Nie potwierdziłam poprawy samych metrów tego ręcznego biegu w karcie.|
|Początkujący|Puste konto → Dzisiaj → Dodaj aktywność (1 do formularza), Trening → Historia (2 od Dzisiaj)|Bez zegarka można zapisać wynik. Brak planu i historii nie oznacza awarii. Ekrany pustego konta po wejściu testowym, formularz sprawdzony również na profilu z historią.|
|Powrót po przerwie|Trening → Historia → Wcześniejsze treningi (3), F5|Wybór biegu do porównania, starsza strona i pozycja y=4538 przed i po F5. Migracja dawnego konta przeszła cztery chwile kalendarzowe. To zastępstwo za przerwę, nie obserwacja po wielu tygodniach.|
|Kasia|Brak planu → własny trening 4 km w 24 min, odczucie „Dobrze”. Z wyniku Napisz do trenera → Wyślij tekst (2)|Trener odczytał wiadomość. W dzienniku widział bieg, prywatnego znacznika z notatki nie znalazłam. Po ponownym wejściu w Trening Kasia widziała 12 zamiast 18 km. Ekran 10 pokazuje początek tygodnia, odczyt 12 km z dalszej treści.|
|Trener kilku osób|Nowe wiadomości → Rozmowa z Kasią (2). Zespół → Pokaż grupę po wpisaniu imienia → Dziennik (3). Wróć → Plan → Zaplanuj dzień → Zmień bieg → Sprawdź plan → Zatwierdź (6)|Filtr przetrwał powrót. Dodatkowo scenariusz dnia trenera od przeglądu, zgłoszeń i profilu przez porównanie, kalendarz i dziennik po odebranie dostępu przeszedł w proba-dziennika.|
|Trener 500 osób|Zespół → Pokaż grupę po wpisaniu biegacz500 (2), następnie przewinięcie|Przed zastosowaniem filtra nadal 500, po nim 1. Na 1366 × 584 zero pełnych wierszy osób na starcie. LAB dodaje opcjonalny skok do wyniku, czyli dodatkowe dotknięcie zamiast szukania poniżej. Osobna próba 500 kont przeszła dwa restarty i cofnięcie zgody. Najdłuższe żądanie 977 ms. Nie jest to czas pracy trenera ani pełny dzień 500 indywidualnych interakcji.|

**Mapa biegu.** Centrum Windows (NOT TESTED) → logowanie lokalne → Dzisiaj → plan → Dzisiaj → pomiar → wyjaśnienie wymogu APK. Instalacja, start, fizyczny brak GPS, pomiar z wygaszonym ekranem i powrót z Androida **NOT TESTED**. Kontynuacja od syntetycznego JSON → dziennik → analiza i porównanie → kontakt z trenerem. To złożenie kilku prób. Nie potwierdzam automatycznego przejścia między APK a One. Brak pliku nie zapisał wyniku. Uszkodzony JSON wywołał informację o błędzie. Poprawny 11,94 km zapisano, kolejny import rozpoznano. Plik bez pomiaru odległości dał 56:25 bez fałszywego tempa. Drugi pomiar z zegarka 12 km wymagał wyboru, po nim pozostał jeden wpis. Wieczorny bieg doliczono osobno. Próba integracyjna drogi korzysta też ze skrótów testowych, nie wliczam ich do dotknięć.

**Kalendarz.** Trening → Więcej → Kalendarz miesięczny. Dłuższy okres pod „Miesiąc, sezon i zmiana wielu treningów” → Okres kalendarza → Cały sezon. Miesiąc pozwala rozpoznać dni, sezon na 360 px wymaga długiego przewijania. Wolne i własna aktywność mogą wystąpić razem. Widok tygodnia, zmiana, konflikt konsultacji i odwołanie sprawdzone w Chromium. Dwie jednostki jednego dnia, nieaktualna wersja, konkurencyjna edycja, zmiana trenera i wycofanie sprawdzone dodatkowo na kontraktach. Nie potwierdzam kompletności wizualnej wszystkich ich kombinacji.

## Priorytety dla Klaudiusza I

P0 oznacza bezpośrednią blokadę bez możliwości obejścia. Nie potwierdziłam P0. P1 dotyczy bezpieczeństwa, P2 utrudnia zadanie, P3 przeszkadza w orientacji. Koszt S oznacza tekst lub styl, M zmianę widoku i regresję, L uzgodnienie danych lub reguł. Numery otwierają ekrany. To 15 obserwacji i ryzyk UX, nie 15 niezależnych awarii.

|Nr|Priorytet i ekran|Przyczyna i skutek|Zmiana · koszt|
|---|---|---|---|
|1|P1 [wyjaśnienie](Galeria.html#45)|112 jest częścią przewijanej treści. Przy 200% góra linku y=−478, przy 300% −1367.|Niezależna droga do numeru w zasięgu ręki. LAB 58 · M|
|2|P1 [po F5](Galeria.html#44)|Blokada wraca, link nie wraca na Dzisiaj, w Ja ani po powrocie do karty. Pomoc wymaga dodatkowego kroku.|Stałe miejsce także poza ekranem alarmu. LAB 57 i 59 · M|
|3|P2 [pomiar](Galeria.html#35)|Nazwa obiecuje start, otwiera opis i import. Na telefonie przycisk leży niżej niż pierwszy ekran.|Nazwać platformę przed wyborem i przenieść pod plan. LAB 62 · S|
|4|P2 [brak GPS](Galeria.html#40)|56:25 bez dystansu wygląda jak niekompletny wpis. Brak wskazówki, czego zabrakło.|Pokazać „Brak dystansu” bez przypisywania winy GPS. Zmiana tekstu w gałęzi, bez osobnego odbioru po zmianie · S|
|5|P2 [dwa źródła](Galeria.html#39)|Podobne wyniki trudno rozróżnić bez obu godzin startu. Ryzyko wyboru złej próby.|Pokazać obie godziny i źródła po uzgodnieniu kontraktu · L|
|6|P2 [zespół](Galeria.html#21)|Filtry i podsumowanie wypychają całą listę poza ekran.|Kompaktowe podsumowanie i skok do nazwiska. LAB 61. Nadal nie ma pełnego wiersza na wejściu · M|
|7|P2 [wyszukiwanie](Galeria.html#22)|Zmiana tekstu nie zmienia listy do Enter albo „Pokaż grupę”.|Podpowiedź Enter i „Szukaj w grupie”. LAB 60 · S|
|8|P2 [publikacja](Galeria.html#18)|Podgląd podaje nowy dystans bez starej wartości.|Pokazać datę, nazwisko i 18 → 12 km przed zatwierdzeniem · M|
|9|P2 [korekta](Galeria.html#30)|„Zmień wpis” dotyczy odczuć. Rodzaj ma inną kontrolkę, formularz ogólny pomija bieg.|Jeden punkt korekty z opisem, które dane i gdzie można poprawić · M|
|10|P2 [analiza](Galeria.html#31)|Porównanie ograniczone do bieżącej strony. Analiza osobnego pliku była w drugim rozwinięciu.|Lokalny FIT z Historii w jednym rozwinięciu zamiast dwóch. Wyszukiwanie w całej historii osobno · M/L|
|11|P2 [duży tekst](Galeria.html#64)|Przy 320 px i 300% Konto i stan danych łamią się literami. Brak przepełnienia nie wykrywa problemu.|Osobna linia dla każdej informacji. LAB 64 · S|
|12|P2 [gablota](Galeria.html#12)|Sprzeczny ślad F16/F20 może dać trwałą odznakę mimo braku automatycznego rekordu. Ekran pokazuje miejsce, dowód w fit.txt.|Oznaczyć źródło i status. Reguła odznak wymaga decyzji Dyrekcji. Osobno F16-PLAN · L|
|13|P2 [zgody](Galeria.html#48)|Ja → Ustawienia i Moje konto → Zgody rozdzielają informacje o prywatności.|Link z odczuć do aktualnych zakresów i nazwy odbiorcy · M|
|14|P3 [nawigacja](Galeria.html#50)|„Zapisano” z poprzedniej czynności przechodzi do innego widoku. Ryzyko pomylenia zapisu z synchronizacją.|Powiązać potwierdzenie z nazwą wpisu i schować po zmianie kontekstu · S|
|15|P3 [sezon](Galeria.html#34)|Raport i kalendarz mają osobne wybory sezonu. Widok okresu ukryty razem z edycją grupową.|Przełącznik Tydzień / Miesiąc / Sezon przy dacie, edycja oddzielnie · M|

## Pomoc i dostępność

Reprodukcja P1 bez rozmowy z asystentem. Kasia → Pomoc i bezpieczeństwo → Coś mi dolega → zgłoszenie bólu → F5 → Zobacz, co dalej → To już wyjaśnione → powód → przewinięcie do potwierdzenia → Wróć do pytania → Jeszcze nie → Dzisiaj → druga karta → powrót → Ja → Ustawienia. Żadnego uruchomienia linku telefonicznego.

- Po zgłoszeniu y=−83, po otwarciu wyjaśnienia −125. Przy 100% potwierdzenia zostaje 29 z 48 px. Przy 300% numer znika w całości. Po anulowaniu ochrona trwa. Sam wybór powodu jej nie wyłącza. Drugi krok potwierdzono ponadto w niezależnej próbie Pomocy. Na górze ekranu Pomocy bez sieci link był widoczny. Próba awarii zapisu wykazała komunikat z numerami. Po przywróceniu serwera zgłoszenie dotarło. Nie zakładam widoczności numeru w każdej kombinacji błędu i przesunięcia.
- Przyczyną rozbieżności z poprzednim odbiorem jest zakres. Reguły .cz-ratunek dotyczą okna rozmowy. Próba wielkości celu nie mierzy jego pozycji po przewinięciu. Porównaj dowody/retry (BEFORE) i alarm.log (LAB). Kolejno scrollY, szerokość dokumentu i dla każdego tel:112 trójka y, wysokość, trafienie w środek. Brak trójki oznacza brak linku, nie brak wszelkiej wzmianki tekstowej.
- Wariant laboratoryjny dodaje numer do stałej nawigacji zawodnika również bez alarmu. Nie zdradza stanu zdrowia. Przy 360 × 800 w tej sekwencji y=744, wysokość 55, środek dostępny. Na Dzisiaj osobno 48/48 prób środka i krawędzi. W pomocy celowo są dwie drogi. W otwartym dialogu modalnym nawigacja tła jest nieaktywna. Uwaga przed integracją na ryzyko przypadkowego dotknięcia obok Ja, sprawdzić z użytkownikami. Nie zmieniono zasad ochrony. Nie traktować tego jako kompletnej poprawki wszystkich ekranów.
- Macierz 440 układów to Dzisiaj, dodawanie, pomoc, plan i historia × dwa motywy × 100/150/200/300% korzenia dokumentu × 320, 360, 375, 390, 412, 768, 1024, 1366, 1440, 1920 i poziome 800 × 360. Wysokość przy 1366 to 584. Zero poziomych przepełnień dokumentu, zero odnotowanych celów poza szerokością w badanym zakresie. Nie obejmuje to wszystkich pól, zagnieżdżonych tabel ani jakości łamania tekstu. Elementy w px nie rosną jak przy systemowym powiększeniu.
- axe przy 360 × 800 i 100%, pięć ekranów w obu motywach po ustaleniu kolorów, redukcja ruchu, zero zgłoszeń w użytym zestawie reguł. Pierwszy odczyt 65 ms po zmianie motywu sygnalizował kontrast w trakcie przejścia, po 900 ms i ograniczeniu ruchu tego nie powtórzono. Brak formalnej certyfikacji. Drzewo dostępności zawiera link z nazwą i numerem. Tab w formularzu przeniósł fokus na kalendarz, Escape zamknął okno. Emulacja 360 × 420 przy 200%, większy kontrast i CPU spowolniony 4×. Nie jest to fizyczna klawiatura. Nie przeprowadzono odsłuchu NVDA / TalkBack ani pomiarów sprzętu z małą pamięcią. Czas środowiska nie jest miarą szybkości Samsunga M12.

**Język stanów do weryfikacji z właścicielem kontraktu.** Ostrzeżenie „Sprawdź zgłoszenie” nie potwierdza wstrzymania. Przy potwierdzonej blokadzie „Treningi są wstrzymane. Plan pozostaje w kalendarzu”. Osobno „Nie wysyłamy nowych treningów na zegarek”. Dla wcześniej wysłanego planu „Sprawdź zegarek. Wcześniejszy trening może nadal tam być”. Przy awarii „Nie udało się potwierdzić zapisu zgłoszenia. Otwórz pomoc”. Obietnicę ponowienia pokazywać tylko z potwierdzeniem lokalnej kolejki. Odróżnić wysłanie od potwierdzonej obecności w kalendarzu. Nie wnioskować o urządzeniu na podstawie samego żądania.

## Co trafiło do 1.4.7

Porównanie z b180a861 oraz one/koordynacja/FINAL-ASSEMBLY.md.

|Dostawa|W nominacji|Znaczenie|
|---|---|---|
|one/design3, formularze i kontrast|Brak różnic Git dla całego katalogu|Spójne karty i kontrolki. Przy 300% nagłówek wymaga dodatkowego układu.|
|one/pierwsze.mjs|Układ przejęty, cztery dodatkowe linie pomiaru telefonem|Można wrócić z wynikiem z telefonu. Wejście do pomiaru umieszczono na dole.|
|po-03.patch|Odłożone, choć osobna poprawka integratora obsługuje przypadki przesuniętych godzin|Brak obu godzin jako pełnego porównania źródeł. Nie nakładać łatki w ciemno.|
|stany.mjs i rozmowa|Materiały laboratoryjne poza podstawowym przepływem|Nie zakładać wdrożenia wszystkich komunikatów ani obecności asystenta.|
|Pomoc 5616f052|Reguły rozmowy obecne|Niezależna pomoc nadal wymaga testu pozycji 112.|

W próbie z wyłączonym Wiesławem nie było pustego miejsca w dolnej nawigacji ani żądań asystenta. Ekrany zawodnika, trenera i pomocy nie wymagały jego uruchomienia. Zestaw 500 osób używa innej konfiguracji laboratoryjnej z dostępnym skrótem rozmowy. Nie należy go traktować jako dowodu widoczności skrótu przy wyłączonej funkcji.

## Następne wydanie

1. **17ae22778f9885def8990de017a1b8356c141c1f** — małe poprawki prezentacji, oddzielone od Replay. Numer w nawigacji, układ przy 300%, pomiar na Androidzie wyżej przy planie i bez bezpośredniego skrótu na Dzisiaj przy odesłaniu do pomocy, podpowiedź wyszukiwania i skok do wyniku. Nie jest to globalna blokada startu. Po zmianie etykiet uaktualnić testy tekstowe dopiero po przyjęciu projektu.
2. **bc70925076c714c065ef791b665a8639a796c42d** — laboratorium M1 według PLAN-MAPY.md. Moduły Astry I d0034efb7d8634d014d35cf5ff6daceef87f49eb oparte o Cloud I 438744a0 i a4d8bfd1, bez osobnego silnika. Dzisiaj → Pomiar na Androidzie → podsumowanie JSON bez trasy → powrót do One → Trening → Historia → Mapa i analiza → świadomy wybór osobnego FIT/GPX/TCX. Najpierw liczby, dalej trasa, Replay, wykresy i okrążenia. FIT z próby dał 5,399 km w 30:00, 5:33/km, 147 ud./min, 172 kroki/min. Replay osiągnął 0:03, 6 m, wysokość 120 m. Pauza na 360 px. Mapa ładowana osobno, awaria ma pozostawić analizę. 22 próby modułu przeszły, jedna pominięta z powodu braku zewnętrznego wzorca Native Run. Brak automatycznego połączenia z telefonem, trwałego archiwum trasy i pakowania zasobów do instalatora. Ślad pozostaje w lokalnej analizie, bez zgody na przekazanie trenerowi. Nie przypisujemy go na podstawie daty.
3. **Wiesław osobno.** Najpierw 1cd0df7c z adaptacją w osobnej kopii, 84/84. Po sprawdzeniu końcówki gałęzi wybrano nowszy b540266503f90d1401e829004c503b137630f3b5. Działa obok niezmienionego One, 26/26 prób granicy i wyłącznika. Dodatkowo twarz/polacz.mjs pobiera dwie odpowiedzi o planie Ani z rzeczywistego mechanizmu przez obok, bez żądania do modelu. Plik offline odtwarza zapis tej próby, nie prowadzi rozmowy na żywo. Portret, ruch ust, wybór Lite i wyraz twarzy z b180a861. Port ustaZeStanem z Cloud III dostaje sygnały symulowane. Sprawdzone w Chromium przejście speak → still po niezależnym STOP. STOP przerywa wizualizację, nie zatrzymuje urządzenia sportowego. Wariant z dodatkowymi słowami „Daj mi chwilę” kierował jedną turę do atrapy modelu, dlatego do pokazu bez modelu wybrano tylko dwa pytania o plan. Bez mikrofonu, syntezy i płatnych usług.

## Powtarzalność

W dowody/ są pomiary CSV, logi wyników i skrócone spisy testów. W czasach team2.log i team.log zawarte są celowe oczekiwania testu. Nie mierzą szybkości człowieka. Zrzuty przedstawiają nominowany kod na danych laboratoryjnych. Niektóre próby repozytorium używają własnej etykiety wersji demonstracyjnej. Nie są odbiorem podpisanej instalacji. W galerii plansze 1–56 to BEFORE, od 57 materiały porównawcze lub LAB. Strzałki i wybór numeru działają bez serwera.

Skrypty proby/ uruchamiać z katalogu głównego odpowiedniej kopii One przy działających zależnościach Director, Node 24, Python Playwright, BM_CHROMIUM, AXE_JS ze ścieżką do axe.min.js. E powinno wskazywać pusty roboczy katalog osobny dla każdej kopii. ui.py tworzy lokalną kopię manifestu testowego nominacji z uzupełnionym SHA, nie podpisuje wydania. Dla BEFORE wywołać skrypt bezpośrednio z katalogu materiałów spoza drzewa nominacji. Najpierw alarm.py, potem matrix.py, stable.py, team.py. Dla gałęzi także sos.py i route.py. Nie uruchamiać team.mjs samodzielnie, proces potomny podaje sesję próby bezpośrednio do team.py. W materiałach nie ma sesji. Zestaw główny one/convergence/proba-{konta,historii,dziennika,sesji,niezalezne,drogi,kalendarza,zegarka,telefonu,treningu}.py wymaga również lokalnych zależności repozytorium, w tym BM_PG_BIN dla odtworzenia historii. Pierwsza próba historii wymagała wskazania instalacji PostgreSQL. Ponowienie przeszło wszystkie cztery daty.

Portret można odtworzyć z pełnej historii Git przy CLOUD_III wskazującym osobną kopię b5402665 i ONE_147 wskazującym lokalną kopię utworzoną przez obok/probne-one.mjs. Z katalogu grand-exam wykonać node --test twarz/polacz.mjs. Otwarcie samego HTML nie wymaga tych narzędzi.

🟣 ASTRA CLOUD II — PRODUCT DESIGN & USER EXPERIENCE
