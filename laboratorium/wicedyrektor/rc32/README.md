# RC XXXII • Wojna o Puchar Klubu

**Zgłoszenie XXXII-01. Proponowany P1 dla rywalizacji o nagrody.** Przy jednym biegu trzy źródła dają automatycznie jeden wpis. Jeżeli właściciel uzna pozostałe pomiary za osobne biegi, wspólny licznik i warunki odznak uwzględniają wszystkie trzy. Wynik może zmienić zwycięzcę. Warto rozdzielić prawo do zapisu w dzienniku i zatwierdzenie wyniku do nagrody.

Robocze One 6a4315e289ae2a9e2dde44dfd549f31049bbfd1f. Dane wyłącznie syntetyczne. Użyto lokalnego HTTP One, testowego serwera Intervals i modułów One. Nie podłączano sprzętu ani kont zewnętrznych. Bez płatności, oficjalnych zawodów i zmian produktu.

## Co rzeczywiście policzyło One

[Przebieg 500 osób](cup.json) · [Dystanse po restarcie](field.csv) · [Kontrole importu](checks.json) · [Widok organizatora](teams.json)

500 osób z laboratoryjną zgodą na październikową akcję. 499 biegów ręcznych oraz trzy rekordy z jednego konta symulatora Intervals oznaczone Garmin, COROS i Polar. Start wspólny, czasy 3200–3202 s. Pomiary 10 000, 10 010 i 10 020 m. Limit tego wydarzenia to 30 000 m na osobę dziennie.

| Stan | Wkład osoby w One (m) | Wspólna suma One (m) | Miejsce testowe |
|---|---:|---:|---:|
| Dwa wpisy czekają | 10000 | 2547249 | 3 |
| Jeden uznany za osobny | 20010 | 2557259 | 1 |
| Oba uznane za osobne | 30000 | 2567249 | 1 |
| Restart serwera | 30000 | 2567249 | 1 |
| Korekta 10020 na 6000 | 26010 | 2563259 | 1 |
| Wycofanie 6000 | 20010 | 2557259 | 1 |
| Wycofanie 10010 i kolejny restart | 10000 | 2547249 | 3 |

Wycofanie to operacja One usuwająca wkład z bieżącego wyniku. Nie oznacza fizycznego skasowania historii. Restart oznacza zamknięcie i otwarcie serwera na tych samych bazach w procesie testowym.

## Klasyfikacja i drużyny

Miejsca wylicza tester według sumy metrów, z remisami 1, 1, 3. To symulowany regulamin. Nie korzystamy z rankingu czasowego World ani tabeli pojedynków. W bazowym podziale po 50 osób drużyna badanego zawodnika prowadziła od początku. W drugim podziale zawodnicy 1 i 100 zamienili się zespołami, rozdzielając dwóch liderów po 20 km. Pierwsza drużyna przeszła z 256 224 na 276 224 m, wyprzedzając obie z wynikiem 266 225 m.

Osobna próba przez moduł organizatora odtwarza dystanse z dziennika na syntetycznych migawkach i porównuje sumy dziesięciu ekip z obliczeniami testera. Przy fikcyjnej stawce 1 zł/km widoczna deklaracja rośnie z 2547,24 do 2567,24 zł. Nie jest to dowód przelewu. Przy zmianie przypisania zawodnika z biegami 9 km przed i 11 km po połowie miesiąca cały wkład 20 km przechodzi do nowego zespołu. Test porównuje dwa składy w katalogu, a nie historię członkostwa. Zasada transferu wymaga decyzji organizatora.

## Kontrole

- Trzy identyczne pomiary oraz rozbieżne pomiary z odstępem między kolejnymi startami 0, 5, 60, 120, 300 i 600 s. W każdym przypadku jeden zapis i dwie decyzje. Po wskazaniu duplikatów, synchronizacji i restarcie pozostaje 10 km.
- Dla trzech osobnych wpisów pojawiły się dodatkowe warunki odznak 20km_tydzien, polmaraton_tydz i tydzien_mocy. Po wycofaniu dwóch wpisów wróciła poprzednia lista. Analiza pokazywała cały czas jeden wynik na 10 km.
- Warszawa, granica września i października, dwie godziny 02:30 przy cofnięciu zegara 25 października oraz początek listopada. Moduł rozliczeń zwrócił oczekiwane 14 km przed północą i stan archiwalny po północy. Zmiany po zamknięciu oficjalnych wyników nie były badane.

## Zalecenia

Przed zatwierdzeniem do klasyfikacji oznaczać nakładające się aktywności do wyjaśnienia. Do tego czasu liczyć jeden zweryfikowany wkład również w deklaracji sponsora. Zachować oryginalne pomiary i możliwość zatwierdzenia rzeczywiście odrębnych biegów. Po korekcie ponownie sprawdzić wynik indywidualny, drużynowy, odznaki i kwotę. Ostateczne zasady remisu i zmiany zespołu opublikować przed startem.

## Powtórzenie

W tym katalogu w czystej kopii gałęzi wicedyrektor/rc32, Node 24.12.0 i Python 3. Przebieg odświeża pliki wynikowe. Samo python verify.py sprawdza istniejące dowody.

```sh
node --no-warnings cup.mjs
node --no-warnings checks.mjs
node --no-warnings teams.mjs
python verify.py
```
