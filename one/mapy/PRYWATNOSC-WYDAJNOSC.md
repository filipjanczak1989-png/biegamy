# Prywatność i wydajność map (stan: 02d7362e i następne)

Wszystkie pomiary to emulacja w Chromium na komputerze. **To nie jest odbiór na fizycznym telefonie** i nie jest pomiar na Samsungu Galaxy M12.

## Prywatność

| Sprawa | Stan | Dowód |
|---|---|---|
| Tryb domyślny | prywatny: zero próśb poza własny serwer, biblioteka map niepobrana | `odbior/przegladarka.mjs`, sekcja 8 |
| Zgoda | okno przed pierwszym kaflem; domyślny fokus na odmowie; Escape i odmowa zostawiają tryb prywatny | tamże |
| Co dostaje dostawca | adres IP, numery kwadratów mapy (bok ok. 1,5 km) i zakresy fontów, rodzaj przeglądarki | tekst zgody w `podklad.mjs` (`objasnienie`) |
| Czego nie dostaje | trasy, czasu, tętna, konta, adresu strony (bez `Referer`), ciasteczek, nagłówka autoryzacji | sekcja 8: 9 próśb, wszystkie do `tiles.openfreemap.org` |
| Fonty | Noto Sans z serwera dostawcy kafli, tylko w Night i Day; Minimal nie ma etykiet | `styl()` |
| Ikony | brak: styl nie używa arkusza ikon, więc nie ma takiej prośby | `styl()` |
| Pamięć podręczna | moduł niczego nie zapisuje; kafle może trzymać zwykła pamięć przeglądarki według nagłówków dostawcy. Na urządzeniu zostaje więc ślad obejrzanej okolicy do wyczyszczenia danych przeglądarki. Zgoda mówi o tym wprost | tekst zgody |
| Cofnięcie | „Prywatna” wyłącza podkład, zatrzymuje prośby i cofa zgodę; ponowne włączenie pyta znowu | sekcja 8 |
| Brak sieci | po 12 s bez kafli mapa wraca do trybu prywatnego z komunikatem; trasa jest widoczna cały czas | sekcja 8 |
| Masowe pobieranie | nie ma: pobierane są tylko kafle widocznego wycinka, do zoomu 14 | `openfreemap.json` |
| Strefy prywatne | wycinane przy każdym przejściu: na mapie dla innych, w miniaturze, eksporcie GPX, scenie Replay i na kartach | `mapy.test.mjs`, `sports-story.test.mjs` |
| Licencje | podpis „OpenFreeMap · © OpenMapTiles · dane OpenStreetMap” z odnośnikami na mapie i na karcie z podkładem; MapLibre GL BSD-3 | `.mapa-podpis`, `karty.mjs` |
| Trwałość zgody | w demonstratorze ulotna (do przeładowania). Trwały zapis należy do integratora (`zgoda:{czy,zapisz}`) | `INTEGRACJA.md` |

Uwaga: kwadraty kafli zdradzają dostawcy okolicę z dokładnością ok. 1,5 km, także okolice domu, jeśli właściciel ogląda tam własną trasę.
Dlatego tryb prywatny jest domyślny, a zgoda to mówi.

## Wydajność (emulacja)

| Pomiar | Wynik | Warunki |
|---|---|---|
| Trasa 100 km (36 tys. próbek), przerysowanie przy zoomie | mediana 33 ms | komputer, tryb prywatny |
| To samo, słabszy telefon | wczytanie 5,5 s, przerysowanie mediana 37 ms (najgorsze 95 ms), reakcja na dotyk 35 ms | 360 × 800, procesor spowolniony ×6 |
| Ekran 1366 × 584 | mapa 420 px wysokości, wszystko mieści się bez przewijania w poziomie | komputer |
| Zgodność kamery tła i trasy | różnica poniżej 0,6 px także po przesunięciu i zoomie | z kaflami |
| Pierwszy widok z podkładem | 9 próśb do dostawcy | 10 km w mieście |

**Nie zmierzono:** płynności podkładu online na słabym telefonie. Środowisko rysuje WebGL programowo, więc liczby byłyby niereprezentatywne.
To pierwszy punkt do sprawdzenia na fizycznym M12: przesuwanie i zoom w stylu Night przy trasie 10 km i 42 km. Gdyby było za wolno,
Minimal ma najmniej warstw (do 10) i jest bezpiecznym wyjściem, a tryb prywatny działa zawsze.

## Czego świadomie nie ma

Satelity, nawigacji samochodowej, map regionów offline. Zostawione miejsce: `STYLE` i `WARIANTY` w `podklad.mjs` przyjmą kolejny styl,
a `podklad/*.json` kolejnego dostawcę, bez zmian w `mapa.mjs`.
