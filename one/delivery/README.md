# BiegaMy One • Centrum

Jedno okno na komputerze Filipa. Otwiera żywe laboratorium BiegaMy One i trzyma pod ręką poprzednie wydanie.

## Dla Filipa

1. Otwórz skrót **BiegaMy Centrum** na pulpicie.
2. Po prawej stronie masz stan komputera. Zielone znaczy, że można ruszać. Gdy czegoś brakuje, jest napisane, co zrobić.
3. Kliknij **BiegaMy One — URUCHOM**. Pierwsze uruchomienie buduje studio i dziesięć tygodni jego historii, więc trwa kilka minut. Każde następne tylko dogania dni, w których było zamknięte.
4. Otworzy się pytanie „Kim dziś jesteś?”. Kliknij „Trener” przy Filipie. Bez kodów i haseł.
5. Lista „Co przejść za pierwszym razem” prowadzi przez cały produkt.

Pozostałe przyciski:

- **Duże studio · 500 klientów** otwiera BiegaMy Smart Fitness: 26 osób z kadry i ruch na żywo. Osobne dane i osobne okno.
- **Otwórz poprzednie wydanie** wraca do wersji `11ab4418` z jej własnym studiem i ludźmi. Obie wersje mogą działać naraz.
- **Wykonaj diagnostykę** sprawdza komputer i pliki jeszcze raz.
- **Zapisz paczkę diagnostyczną** robi plik do wysłania zespołowi. Są w nim wersje i błędy. Nie ma nazwisk, treści rozmów, treningów ani haseł.
- **Starsze wydania i laboratoria** są zwinięte na dole. Zostają w całości.

Wszyscy ludzie i treningi są zmyśleni. Nic stąd nie wychodzi do BiegaMy.run, do sklepu ani do modeli AI.

## Dla Astry Lokalnej: nowe wydanie obok starego

W folderze Centrum, przy zamkniętym oknie BiegaMy One:

~~~powershell
node --no-warnings one/delivery/aktualizuj.mjs --sprawdz    # tylko mówi, co jest i czego brakuje
node --no-warnings one/delivery/aktualizuj.mjs              # stawia wydanie i buduje studio
node --no-warnings one/delivery/aktualizuj.mjs --flagship   # to samo i jeszcze duże studio
~~~

Polecenie pobiera wydanie z GitHuba po pełnym numerze, stawia je w nowym folderze obok poprzednich, instaluje składniki i buduje studio. Na końcu sprawdza, że pliki wydania są nietknięte, a bazy poprzedniego wydania takie same jak przed startem. Niczego nie usuwa i nie nadpisuje. Gdy folder już jest i ma zmienione pliki albo inny numer, staje i mówi to wprost: Twoje lokalne poprawki trzeba najpierw porównać.

Numer nowego i poprzedniego wydania stoi w jednym miejscu, w `rc2.mjs` (`wspolneSha`, `poprzednieSha`). Pełny odbiór na Windows, w tym próby Chrome i GPU, opisuje `one/convergence/PAKIET-WINDOWS.md` w folderze wydania. Wejścia recepcji, lustra i podcastu: [STUDIO-EXPERIENCE.md](STUDIO-EXPERIENCE.md).

Powrót: przycisk „Otwórz poprzednie wydanie”. Żeby główny przycisk znowu otwierał poprzednie, przywróć poprzedni commit gałęzi Centrum. Folderów i baz nie trzeba ruszać.

## Granice

- Centrum nasłuchuje tylko na 127.0.0.1. Sprawdza Host, Origin i losowy token procesu, a z okna przyjmuje wyłącznie nazwy znanych czynności: żadnych ścieżek, poleceń ani adresów. Zakłada zaufane konto Windows i zaufany katalog programu.
- Wydanie otwiera się tylko wtedy, gdy jego folder ma dokładnie ten numer i ani jednego zmienionego pliku.
- Każde wydanie ma własny port, własny profil Chrome i własne bazy.
- Serwer wydania kończy pracę razem ze swoim oknem Chrome. Centrum gaśnie po dziesięciu minutach bez otwartego panelu, a skrót otwiera je od nowa.
- Przy zajętym porcie nie kończ cudzych programów. Poczekaj albo zamknij okno, które go używa.
- Stan komputera jest tylko odczytem. Niczego nie instaluje i nie wysyła.

## Starsza biblioteka: One Demo, Live i dziennik PWA

Zwinięta sekcja „Starsze wydania i laboratoria” działa jak dotąd. Dwa wydania demonstracyjne są przypięte w `wydania.mjs` do pełnego SHA i sumy `sw.js`. „Pobierz wersję testową” przygotowuje kopię Live w %LOCALAPPDATA%/BiegaMy-Delivery/wydania, „Ustaw po odbiorze” wymaga potwierdzenia, „Przywróć One Demo” cofa wybór. One Demo i Live mają osobne dzienniki i zmiana wydania zachowuje oba. Zatwierdzenia i powroty zapisują kolejne rewizje, a uszkodzona paczka nie zastępuje poprzedniej. Telefon wymaga hostingu HTTPS, którego nie ma, więc kodu QR nikt jeszcze nie zeskanował.

## Odtworzenie i testy

Windows, Node 24.12.0, Git, Chrome.

~~~powershell
node --test --test-isolation=none --test-concurrency=1 one/delivery/gotowosc.test.mjs one/delivery/aktualizuj.test.mjs one/delivery/start-centrum.test.mjs one/delivery/centrum.test.mjs one/delivery/sprzet.test.mjs
$env:BM_STUDIO='1'
node --test --test-isolation=none --test-concurrency=1 --test-name-pattern='^wspolne |^poprzednie ' one/delivery/rc2.test.mjs
node --test --test-isolation=none --test-concurrency=1 one/delivery/studio.test.mjs
~~~

Testy aktualizacji stawiają prawdziwe repozytorium Gita z atrapą wydania i sprawdzają, że zmieniony folder, zły numer i brak wydania na GitHubie zatrzymują pracę. Próby na Linuksie nie są odbiorem Windows.
