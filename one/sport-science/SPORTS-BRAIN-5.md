# Sports Brain V: Fair Play

Wzorzec i kontrakt dla 1.4.7. W One nic nie zmieniono. Zmierzone na nominacji 1.4.6 (`db578595`), bez modelu językowego i bez prawdziwych danych.

## Wynik

| Sprawdzenie | Dziś (1.4.6) | Nowe zasady |
|---|---|---|
| Osoby, których roczna suma zależy od tego, które urządzenie zapisało się pierwsze | 309 z 500 | 0 |
| Osoby, których rekord od tego zależy | 287 z 500 | 0 |
| Osobolata zawyżone o ponad 10% wobec prawdy | 10 z 1000 | 0 |
| Kilometry ponad prawdę, razem | 19 455 | 4 457 |
| Zgodność z niezależnym wzorcem w Pythonie | — | 29 052 porównania, 0 różnic |

Symulator: 500 osób, 2 lata, 185 643 wysiłki, 289 855 pomiarów, 9 267 poprawek. **Częstości zdarzeń i błędy urządzeń to moje założenia** (`ZALOZENIA` w `symulator-sezonu.mjs`), więc tabela pokazuje mechanizm, a nie przewiduje liczb u prawdziwych użytkowników. Model „dziś” dał te same metry co niezmieniony `dziennik.mjs` nominacji dla 100 osób w dwóch kolejnościach importu.

Reszta 4 457 km to zwykły błąd urządzeń. Żadna zasada go nie usunie.

## F16 i F20

**Rozstrzygnięcie:** aktywność zostaje w dzienniku z dystansem z licznika. Rekord i klasyfikacja dostają stan *do wyjaśnienia*.

- Próg zostaje ten, którym One już ostrzega: co najmniej 300 m i 25%. Zgodność z `lapy.mjs` na 108 przypadkach przy granicy: pełna.
- Drugi pomiar tego samego biegu zgodny do 2% wyjaśnia sprawę sam. Bieżnia nie podlega próbie.
- Rekord wyjaśnia osoba, miejsce w klasyfikacji organizator. Jedno nie zastępuje drugiego.
- W symulacji 1 511 wybranych pomiarów miało sprzeczny ślad: 430 potwierdziło drugie urządzenie, 649 wyjaśniono ręcznie, 432 czekały.

**Czego to nie wykrywa:** błędu mniejszego niż 25%, na przykład GPS dłuższego o 10%, gdy osoba ma jedno urządzenie.

## Klasyfikacja historyczna

26 zakończonych akcji (24 miesięczne, 2 roczne), pierwsza trójka, limit 100 km na dobę jak w One:

| Co zmienia wynik | Akcje ze zmianą w pierwszej trójce | Osoby, które wypadły |
|---|---|---|
| sama zmiana zasad | 26 z 26 | 55, w tym 50 od ośmiu osób liczących urządzenia podwójnie |
| tylko późne importy i poprawki po zamknięciu | 15 z 26 | 18, w tym 1 taka |
| razem | 26 z 26 | 57, w tym 51 takich |

Poprawki zmieniają czołówkę także u uczciwych osób, bo bieg doszedł później albo ktoś go poprawił.

## Akcja zamknięta: 100 akcji, 500 osób

`zamkniecie-akcji.mjs`: ogłoszony wynik zostaje jako wersja 0, a każda korekta jest nową wersją z przyczyną, datą i autorem. Sporne pomiary nie wchodzą do końcowej sumy, można się odwołać. Pierwszeństwo: akcja zamrożona, potem regulamin, potem te zasady.

| Sprawdzenie | Wynik |
|---|---|
| Akcje przeliczone | 94 |
| Odmowy: zamrożona, regulamin zabrania, regulamin niesprawdzony | 1, 3 i 2 |
| Ogłoszone wyniki zmienione lub skasowane | 0 |
| Wpisy historii bez przyczyny, daty albo autora | 0 z 67 176 |
| Powtórzone przeliczenie, które coś dopisało | 0 |
| Zgodność ze wzorcem w Pythonie, przed i po odwołaniach | 2 × 102 100 porównań, 0 różnic |

Testy sprawdzają wszystkie 1800 kombinacji: zamrożenie, regulamin, rodzaj pomiaru, odwołanie, podpis i zdarzenie po zamknięciu. Wzorzec w Pythonie liczy sumy i miejsca; historii wersji nie obejmuje.

**Koszt dla organizatora:** 5 082 różne sporne pomiary w dwa lata na 500 osób, około 5 na osobę rocznie. Najwięcej (3 647) to drugie urządzenie oznaczone jako osobny bieg. W One warto najpierw dopytać osobę, a do organizatora wysyłać tylko odwołania.

## „Przelicz także dawne” (decyzja Dyrektora)

Przeszkody w obecnym One:

1. `akcje.mjs` dla zamkniętego okna zwraca `metry: null`, a `heritage/akcje.mjs` trzyma dla zamkniętej akcji tylko sumę i kamienie, bez miejsc i wersji. Historia wymaga nowej tabeli.
2. Dawne pomiary nie mają zapisanej długości śladu. F16 i F20 da się ocenić wstecz tylko po ponownym odczycie pliku FIT.
3. Wirtualny Bieg Mikołajkowy pozostaje nienaruszony.
4. Regulamin każdej dawnej akcji musi sprawdzić człowiek.

