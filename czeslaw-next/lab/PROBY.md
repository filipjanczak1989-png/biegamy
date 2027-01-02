# Vision • próby 0.3

Model MediaPipe Pose Landmarker Lite z manifestu, wykonanie CPU w Chromium na Windows. Chromium zgłosiło grafikę programową. Obciążenie syntetyczne. Powtarzany blok 60 obrazów, kolejno po 15 klatek z jednym rysunkiem, dwoma, zasłoniętą dolną częścią i pustym tłem. Model śledzi w trybie wideo, dlatego kolejność wpływa na wyniki. Rozmiary płótna imitują wejścia, nie ustawienia fizycznej kamery. Każdy pomiar kończy bieżący blok. p50 i p95 oznaczają czas wywołania detektora zaokrąglony w górę do ms. FPS uwzględnia rysowanie i ustępowanie wątku.

| Czas i okna | Rozmiar | Klatki | FPS | p50 | p95 | ≥150 ms | Jeden rysunek, wykryto 1 | Dwa, wykryto 2 | Zasłonięty, wykryto 2 | Puste, wykryto 0 |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 68.0 s, 1 | 320 × 240 | 120 | 5.79 | 175 | 287 | 74 | 7/30 | 0/30 | 0/30 | 30/30 |
| 68.0 s, 1 | 640 × 480 | 120 | 5.64 | 170 | 377 | 76 | 14/30 | 0/30 | 2/30 | 30/30 |
| 68.0 s, 1 | 1280 × 960 | 120 | 4.62 | 231 | 363 | 81 | 14/30 | 0/30 | 0/30 | 30/30 |
| 607.2 s, 3 | 320 × 240 | 1440 | 8.93 | 86 | 202 | 349 | 116/360 | 0/360 | 1/360 | 360/360 |
| 607.2 s, 3 | 640 × 480 | 1440 | 7.18 | 147 | 218 | 622 | 166/360 | 0/360 | 6/360 | 360/360 |
| 607.2 s, 3 | 1280 × 960 | 1440 | 5.87 | 171 | 256 | 877 | 234/360 | 0/360 | 12/360 | 360/360 |

Dłuższa próba dodała okna pliku prezentacyjnego i OBS. Nie symulowano fizycznych monitorów. Długości i obciążenie komputera różniły się, więc te dwie próby nie izolują wpływu liczby ekranów. Czas zadań renderera i rozmiar sterty JS na końcu wyniosły odpowiednio 68.6 s i 3.54 MiB oraz 605.5 s i 3.91 MiB. Nie są to pomiary całej pamięci procesu ani dowód braku wycieków.

**Decyzja.** Brak kwalifikacji. Próg 15 FPS nieosiągnięty. Na rysunkach test nie pokazał ani jednej prawidłowej podwójnej detekcji. Przy zasłonięciu zdarzały się dwie detekcje. Nie ekstrapolować na ludzi. Dla wcześniejszych prób MoveNet, ONNX i akceleracji patrz [porównanie modeli](README.md). ONNX w obecnym wariancie sprawdza jedynie wycinek. Produkt nadal korzysta z lokalnego wątku MoveNet i ręcznego licznika.

## Powtarzanie

Po przygotowaniu laboratorium według README ustaw BM_CHROMIUM na ścieżkę przeglądarki, BM_LAB na 1, BM_MINUTY na 1, 10 lub 60 oraz BM_OKNA na 1 albo 3. Uruchom `node czeslaw-next/produkt/przegladarka.cjs`. Dane wynikowe to agregaty. Wariant 60 minut jest przygotowany, bez zaliczenia na podstawie krótszych prób. Weryfikuj ten sam czas dla obu liczb okien. Nie uruchamiaj podczas łańcucha wydania, przy małej ilości pamięci ani równolegle ze skanowaniem plików repozytorium.

## Powtórzenie po 48cc5abd

Dwa przebiegi MediaPipe Lite na CPU z limitem jednej minuty i domknięciem bloku. Pierwszą przerwaną próbę odrzucono. Powtórki po poprawce obsługi rozłączenia. W drugim przebiegu otwarto dodatkowo prezentację oraz OBS. Chromium zgłosił grafikę programową.

| Okna | Sekundy | Szerokość | Klatki | FPS | p50 ms | p95 ms | ≥150 ms | Wykryte pary |
|---|---|---|---|---|---|---|---|---|
| 1 | 65.0 | 320 | 180 | 6.93 | 143 | 235 | 78 | 0/45 |
| 1 | 65.0 | 640 | 120 | 7.20 | 148 | 219 | 57 | 0/30 |
| 1 | 65.0 | 1280 | 120 | 5.36 | 178 | 295 | 74 | 0/30 |
| 3 | 67.2 | 320 | 120 | 5.45 | 189 | 279 | 74 | 0/30 |
| 3 | 67.2 | 640 | 120 | 5.47 | 172 | 277 | 72 | 0/30 |
| 3 | 67.2 | 1280 | 120 | 5.16 | 177 | 330 | 67 | 0/30 |

Przy szerokości 640 px przepustowość w tej parze spadła o około 24%, p95 wzrosło o 58 ms. Zmienne obciążenie i pojedyncza para nie wystarczą do przypisania różnicy ekranom. W dwóch próbach łącznie 0/195 prawidłowo wykrytych par na rysunkach. Żadna konfiguracja nie spełniła celu. Pozostawić licznik ręczny. W kolejnych próbach odwrócić kolejność, osobno mierzyć rzeczywiste ekrany i zweryfikować jakość na sprzęcie docelowym po uzyskaniu zgody.
