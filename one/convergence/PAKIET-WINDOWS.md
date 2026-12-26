# Grand Convergence II na Windows i w Centrum II

Dla Astry Lokalnej. Numer wydania (40 znaków) stoi w `one/delivery/rc2.mjs` na gałęzi `codex/centrum-ii-wspolne`, w stałej `wspolneSha`. Poprzednie wydanie `11ab4418` zostaje obok jako punkt powrotu.

Wszystko poniżej dotyczy danych zmyślonych: bez `main`, produkcji, prawdziwych osób, płatności, kluczy i modeli AI. Centrum II jest Twoje. Gałąź jest propozycją do przyjęcia, a nie drugą wersją Twojego modułu.

## 1. Najpierw Twoje lokalne poprawki

Masz w Centrum commity, których nie ma na GitHubie (między innymi `853457f8`). Nic ich nie nadpisze, jeśli zaczniesz od porównania:

~~~powershell
# w folderze Centrum, przy zamkniętym oknie BiegaMy One
git status --porcelain
git fetch origin codex/centrum-ii-wspolne
git log --oneline origin/codex/centrum-ii-wspolne..HEAD      # to jest tylko u Ciebie
git log --oneline HEAD..origin/codex/centrum-ii-wspolne      # to jest nowe
git diff HEAD...origin/codex/centrum-ii-wspolne --stat
~~~

- Pusto w pierwszym `log`: `git merge --ff-only origin/codex/centrum-ii-wspolne`.
- Coś jest tylko u Ciebie: najpierw wypchnij to na własną gałąź, potem `git merge origin/codex/centrum-ii-wspolne`. Przy konflikcie zostaje Twoja wersja zachowania, a z mojej strony bierzesz `wspolneSha`, `poprzednieSha`, `gotowosc.mjs` i `aktualizuj.mjs`. Rozstrzygnięcia opisz w raporcie.

## 2. Wydanie jedną komendą

~~~powershell
node --no-warnings one/delivery/aktualizuj.mjs --sprawdz     # co jest na komputerze i czego brakuje
node --no-warnings one/delivery/aktualizuj.mjs               # pobiera wydanie, stawia je obok i buduje studio
node --no-warnings one/delivery/aktualizuj.mjs --flagship    # to samo i duży klub na 500 osób
~~~

Polecenie bierze wydanie po pełnym numerze, stawia je w nowym folderze `wspolne-<8 znaków>`, instaluje składniki i buduje historię studia. Na końcu porównuje bazy poprzedniego wydania z tym, co było przed startem. Niczego nie usuwa. Zmierz czas i podaj go w raporcie. Na Linuksie z dwoma rdzeniami trwało to 92 sekundy razem z dużym klubem.

W folderze wydania:

~~~powershell
git rev-parse HEAD                            # ten sam numer
git status --porcelain --untracked-files=all  # pusto
node one/instaluj.mjs                         # Sprawdzono składniki 35 Błędy 0
node one/convergence/manifest.mjs             # moduły, wersje, migracje i to, co celowo pominięte
~~~

## 3. Główny przycisk

Skrót **BiegaMy Centrum**, potem **BiegaMy One — URUCHOM**. Filip ma zobaczyć pytanie „Kim dziś jesteś?” bez kodów, haseł i terminala. Obok są: stan komputera, duże studio, poprzednie wydanie, diagnostyka i lista „Co przejść za pierwszym razem”.

Port 8191 jest potrzebny próbnemu zegarkowi. Gdy jest zajęty, wydanie i tak się otworzy, tylko bez zegarka.

## 4. Odbiór na Windows

Przejdź w tej kolejności. Przy każdym punkcie wpisz: działa, nie działa z krokami, albo nie sprawdzono z powodem. Timeout to nie jest „działa”.

