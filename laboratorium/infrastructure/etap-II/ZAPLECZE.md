# Funkcje, harmonogramy, pliki i logi

Uzupełnienie [audytu klienta](SUPABASE.md). Dane o wielkościach poza próbą odprawy i historią Storage są scenariuszami. Zmiany w tym katalogu są wyłącznie propozycjami.

## Poranna odprawa

morning-brief-cron/index.ts 37–66 pobiera listę osób, 90 dni logów, wellness, treningi, starty i uczestnictwa, dopiero potem sprawdza godzinę. Harmonogram godzinowy wskazuje docs/akcja-f-zwiad.md 55. Trzeba potwierdzić jego aktywność w panelu. [poranek.patch](poranek.patch) ogranicza identyfikatory do bieżącej godziny po polsku, zachowuje domyślną 6, pełny licznik i istniejące zabezpieczenie przed powtórzeniem. Gdy nie ma odbiorców, koszt to jeden odczyt. Nie zmniejsza liczby uruchomień samej funkcji.

Próba [proby.cjs](proby.cjs) wykonuje 24 wywołania UTC na dzień na atrapach dla 10 kont z godzinami 6, 7 i 2, po 60 logów i 3 wpisy wellness. Liczono odczyty i bajty JSON odczytanych danych, bez zapisów i narzutu. Porównano treść wynikowych powiadomień.

| Dzień 2026 | Odczyty przed → po | Bajty przed → po | Powiadomienia przed i po |
|---|---|---|---|
| 1 lutego | 154 → 49 | 1 757 996 → 80 751 | 10 |
| 29 marca | 152 → 42 | 1 757 992 → 66 102 | 8 |
| 25 października | 156 → 56 | 1 758 016 → 95 416 | 10 |

W zwykłej dobie oszczędność to **105 odczytów (68,2%) i 1 677 245 B (95,4%)**. Przy 30 identycznych dobach 3150 odczytów i 50,32 MB. Wiosną brak lokalnej godziny 2 pomija dwie osoby już w wersji bazowej. Trzeba ustalić czy przesunąć wysyłkę na 3. Test jesienny uwzględnia deduplikację. Przed dopuszczeniem przetestować także wyłączone konta, ponowienie po przerwanym zapisie, równoległe wywołania, przekroczenie limitu wierszy API i porządek stron. Mniejszy filtr może ujawnić wcześniej ucięte dane.

## Harmonogramy i synchronizacje

[16 deklaracji z migracji](cron.tsv) podaje pliki, linie i godziny UTC. Porównać nazwy z Cron → Jobs i historią wykonań bez uruchamiania. Poniżej 1 kB oznacza model małej wymiany HTTP. Lokalne SQL liczę jako wywołanie zadania, 0 B zewnętrznego HTTP na samym wejściu. Instrukcje wewnątrz, WAL i logi wymagają osobnego pomiaru.

