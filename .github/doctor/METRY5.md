# Reality Check V • BLOCK spójności trzech ksiąg

[Surowe wyniki syntetyczne](DOWODY5.txt) · [Procedura przyszłego odczytu](ODCZYT5.md) · [Poprzedni raport](METRY4.md)

Narzędzia 13c73c9f19f854a4890e562afcc0353ce8fc4cf4. Punkt Wicedyrektora d3617f9e8ec7ee3351771a27522d618a5e8830f0 (base5). Najnowsza robocza poprawka 3a7b9afd2684a808196708e57b094c91e5b86d86 (tip5). Osobne czyste kopie. Na obu SHA te same 32 odczyty i te same wyniki. To stany trzech eksperymentów, nie 32 niezależne usterki. Nominacja INCOMPLETE, oba rejestry nadal wskazują 1.3.3. Nie jest to werdykt całego produktu.

## Księgi i decyzje K1

| Stan | Źródło brutto | One | Dla Fabianka | Akcja minus One |
|---|---:|---:|---:|---:|
| Ręczny, Intervals, Strava po 4257 | 12771 | 4257 | 12771 | +8514 |
| Po wyborze zegarka, ponowieniu i dwukrotnym zostaw | 12771 | 4257 | 12771 | +8514 |
| Po dwukrotnym wylacz i ponowieniu | 12771 | 4257 | 4257 | 0 |
| Zmiana 4257 na 5021, przed wyrównaniem | 4257 | 5021 | 4257 | −764 |
| Po wyrównaniu | 5020 | 5021 | 5020 | −1 |
| Zmiana 1337 na 1501 sekund i wyrównanie | 5020 | 5021 | 5020 | −1 |
| Wycofanie, ponowienie i wyrównanie | 5020 | 0 | 5020 | +5020 |
| Przywrócenie, ponowienie i wyrównanie | 5020 | 5021 | 5020 | −1 |

- **P0 RC3-AKCJA**. Przed decyzją 2 kopie oczekujące, po decyzji 2 potwierdzone. Domyślna polityka zachowuje saldo. Kontrpróba na tymczasowym PostgreSQL z jawnym wyłączeniem potwierdzonych kopii jest powtarzalna. Trzy dowody źródłowe zostają. Nie oznacza zgody na wykonanie korekty poza laboratorium. Kryterium zamknięcia przed przejściem to jawna decyzja operatora oraz rozliczenie po jej zastosowaniu.
- **P0 W5**. Wycofany trening przestaje być aktywny w One. Licznik wciąż obejmuje 5020 m. Raport wskazuje jeden ukryty wpis do decyzji. Nie utożsamiać wycofania z automatycznym prawem zmiany historii. Wymaga udokumentowanej decyzji i salda zgodnego z polityką, także po przywróceniu.
- **P1 M5**. one/migracja/biegi.mjs oblicza km jako Math.round(m/10)/100. Jeden metr znika w zapisie po wyrównaniu, nie wyłącznie w prezentacji. Wymagać zachowania 5021 lub jawnie zatwierdzonej i rozliczonej różnicy. Czas 1501 s potwierdzony w obu zapisach po wyrównaniu. Sama akcja nie zwraca czasu.
- **P1 D5**. Zmiana logged_at w syntetycznym źródle tego samego ID po pierwszej migracji z 18 XII 2026 na 13 XII, 30 XI, 31 XII 2025 i 1 I 2026. Okno syntetycznej akcji rozszerzone do 30 XII 2025. Akcja uwzględnia nowy dzień, One utrzymuje pierwotny start również po powtórzeniu. Przy korekcie na 31 XII przesunięcie dotyczy dnia, tygodnia, miesiąca i roku mimo salda 4257 w obu księgach. 8/11 obserwacji z falseMatch, pozostałe to stan początkowy i powrót do oryginalnej daty. Wymaga jawnego uzgodnienia daty albo oznaczonego konfliktu. Bez automatycznego nadpisania godzin. Próba dotyczy korekty źródła, nie edycji w formularzu.
- **P1 R15**. Na 3a7b9afd poniedziałek zachowany, tygodnie 6000 i 3200 m. Dwa poprawne UTC przy mieszanych godzinach nadal −120 min. W legacy drugie 02:15 −60 min przy utraconej strefie. Pełny test czerwony. DEL4 teraz PASS 8/8. SRC4 utrzymuje różnicę źródła w 4 z 6 porównań. Dodatkowe testy produktu migracja-godziny, ulica-odejscie i migracja-audyt na 3a7b9afd 31/31. Nie powtarzano całej regresji.

