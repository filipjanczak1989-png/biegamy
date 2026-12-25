# Kierunek artystyczny BiegaMy One, etap 1

Stan na 25.12.2026. Trzy kierunki jako działające prototypy, do wyboru przez Filipa. Nic w produkcie jeszcze się nie zmieniło.

## Jak obejrzeć

Prototypy używają modułów JavaScript, więc potrzebują serwera plików. Z katalogu głównego repozytorium:

```bash
python3 -m http.server 8300 --bind 127.0.0.1
```

Potem `http://127.0.0.1:8300/one/design/`. Bez kont, bez bazy, bez połączeń na zewnątrz. Zawodnicy i treningi są wymyśleni. Zdjęcie, wyniki i cytaty trenerów pochodzą z obecnej strony publicznej.

## Audyt obecnego wyglądu

Obejrzane w Chromium przy 1280 i 390 px: 3 role w laboratorium One oraz strony publiczne.

1. Ekrany są poprawne, ale prawie jednakowe: tytuł, lista, szare przyciski. Nie widać, co jest najważniejsze.
2. Zawodnik dostaje menu z ponad dwudziestu pozycji o tej samej wadze.
3. Na telefonie nagłówek z logo, wyborem kontekstu i „Zmień konto” zajmuje około 135 px, zanim zacznie się treść.
4. Puste stany powtarzają się siedem razy: „Bez planu”, „brak wpisów”. Nie mówią, co zrobić dalej.
5. Daty techniczne, na przykład 2026-12-25, stoją obok polskich.
6. Najmocniejsze dziś są World i Czesław Next. Mają własny charakter, którego brakuje reszcie.
7. Strona publiczna ma dobre, prawdziwe zdjęcie, ale teksty pomocnicze są bardzo małe.

## Trzy kierunki

| | Tor | Światło | Numer |
|---|---|---|---|
| Pomysł | bieżnia jest układem strony | ślad czołówki po zmroku | numer startowy i lista wyników |
| Krój | Barlow Condensed, Barlow | Hanken Grotesk | Archivo |
| Domyślny motyw | ciemny | ciemny | jasny |
| Pomarańcz | cała nawierzchnia | światło | wyróżniony wiersz |
| Własny gest | wybór toru | przesuwanie po śladzie | odrywanie „Zrobione” |
| Najmocniejsze | Dziś, Coach Pro, studio | Aktywność, strona publiczna | Kalendarz, tabele |
| Najsłabsze | długie formularze | odrębność, koszt rysowania | World |

Każdy ma siedem ekranów: strona publiczna, Dziś, Kalendarz, Aktywność, Forma, Coach Pro, Studio. Każdy ma tryb jasny i ciemny.

## Rekomendacja

Tor, z tabelami i odrywaniem „Zrobione” z Numeru. Powody:

- pochylone litery i kreska pod logo już mówią tym językiem,
- zdjęcie Filipa i Kasi zrobiono na bieżni,
- jeden kształt niesie tydzień, miesiąc, zespół, odliczanie w studiu i trasę w World,
- jest czytelny z daleka, co ma znaczenie na pionowym ekranie studia.

## Kontrola w Chromium

- 7 ekranów × 3 kierunki × 360, 390, 768, 1080 (pion 1080 × 1920) i 1920 px × 2 motywy: 210 zrzutów, obejrzane na zestawieniach, a miejsca podejrzane pojedynczo.
- Automatycznie: przewijanie w bok, tekst poniżej 13 px, cele dotyku poniżej 44 px wysokości lub 40 px szerokości, błędy JavaScript.
- Znalezione i poprawione: przewijanie Toru o 4 px przy 360 px, dolne menu Światła i podpisy pod śladem przy 360 px, niewidoczny fokus na torach.
- Przeklikane: zegar, pauza, następny odcinek, wybór zawodnika, motyw, „Zrobione” i „Cofnij”, przesuwanie śladu.
- Niesprawdzone: prawdziwe telefony, ekran w studiu, czytnik ekranu, wydajność na słabym urządzeniu.

Zrzuty w `galeria/`. Pliki `przed-*` pokazują obecny produkt. Laboratorium miało mało danych, więc pustka na nich wynika też z braku wpisów.

## Zauważone przy okazji

W laboratorium zawodnik, który otworzył „Odznaki”, zobaczył „Sprawdź dane formularza.” (odpowiedź 400) i tylko „Odśwież” oraz „Zaloguj się”. Serwer działał wtedy w strefie UTC. To samo wywołanie `heritage {"typ":"sport"}` w `convergence-duchy.test.mjs` zwraca 400 w UTC, a z `TZ=Europe/Warsaw` już nie. Samego ekranu w polskiej strefie nie sprawdzano ponownie. Do ustalenia przez zespół od funkcji: czy serwer ma sam pilnować strefy.

## Po wyborze kierunku

1. System: kroje, kolory, siatka, ikony, przyciski, formularze, wykresy, stany ładowania, puste i błędu, oba motywy.
2. Propozycja dla Klaudiusza III, jeszcze nieuzgodniona: wygląd zmienia się w `panel.mjs` i `styl.css`, nazwy i zachowanie komponentów zostają.
3. Szesnaście ekranów w kolejności użycia: Dziś, Kalendarz, Aktywność, Forma, Coach Pro, potem reszta.
4. Propozycja dla Astry Cloud, jeszcze nieuzgodniona: światło, kolor nawierzchni, roślinność i interfejs treningu w World z tego samego języka, w trzech poziomach jakości. Fizyka, mechanika i zabezpieczenia bez zmian.

## Decyzja do podjęcia później

Strona główna i „O nas” leżą poza `one/`, a test `inwentaryzacja.test.mjs` zabrania tam zmian. Nowe wersje mogą powstać w `one/`, a zastąpienie obecnych wymaga osobnej zgody.

## Kroje pisma

Wszystkie na licencji SIL Open Font License 1.1, tekst w `fonty/OFL.txt`. Pliki leżą lokalnie, bo One nie pobiera niczego z zewnątrz.
