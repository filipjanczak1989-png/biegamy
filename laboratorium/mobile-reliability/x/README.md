# X · WAKE UP SAFE

**Werdykt dla automatycznego powrotu do rozmowy po uśpieniu — NO GO do odbioru sprzętowego.** Zgoda na dalsze próby z atrapami. Zero rzeczywistych wywołań modelu i sprzętu. Bez zmian produktu.

## Co zbadano

Alive VII Astry II 19cf55e4c40194fb0d2b53ef02099c2de3899b62, katalog real-vii. Plik versions.mjs i czysty checkout rdzenia wskazują 2c5dc664e187fc168dc44f53ad2b4cbfaf757658. Oryginalny build.mjs bez zmian. [Porównanie 162 plików z Git](logs/identity.txt) uwzględnia wycięcie SVG z szablonu zgodnie z budową. Nazwa roboczego katalogu vi-alive zachowuje zgodność skryptów IX. BEFORE 402ba6bd6593bf3162d96bcf45fb57cf3450a728 pozostaje bez zmian.

[Macierz 76 prób](matrix.csv) · [Podsumowanie](logs/summary.txt) · [Protokół lokalny](LOCAL.md)

| Zakres | Wynik laboratoryjny |
|---|---|
| Tekst | PASS dla kontroli dodatnich, odrzucenia anulowanych odpowiedzi i zmiany profilu. Ryzyko starej tury przy luce zegarów. |
| Synteza | PASS dla STOP, deleteAll i cofnięcia zgody. NO GO dla powrotu bez sygnału uśpienia. Wskaźnik data-voicing w Alive oznacza wejście w odczyt. |
| Mikrofon | PASS dla anulowań. NO GO dla samoczynnego nasłuchu po symulowanej przerwie. Testowana wyłącznie atrapa. |
| Pamięć | PASS dla deleteAll, także w połączeniu z syntetycznym freeze. Trwałość prywatnej pamięci po reinstalacji poza zakresem. |
| Haiku | NOT TESTED. Wyłącznie lokalny adapter i arytmetyka rezerwacji. Bez zgody na uruchomienie usługi. |
| Drugi czytnik | PASS dla unieważnienia tur podczas oczekiwania na atrapę. Klasyfikacja językowa poza zakresem. |

### P0 i rozszerzenie IX

54/54 według tych samych nazw i kryteriów. Po 18 w [rdzeniu z własnym widokiem](logs/original.jsonl), [Alive VII z pełnym zestawem modułów rdzenia](logs/joint.jsonl) i [Alive VII z modułami spakowanymi przez Astrę II](logs/package.jsonl). To trzy konfiguracje 18 scenariuszy. W IX środkowy wariant używał starszego widoku. W X obydwa widoki Alive pochodzą z VII. Próby wyścigów używają lokalnego serwera bibliotecznego, bramki drugiego czytnika i opóźnianego adaptera. W 51 anulowaniach zero wejść do adaptera, rezerwacji na wejściu, salda końcowego, znaczników w historii i następnej turze, późnych odczytów i aktywnych wejść w obserwowalnych kartach. Zamkniętych kart nie mierzymy po zamknięciu. Trzy kontrole dodatnie z wywołaniem, historią, kolejnym kontekstem i odczytem. Końcowy model w events obejmuje niezależną sondę.

22 rozszerzenia dały 18 PASS, 2 RESERVE i 2 CHECK. Dwa restarty po zabiciu procesu podczas pracy adaptera pozostawiają po 0,007912 USD rezerwy w syntetycznej bazie. To nie jest naliczenie opłaty. Przy nieznanym koszcie po wysłaniu rdzeń celowo zachowuje rezerwę. Nie wykazano rozliczenia po awarii. Nie ponawiać automatycznie. Przy przerwaniu przed adapterem saldo wynosiło zero. Przy normalnym zakończeniu opóźnionej atrapy po anulowaniu saldo również wracało do zera.

### Wybudzenie i awarie

