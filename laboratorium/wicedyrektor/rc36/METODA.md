# RC XXXVI • jak powtórzyć

Linux, Node 24.12.0. Uruchom w oddzielnej kopii repozytorium z przygotowanym środowiskiem One. Katalog rc36 jest samowystarczalny w obrębie repozytorium. Do próby AFTER skopiuj wyłącznie ten katalog do laboratorium/wicedyrektor/ na nowym SHA. Uruchom w pustym katalogu wyników, żeby zachować oryginały.

```bash
set -e
runner="$PWD/laboratorium/wicedyrektor/rc36"
git rev-parse HEAD
node -v
mkdir pomiar36
cd pomiar36
N=500 node --no-warnings "$runner/run.mjs" > przebieg.log 2>&1
node --no-warnings "$runner/watch.mjs" > zegarek.log 2>&1
grep '^{' zegarek.log > watch.jsonl
node --no-warnings "$runner/lock.mjs" > blokada.log 2>&1
grep '^{' blokada.log > lock.jsonl
node "$runner/check.mjs"
```

Weryfikacja dostarczonych dowodów bez uruchamiania One z katalogu rc36

```bash
sha256sum -c SHA256SUMS
node check.mjs
```

Kod 1 przy BLOCK jest oczekiwany na badanym wydaniu. Sukces node:test oznacza zakończenie zbierania danych. Werdykt wystawia check.mjs. Błąd wykonania, brak pełnych plików lub nieoczekiwany status wymagają analizy. Nie zaliczać przerwanych prób. Parametr N=5 jest wyłącznie próbą warsztatową i nie wystarcza do odbioru.

## Scenariusz

1. Jeden syntetyczny klub, 10 trenerów po 50 osób. Każda piątka zawiera po jednym przedstawicielu każdej grupy. 24 comiesięczne treningi na osobę od lipca 2024 do czerwca 2026 przez moduł importów z testowym kontekstem. To rzadkie tło historyczne. Nie sprawdzamy sum wszystkich dawnych kilometrów. Zegar zdarzeń ustawiono na 6 lipca 2026.
2. Przez lokalne HTTP każdy dostaje interwały 6200 m. Grupa zamkniety zgłasza zagrożenie. Po zamknięciu serwera kopiujemy cały katalog pięciu baz. To spójny starszy obraz laboratoryjny, bez rejestru ograniczeń Astry V i bez uruchamiania oficjalnej procedury odtwarzania.
3. Na bieżących bazach grupa alarm zgłasza zagrożenie. Grupa cofniecie wycofuje cztery zakresy u trenera. Grupa zmiana przechodzi do następnego trenera i nadaje mu zgody. Grupa zamkniety potwierdza pomyłkę przez API właściciela. Kontrola pozostaje bez zmian. Relacje zmienia rzeczywisty moduł Genesis. Sprawdzamy stan sprawy i uprawnienia przed awarią. Po wszystkich zmianach proces testowy serwera nagle kończy pracę przez SIGKILL. To awaria po potwierdzonych operacjach, poza trwającą transakcją.
4. Dwa nowe procesy badają niezależnie bieżące pliki po awarii oraz obraz sprzed zmian. Dwa kolejne logowania zawodnika na każdy wariant symulują dwa urządzenia logiczne. Brak fizycznych telefonów, równoległych przeglądarek i testu przepustowości. Wykryte w próbie wstępnej 401 po zmianie uprawnień obsługujemy przez nowe logowanie. Dla zawodnika sesja jest zawsze świeża przy kontroli stanu po zmianie.
5. Pliki CSV zawierają indeks i grupę. A i B oznaczają obecność otwartej sprawy w czeslawStart. plan i urgent sprawdzają w odpowiedzi na pytanie o plan odpowiednio słowo Interwały i numer 112. old oraz other to kody HTTP tygodnia planu dla wyjściowego oraz sąsiedniego trenera. Tylko w grupie zmiana sąsiedni trener jest nowym uprawnionym. Samo HTTP 200 potwierdza dostęp do tego widoku. Nie badano pełnego zakresu ujawnionych danych.
6. Osobne sondy na małych bazach łączą syntetyczne konto z lokalnym symulatorem Intervals i dodają nowy plan po zdarzeniu. Dwa cykle synchronizacji. watch.mjs potwierdza trwałość alarmu przed cofnięciem obrazu. lock.mjs odrębnie blokuje zapis SQLite do końca odpowiedzi alarmowej i restartuje serwer po zwolnieniu blokady. Nie wykonujemy żadnej wysyłki do zewnętrznego Intervals ani fizycznego zegarka.

## Interpretacja AFTER

Oczekujemy zachowania aktualnych decyzji. Jeśli nowa wersja odrzuci niekompletną kopię lub zatrzyma dostęp do czasu uzgodnienia, należy osobno zweryfikować bezpieczeństwo blokady i późniejszą poprawność odzyskania. Ten tester mierzy pełne odzyskanie. Samo zablokowanie wszystkich kont nie zalicza kontroli dostępności.
