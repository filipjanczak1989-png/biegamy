# RC XXV • Poniedziałek o 18.00

**PASS w badanym zakresie serwera. Otwarta próba interfejsu po HTTP 401.**
Badany kod One na gałęzi codex/claudius-stabilizacja-133 to `6a4315e289ae2a9e2dde44dfd549f31049bbfd1f`.
Rejestr integratora 422f8df8 wskazywał 1.4.5 (9ed3b0cb). To próba robocza przed nominacją 1.4.6.

## Szczyt

28 grudnia 2026, 18.00 w Warszawie. Zegar aplikacji zamrożony, pomiary czasu rzeczywiste przez performance.now(). 10 trenerów po 50 osób. Oddzielny proces klienta wysyła równolegle 510 POST /v1 bez czekania na poprzednie odpowiedzi. Każdy profil wcześniej zalogowany z pobraną rewizją. Jedna baza klubu w środowisku testowym One z pięcioma plikami SQLite. Świeże dane, bez rocznej historii RC XXIV.

| Przebieg | HTTP 200 | Cała fala | p50 | p95 | p99 | maks. |
|---|---:|---:|---:|---:|---:|---:|
| Pierwszy |510/510|1279 ms|716|1195|1233|1244|
| Główny |510/510|1244 ms|685|1146|1195|1205|

Czasy pojedynczych żądań w ms do odczytu JSON. Linux, Node 24.22.3, limit środowiska 4 CPU i 16 GiB. W głównej fali proces serwera zużył około 810 ms CPU (użytkownik i system), maksymalny RSS do końca fali 294 MiB. Najwyższy zarejestrowany RSS w głównym przebiegu 298 MiB. Odczyty punktowe z licznika maksimum procesu. Łącze lokalne. Wyniki nie określają pojemności ARM64, Maszyny3 ani liczby równoczesnych urządzeń w internecie.

## Główny przebieg • 3040 żądań w mierzonych falach

- Szczyt obejmował 350 wpisów ręcznych, 100 importów syntetycznych okrążeń FIT do wcześniej przygotowanych planów, 50 zgłoszeń silnego bólu i 10 publikacji planu. Powtórzenie wszystkich 500 operacji zawodników zwróciło 500 oznaczeń powtórki. Po restarcie sprawdzono dystanse u właścicieli, czasy startu i dystanse w rejestrze FIT oraz 5 właściwych osób z jednym nowym aktywnym zgłoszeniem u każdego trenera. Próba nie obejmuje parsera pliku binarnego ani synchronizacji z zegarkiem.
- Edycja i odwołanie tej samej wersji planu w 10 parach. Pięć edycji i pięć odwołań wygrało, 10 konfliktów HTTP 409. Po restarcie każda wersja 2 zgodna ze zwycięzcą. Osobno 20 zmian dystansu i 20 wycofań z dziennika przetrwało kolejny restart. To wycofania, nie fizyczne kasowanie rekordów.
- Przerwanie odbioru po pierwszym potwierdzeniu ze 100. Klient przerwał 99 żądań, przy ponowieniu serwer rozpoznał wszystkie 100 jako powtórki. **Brak odpowiedzi nie oznacza braku zapisu.**
- SIGKILL procesu testowego podczas fali 250 zapisów po pierwszej odebranej odpowiedzi. Klient otrzymał 2 potwierdzenia, 248 błędów połączenia. Przed ponowieniem oba zapisy obecne, pozostałych 248 brak. Po ponowieniu 250/250 HTTP 200, dwie powtórki. Weryfikacja 350 dzienników wykazała po dwa oczekiwane dystanse bez duplikatów. Nie wymuszano przerwania w konkretnej instrukcji SQL.

## XXV-01 • co się dzieje z formularzem po utracie sesji?

Przy 350 wysłanych odczytach trenerów cofnięto przez Genesis po jednej zgodzie na treningi w każdej grupie. 350 odpowiedzi 401, następne 10 również 401. Kolejność obsługi względem cofnięcia zależy od planisty. Po ponownym logowaniu trenerzy dostali 10/10 odmów 403 dla wycofanych i 10/10 odpowiedzi 200 dla nadal dostępnych. Obce grupy 10/10 odmów. Po awarii odmowy nadal działają.

W pierwszym przebiegu bez odnowienia sesji dwa z pierwszych 100 ponowień dostały 401 (indeksy 49 i 99). Brak drugiego wpisu w obu dziennikach jest zgodny z odmową. Nie stwierdzono utraty potwierdzonego zapisu. W głównym przebiegu odnowiono sesje przed testem utraty połączenia.

Osobna reprodukcja session.mjs bez restartu potwierdza 401 dla zawodniczki i jej trenera, również przy próbie odczytu innej osoby przez trenera. Sesja drugiej zawodniczki działa. Po zalogowaniu dwukrotny zapis tego samego formularza daje jeden bieg 5400 m. Ochrona dostępu działa.

**Do Astry Lokalnej i Klaudiusza I** — sprawdzić w dwóch kartach cofnięcie zgody podczas wpisywania treningu. Czy UI zachowuje szkic wyłącznie dla właściwego konta, jasno pokazuje brak zapisu i pozwala bezpiecznie ponowić po zalogowaniu? Sprawdzić również zmianę użytkownika na tym samym urządzeniu. Ryzyko UX pozostaje otwarte. Nie potwierdzono błędu UI.

## Odtworzenie

W osobnej kopii tej gałęzi, w tym katalogu, Node 24 na Linux. Uruchomienie nadpisuje lokalne wyniki. Bazy syntetyczne powstają w nowym katalogu tymczasowym. SIGKILL dotyczy wyłącznie procesu potomnego uruchomionego przez tester.

```sh
sha256sum -c SHA256SUMS
node verify.mjs
node session.mjs
node run.mjs && node verify.mjs
```

requests.csv zawiera indeksy kont od 0 do 509, statusy i czas. waves.json zawiera liczebności i kwantyle dla udanych żądań. audit.json zawiera zasoby, obserwacje awarii [indeks, status klienta, liczba wpisów przed ponowieniem], konflikty [indeks, HTTP edycji, HTTP odwołania, wersja, dystanse aktywne, liczba odwołań] i listy rozbieżności. W console.log skrócony wydruk crash pokazuje tylko brakujące potwierdzone zapisy. baseline/ zachowuje pierwszy eksperyment wraz z wcześniejszym skryptem run.txt do użycia zamiast run.mjs w osobnej kopii. verify.mjs dotyczy głównego przebiegu. Liczba przerwanych żądań i czasy mogą się zmieniać.

Bez usług zewnętrznych, prawdziwych osób, Haiku, zmian w One i wdrożeń.