**Sprostowanie.** Wcześniej pisałem tu o „nagrodach” i „miejscach nagradzanych”. BiegaMy nie wysyła nagród rzeczowych, a to słowo było moim skrótem na dopuszczenie kilometrów do klasyfikacji. Usunąłem je z zasad, kodu i kontraktu. Kamienie w One są wspólne dla całej akcji, a nie osobiste; niczego w nich nie zmieniam. 

**Decyzja Dyrektora z 31.12.2026: „Odznaka zostaje”.** Zdobyta odznaka w One zostaje, także gdy poprawka treningu odbierze jej podstawę. Kilometry, rekordy i miejsca liczą się wtedy od nowa, odznaka nie. Decyzja nie mówi o nadużyciach: osobna decyzja audytora w One (`heritage/historia.mjs`) zostaje bez zmian. Dziś One po korekcie pokazuje odznakę jako „unieważniona” (`los-medalu.mjs`, `heritage/most.mjs`), więc zmiana należy do Klaudiusza I.

## Podstawianie z dziennika (J17-04)

**Potwierdzone.** Przyczyna: `jednostki()` w `czeslaw/rachunek.mjs`. Gdy pytanie o jednostkę nie ma rozpoznanego dystansu, funkcja bierze ostatni bieg. Nie sprawdza, czy pytanie jest hipotetyczne, i nie zna poprzedniego rachunku z rozmowy.

- Rozmowy „hipoteza, potem dopowiedzenie”: 6 z 6 odpowiedzi z dziennika. Przykład: „Gdybym szedł 4,5 km/h przez godzinę…”, potem „A ile to km/h?” daje „11,3 km/h (2026-12-22)”.
- Pojedyncze pytania z własnymi liczbami: 9 z 90. Niejasne: 7 z 40.

**Propozycja:** `zrodlo-liczby.mjs`, warunek przed sięgnięciem do dziennika. Dziennik jest dozwolony tylko wtedy, gdy pytanie o niego prosi.

- 200 pytań niezależnego autora, niewidzianych przy budowie: 179 trafnych (89,5%). **Ani jedno pytanie hipotetyczne lub niejasne nie trafiło do dziennika.**
- Koszt: 11 z 70 pytań o własny bieg nie zostało rozpoznanych. Siedem z nich 1.4.6 dziś obsługuje z dziennika, a z bramką dostałoby dopytanie lub inną odpowiedź.
- To symulacja decyzji na odpowiedziach 1.4.6, a nie przebieg z wbudowaną bramką.

## Co się nie udało za pierwszym razem

- Pierwszy pomiar podstawiania szukał w odpowiedzi samego „11,3 km/h”. Dało to fałszywy alarm w zbiorze roboczym: 7 mil na godzinę to naprawdę 11,3 km/h. Zostały znaki jednoznaczne. Logi pierwszych przebiegów są w `odbior/wyniki-147/`.
- Autor wzorca w Pythonie znalazł lukę w specyfikacji: rower mógł wyprzeć bieg. Bieg i rower są teraz osobnymi wysiłkami.
- Pierwsza wersja liczyła do klasyfikacji pomiar wybrany przez osobę, więc opłacało się wskazać dłuższy. Teraz wybór osoby na nią nie wpływa.
- Symulator nadał odwołaniom cofające się daty. Moduł je odrzucił, poprawiłem symulator.
- Limit 30 km na dobę był moim błędnym założeniem. One ma domyślnie 100 km, więc przeliczyłem wszystko od nowa.
- Pierwsze porównanie z Pythonem: 432 różnice. W obejrzanych przykładach chodziło o to, od kiedy obowiązuje wynik organizatora. Po dopisaniu reguły do specyfikacji i wzorca: 0. Tę jedną regułę wpisałem do Pythona sam, więc w niej wzorzec nie jest niezależny.
- Dwie z pierwszych 21 mutacji przeżyły. Do jednej dopisałem test. Druga zmieniała tylko kolejność importu, która z założenia nie wpływa na wynik.

## Pliki

| Plik | Co zawiera |
|---|---|
| `ZASADY-FAIR-PLAY.md` | dokładna specyfikacja |
| `zasady-wysilku.mjs`, `odbior/fair-play-wzorzec.py` | dwa wzorce obliczeń |
| `symulator-sezonu.mjs`, `odbior/fair-play.mjs` | symulator i porównanie |
| `zamkniecie-akcji.mjs`, `odbior/sto-akcji.mjs` | akcja zamknięta i symulacja 100 akcji |
| `zrodlo-liczby.mjs`, `odbior/podstawianie-146.mjs` | J17-04 |
| `odbior/slad-146.mjs`, `odbior/model-146.mjs` | zgodność z niezmienioną nominacją |
| `kontrakt-fair-play.json` | kontrakt 1.4.7: 18 przypadków, miejsca zmian, kolejność przeliczenia |
| `sports-brain-5.test.mjs` | 21 testów |

```bash
node one/sport-science/odbior/fair-play.mjs --wejscie=/tmp/we.jsonl > /dev/null
```

```bash
python3 -I one/sport-science/odbior/fair-play-wzorzec.py /tmp/we.jsonl > /tmp/wy.jsonl
```

```bash
node one/sport-science/odbior/fair-play.mjs --wzorzec=/tmp/wy.jsonl
```