| Zadanie | Koszt i możliwa redukcja |
|---|---|
| zdjecia-przepisow-kolejka | 720 kontroli SQL/dobę, warunek przed HTTP, limit 40 prób dziennie. Przy pustej kolejce 0 HTTP, przy 40 próbach ok. 40 kB sterowania plus pliki. Zachować warunek. Odstęp 5 min oszczędziłby 432 kontrole i 0 B przy pustej kolejce kosztem opóźnienia do 3 min. |
| akcja-progi, akcja-bieg-automat, akcja-bieg-sprzatanie | 288, 24 i 1 lokalne wywołanie/dobę. Bez aktywnej akcji można ominąć kosztowne wnętrze do 312 razy, 0 B pewnej redukcji HTTP. Zostawić sprzątanie i terminowość progów. |
| akcja-wyprawa-slad | 96 Edge/dobę + 96 odczytów listy. Gdy pusto, warunek przed HTTP może oszczędzić oba po 96, ok. 96 kB sterowania. Dla aktywnej wyprawy index.ts 41–46,96 to dodatkowo 1 + 2N odczytów/rundę przed zapisami. Przy N=10 grupowanie po stronie funkcji do 3 odczytów daje 1728 mniej/dobę, treść podobna, ok. 1,73 MB narzutu mniej. Nie przenosić poświadczeń do klienta. Ograniczyć zakres zewnętrznych Intervals z zakładką na spóźnione korekty. |
| wpisy-zdjecia-sprzatanie | 96 lokalnych wyszukań sierot i 96 wywołań Edge/dobę. Sprawdzać kolejkę po wykryciu sierot, także zaległe ponowienia. Pusta kolejka daje do 96 i 96 kB mniej. Nie wyłączać mechanizmu usuwania. |
| okienko-log-30d, okienko-v2-log-30d, okienko-v2-rozmowa-1d i okienko-siec-cache-24h | Odpowiednio 1, 1, 1 i 24 lokalne czyszczenia/dobę. Zysk przy zachowaniu retencji 0 i 0 B. Nie mylić tabel aplikacji z logami platformy. |
| akcja-zamkniecie, akcja-niedziela, akcja-bieg-przypomnienie | 1/dobę, 1/tydzień i 3/dobę, ok. 29 kB/tydzień sterowania. Warunek braku aktywnej akcji przed wywołaniem może oszczędzić do 29 wywołań tygodniowo tylko poza akcją. Nie pomijać oczekujących powiadomień. |
| akcja-firmy-sprzatanie, okladki-imprez-noc | Po 1/dobę, ok. 2 kB łącznie plus media. Bez kandydatów do okładek do 1 i 1 kB mniej. Pozostawić czyszczenie. |
| miesiac-karta i miesiac-cron 42–74 | 1/miesiąc, lista + N RPC, kontrola duplikatu i do 2 zapisów dla zakwalifikowanych. Dla 20 osób i 10 zakwalifikowanych do 51 operacji. Grupowy RPC zamiast 20 oszczędzi 19, przy 20 × 1 kB wyników treść podobna. Zachować deduplikację. |
| .github/workflows/okienko-noc.yml | 02 UTC, okienko-raport-dane 3 odczyty/dobę i czujka-storage ze stronicowaniem. Przy 3 × 2 kB oraz 4135 × 200 B metadanych ok. 0,83 MB/dobę, minimum 5 stron przy limicie 1000 łącznie, zwykle więcej przez katalogi. Zostawić kontrolę, zysk 0. Czujka Intervals dotyczy innego dostawcy. |
| sb.js 2893, _shared/trasy-dociagnij.mjs 41, trasy-mapa-dociagnij 25,30 | Status synchronizacji z ochroną dzienną ok. 1 odczyt × 1 kB, nie powielać ręcznego importu. Pobranie do 5000 identyfikatorów po 60 B daje do 300 kB na odczyt. Przecięcie ze 100 kandydatami daje 6 kB, do 294 kB mniej przy tej samej liczbie wywołań. Sprawdzić faktyczny limit odpowiedzi i paginację. |

## Storage i dane funkcji

Raporty w docs/okienko-raport/ z 11 i 30 grudnia 2026 wskazują zmianę 568,5 → 584,6 MiB, 4012 → 4135 plików. Narzędzie tools/czujka-storage.mjs dzieli przez 1 048 576 mimo etykiety MB. Ostatni pomiar to 61,3% przyjętego limitu. Inny odczyt panelu wymaga porównania czasu, jednostki i metryki.

