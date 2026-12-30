# Mission Control II • laboratorium raportów

Wyłącznie syntetyczny klon bez łączności zewnętrznej. Skrypty nie instalują usług. Wyniki pozostają poza repozytorium. Nie uruchamiać na M3 ani komputerze obsługującym wyniki lub radio.

## Źródła

- RC XXIV fd156d1e8af5c7bfa033e5c88ab416d3d50b4c64, RC XXV a35aba880b3e503a27187dbd4568d3a10ff92d05.
- RC XXVI 567ec030d1c8d6cbd2d81593241dbcc6b559ab21 i roboczy kod One 6a4315e289ae2a9e2dde44dfd549f31049bbfd1f. Rozdzielić rewizję testów i produktu. Roczna historia dotyczy danych wejściowych. Trener pyta o tydzień i jeden dzień.
- Testy strat po restarcie i kopii w źródłach One wymagają dodatkowo kompletnej lokalnej instalacji zależności zgodnej z rewizją, Node 24.12.0, narzędzi age, rsync i Caddy. Najpierw sprawdzić `node one/przygotuj.mjs`, potem `node one/hosting/proba.mjs` i `node one/hosting/proba-niezawodnosci.mjs --smierci-3 --ziarno-7`. Wymagany obiekt Git przypiętego Next. Bez kluczy i usług zewnętrznych.
- Oddzielna próba limitów jądra według [Mission Control](../mission-control/LAB.md) w jednorazowym gościu QEMU TCG.

## Odtworzenie

Potrzebne Bash, Linux x86-64, Node 24.22.3, Python 3.11+, Git z obydwoma obiektami źródłowymi XXVI i dostępem do /proc własnego procesu. Uruchamiać w odłączonej VM z loopback, w katalogu skryptów. Zmienna LAB_OFFLINE jest oświadczeniem operatora. Potwierdzić brak zewnętrznych tras przed startem. Katalog przeznaczyć na zniszczenie po próbie. Nie wysyłać baz, kluczy testowych ani logów sesji.

```bash
python3 -IB test.py
LAB_OFFLINE=YES bash run.sh /lokalna/kopia/biegamy
```

Skrypt przeprowadza próby kolejno dla powtarzalności. Rozkład obciążeń tła może różnić się od pierwszego przebiegu. Używa wyłącznie Git archive i kopii w świeżym katalogu. Zatrzymuje się po błędzie. Nie używać Python -O. Liczba rund i host wpływają na wynik. Plik stats.csv zawiera miary z poszczególnych prób. Wartości czasów w ms, CPU jako suma user i system serwera, rchar/wchar jako logiczne bajty procesu wraz z IPC, read_bytes/write_bytes jako bajty przypisane przez Linux do warstwy składowania. syscr i syscw liczą wywołania. Nie sumować różnych warstw I/O.

- N to zastane zasoby. A–D stosują powinowactwo i strażnika RSS po starcie serwera. A i B dodatkowo zatrzymują proces okresowo. To nie jest izolacja cgroup. Pamięć szczytowa narasta od startu danego procesu. Nie zaliczać testu jako kwalifikacji sprzętu ARM.
- bench.mjs mierzy żądania do odebrania treści i jej dekodowania. only wysyła 10 raportów, idle 5 lekkich operacji i 5 zapisów bólu, mixed rozpoczyna je ok. 10 ms po wysłaniu raportów. backup dodaje osobny proces tworzenia i odtworzenia pięciu plików. Odczyty kontrolne zgłoszeń następują po pomiarze. Spójność między bazami wymaga procedury One.
- pair.sh ogranicza fixture do dwóch aktywnych sesji zawodników. serial.sh rozpoczyna jeden raport na raz na zmianę dla kolejnych trenerów. Pięć zapisów i pięć lekkich operacji na każdy raport. reuse.sh powtarza ten sam tydzień. Nie przenosić ich czasów na inne scenariusze. Przy porównaniu profili sprawdzić rozgrzanie cache i kolejność zapytań.
- faults.py przyjmuje wyłącznie wskazaną przez run.sh zamkniętą syntetyczną bazę generatora. Kontrola niedostępności dostawcy korzysta z lokalnego modelu rozliczeń etapu V. Produkcyjnych danych nie wolno w ten sposób przywracać.

## Kalkulator offline

```bash
python3 -IB growth.py --defaults > zalozenia.json
python3 -IB growth.py --config zalozenia.json > koszty.csv
```

Dane wejściowe w USD. Stawki zerowe wyrażają założenie o posiadanych zasobach. Brak zapasu oznacza konieczność wyceny lub ograniczenia zakresu. compute_USD to stała stawka miesięczna dla wybranego hosta, pozostałe ceny jednostkowe dotyczą GiB. Osobno wyceniać każdy wymagany rozmiar hosta. Wartość credit_days określa potwierdzone dni w danym miesiącu, domyślnie zero. Nie przedłużać salda automatycznie. Pełny koszt zakłada osobną zgodę na płatne AI.

Pomiary porównawcze 1500 tur w one/human/Decyzja.md na 6a4315e2 pochodzą z tokenizera Qwen. Kwoty Haiku dla nich są symulacją. Pozostałe źródła to RC XXIII 6dda9694 i wieslaw-lab/wieslaw-4/EKONOMIA.md na 1106241d. Dla IV przyjęto taką samą liczbę wywołań jak w III. Model nie obniża wydatków z powodu potencjalnych trafień cache.

Opcjonalne `--usage lokalny.json` zastępuje koszt obu torów rzeczywistymi agregatami. Dwa klucze chat i reader, każdy zawiera sessions (dodatnia liczba reprezentatywnych sesji), input_tokens (wyłącznie zwykłe), output_tokens, cache_read_input_tokens i cache_creation_input_tokens (zapis 5 min). Wszystkie tokeny to sumy dla wskazanych sesji. Bez treści, kluczy i identyfikatorów. Nie mieszać taryf ani sumować cache drugi raz. Kalkulator nie przyznaje budżetu i nie kontaktuje się z API.
