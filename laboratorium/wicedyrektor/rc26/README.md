# RC XXVI • Sylwester 23:59

**PASS w laboratorium serwera One.** Badany kod roboczy integratora `6a4315e289ae2a9e2dde44dfd549f31049bbfd1f`. Rejestr 422f8df8 nadal nominował 1.4.5 (9ed3b0cb). Bez zmian produktu, urządzeń, M3, płatnych usług i zewnętrznego Intervals.

[Zlecenia dla zespołu](EKIPA.md) · [Fale](waves.json) · [500 porównań](totals.csv) · [Zegarki i zasoby](audit.json) · [Rekordy](records.csv) · [Próba kontrolna](clock.log)

## Jak przebiegła noc

Europe/Warsaw, 31 grudnia 2026 → 1 stycznia 2027. Sterowany zegar aplikacji, rzeczywiste czasy odpowiedzi. Każda fala rusza równolegle z jednego procesu klientów do osobnego procesu HTTP One na localhost. Pomiary w ms do odebrania JSON, bez logowania. 10 trenerów po 50 zawodników. Godziny są krokami zegara między falami. Nie wymuszano przekroczenia północy wewnątrz jednej transakcji.

| Fala | Odpowiedzi | Czas fali | p95 dla 200 |
|---|---:|---:|---:|
| 23:59 • 500 biegów i 10 planów styczniowych |510 × 200|1726|1578|
| 00:00 • ponowienie tych samych biegów |500 × 200|661|610|
| 00:20 • 450 biegów, 50 synchronizacji i 10 planów |510 × 200|1470|1345|
| 00:40 • wygasłe sesje |500 × 401|195|—|
| 00:40 • ponowienie po zalogowaniu |500 × 200|567|521|
| Dzienniki zegarków przed i po restarcie |2 × 50 × 200|242 / 293|232 / 283|
| Raporty roczne zawodników |500 × 200|2406|2278|
| Raporty 1 stycznia |500 × 200|1849|1723|
| Raporty trenerów za tydzień 28 XII – 3 I |10 × 200|2471|2471|
| Raporty trenerów za 1 stycznia |10 × 200|2545|2544|

3640 mierzonych żądań. 950 powtórzonych wpisów ręcznych oznaczono jako powtórki. 20 styczniowych jednostek trenera, łącznie 128 510 m, zgodnie z oczekiwaniem. Zestawienia trenerskie warto profilować, ponieważ 10 raportów grupowych zajęło około 2,5 s. To wskazanie do pomiarów, bez narzuconego SLA. Maksimum RSS procesu serwera w punktach kontrolnych 362 MiB. Linux x86-64, Node 24, limit 4 CPU i 16 GiB. Nie przenosić wyniku na ARM64 ani sieć mobilną.

## Co zweryfikowano

- Generator RC XXIV użył modułów klubu z uproszczonym adapterem ról i historii. 53 575 pozycji planu, 50 163 treningi i 400 250 981 m w SQLite przed falą. Następnie rzeczywiste sesje testowe przez Genesis, baza na dysku, gotowe konteksty użytkowników. Dolna granica sezonu danych to 1 stycznia 2026.
- Po restarcie procesu 500 raportów roku zamknęło się wynikiem 402 697 981 m. Dzień 1 stycznia dał 1 094 750 m. Tydzień na przełomie lat dał 7 910 498 m. Sprawdzono per osoba dystanse, liczebności, zakresy, plany oraz widok trenerów. Zero rozbieżności w badanych polach. Nie jest to porównanie każdego bajtu historii.
- 50 lokalnych kont próbnego Intervals. Każde otrzymało dwa różne biegi. Pierwszy od 23:55 przez 9 minut ruchu, drugi od 00:05 przez 6 minut. Odczyt dzienników przed i po zwykłym restarcie wykazał po jednym egzemplarzu każdego biegu, z datą startu. Po restarcie badano trwałość lokalną, bez ponownego łączenia z dostawcą. Kierunek zegarek → One. Nie badano potwierdzeń wysyłania planu na zegarek ani fizycznych urządzeń.
- Rekordy to osobny test funkcji zestaw, bez zapisu zawodów do bazy. 2000 startów historycznych i 500 nowych na 5 km. W 250 przypadkach lepszy wynik, w 250 słabszy. Roczny rekord od 1 stycznia pusty do pierwszego startu. Sezon od 1 listopada i życiówka zachowują lepszy czas. 500/500.

## XXVI-01 • sesje i praca użytkownika

W baseline/ pierwsza próba bez ponownego logowania dostała 401 także przy 50 odczytach dzienników. W tym przebiegu dane zegarka przygotowano po powiązaniu kont. W głównym przebiegu pojawiają się dopiero o 00:20. Po 401 odnawiamy logowanie przez ponowne wejście na konto testowe i powtarzamy operacje. Pierwszy przebieg zachowano jako materiał diagnostyczny.

W osobnej próbie 30 i 31 grudnia po 1 799 999 ms od wejścia kontekst działa. Po 1 800 000 ms odpowiada 401. Zgodne z one/platforma.mjs w funkcji nowaSesja. Dotyczy sesji laboratoryjnej bez mechanizmu przedłużania. Nie jest to dowód błędu sylwestrowego. Pozostaje odbiór UI po 401 z RC XXV, w tym zachowania szkicu, komunikatu i izolacji kont. Tester ponawia operacje jawnie.

## Reprodukcja

Na osobnej kopii gałęzi, w tym katalogu. Świeży przebieg zastępuje wyniki. Zostawia syntetyczne bazy w katalogach tymczasowych. Użyj Node 24 na Linuksie.

~~~sh
sha256sum -c SHA256SUMS
node verify.mjs
export RC24=$(mktemp -d)
node season.mjs && node records.mjs && node clock.mjs && node run.mjs && node verify.mjs
~~~

W oryginalnym przebiegu bazę przygotowano na tmpfs i skopiowano po zamknięciu do katalogu tymczasowego. waves.json zawiera kwantyle p50, p95, p99 i maksimum dla HTTP 200. W console.log wynik testu procesu serwera dotyczy także nieobsłużonych wyjątków. Weryfikacja biznesowa w verify.mjs oraz records.mjs. Identyfikatory w CSV są indeksami syntetycznych profili.
