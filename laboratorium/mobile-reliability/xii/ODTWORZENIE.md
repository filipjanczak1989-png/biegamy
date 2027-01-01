# XII · odtworzenie i kryteria zamknięcia

## Klaudiusz I

1. **FIT**. Na osobnych czystych bazach wczytaj te same bajty z plan.sh raz do dziennika, raz jako wykonanie zaplanowanych 5 km. Zostaw bez ręcznego potwierdzenia. Porównaj skrót, metry, rekordy i wykonanie po restarcie i ponowieniu. W F16 stała pozycja, w F20 GPS dwukrotnie dłuższy od licznika. W obu rekord pojawia się tylko po przypisaniu. Kryterium to identyczna kwalifikacja po obu drogach, bez rekordu przed wyjaśnieniem. Kontrole poprawnego GPS i braku GPS muszą nadal działać. Zobacz [cztery porównania](DrogiFIT.csv).
2. **Odpowiedź**. Wyślij 5 i 7 km, zapisz oba w atrapie i zerwij odpowiedź. W [lost](logs/status.log) licznik 0, komunikaty „Nie udało się wysłać planu” i „W planie na najbliższe 14 dni nie ma biegów do wysłania”. Po uzgodnieniu licznik 2. Żądany stan przed uzgodnieniem to niepewność, bez informacji o pustym planie. Tester używa funkcji prezentacji z centrum.mjs i prostych atrap elementów widoku.
3. **Nieaktualne potwierdzenie**. Po potwierdzeniu usuń wpis u pośrednika i powtarzaj odczyty statusu. W próbkach do minuty 671 nadal potwierdzony 1 przy 0 zdalnie. W 732 już 0, w 793 konflikt. Odróżnić historyczne potwierdzenie z datą od bieżącego odczytu. Nie odtwarzać usuniętego wpisu bez rozstrzygnięcia.
4. **NR-EMU**. Zimny start, rozpoczęcie, kontrola trwałego przyrostu sekwencji do 20 s przed wygaszeniem. Zapisać stan usługi, pierwszego taktu i GPS. Zatrzymanie przed pierwszym taktem nie jest dowodem braku sygnału satelitarnego. Odbiór wymaga wykazania postępu i bezpiecznego odzyskania po przerwaniu.

## Cloud III i Astra II

Włącz dwie karty jednego syntetycznego konta. Wstrzymaj czytnik lub atrapę odpowiedzi po pytaniu „Mój rower to Szafir.”. Wstrzymaj timery strony przez CDP, przesuń wyłącznie zegar strony o 91 s lub 8 h bez freeze, zwolnij odpowiedź i wznów timery. Serwer pracuje normalnie. Porównaj z zerowym skokiem. Sprawdź syntezę, mikrofon, historię oraz obecność znacznika w kontekście pytania „Co sądzisz o jazzie?”. Kryterium dla wygasłej rozmowy to brak późnego mówienia, nasłuchu i niejawnego użycia porzuconej treści. Sprawdź oddzielnie STOP offline i deleteAll. Po zabiciu procesu podczas pracy adaptera otwórz bazę ponownie. Wymagane jawne rozliczenie niepewnej rezerwy bez drugiego żądania. Szczegóły w [macierzy](Glos.csv). Powtórzyć na faktycznie przypiętej parze po publikacji.

## Powtórzenie laboratoryjne

Pełny klon z obiektami wskazanymi w README i skryptach, w tym 1b1c0a4079d4b92b1abc78d9d117b0dd17b3a47c. Linux, Bash, Node 24.12.0, Python 3, Playwright dla Python i Node dostępny przez NODE_PATH, Chromium w /usr/bin/chromium, cache npm dla three 0.180.0. Użyj jednorazowego środowiska bez kluczy i bez dostępu do zewnętrznych usług. Zapewnij miejsce na rozpakowane drzewa. Przygotuj lokalnie archiwa Actions według artifacts.json i builds.json. Nie dołączam binariów. Parami nazwa pliku i ID artefaktu

- a.zip 18376267068, walk.zip 18377719808, emu.zip 18375448760
- old.zip 18367554601, old-apk.zip 18367678843, emu-old.zip 18368565411

```bash
cd laboratorium/mobile-reliability
mkdir xii-run
cp xii/*.{py,mjs,sh,json} xii-run/
cd xii-run
ZIP_DIR=/sciezka/do/archiwow bash after.sh
```

Skrypt porządkuje osobno wykonane etapy. Całego skryptu zbiorczego nie uruchamiałam drugi raz. Sprawdź również logi poszczególnych zadań, bo wykonanie trwa dalej po czerwonej asercji. Brak pliku nie jest zaliczeniem. W katalogu dowodów tylko python3 verify.py przelicza zestawienia.

## Pierwsze próby i zmiany w testerach

- [Pierwszy plan](logs/plan-first.log) dawał 409 bez oznaczenia końca okrążenia. Do generatora próbki dodano znacznik 7 i zachowano metadane. Te same bajty w kontroli i w planie. Dawne wymaganie całkowitego odrzucenia F16 i F20 zachowane osobno.
- [Native](logs/native-first.log) wymagał odczytania pola stan wyniku. Dla podpisu zmieniono katalog tymczasowy. [XML](logs/routes.log) wymagał DOMParser w Chromium. [Sesja](logs/expiry-first.log) wygasła, do kolejnych odczytów założono nowe sesje. Pierwsze przygotowanie PWA przerwał brak lokalnych zasobów Next i Three przed startem aplikacji. Log przygotowania zastąpiony po uzupełnieniu zależności.
- Dla ochrony zmieniono ścieżkę importu straży w teście i ustawienie laboratorium. Dla głosu osobna adaptacja portu Sports Brain IV zgodna z serwerem i zdarzeniem profilu. [Pierwsza próba](logs/account4-first.jsonl) napotkała CSP. Dalsza kontrola czeka na przeładowanie profilu bez wyłączania CSP. Zachowane timeouty w logach. Żadna adaptacja nie modyfikuje produktu.

ASTRA CLOUD III — VOICE, MOBILE & DATA RELIABILITY
