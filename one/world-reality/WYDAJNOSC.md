# Raport wydajności: trening na nagraniu trasy

Pomiar z `odbior/przegladarka.mjs`, zapisany w `odbior/wynik.json`. Środowisko: Chromium bez ekranu z grafiką programową (SwiftShader). „Telefon” to emulacja ekranu 360 × 800 z procesorem spowolnionym sześć razy. To nie jest pomiar na telefonie ani na tablecie przy bieżni.

## Synchronizacja filmu z dystansem

Odbiór czyta z bieżącej klatki filmu pasek kontrolny z dystansem i porównuje go z dystansem sesji. Uchyb to różnica w metrach trasy.

| Sytuacja | Uchyb średni | Uchyb największy |
|---|---|---|
| 10 km/h, komputer | 0,04 m | 0,08 m |
| po przyspieszeniu do 16 km/h | 0,03 m | 0,11 m |
| 22 km/h przez 20 s, komputer | 0,11 m | 0,2 m |
| 22 km/h przez 72 s z przejściem przez szew pętli, telefon ×6 | 0,21 m | 0,74 m |

Przy 22 km/h metr trasy to 0,16 s, więc największy uchyb na emulowanym telefonie odpowiada około 0,12 s obrazu.

## Płynność i pamięć (22 km/h, film odtwarzany około 2,18 raza szybciej niż nagrano)

| Miara | Komputer | Telefon ×6 |
|---|---|---|
| Klatki ekranu na sekundę | 60,6 | 37,6 |
| Klatki dłuższe niż 34 ms | 0% | 11,6% |
| Najdłuższa klatka | 17 ms | 100 ms |
| Klatki filmu zdekodowane / zgubione | 1021 / 11 | 3738 / 31 |
| Sterta JS | 2,4 MB | 2,4 MB |
| Przyrost sterty w czasie pomiaru | 0,2 MB | 0,1 MB |

## Wielkość danych

| Zasób | Rozmiar |
|---|---|
| `zasoby/gory.webm` | 2,16 MB |
| `zasoby/iten.webm` | 1,53 MB |
| `zasoby/miasto.webm` | 1,09 MB |
| `zasoby/morze.webm` | 1,09 MB |
| `zasoby/polska.webm` | 1,91 MB |
| `zasoby/stadion.webm` | 1,1 MB |
| Sześć nagrań razem | 8,9 MB |
| `galeria/nagranie-sesji.webm` (zapis sesji z odbioru) | 4,2 MB |

Nagrania mają 480 × 270 px, 24 klatki na sekundę, VP9, klatkę kluczową co 12 klatek. Gęste klatki kluczowe kosztują rozmiar, ale dają płynny Replay i szybkie przewijanie.

## Wnioski

1. Sterowanie tempem odtwarzania wystarcza: skok w filmie jest potrzebny tylko przy rozjeździe powyżej 1,2 s, a w pomiarach nie wystąpił poza startem i Replay.
2. Sesja nie gromadzi pamięci: zapis to jedna próbka na sekundę (godzina to 3600 małych obiektów).
3. Na słabym urządzeniu wąskim gardłem jest dekodowanie filmu przy tempie powyżej 2×, nie logika. Dla szybkich biegaczy lepiej nagrywać trasę szybciej (rower, hulajnoga), żeby tempo odtwarzania było bliżej 1×.
4. Czego ten pomiar nie mówi: zużycia baterii, zachowania sprzętowego dekodera wideo, pracy przy zgaszonym ekranie i dźwięku. To wymaga odbioru na urządzeniu.