| Nr | Co zrobić | Co ma się stać |
|---|---|---|
| 1 | Skrót z pulpitu po pełnym restarcie komputera | jedno okno Centrum, bez czarnego okna terminala |
| 2 | BiegaMy One — URUCHOM | „Kim dziś jesteś?”, czas pierwszego i drugiego startu |
| 3 | Filip jako Trener, potem „Jak idzie Ani?” w rozmowie z Wiesławem | odpowiedź o Ani z jej danych, podpisana jej imieniem |
| 4 | „Skróć Ani jutrzejszy bieg do 10 km”, Zatwierdź, potem wejdź jako Ania | w planie Ani jest 10 km |
| 5 | Ania: Dziennik treningów, „Jak poszło?”, zapis | trener widzi wpis tylko przy zgodzie na odczucia |
| 6 | Studio, zapis na zajęcia, potem recepcja | ta sama osoba na liście recepcji i trenera |
| 7 | Jezioro Świetlik, 800 m do mety | wynik w historii World, dziennik bez zmian |
| 8 | Duże studio: Pulpit, Mapa, Arena na pełnym ekranie, jasny i ciemny motyw | czytelne w obu motywach |
| 9 | Zamknij okno One, otwórz jeszcze raz | wszystko na miejscu |
| 10 | Uśpij komputer na kilka minut przy otwartym One | ekran wraca sam albo prosi o ponowne wejście, bez utraty danych |
| 11 | Zabij proces serwera w Menedżerze zadań podczas pracy, otwórz ponownie | dane do ostatniego zapisu są całe |
| 12 | Otwórz poprzednie wydanie obok nowego | dwa okna, dwa osobne zestawy ludzi |
| 13 | „Moje konto”, „One na tym urządzeniu”, instalacja z Chrome | ikona, osobne okno, start bez sieci |
| 14 | Paczka diagnostyczna | plik bez nazwisk, treści rozmów i treningów |
| 15 | Kod QR z telefonu, drukarka, dźwięk i polski głos | tego nie da się sprawdzić na Linuksie, więc każda uwaga jest nowa |

Testy Centrum są w jego `README.md`. Testy wydania na Windows:

~~~powershell
$env:TZ='Europe/Warsaw'
node --test --test-concurrency=1 "one/**/*.test.mjs"
~~~

Na wolnym dysku komplet trwa kilka godzin, bo prawie każda próba zakłada nowe bazy. Można go puścić na noc albo w ośmiu częściach, od `--test-shard=1/8` do `--test-shard=8/8`.

Testy `migracja-*` i część `rc3-*` bez PostgreSQL są pomijane. To brak próby, a nie wynik. Zestawów uszkodzeń nie uruchamiaj na Windows, robi je odbiór na Linuksie.

## 5. Karta graficzna: Intel UHD 605

Na Linuksie World rysował procesor, więc te liczby nic nie mówią o komputerze Filipa. Pomiar należy do Ciebie.

1. Jezioro Świetlik, okno 1280 × 720, jakość zostaw taką, jaką World wybierze sam. Zapisz nazwę profilu z ustawień widoku. Dla tej karty powinien to być „Intel UHD 605”. Gdy przeglądarka ukrywa nazwę karty, wybierz go ręcznie i zapisz, że tak było.
2. Przebiegnij 800 m bez przerwy. Trzy razy zapisz liczbę klatek z prawego dolnego rogu: po starcie, w połowie, przed metą. Zapisz też, ile razy World sam się zatrzymał i pokazał „Wznów”.
3. To samo na pełnym ekranie, a potem jeszcze raz w dużym klubie, przy działającej Mapie w drugim oknie.
4. Wiesław w rozmowie: czy rusza się płynnie. Pod oknem rozmowy „Postać na tym urządzeniu” pokaże, że da się go zatrzymać albo wyłączyć.

| Wynik | Znaczenie |
|---|---|
| co najmniej 25 klatek i ani jednego zatrzymania na 800 m | przyjęte |
| poniżej 25 klatek, ale bez zatrzymań | działa, wraca do World jako praca nad wydajnością |
| choć jedno zatrzymanie bez dotykania komputera | usterka, zapisz moment i profil |

„Automatyczna jakość” w ustawieniach widoku sama ujmuje szczegółów, gdy obraz zwalnia. Zrób jeden przebieg z nią i jeden bez niej, tą samą trasą. Dłuższy opis pomiaru od zespołu World: `one/world/QA-PI.md`.

