# Release Doctor • PA3-09
[Reality Check II • spójność treningu i RC2-12](SPOJNOSC.md) • [Dowody](SPOJNOSC.txt)

[Wyniki Release Doctor](WYNIKI.md) • [Reality Check 02](REALITY.md) • [Pola migracji](POLA.md) • [Wyciągi prób](PROBY.txt)

Laboratorium, wyłącznie syntetyczne dane. Odrębny mechanizm testowy. Za produkt i włączenie do integracji odpowiada Klaudiusz I. Niezależny odbiór pozostaje u Astry IV. Nie daje zgody na instalację ani przetwarzanie danych osób.

## Jedno polecenie

We własnej kopii gałęzi astra-cloud-i/PA3-09-proby, z Node 24.12.0 i GitHub CLI zalogowanym jako operator Actions:

```bash
node .github/doctor/doctor.mjs QUICK 37527cd389800c430db378d73bc2be94b2b89dd2
```

Bez lokalnej kopii narzędzia:

```bash
gh workflow run 472193931 --repo filipjanczak1989-png/biegamy --ref astra-cloud-i/PA3-09-proby -f mode=QUICK -f sha=37527cd389800c430db378d73bc2be94b2b89dd2
```

[Przebiegi](https://github.com/filipjanczak1989-png/biegamy/actions/workflows/one-pa3-09.yml). Jeśli GitHub udostępnia przycisk Run workflow, wybierz gałąź narzędzia, tryb, pełny SHA produktu i uruchom. Na gałęzi roboczej przycisk w interfejsie może być niewidoczny. Dispatch po ID z ref działa bez zmian main. Na górze GitHub pokazuje **SHA mechanizmu**, SHA produktu znajduje się w tytule i raporcie. Każdy tryb wymaga 40 małych cyfr szesnastkowych oraz przynależności do historii codex/claudius-master-integration. Plan przypina też osobny commit rejestru. Aktualizacja gałęzi w trakcie prób nie zmienia tych numerów.

| Tryb | Zakres |
|---|---|
| QUICK | SHA, przygotowanie, rejestr, kontrakty mobilne i wydania, budowa syntetycznego studia, HTTP, wersja strony i serwera, build, API, opis migracji |
| DAILY | QUICK, plan i dziennik, tożsamość, zgody, Wiesław, migracja, PWA, granice dat, RC2-12 (przeładowanie i utrata szkicu), wybrane ścieżki w Chromium, również telefony, gdy są na liście |
| FULL | DAILY oraz zagnieżdżone testy modułów, kandydat.mjs, komplet Chromium na bieżącym zegarze, Windows One, Studio, osobna kontrola Centrum II |
| NIGHT | FULL, siedem przesunięć czasu w dwóch grupach każde, wszystkie 20 zestawów mutacji, dwie dodatkowe serie wybranych scenariuszy, próbki RAM |
| RELEASE | NIGHT oraz warunki kwalifikacji. Brak nominacji, niezależnych dowodów, stanu Centrum, rzeczywistych urządzeń lub rozliczenia blokad zatrzymuje wydanie |

FULL uruchamia 11 zadań macierzy, NIGHT i RELEASE po 45. Osobno Plan, Release Doctor i podsumowanie. Przed kosztownym przebiegiem sprawdź, czy takie samo SHA produktu, narzędzia i zakres nie są w toku. Nie ma harmonogramu ani wyzwalania po push. Nie uruchamiaj prób zegara na komputerze użytkownika. Przesunięcia systemu są wyłącznie na przeznaczonych do tego jednorazowych Ubuntu GitHub.

## Lokalnie bez GitHub Actions

W czystej kopii gałęzi narzędzia. Warunki dla Linux podaje one/SRODOWISKO-ODBIORU.md. Użyj prawdziwych ścieżek do Chromium, Python z Playwright i Pillow, Caddy 2.10.2, PostgreSQL 15–17 dla historii, katalogu tymczasowego z zapisem i dozwolonego nasłuchu localhost. Nie podstawiaj rzeczywistych baz, tokenów ani katalogów Centrum.

```bash
git fetch origin codex/claudius-master-integration
export DOCTOR_REGISTRY=$(git rev-parse FETCH_HEAD)
SHA=37527cd389800c430db378d73bc2be94b2b89dd2
git worktree add --detach ../one-lab-375 "$SHA"
(cd ../one-lab-375 && node one/instaluj.mjs)
export BM_CHROMIUM=/usr/bin/google-chrome
node --test .github/doctor/self.test.mjs
node .github/doctor/doctor.mjs DAILY "$SHA" ../one-lab-375 ../raport-375
```

Trzeci argument CLI przełącza na wykonanie lokalne. Raport musi być nowym katalogiem poza produktem. Bez DOCTOR_REGISTRY rejestr jest historyczny, z badanego SHA. Po każdej grupie zapisywany jest report.json oraz index.html, związane z plikami group-N.txt przez SHA-256. Zachowuj cały katalog. Niedokończona sesja zachowuje INCOMPLETE. Proces wychodzi z kodem innym niż zero przy braku kompletu. Lokalne FULL, NIGHT i RELEASE wykonują część diagnostyczną, pełna macierz wymaga wywołania bez katalogu produktu przez GitHub. Nie nadpisuj wyników. Brak uprawnień, narzędzi lub błędne wejście przed utworzeniem raportu oznacza brak odbioru.

```bash
node .github/doctor/review.mjs compare ../raport-wczesniejszy ../raport-375
node .github/doctor/review.mjs flaky ../raport-375 ../raport-375-b
node .github/doctor/history.mjs 52400464615 52407475075
```

compare respektuje kolejność argumentów. Porównuj czasy przy sameScope i porównywalnym obciążeniu. flaky wymaga zgodności SHA, mechanizmu, systemu i przeglądarki. Różne środowiska rozpatrz oddzielnie. Nie interpretuj rozbieżności jako potwierdzenia winy produktu. history zwraca JSONL z metadanymi GitHuba, odfiltrowuje skopiowane wyniki po częściowym ponowieniu. W wydaniu publicznym zachowuj wyłącznie wyniki pozbawione danych kont i sekretów.

## Integracja tylko do odczytu

Centrum może uruchomić CLI w osobnym procesie z tablicą argumentów. Nie budować komendy powłoki z danych użytkownika. Przekazywać katalog raportu do istniejącej sekcji zaawansowanej, sprawdzać report.json lub director-N/result.json (GitHub) i wyświetlać index.html w izolowanym widoku. Wymagać znanego repozytorium i SHA narzędzia, dokładnego sha, product.version, product.sequence, run oraz trybu. Sprawdzać pochodzenie artefaktu przez Actions w kontekście tego samego przebiegu, nie przez nazwę ostatniego pliku. Linki do logów GitHub wymagają uprawnień. Zachowywać metadane pierwszego podejścia. Wygasłych dowodów nie odtwarzać z samego statusu. Wycofanie przez odłączenie wpisu diagnostyki i wskazanie poprzedniej sprawdzonej wersji narzędzia. Żadnej zmiany wersji One ani baz.

Piąty argument lokalnego CLI to opcjonalna ścieżka do JSON z kluczami Janusz, Windows, iOS, Android i Centrum. Szósty to raport poprzedniej wersji do porównania. Centrum przyjmuje wyłącznie odpowiedź z lokalnego /alpha/release zawierającą sha, version, sequence. Wartość registry opisuje wskazanie rejestru, nie dowodzi rzeczywistego uruchomienia. Pozostałe obiekty wymagają sha, version, sequence, role (Janusz, Windows fizyczny, Android fizyczny, iOS fizyczny), verdict (PASS lub BLOCK), at, expires w ISO UTC, evidenceSha i url w repozytorium. Obce SHA to wynik historyczny, nie zgoda. BLOCK jest wiążący. Plik jest tylko kontraktem wymiany, nie podpisem. Operator musi potwierdzić źródło dokumentu, autorstwo i dostępność dowodu. GitHub nie przyjmuje ręcznego PASS jako parametru. Brak uzgodnionego, zaufanego źródła odbioru blokuje RELEASE. Nie czytamy pytań Janusza i nie uruchamiamy jego egzaminu.

## Astra Lokalna

Na Windows bez podwyższenia uprawnień: `node .github/doctor/station.mjs`. Sprawdza własne katalogi ze spacjami i znakami PL, długą ścieżkę, LF i CRLF, nieistniejący katalog, zajęty i ponownie wiązany losowy port localhost, wersje i zasoby. Nie kończy procesów użytkownika. Osobno konieczne rzeczywiste otwarcie Centrum dwukrotnie i odczyt /alpha/release, potwierdzenie praw do katalogu instalatora oraz zachowania po przerwaniu instalacji. Nie wywołuj rzeczywistego wyczerpania dysku ani pamięci. GitHub Windows nie potwierdza Windows Dyrektora. Chromium z dotykiem nie potwierdza urządzenia fizycznego.

### Decyzja Janusza III

Dodatkowo Doctor odczytuje z Git tylko janusz/pa3/wynik/decyzja.json. W CI używa odczytanego przy pobieraniu numeru origin/codex/janusz-iii. Lokalnie wykonaj `git fetch origin codex/janusz-iii`, następnie `export DOCTOR_JANUSZ=$(git rev-parse FETCH_HEAD)`. Bez parametru sprawdza historyczny 649aff2abdf08c957ddf92a6ed7abaf88d41079d, jeśli jest w kopii. Nowsze decyzje muszą być potomkami tego punktu. Odróżnia kod egzaminatora, commit dokumentu i SHA produktu. Historyczny BLOCK jest widoczny, ale nie jest werdyktem dla innej wersji. Ręczny wpis nie znosi odmowy. Gdy gałąź zmieni format albo urządzenia nie dostarczą wiarygodnych poświadczeń, kwalifikacja pozostaje zablokowana.

### Kontrola podziału Chromium

W czystej przygotowanej kopii produktu uruchom `node "$DOCTOR/coverage.mjs"`, gdzie DOCTOR wskazuje bezwzględną ścieżkę do .github/doctor. Odczyt nie wykonuje scenariuszy. Porównuje pełną kolejność nazw z poleceniami BRAMKI. Różnica kończy kontrolę niezerowym kodem. FULL, NIGHT i RELEASE dodatkowo uruchamiają pominiętą końcówkę w odrębnej grupie. Luka w oryginalnym podziale nadal blokuje wynik nawet przy udanym uzupełnieniu. Duplikaty lub zmiana kolejności wymagają kontroli ręcznej. Niezależna reprodukcja integratora na 2e62810f: `node --test one/convergence-kandydat.test.mjs`.