- training-screenshots 416,3 → 424,7 MiB, 3044 → 3117 plików, ok. 72,65% całego zajętego miejsca i średnio 143 kB/plik. share-cards 29,3 → 33,8 MiB. Różnica stanów nie mówi ile razy pliki pobrano. Bez usuwania historii. Przy 100 wyświetleniach miniatur po 25 kB zamiast średnio 143 kB byłoby ok. 11,8 MB mniej i tyle samo GET, z dodatkowym kosztem przechowania miniatur.
- sb.js 7813–7868 ma już leniwe podpisywanie i wariant zbiorczy. Przy 20 widocznych obrazach 20 pojedynczych podpisów → 1 partia, do 19 mniej, ok. 6 kB treści podpisów przy 300 B/szt. Nie podpisywać całej ukrytej galerii. profil.html 2217, js/spolecznosc-nowa.mjs 1486 i nutrition.html 2012 sprawdzić pod kątem ponownego użycia ważnych URL. Tam gdzie działa cache 50 min, dodatkowy zysk 0. Dla 10 powtórzeń bez trafienia do 10 podpisów i 3 kB mniej, potencjalnie 1,43 MB mniej GET tylko przy ponownym użyciu treści. Zachować wygaśnięcie i separację kont.
- sw.js 221–270 ma cacheFirst dla publicznych zasobów. Nie dodawać ogólnego cache REST po URL ani zapisywać prywatnych plików i odpowiedzi Auth/Edge w publicznym cache. share-card 837,874,937 korzysta z hasha po autoryzacji. Przy trafieniu zysk z drugiego cache generacji 0.
- Radio sb.js 2360 kieruje najpierw do m3, Supabase stanowi rezerwę. Przy awaryjnym transferze całego pliku 2 MB dla 100 odsłuchów po 20 s z 200 s to 200 MB wobec 20 MB przy zakresie proporcjonalnym do czasu. Do 180 MB mniej przy podobnej liczbie żądań lub większej przy Range. Sprawdzić 206, Content-Range, przerwanie i lokalizację hosta. Przy ruchu tylko na m3 zysk Supabase 0.
- generate-training-plan 237,250, generate-athlete-report 650,669 i generate-coach-brief 374,383 pobierają nakładające się okresy lub projekcje. Dla każdego generatora z częścią wspólną 60 × 150 B do 9 kB i 1 odczyt mniej na generację, jeżeli suma kolumn i dłuższy okres nie zwiększą kosztu. Porównać rozmiary i wynik wyliczeń. Nie reużywać danych między osobami.
- generate-training-plan 1786,2159 i generate-athlete-report 33,500 pobierają załączniki do pamięci przed częścią kontroli rozmiaru. Przy 6 i 8 plikach po 143 kB odpowiednio 0,858 i 1,144 MB. Dwa identyczne załączniki mniej oszczędzą 2 GET i 286 kB. Użyć klucza obiektu w obrębie jednego zadania, sprawdzać metadane i przerywać strumień po przekroczeniu właściwego limitu 4,5 lub 5 MiB. Odrzucenie znanego pliku 8 MiB przed pobraniem oszczędza 8 MiB i jeden GET, osobny HEAD może zniwelować zysk liczby żądań. Nie pomijać prawidłowych materiałów.

## Logowanie

W kodzie funkcji jest 224 miejsc console, w tym 63 log, 23 warn i 138 error. Z 63 aż 27 dotyczy samokontroli detect-moment. Właściwy wpis tej funkcji jest w linii 1263. Pozostałe większe grupy log to plan 13, raport 10, pogoda 4, brief 3. Miejsce w kodzie może emitować zero albo wiele zdarzeń.

| Źródło | Model i działanie |
|---|---|
| get-weather | [pogoda.patch](pogoda.patch) usuwa sukces i trafienie cache, ogranicza ujawnienie miasta. Przy 1000 trafieniach po 150 B mniej o 1000 wpisów i 0,15 MB treści. 0 mniej żądań API. |
| Plan 1867–1893, brief, raport, OCR, żywienie, detect-moment i send-push 279 | [minimalizacja.patch](minimalizacja.patch) zastępuje fragmenty odpowiedzi, URL i szczegóły błędów kodami oraz rozmiarami w 9 plikach. Przy 100 wpisach na daną ścieżkę skróconych z 1 kB do 80 B oszczędność 92 kB, bez zmiany liczby wpisów i żądań. Dla 10 wykonań po 13/10/3 wpisy po 150 B pułap treści odpowiednio 19,5/15/4,5 kB przy jednokrotnym przejściu każdej instrukcji. Zachować kategorie awarii i korelację bez danych osobowych. |
| Przeglądarka, sb.js 7940 | console klienta sam nie trafia do logów Edge. client_errors ma limit 10/stronę i deduplikację 60 s. Przy 100 stronach do 1000 zapisów × 1 kB = 1 MB. Jeżeli połowa to powtórki możliwe do zgrupowania, do 500 i 0,5 MB mniej. Nie tłumić pierwszego błędu ani awarii zapisu bólu. |
| [RAISE w SQL](raise.tsv) | 13 miejsc, również migracje i wycofania. Niewykonywane deklaracje dają 0. Dla aktywnej funkcji 1000 × 200 B = 0,2 MB treści. Najpierw potwierdzić źródło, pozostawić ostrzeżenia i audyt. |

Wielkość treści wpisu nie obejmuje metadanych platformy. Na jedno żądanie może przypadać kilka zdarzeń różnych usług. **Nie ma podstaw do przeliczania powyższych MB bezpośrednio na procent rachunku za logi.**
