# Wspólne wydanie na Windows i w Centrum II

Dla lokalnej Astry. Numer wydania (40 znaków) podaje Filip. Wszystko poniżej dotyczy danych wymyślonych: bez produkcji, prawdziwych osób, kluczy i `main`.

Centrum II jest Twoje. Zmiana w nim to gotowa propozycja do przyjęcia, a nie druga wersja modułu. Autor złożenia sprawdził ją tylko na Linuksie, więc **odbiór Windows zaczyna się u Ciebie**.

## 1. Czysta kopia obok Centrum II

Katalog nazywa się `wspolne-` i osiem pierwszych znaków SHA. Centrum szuka go obok własnego katalogu, tak jak `rc3-2792ae53`.

~~~powershell
$env:TZ='Europe/Warsaw'
$SHA='<numer wydania>'
$DIR='wspolne-'+$SHA.Substring(0,8)
# w katalogu centrum-ii
git fetch origin codex/biegamy-rc3-zlozenie
git worktree add --detach "../$DIR" $SHA
Set-Location "../$DIR"
node one/instaluj.mjs                              # Sprawdzono składniki 28 Błędy 0
git rev-parse HEAD                                 # ten sam numer
git status --porcelain --untracked-files=all       # pusto
~~~

## 2. Przycisk w Centrum II

Gałąź `codex/centrum-ii-wspolne`: jeden commit na `ca8678c0`, pięć plików w `one/delivery`. Starsze wydania, ich katalogi, bazy i profile zostają bez zmian.

| Co | Jak |
|---|---|
| Nowa sekcja na górze panelu | „Uruchom wspólne wydanie”, a obok początek SHA i to, że nie jest to nominacja |
| Własny katalog i profil Chrome | oba mają w nazwie początek SHA, więc następne wydanie nie dotknie danych tego |
| Ekrany | takie, jakie zobaczy tester (`start.mjs --demo --beta`). Bez tego One pokazuje starsze ekrany laboratorium: bez zapisu planu z generatora, bez zawodów, startów i rozmów zawodników |
| Zegarek | jak przy RC2: gdy port 8191 jest wolny, startuje symulator intervals.icu. Da się wtedy przejść łączenie zegarka i plan na zegarek |
| Następne wydanie | jedna linia: `wspolneSha` w `rc2.mjs` |

~~~powershell
Set-Location ../centrum-ii
git fetch origin codex/centrum-ii-wspolne
git merge --ff-only origin/codex/centrum-ii-wspolne
node --test --test-concurrency=1 --test-name-pattern='^wspolne ' one/delivery/rc2.test.mjs
node --test --test-isolation=none --test-timeout=16000 one/delivery/start-centrum.test.mjs
~~~

Gdy `centrum-ii` ma już nowsze commity niż `ca8678c0`, zamiast `merge --ff-only` użyj `git cherry-pick origin/codex/centrum-ii-wspolne`.

Na Linuksie, z prawdziwym Chrome i Twoim kodem startowym, przechodzą: próba „wspolne • Centrum, autoryzacja jednorazowa i konteksty konta demo”, pięć prób skrótu i odczyt panelu. Nie sprawdzałem skrótu na pulpicie, pliku `.vbs`, ścieżek Windows ani zachowania po uśpieniu komputera.

## 3. Czego Windows potrzebuje, a czego nie ma

| Składnik | Po co | Bez niego |
|---|---|---|
| Node 24.12.0, Git, Chrome | start | wydanie się nie otworzy |
| `python.exe` z Pillow w PATH | zdjęcia we wpisach, rozmowach i awatar | odmowa 415 przy wysyłaniu zdjęcia, reszta działa |
| PostgreSQL | testy przejścia i licznika | testy `migracja-*` i `rc3-*` są pomijane. To nie jest wynik, tylko brak próby |
| Playwright w Pythonie | `odbior-windows.py` i próby przeglądarki | skrypt zatrzymuje się przed startem. Chrome przez CDP, jak dotąd |
| Caddy, age, rsync | serwer | tylko Linux |

Zestawów mutacji nie uruchamiaj na Windows. Robi to odbiór na Linuksie.

## 4. Laboratorium pokazuje więcej niż Beta

Ekrany są z Bety, ale konta, dane i logowanie są laboratoryjne.

- Nie ma pytań o zgody na dane o zdrowiu ani regulaminu. Dlatego „Ból i dyskomfort”, pomiary snu i HRV oraz zapis biegu z pliku FIT i GPX są otwarte. W Becie są zamknięte, dopóki nie ma zatwierdzonych tekstów i osobnej decyzji.
- Kilometry na kafelku „Ten tydzień” są wymyślone, a dziennik startuje pusty.

Nie traktuj tego jako błędu ani jako gotowości.

## 5. Przyjęcie zmian w Twoich plikach

`ODBIOR-RC3.md`, część 3. Przy każdym wierszu z Twoim nazwiskiem jedno słowo: „przyjmuję” albo „odrzucam, bo”. Odrzucenie wraca do złożenia jako usterka z próbą.

## 6. Co oddać

SHA wydania i Centrum, wersja Windows, Node i Chrome, lista komend z wynikiem, pominięte próby z powodem, usterki z krokami. Timeout to nie PASS. Wyników z osobnych przebiegów nie sumuj. Nie nominujesz RC3: robi to Filip po raportach obu Astr.
