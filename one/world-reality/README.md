# World Reality: trening na nagraniu trasy (demonstrator izolowany)

Osobny katalog `one/world-reality/`. Nie zmienia wspólnego World, silników One, Androida, synchronizacji ani rozmowy. Niczym nie steruje: nie ma połączenia z bieżnią, zegarkiem ani serwerem. Dane, prowadzący i obraz są laboratoryjne.

## Uruchomienie

```bash
node one/world-reality/demo/serwer.mjs 4790
```

Strona: `http://127.0.0.1:4790/`. Parametry adresu do pokazu: `?szlak=gory&trening=3x400&poziom=lagodny&prowadzacy=lab-b&tryb=symulacja&kmh=12`.

## Co pokazuje

| Wymaganie | Gdzie |
|---|---|
| Synchronizacja filmu z dystansem | `sesja.mjs: osFilmu, nastawFilm`; odbiór czyta dystans z paska w klatce filmu |
| Zmiana tempa, pauza, wznowienie | suwak, przyciski, strzałki i spacja |
| Utrata pomiaru i odzyskiwanie | „Utrać pomiar”: 2 s tolerancji, 8 s podtrzymania (metry symulowane), potem film stoi; „Odzyskaj pomiar” wraca bez nadrabiania |
| Trening strukturalny | `TRENINGI`, kroki na czas i dystans, widełki tempa, poziomy; czas całości bywa przedziałem, przerwy liczone osobno |
| Miejsce dla wirtualnego prowadzącego | sylwetka w perspektywie nagrania i jedno zdanie; trzy neutralne miejsca A, B, C (docelowo Filip, Kasia, Wiesław) |
| Kilometry realne i symulowane | dwa liczniki; do statystyk idą tylko metry z pomiaru |
| Podsumowanie i Replay | po zakończeniu: kafle, kroki, zdarzenia, Replay ×8 z osią źródeł |
| Sześć szlaków World | `zasoby/<id>.webm` i `.json`, identyfikatory z `one/world/trasy.mjs` |

## Pliki

| Plik | Rola |
|---|---|
| `sesja.mjs` | Silnik: oś nagrania, nastawa filmu, sesja, kroki, prowadzący, podsumowanie, Replay, czujnik laboratoryjny. Bez przeglądarki |
| `sesja.test.mjs` | 10 testów z liczbami policzonymi ręcznie |
| `demo/` | Strona, logika ekranu, serwer z zakresami bajtów |
| `zasoby/` | Sześć nagrań laboratoryjnych (pętle 400 m, 480 × 270, VP9, razem 9,3 MB) i ich osie czasu |
| `narzedzia/generuj-film.py` | Generator nagrań: cały obraz rysowany w kodzie |
| `odbior/przegladarka.mjs`, `odbior/wynik.json` | Odbiór w Chromium i pomiary |
| `galeria/` | Zrzuty i `nagranie-sesji.webm` (zapis sesji z treningiem strukturalnym) |
| `AUDYT.md`, `WYDAJNOSC.md`, `INTEGRACJA.md` | Audyt czterech projektów, raport wydajności, propozycja dla Klaudiusza I |

## Testy

```bash
node --test one/world-reality/sesja.test.mjs
node one/world-reality/odbior/przegladarka.mjs
```

## Kontrakty

- `biegamy-trasa-filmowa-v1` (`zasoby/<id>.json`): `dlugosc`, `petla`, `film` (plik, wymiary, czas, pasek kontrolny), `kamera` (do rysowania prowadzącego), `klucze` `{t, d}` co sekundę nagrania.
- `biegamy-trening-na-nagraniu-v1` (`podsumowanie`): `czas {calkowity, ruch, pauzy, postoj, bezPomiaru}`, `dystans {razem, realne, symulowane, udzialRealnych}`, `doStatystyk`, `kroki`, `zdarzenia`, `prowadzacy`.

## Ograniczenia

- Odbiór to emulacja w Chromium bez ekranu. Nie ma odbioru na telefonie ani na bieżni.
- Czujnik jest laboratoryjny. Prawdziwe źródło prędkości (czujnik kroku, bieżnia) nie jest podłączone i wymaga osobnej decyzji.
- Nagrania są rysunkiem. Prawdziwe trasy wymagają własnych filmów albo licencji; patrz `AUDYT.md`.
- Prowadzący nie mówi głosem i nie prowadzi rozmowy.
- Powrót do przerwanej sesji po zamknięciu karty nie jest zrobiony.
