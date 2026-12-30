# Maszyna3 • lista braków do zamknięcia #13

**NO GO dla instalacji.** Przyjmuję poprzedni audyt. Bez ponawiania SSH, nowych agentów, aktywnych prób, zmian ustawień czy dodatkowego transferu testowego na serwerze. Wykorzystać wyłącznie już dostępne dane, a obliczenia prowadzić lokalnie. Poniższe progi to kryteria projektu z etapów III i IV.

## Jeden spójny przedział

Pierwszy przedział do sprawdzenia to **23–29 grudnia 2026 UTC**, od 23.12 godz. 00:00 włącznie do 30.12 godz. 00:00 wyłącznie. Jeżeli nie obejmuje wymaganych zdarzeń, wybrać inne siedem kolejnych pełnych dób z naturalnym nakładaniem się szczytu wyników, odsłuchu radia i kopii. Podać strefę, granice, źródło, krok, oczekiwaną i faktyczną liczbę próbek oraz początek i długość każdej luki. Nie łączyć szczytów z różnych dni. Wspólny pięciominutowy koszyk bez potwierdzenia nakładania się zdarzeń nie wystarcza.

| Pozycja | Co jeszcze jest potrzebne | Próg lub sposób oceny |
|---|---|---|
| CPU | Z istniejącego OCI Compute lub sysstat pobrać serię procentową dla całej VM, krok 1–5 min, p95 i maksimum każdej doby | Najwyższe dobowe p95 ≤40%. Nie sumować dwóch rdzeni. Przy sar uzgodnić definicję CPU, iowait rozliczać osobno. |
| RAM | MemAvailable z Linuksa w KiB / 1 048 576 lub równoważny pomiar agenta, minimum w każdym przedziale i dobie | Najmniejsza wartość ≥5 GiB. Nie wyprowadzać z MemoryUtilization, MemFree ani jednej migawki. |
| I/O | Z istniejącego sysstat wartość %iowait dla all. Z dostępnych pomiarów PSI io some/full i czas trwania zastojów. Dla dysku danych p95 i maks. await, długość kolejki, IOPS, MB/s oraz liczba ograniczeń wolumenu i błędów | Najgorsze dobowe p95 iowait <5%. Zastój full lub kolejka wymaga porównania z opóźnieniami usług. Nierozstrzygnięte przeciążenie blokuje. Brak PSI podać jawnie, ewentualny równoważny dowód należy ocenić osobno. |
| Sieć | Przyrosty odebranych i wysłanych bajtów w tym samym czasie oraz potwierdzony limit Mbps danej konfiguracji z OCI. Dodatkowo odrzucenia, retransmisje jeśli dostępne i miesięczny zapas egress | Dla każdej próbki większy z kierunków × 8 × 100 / (sekundy × Mbps × 10⁶). Najgorsze dobowe p95 <60%. Nie sumować wielokrotnie interfejsów wirtualnych. Gdy obowiązuje limit wspólny dla kierunków, sprawdzić także ich sumę względem tego limitu. |
| OOM i swap | Dzienna różnica oom_kill, zdarzenia OOM usług, przyrost pswpin i pswpout w stronach, maks. tempo oraz najdłuższa seria. Zaznaczyć restart lub reset licznika | OOM = 0. Bez trwałego swapowania. Jednorazowy ruch wymaga oceny czasu i wpływu. Brak zainstalowanego swapu potwierdzić z audytu. |
| Wyniki | Czas największej liczby zapisów i żądań, zapisy/min, p95 odpowiedzi, błędy zapisu, 5xx, czas pracy kolektorów, blokady oraz zaległości | Udokumentować bazę do odtworzenia na kopii. W próbie poza M3 zero utraconych wyników, dodatkowych błędów i wzrost p95 ≤10% względem tej samej próby bez One. |
| Radio | Szczyt aktywnych odsłuchów, Mbps, p95 startu, przerwy/buforowanie, błędy HTTP i przełączenia na zapas. Jeżeli istnieją tylko dane serwera, wskazać brak pomiaru klienta | W próbie poza M3 brak przerw i nowych błędów. Ruch na zapasie może maskować awarię głównego źródła. |
| Kopie | Faktyczny start, koniec, czas wysyłki, wynik, przyrost zajęcia i maksymalny dysk tymczasowy przy kopii wraz z jej kontrolą | Dowód obecności w tym samym przedziale co wyniki i radio. Dla wspólnego szczytu podać również maksima, minimum RAM, I/O i opóźnienia usług. Nie uruchamiać kopii na żądanie. |