- W dwóch CHECK po skoku Date.now o 120 s z ciągłym performance.now czytnik został zwolniony, odpowiedź trafiła do historii, kolejnego kontekstu i odczytu. Skok obu zegarów o 120 s wstrzymał obie próby. Widok używa performance.now, próg sterownika to 90 s. Sama korekta czasu systemowego nie dowodzi uśpienia. Cofnięcie o godzinę nie przerwało bieżącej tury.
- [Minimalna reprodukcja](paused.py) na oficjalnych modułach. Dwie karty, zatrzymany czytnik lub adapter, symulowany skok czasu strony o 8 h, pauza wirtualnych timerów CDP bez freeze. Po zwolnieniu bramki i wznowieniu timerów w obu wariantach jeden odczyt i ponowne otwarcie atrapy mikrofonu. [Czytnik](logs/paused-hibernate.jsonl) i [adapter](logs/paused-modelHibernate.jsonl). elapsed potwierdza zerowe przyrosty obu zegarów i licznika w trakcie pauzy po skoku. Pauza timerów nie wstrzymuje całego wykonywania JavaScript. Serwer nie spał 8 h.
- Pierwsze polecenie Page.setWebLifecycleState nie zamroziło badanej strony. Kontrole short i timeout rejestrują działające timery i pustą listę zdarzeń. To testy oczekiwania. Po 27,5 s brak markera w historii i w kolejnej turze w obu przypadkach, po dwa sygnały odczytu i aktywne wejście. Same sygnały nie identyfikują treści.
- [Jawny syntetyczny freeze/resume](logs/lifecycle.jsonl) pozostawił sesję wstrzymaną, również po usunięciu pamięci z B. Przejście na Filipa podczas pracy czytnika i adaptera bez późnej odpowiedzi. Pierwsze próby w long i profile były niekompletne przez zamknięte ustawienia i przeładowanie strony. Powtórka otwiera ustawienia, czeka na nawigację i sprawdza konto. [Dwa cykle offline/online](logs/long.jsonl) podczas każdej fazy bez odczytu i wznowienia.
- Oryginalny server.mjs przeszedł [próbę startową](logs/smoke.json). Dostarczony privacy.py dwukrotnie przerwał się na z-kontekst ([pierwsza próba](logs/official.log), [druga](logs/retry.log)). memory.mjs chwilowo cofa checkbox do chwili potwierdzenia. [Adaptacja wyłącznie testu](adjusted.py) czeka na rzeczywisty stan pola po kliknięciu. [Powtórka PASS](logs/adjusted.log) obejmuje także odpowiedź zatrzymaną już po obliczeniu.

### Losowanie

[20261231](logs/random.jsonl) 1000 sekwencji, w tym 255 kontroli dodatnich. [1460007](logs/stress.jsonl) 1000 sekwencji wyłącznie z awariami i anulowaniem. Łącznie 6131 wylosowanych działań, 2000/2000 zgodnych z asercjami. Z 1745 unieważnień 879 przed adapterem i 866 już w trakcie. Brak późnej odpowiedzi, markera w historii i kolejnym kontekście, podwójnego wejścia, odczytu i salda po zakończeniu. Ziarno, stan generatora przed sekwencją, kolejność i obserwacje zapisane w każdym wierszu.

To próby Node rzeczywistego sterownika i modułu lab z syntetycznymi zależnościami. 2, 3 lub 5 obiektów sterownika ze wspólną blokadą wejścia. W trybach głosowych konkurują o mikrofon. Sieć i profil reprezentują wywołania portów oraz warunek obecności. sleepDelete zawsze kasuje pamięć. Dodatkowy zegar ścienny jest wstrzyknięty tylko w stress. Wynik nie rozstrzyga zachowania strony bez freeze. Osobne próby Chromium obejmują rzeczywiste karty i lokalny HTTP.

## Odtworzenie

W oddzielnej kopii repo z oboma SHA i poprzednim laboratorium. Node 24.12.0, Python Playwright, /usr/bin/chromium. Użyć nowego katalogu roboczego x z pustym logs, by nie nadpisać wyników. Przejrzeć stderr i liczbę rekordów. Sam kod wyjścia skryptów równoległych nie potwierdza wyniku.

```bash
export d=$(mktemp -d)
bash prepare.sh
python3 identity.py >logs/identity.txt
bash run.sh
bash extra.sh
bash wake.sh
python3 smoke.py >logs/smoke.json
python3 official.py >logs/official.log 2>&1
python3 adjusted.py >logs/adjusted.log
node fuzz.mjs 20261231 1000 >logs/random.jsonl
node fuzz.mjs 1460007 1000 stress >logs/stress.jsonl
bash long.sh
bash short.sh
bash timeout.sh
bash paused.sh
python3 lifecycle.py "$d/vi-alive/core/wieslaw-lab/wieslaw-4" iv "$d/vi-alive" profileWait modelProfileWait frozenDelete modelFrozenDelete hibernate modelHibernate >logs/lifecycle.jsonl
python3 verify.py >logs/summary.txt
```

ASTRA CLOUD III