## Instrukcja

Laboratorium Linux, Node 24.12.0, PostgreSQL 17, TZ Europe/Warsaw. D wskazuje bezwzględną ścieżkę .github/doctor gałęzi narzędzi. W czystej oddzielnej kopii produktu po przygotowaniu zależności wykonać w Bash.

```bash
export TZ=Europe/Warsaw BM_FILM=0
S=$(git rev-parse HEAD)
for m in triple edit date; do
  node --no-warnings "$D/meter5.mjs" "$S" "$m"
  echo "$m $?"
done
node --test "$D"/*.test.mjs
node --no-warnings --test one/{migracja-godziny,ulica-odejscie,migracja-audyt}.test.mjs
```

DOWODY5 zawiera kody wyjścia i wyniki końcowych prób. new i base w status5 to wcześniejsze czerwone powtórki przed dodaniem kontroli pełnego okna i dodatkowych różnic. Odczyty rozliczeniowe tip5 i base5 są miarodajne. Kod 1 każdej z trzech prób potwierdza wykrytą niezgodność, nie oznacza niepowodzenia każdego etapu. Kwoty w metrach, czasy w sekundach, UTC w ms. W check delta oznacza odczyt minus odniesienie. sourceVsOne to surowe zapisy minus One, actionVsSource to kwalifikowana akcja minus surowe, actionVsOne to akcja minus One. Suma różnic po każdym poziomie czasu jest tym samym saldem, nie dodawać poziomów. Samo zachowanie trzech surowych dowodów po wyłączeniu nie blokuje. Rozkład okresów policzony przez Doctor z dziennika i dziennych odczytów funkcji akcji, oddzielnie zweryfikowano pełne okno. Nie są to testy ekranów.

Pełny audyt-licznikow.sql działał tylko na scenach syntetycznych. Porównano przed i po surowe wpisy i wkład kontrolny. Osobno odczytano kolumny zapytania bez opakowania transakcyjnego. licznik_km i kontrola_km zgodne na poziomie precyzji SQL. order4 wykrył dwie kopie, 8,51 km w SQL i 8,52 km w raporcie One wobec 8514 m. Do rozliczenia użyto bezpośrednio wartości metrowych, nie tych dwóch zaokrągleń.

Release Doctor 143/143. Testy obejmują zmianę roku w jednym tygodniu, tygodnia przy tym samym miesiącu, czasu, UTC, ID, źródła oraz brak jednego metra. W czystej kopii narzędzi uruchomić `node .github/doctor/next.mjs --wait /tmp/one-reality5`. Sprawdza oba rejestry co pięć minut, teraz także sekwencje 14 i 15 po formalnej nominacji. Tworzy świeżą kopię i wywołuje DAILY oraz bramki migracji. Użyć nowego katalogu dla każdej powtórki. Przerwane odczyty Git (HTTP 503 i odmowa startu przy niezatwierdzonej dokumentacji) nie były wynikami odbioru. Bez stałego obserwatora. Audyt historii rzeczywistych użytkowników NOT TESTED. Powrót narzędzia do bc8d265f4deac767ca58d73f4b0242db582f401a nie wymaga zmiany produktu.

🔵 ASTRA CLOUD I — DATA INTEGRITY
