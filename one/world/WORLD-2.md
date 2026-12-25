# World 2.0 • Jezioro Świetlik

Osobne wydanie na bazie SIGNATURE bb0d0302. W Centrum wybierz World 2.0, potem napęd Klawiatura i Start. Dane próbne. To gra, a wynik pozostaje w World.

Trzymaj W, ↑ lub ekranowy Bieg. Zwolnienie hamuje do zera. Krótkie dotknięcie Bieg albo klawisz B biegnie bez trzymania, drugie zatrzymuje. Zmień cel suwakiem lub + i − co 0,5 km/h. Minimum 1 km/h. ← i → zmieniają tor, spacja to skok, ↓ przysiad, P pauza. Po pauzie naciśnij ponownie W. Przycisk pory dnia zmienia oświetlenie na trasie.

| Tryb | Start / limit km/h | Przyspieszenie / zwalnianie w km/h na sekundę |
|---|---|---|
| Przygoda | 12 / 22 | 4 / 6 |
| Trening | 10 / 30 | 3,5 / 6 |
| Dzieci | 6 / 8,5 | 2,5 / 4 |
| Rower | 24 / 54 | 5 / 8 |

Regulator całkuje prędkość w czasie. Symulator kadencji i symulacja ruchu są oddzielne. Żadna ścieżka nie steruje bieżnią, GPS ani BLE. Przerwa powyżej 500 ms zatrzymuje grę. Nie nadrabiamy dystansu. Punktację liczy dotychczasowe gra.krok.

## Renderowanie i pochodzenie

Scena, materiały, shader jeziora, animacje i postać zawodnika są generowane lokalnie przez swiat.mjs i postac.mjs. To własny kod projektu, bez pobranych modeli, tekstur i bibliotek ruchu. Three.js 0.180.0 z package-lock.json na licencji MIT. Pełny tekst w node_modules/three/LICENSE. Wersję i SHA-256 licencji sprawdza one/srodowisko.mjs. Logo i Wiesław pozostają zasobami BiegaMy. Źródło Next przypięte w one/przygotuj.mjs do 1b1c0a4079d4b92b1abc78d9d117b0dd17b3a47c. Nie zakładamy prawa do osobnej redystrybucji postaci.

32 sektory instancji, warstwy widoczności zależne od odległości, prostsze korony drzew na dwóch niższych profilach. Low bez mapy cieni, Medium 512, High 1024, Ultra 2048. Limity bufora odpowiednio 0,42 / 0,92 / 1,6 / 2,55 mln pikseli. Na wykrytym rendererze programowym mapa ma połowę boku, od Medium obraz zaczyna od 64% skali. Na wolnych klatkach rozdzielczość może spaść do 80% i 64% bez zmiany profilu geometrii. Interfejs pozostaje w natywnej rozdzielczości.

Wiesław korzysta z istniejącego szkieletu 2.5D Next Alive i logiki pokazu. Portret zachowuje mimikę i ruchy oczu. Rozmowa, instrukcje, doping, liczenie, przerwa i radość wynikają z komunikatów oraz zdarzeń gry. Głos World wymaga dostępnego lokalnego syntezatora pl. Ruch ust jest przybliżony i zależy od zdarzeń mowy przeglądarki. Bez głosu zostają napisy.

## Powtarzanie prób

Z katalogu repozytorium po node one/instaluj.mjs na Node 24.12.0. Dla Python Playwright ustaw BM_CHROMIUM na plik wykonywalny Chromium. Podaj bezwzględną ścieżkę wyjściową poza repozytorium.

    node --test one/world/test.mjs one/pokaz.test.mjs one/przypiecia.test.mjs one/wyniki-world.test.mjs one/glos.test.mjs one/serwer.test.mjs
    node one/convergence/proby.mjs --world --pokaz
    node one/convergence/siec.mjs -- python3 -B one/world/qa/bench.py /tmp/wyniki 1120 700 Low Medium High Ultra
    node one/convergence/siec.mjs -- python3 -B one/world/qa/cykle.py /tmp/wyniki 800 540

Benchmark zapisuje obserwacje, również pauzy. Sam kod wyjścia nie rozstrzyga płynności. Próba cykli zbiera pamięć JS po GC dopiero po zatrzymaniu gry.
