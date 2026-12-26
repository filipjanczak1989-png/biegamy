# Wspólne wydanie na Windows i w Centrum II

Dla lokalnej Astry. Numer wydania (40 znaków) podaje Filip. Wszystko poniżej dotyczy danych wymyślonych: bez produkcji, prawdziwych osób, kluczy i `main`.

Centrum II jest Twoje. Zmiana w nim to gotowa propozycja do przyjęcia, a nie druga wersja modułu. Wydanie `11ab4418` przeszło na Windows Server w GitHubie (gałąź `claude/trasa-windows`): świeża kopia, budowa studia, trasa Dyrektora w Chrome, przycisk i testy One. Karty graficznej, skrótu z pulpitu, drukarki i dźwięku tam nie ma, więc **odbiór na prawdziwym komputerze zaczyna się u Ciebie**.

## 1. Czysta kopia obok Centrum II

Katalog nazywa się `wspolne-` i osiem pierwszych znaków SHA. Centrum szuka go obok własnego katalogu, tak jak `rc3-2792ae53`.

~~~powershell
$env:TZ='Europe/Warsaw'
$SHA='<numer wydania>'
$DIR='wspolne-'+$SHA.Substring(0,8)
# w katalogu centrum-ii
git fetch origin codex/one-grand-convergence
git worktree add --detach "../$DIR" $SHA
Set-Location "../$DIR"
node one/instaluj.mjs                              # Sprawdzono składniki 32 Błędy 0
node one/zywe/start.mjs --przygotuj                # buduje studio i jego historię. Zmierz czas i podaj go w raporcie
git rev-parse HEAD                                 # ten sam numer
git status --porcelain --untracked-files=all       # pusto
~~~

## 2. Przycisk w Centrum II

Gałąź `codex/centrum-ii-wspolne` stoi na Twoim `8a101961`, w którym ten przycisk już jest. Każde następne wydanie to jedna linia: `wspolneSha` w `rc2.mjs`. Starsze wydania, ich katalogi, bazy i profile zostają bez zmian.

| Co | Jak |
|---|---|
| Nowa sekcja na górze panelu | „Uruchom wspólne wydanie”, a obok początek SHA i to, że nie jest to nominacja |
| Własny katalog i profil Chrome | oba mają w nazwie początek SHA, więc następne wydanie nie dotknie danych tego |
| Ekrany | takie, jakie zobaczy tester. Centrum uruchamia żywe studio (`one/zywe/start.mjs`, opis w `../zywe/ZYWE-STUDIO.md`) i zostawia Filipa na pytaniu „Kim dziś jesteś?”. Kodów nie ma |
| Pierwsze uruchomienie | buduje dziesięć tygodni historii, dlatego limit startu wynosi 10 minut. Z `--przygotuj` z części 1 okno otwiera się od razu |
| Zegarek | gdy port 8191 jest wolny, startuje próbny intervals.icu z dzisiejszym biegiem Filipa. Da się przejść łączenie zegarka i plan na zegarek |
| Następne wydanie | jedna linia: `wspolneSha` w `rc2.mjs` |

~~~powershell
Set-Location ../centrum-ii
git fetch origin codex/centrum-ii-wspolne
git merge --ff-only origin/codex/centrum-ii-wspolne
node --test --test-concurrency=1 --test-name-pattern='^wspolne ' one/delivery/rc2.test.mjs
node --test --test-isolation=none --test-timeout=16000 one/delivery/start-centrum.test.mjs
~~~

Gdy `centrum-ii` ma już nowsze commity niż `8a101961`, zamiast `merge --ff-only` przepisz samą linię `wspolneSha`.

Na Windows Server i na Linuksie, z prawdziwym Chrome i Twoim kodem startowym, przechodzą: próba „wspolne • Centrum, autoryzacja jednorazowa i konteksty konta demo”, pięć prób skrótu i odczyt panelu. Nie sprawdzałem skrótu na pulpicie, pliku `.vbs` ani zachowania po uśpieniu komputera.

### Co nowego do przejścia na Windows

| Moduł | Gdzie | Na co patrzeć |
|---|---|---|
| Studio OS | konto właścicielki albo recepcji, przycisk „Studio OS”; urządzenie pod adresem `/stanowisko` | kod QR z prawdziwego skanera, drukarka, kiosk w pełnym ekranie, polski głos systemu |
| World, dolina Świetlika | sekcja Laboratorium | prawdziwa karta graficzna: Low, Medium i High. Na Linuksie rysował procesor |
| Arena i wyprawy | przycisk „Arena” w nagłówku | dwa komputery albo dwa okna z tym samym kodem |
| Wiesław | menu, plan, dziennik, panel trenera | rozmowa, propozycja z zatwierdzeniem |
| Kalendarz | „Plan i wykonanie”, „Mój tydzień” | treningi, starty, zajęcia i rezerwacje razem |
| Aplikacja | „Moje konto”, „One na tym urządzeniu” | instalacja z Chrome, start bez sieci, pasek o nowej wersji |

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
- Ludzie, treningi i ulica są zmyślone, ale powstały zwykłymi poleceniami One. Liczby na wszystkich ekranach mają się zgadzać. Gdy się nie zgadzają, to jest usterka.
- Starsze ekrany prób zostają pod `one/convergence/start.mjs --demo`.

Nie traktuj tego jako błędu ani jako gotowości.

## 5. Przyjęcie zmian w Twoich plikach

`ODBIOR-RC3.md`, część 3. Przy każdym wierszu z Twoim nazwiskiem jedno słowo: „przyjmuję” albo „odrzucam, bo”. Odrzucenie wraca do złożenia jako usterka z próbą.

## 6. Co oddać

SHA wydania i Centrum, wersja Windows, Node i Chrome, lista komend z wynikiem, pominięte próby z powodem, usterki z krokami. Timeout to nie PASS. Wyników z osobnych przebiegów nie sumuj. Nie nominujesz RC3: robi to Filip po raportach obu Astr.