Limitu 500 ms nie zmieniaj, także na próbę. To zabezpieczenie biegnącego człowieka.

W World jakość nazywa się po polsku. W poleceniach zostają nazwy techniczne: Najlżejsza to `Potato`, Intel UHD 605 to `UHD605`, Niska `Low`, Średnia `Medium`, Wysoka `High`, Najwyższa `Ultra`.

Pomiar z terminala, gdy chcesz porównać profile: `python -B one/world/qa/bench.py "$env:TEMP\world-wyniki" 1280 720 Potato Low Medium`, ze zmienną `BM_CHROMIUM` ustawioną na Chrome. Wyniki trafiają poza folder wydania, więc zostaje on nietknięty. Pierwsza linia mówi, jaka karta rysowała. Gdy stoi tam SwiftShader albo Basic Render, to nie jest pomiar karty.

## 6. Nowy wygląd Wiesława

W wydaniu jest dotychczasowy rysunek, bo Filip i Kasia nie wybrali jeszcze nowego. Droga dla nowego jest gotowa: `one/czeslaw/INTEGRACJA-ALIVE.md`, część 9A. Paczkę Klaudiusza V można obejrzeć w działającym One jeszcze przed decyzją:

~~~powershell
node one/paczka-postaci.mjs <folder paczki>
$env:BM_POSTAC='<folder paczki>'; node --no-warnings one/zywe/start.mjs
~~~

## 7. Czego Windows potrzebuje

| Składnik | Po co | Bez niego |
|---|---|---|
| Node 24.12.0, Git, Chrome | start | wydanie się nie otworzy |
| `python.exe` z Pillow w PATH | zdjęcia we wpisach, rozmowach i awatar | odmowa przy wysyłaniu zdjęcia, reszta działa |
| Playwright w Pythonie i ffmpeg | próby przeglądarki, galeria i film | reszta działa |
| PostgreSQL | testy przejścia i licznika | te testy są pomijane |
| Caddy, age, rsync | serwer | tylko Linux |

## 8. Laboratorium pokazuje więcej niż Beta

Nie ma tu pytań o zgody na dane o zdrowiu ani regulaminu, dlatego „Ból i dyskomfort”, sen, HRV i zapis z pliku FIT są otwarte. W Becie zostają zamknięte, dopóki nie ma zatwierdzonych tekstów i osobnej decyzji Filipa. Liczby na wszystkich ekranach mają się zgadzać. Gdy się nie zgadzają, to usterka, a nie cecha laboratorium.

## 9. Powrót

Przycisk „Otwórz poprzednie wydanie” otwiera `11ab4418` z jego własnymi danymi. Żeby główny przycisk znowu otwierał poprzednie, przywróć poprzedni commit gałęzi Centrum. Folderów i baz nie ruszaj.

## 10. Co oddać

SHA wydania i Centrum, wersje Windows, Node, Chrome i sterownika karty, tabelę z części 4, pomiar z części 5, listę komend z wynikiem, pominięte próby z powodem i usterki z krokami. Wyników z osobnych przebiegów nie sumuj. Nie nominujesz wydania i nie ogłaszasz gotowości: robi to Filip.

## 11. Gotowe zlecenie do wklejenia

> Astra Lokalna, przyjmij wydanie Grand Convergence II w Centrum II. Numer jest na gałęzi `codex/centrum-ii-wspolne`, w `one/delivery/rc2.mjs`, w stałej `wspolneSha`. Zacznij od części 1 dokumentu `one/convergence/PAKIET-WINDOWS.md`: porównaj swoje lokalne commity, zanim cokolwiek scalisz. Potem `aktualizuj.mjs --sprawdz` i `aktualizuj.mjs --flagship`. Przejdź tabelę z części 4 na prawdziwym Windows, a World zmierz na karcie Intel UHD 605 według części 5. Nie ruszaj `main`, produkcji, prawdziwych danych, płatności ani modeli AI. Nie zmieniaj limitu 500 ms, nie usuwaj starych folderów i baz. Oddaj to, co wymienia część 10, i napisz osobno, co działa, co nie działa i czego nie sprawdzono.
