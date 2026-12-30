# Train With Us · RC XVI

Otwórz Coach.html, Studio-World.html albo Studio-World-Lite.html. Każdy plik działa samodzielnie. W Coach wybierz zawodnika z dostępem do planu, a na jego karcie „Ćwiczenia Studia”. Przy ograniczeniu do kontaktu wejście jest ukryte. W osadzonym podglądzie znajdziesz u góry powrót do zawodnika. Karta nie przekazuje do Studia żadnych danych zawodnika.

## Odbiór

- **Mapy offline**. Wybierz 40 × 40 km, by zobaczyć niedobór 390 MB. Dla 15 × 15 km przewidywany rozmiar to 340 MB, a wolne miejsce po pobraniu wynosi 510 MB. Wstrzymaj, wznów lub anuluj. Można zamknąć okno w trakcie transferu. Ponowne otwarcie pokazuje postęp. Usunięcie regionu wymaga potwierdzenia. Rozmiary, limit 2000 MB i licznik są fikcyjne. Po przeładowaniu stan jest zerowany. Docelowy adapter dostarczy zasięg, szacunek bajtów, faktycznie dostępną przestrzeń i potwierdzony stan pobrania. Nie wolno uznać samego dojścia do 100% za gwarancję integralności danych.
- **Biblioteka**. Wpisz „plank” lub „pompki”. Łącz filtry partii mięśni, wyposażenia i trudności. Przejdź do wariantu, wybierz pokaz, prowadzenie albo Lustro. Powrót do listy zachowuje filtry. Dwie pozycje sylwetki ilustrują przejścia. Nie służą do nauki techniki. Lustro nie uruchamia kamery. Warianty dostępne są tylko tam, gdzie wskazano powiązanie.
- **Źródło**. Użyto ręcznie odwzorowanych 16 nazw i synonimów z [js/cwiczenia-nazwy.mjs na gałęzi Astry I](https://github.com/filipjanczak1989-png/biegamy/blob/1d3b0375c079682582af62ef910e4f6914b3316b/js/cwiczenia-nazwy.mjs). Nie znaleziono oddzielnego katalogu RC XVI. Poziomy, sprzęt, grupy, łatwiejsze i trudniejsze wersje oraz schematy pozycji są propozycją UX do weryfikacji z Astrą I. Nie ma importera. Sprzęt w tej próbce obejmuje brak sprzętu i opcjonalną matę.
- **Głos i zatrzymanie**. W Studiu lub podczas sesji wybierz „Porozmawiaj”. Pomyłkę popraw ręcznie albo użyj przykładu. Dopiero wysłanie uruchamia próbną odpowiedź. „Przerwij” kończy wypowiedź. „Stop” natychmiast zatrzymuje zegar i lektora, również podczas poprawiania tekstu. Dopiero potem wybiera się wznowienie lub zakończenie. Po wejściu w korektę sesja pozostaje w pauzie do jawnego wznowienia. Zmiana sceny podczas treningu wymaga potwierdzenia. Silnik docelowy musi anulować również spóźnione zdarzenia audio i nie wykonywać poleceń z niepewnej transkrypcji.
- **Lite**. Podgląd w Coach korzysta z wariantu lekkiego. Oba warianty używają lokalnego SVG, bez modeli 3D i zależności sieciowych. Lite pomija panoramę i ciągłe animacje. Głos, pomiar, mapa i prowadzenie są symulacjami. Nie ma AI, rzeczywistego pobierania danych ani synchronizacji.

## Sprawdzenie laboratoryjne

Chromium i Playwright, 320 × 568, 360 × 800, 390 × 844, 412 × 915, 768 × 1024, 1366 × 584 oraz 1920 × 1080. Dwa warianty, po osiem stanów, razem 112 obserwacji. Nie wykryto nadmiarowej szerokości ani wyjścia mierzonego przycisku Stop poza wysokość widoku. W rc16.json zapisano w kolejności szerokość, wysokość, wersję, stan, pomiary w px, wynik axe-core (null oznacza brak skanu) oraz błędy strony. 16 skanów axe-core na 360 i 1366 px w pełnym wariancie nie zgłosiło naruszeń.

Osobne próby objęły wszystkie 16 pokazów, połączenie trzech filtrów, korektę i przerwanie, wznowienie po Stop, zmianę sceny, transfer w tle okna i usunięcie regionu. Przy aktywnym polu tekstowym zmniejszono widok do 360 × 340. Coach utrzymał 8 pełnych wierszy na 1366 × 584 przy 100 osobach. Na 360 i 1366 px sprawdzono podgląd i powrót. Są to próby automatyczne. Brakuje weryfikacji na fizycznym telefonie z klawiaturą systemową i badania obsługi jedną ręką przez użytkowników.

## Odtworzenie

Z katalogu laboratorium/bring-to-life. OUT to wyeksportowany bezwzględny katalog wynikowy, AXE to ścieżka do axe.min.js. Użyto Pythona, Playwright, Chromium i FFmpeg.

```sh
mkdir -p "$OUT"
(cd ../coach-experience && python pakuj.py "$OUT/Coach.html")
python build.py "$OUT"
python rc16.py "$OUT"
python coach16.py "$OUT"
python flows16.py "$OUT"
python gallery16.py "$OUT"
RC16=1 python film.py
```

🟣 ASTRA CLOUD II — PRODUCT DESIGN & EXPERIENCE
