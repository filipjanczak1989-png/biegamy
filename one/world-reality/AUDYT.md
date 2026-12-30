# World Reality: audyt czterech projektów i porównanie z World BiegaMy

Stan na 2026-12-30. Podstawa: pliki README i LICENSE z domyślnych gałęzi repozytoriów. Kodu źródłowego nie czytałem w całości i niczego z niego nie przeniosłem. Prawa do kodu i do multimediów są opisane osobno, bo to różne rzeczy.

## 1. Cztery projekty

| Projekt | Co to jest | Licencja kodu | Multimedia i znaki | Co bierzemy |
|---|---|---|---|---|
| ionflarelabs/openfit | Aplikacja na tablet z Androidem: steruje bieżnią przez Bluetooth, treningi na filmach, wirtualne trasy 3D, wirtualny trener, plany | GPL-3.0-or-later | Filmy tras to cudze nagrania z YouTube odtwarzane przez odtwarzacz YouTube; modele trenera i zrzuty ekranu są częścią projektu GPL; nazwy producentów bieżni to cudze znaki | Tylko pomysły (lista niżej). Żadnego kodu, modeli, filmów ani głosu |
| NathanBaulch/rainbow-roads | Program wiersza poleceń (Go): z plików FIT, TCX, GPX robi animowaną mapę wielu aktywności jako GIF albo APNG | MIT | Brak zasobów poza przykładowymi obrazami w README; wynik powstaje z plików użytkownika | Pomysł zbiorczej animacji wielu tras. Kodu nie potrzebujemy: `one/mapy` i `one/sports-story` mają własny Replay w przeglądarce |
| heroiclabs/nakama | Serwer gier (Go, baza zgodna z Postgres): konta, czat, tabele wyników, turnieje, rozgrywka na żywo | Apache-2.0 | Logo i nazwa należą do Heroic Labs | Nic na teraz. Wymaga własnego serwera i bazy; to synchronizacja i konta, czyli poza zakresem tej operacji |
| playcanvas/supersplat | Edytor w przeglądarce do scen Gaussian Splat (czyszczenie, optymalizacja, publikacja) | MIT | Każda scena splat ma prawa swojego autora; sam edytor ich nie daje | Nic na teraz. Narzędzie do przygotowania scen 3D z prawdziwych miejsc, gdy BiegaMy będzie miało własne nagrania i zgodę na ich użycie |

### Uwagi o prawach

- **GPL-3.0 (OpenFit).** Przeniesienie kodu wymagałoby wydania całego One na GPL. Dlatego implementacja jest własna, a inspiracją są wyłącznie zachowania opisane w README. Zasada ta sama co przy OpenAthlete (AGPL).
- **Filmy tras.** OpenFit sam nie ma praw do filmów: odtwarza je z YouTube i nie omija reklam. BiegaMy nie może pobierać ani przerabiać cudzych nagrań. Demonstrator używa wyłącznie obrazu wygenerowanego przez `narzedzia/generuj-film.py`. Prawdziwe trasy wymagają własnych nagrań albo licencji z prawem do przetwarzania i odtwarzania w aplikacji.
- **MIT i Apache-2.0** pozwalają na użycie komercyjne z zachowaniem not licencyjnych. Apache-2.0 dodaje licencję patentową i wymaga pliku NOTICE, jeśli projekt go ma.
- **Znaki towarowe.** Nazwy bieżni, YouTube i loga projektów nie są objęte licencjami kodu.

## 2. Inspiracje z OpenFit użyte w demonstratorze (własna implementacja)

| Zachowanie w OpenFit | W demonstratorze |
|---|---|
| „Match my speed”: film gra szybciej albo wolniej razem z pasem | Dystans biegacza wyznacza klatkę filmu; tempo odtwarzania to prędkość biegacza przez prędkość nagrania (`nastawFilm`) |
| Odliczanie 3-2-1 przed startem | `faza: odliczanie`, 3 s |
| Trening wstrzymuje się, gdy film stoi | Odwrotnie i ostrożniej: film staje, gdy nie ma pomiaru dłużej niż 10 s; dystans nie rośnie i nie jest nadrabiany |
| Wirtualny trener prowadzi tempo i odzywa się w trakcie | Miejsce dla prowadzącego: sylwetka w perspektywie nagrania, różnica w metrach i jedno zdanie wynikające z liczb. Bez głosu i bez silnika rozmów |
| Poziomy intensywności dla tego samego treningu | `POZIOMY`: te same kroki, przesunięte widełki tempa |
| Tryb „bez bieżni” (trening tylko na ekranie) | Jedyny tryb: demonstrator niczym nie steruje |
| Powrót do przerwanego treningu | Nie zrobione. Propozycja w `INTEGRACJA.md` |

Świadomie pominięte: sterowanie bieżnią i rowerem, Bluetooth, tworzenie treningu z filmu przez model językowy, biblioteka społeczności, eksport do zewnętrznych usług.

## 3. Porównanie z istniejącym World BiegaMy

World 2.0 (`one/world/`, nie zmieniany): scena 3D z three.js 0.180.0 rysowana w całości własnym kodem, sześć szlaków (`trasy.mjs`), pętla 800 m jako jednostka wyniku, napęd z klawiatury, tryby Przygoda, Trening, Dzieci, Rower. Zasady: nic nie steruje bieżnią, GPS ani BLE; przerwa powyżej 500 ms zatrzymuje grę; dystans nie jest nadrabiany; wynik zostaje w World.

| Cecha | World 2.0 | OpenFit | Demonstrator World Reality |
|---|---|---|---|
| Obraz trasy | Scena 3D własna | Filmy z YouTube i 12 scen 3D | Nagranie (tu: laboratoryjne) sterowane dystansem |
| Sześć szlaków BiegaMy | tak | nie dotyczy | tak, te same identyfikatory i nazwy (test pilnuje) |
| Źródło prędkości | klawiatura (gra) | bieżnia przez Bluetooth | czujnik laboratoryjny albo sterowanie ręczne |
| Kilometry realne i symulowane | nie rozróżnia: całość jest grą | realne z bieżni | osobne liczniki; do statystyk tylko realne |
| Utrata pomiaru | nie dotyczy | wstrzymanie po zatrzymaniu filmu | 2 s tolerancji, 8 s podtrzymania jako symulacja, potem postój |
| Trening strukturalny | tryb Trening bez kroków | kroki prędkości i nachylenia | kroki na czas i dystans, widełki tempa, ocena, poziomy |
| Prowadzący | brak | trener 3D z głosem | miejsce w kadrze, neutralna sylwetka, zdanie z liczb |
| Podsumowanie i Replay | komunikat mety | historia i wykresy | podsumowanie z podziałem czasu i dystansu, Replay z osią źródeł |
| Sterowanie sprzętem | brak | tak | brak |

Wniosek: World 2.0 jest grą i tak ma zostać. Trening na nagraniu to osobny tryb obok gry, który może korzystać z tych samych sześciu szlaków i tych samych zasad uczciwości (bez nadrabiania, bez sterowania sprzętem), ale liczy metry osobno od punktów gry.
