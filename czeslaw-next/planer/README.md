# Przymiarka TV i kamery

Z katalogu głównego uruchom `python -m http.server 8080 --bind 127.0.0.1`. Otwórz http://127.0.0.1:8080/czeslaw-next/planer/ w przeglądarce. Planer nie używa kamery i nie zapisuje wymiarów.

## Przykład do oznaczenia taśmą

Wzrost 1,80 m, zapas 15 cm z każdej strony, format 640 × 480. Pełny poziomy kąt widzenia po kadrowaniu. Obiektyw poziomo, bez pochylenia. Poniżej wyniki dla przykładowych obwiedni, czyli prostokątnych brył obejmujących cały ruch.

| Kąt poziomy | Kąt pionowy | Wysokość osi | Dystans do środka | Szerokość × głębokość pola |
|---|---|---|---|---|
| 60° | 46,8° | 0,90 m | 3,43 m | 2,79 × 4,44 m |
| 75° | 59,8° | 0,89 m | 2,82 m | 2,79 × 3,83 m |
| 90° | 73,7° | 0,88 m | 2,40 m | 2,79 × 3,41 m |

Przy 75° dla obudowy o wysokości 72 cm i odstępie 6 cm od osi kamery do krawędzi TV kamera pod ekranem daje dolną krawędź na 95 cm i górną na 167 cm. Kamera nad ekranem przy tej samej osi daje 11 i 83 cm. Porównaj oba ustawienia podczas stania oraz na macie. Można narzucić wysokość kamery, a następnie ponownie odczytać wymagany dystans.

## Jak sprawdzić wynik

1. Sprawdź wymiary obudowy i rzeczywisty kadr w używanym trybie. Jeżeli znana jest tylko przekątna pola widzenia, zmierz szerokość i wysokość widocznego prostokąta na płaszczyźnie prostopadłej do osi w znanej odległości L. Dla każdej osi osobno pełny kąt w stopniach wynosi 2 × atan(wymiar / (2 × L)) × 180 / π. Nie używaj cyfrowego powiększenia ani automatycznego kadrowania.
2. Dla każdego ćwiczenia i widoku zaznacz na podłodze obrys wszystkich skrajnych pozycji. Zmierz wysokość wraz z rękami. Zastąp szacunki w tabeli. Wycentruj **środek całego obrysu ruchu** na znaczniku, także przy wykroku. Zmiana wzrostu nie nadpisuje ręcznych pomiarów.
3. Dla obiektywu na wysokości H, zapasu M i rozmiarów ruchu W, D, Y w metrach przyjmujemy p = tan(poziom / 2), q = tan(pion / 2). Bez osobnego pionu q = 0,75 p. Minimalna odległość środka wynosi D/2 + M + max((W/2 + M)/p, (H + M)/q, (Y + M - H)/q). Sprawdzamy najbliższą ścianę obrysu. Dalsza jest widoczna pod mniejszym kątem. Wspólny znacznik to największy z 12 wyników. Automatyczna wysokość równoważy ograniczenia góry i dołu z uwzględnieniem miejsca na ekran. Dystans zaokrąglamy w górę do centymetra.
4. Sprawdź na żywo 12 widoków z tabeli, obie strony i cały zakres ruchu. Widoczność w kadrze nie gwarantuje rozpoznania. Na dalszym brzegu w przykładzie 75° tułów musi mieć w rzucie około 30 cm, a podudzie około 12 cm, żeby osiągnąć progi 32 i 12 pikseli z Vision. Szerszy kąt zmniejsza dostępną liczbę pikseli dla odległych stawów. Przy zasłonięciu kończyn obróć pozycję i ponów pomiar obrysu.
5. Przed zakupem sprawdź dostępną przestrzeń od płaszczyzny obiektywu, dolicz głębokość zabudowy oraz miejsce na dojście. Model pomija zniekształcenia, pochylenie i ewentualne zasłonięcie obrazu przez ramkę ekranu. Nie określa wytrzymałości uchwytu ani sposobu mocowania. Ostateczny wybór zależy od pomiarów w sali.