## Z wcześniejszego raportu i dokumentacji operatora

- Zidentyfikować, którego systemu plików dotyczy 41,61 GiB. Dla /srv, /, /var i /var/log podać pojemność, wolne bajty, wszystkie i wolne inody. Sprawdzić zapas po uwzględnieniu maksymalnej równoczesnej przestrzeni roboczej produkcji i kwoty TEST. Na /srv po 12 GiB i 100 tys. inodów musi pozostać ≥25% obu oraz ≥5 GiB. Na pozostałych ≥25%. Liczyć raz dla wspólnego urządzenia.
- Potwierdzić obsługę i egzekwowalność kwoty bez przemontowania, cgroup v2 cpu/memory/io/pids i wyłączenia swap dla TEST, zgodność systemd, namespace, brak kolizji z proxy, kontami, katalogami i siecią. Nie przesyłać inwentarza. Uprawnienia i skuteczność egzekwowania testować tylko na niezależnej kopii.
- Filip potwierdza ostatnią udaną kopię poza M3 i ostatnie **odtworzenie** osobno dla wyników i radia. Potrzebne data UTC, zakres, wiek użytej kopii, wynik kontroli kompletności, czas powrotu, osoba odpowiedzialna i informacja o zgodności rejestru usunięć tam, gdzie dotyczy. Jeżeli dla radia odpowiada inny operator, Filip wskazuje go przed GO.
- Potwierdzić już posiadane VPN, miejsce dla kopii i niezależnego świadka, Auth TEST i zapas transferu za 0 zł. Bez zmiany planu, powiększania dysku ani aktywacji płatnych funkcji.

## Obliczenia na komputerze Astry

Opcjonalnie wypełnić lokalną kopię [pomiary.csv](pomiary.csv). Jeden wiersz na początek przedziału w UTC np. 2026-12-23T00:00:00Z, separator przecinek, liczby z kropką. Pola rx_B i tx_B to bajty za przedział, nie liczniki od startu. PSI w procentach czasu danego przedziału, nie suma od startu. Ostatnie trzy pola 0/1 dotyczą faktycznej aktywności, wyniki_szczyt oznacza szczyt. W razie braku źródła nie wpisywać zera. Nie interpolować luk. Dla kroku 300 s oczekiwane 288 wierszy na dobę, 2016 w tygodniu.

```sh
python3 -I -B okno.py pomiary.csv 2026-12-23 300
```

Skrypt podaje luki jako [początek UTC, sekundy]. P95 to element na pozycji zaokrąglonej w górę z 0,95 × N. Wynik przy lukach jest częściowy. Kod 0 dotyczy tylko przeliczonych metryk. Poza skryptem zostają ocena presji I/O, zdarzeń usług, przepustowości, faktycznego pokrycia szczytów, kopii, izolacji i kosztów. Przy braku pełnego źródła przekazać dostępne agregaty i dokładną nazwę braku. Samo odczekanie tygodnia nie odtworzy niezapisywanej metryki.

**Do #13 tylko dostępność i braki.** Prywatnie do kwalifikacji wystarczy siedem wierszy agregatów dobowych, jeden opis wspólnego szczytu, wyniki kontroli i status odtworzeń. Bez zrzutów, adresów, kluczy, treści rozmów i surowych danych.
