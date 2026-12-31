# Fair Play: zasady jednego wysiłku

Specyfikacja dla One 1.4.7. Podstawa: cztery zasady Dyrektora z 31.12.2026. Tu są zapisane tak dokładnie, żeby dwie osoby napisały ten sam program. Wzorzec: `zasady-wysilku.mjs`.

**Zapis w dzienniku i dopuszczenie to dwie różne rzeczy.** Dziennik należy do osoby i przyjmuje każdy pomiar. Rekord i klasyfikacja mają własny stan: *dopuszczony*, *do wyjaśnienia* albo *nie dotyczy*.

## 1. Pomiar

Pola: `id`, `zapisano` (ms), `utc` (początek, ms), `czas` (całkowity, s), `ruch` (s albo brak), `metry` (całkowite), `zrodlo` (`sprzet`, `gps`, `recznie`), `dyscyplina` (`bieg`, `rower`), `miejsce` (`teren`, `stadion`, `bieżnia`, `trenażer`), `luki` (s bez zapisu, brak oznacza 0), `slad` (metry po śladzie GPS albo brak), `poprawki`.

Poprawka: `zapisano`, `typ` i nowa wartość: `dystans` (`metry`), `czas` (`czas`), `wycofaj`, `przywroc`. Poprawki są w kolejności zapisu.

**Stan na chwilę T:** pomiaru z `zapisano` późniejszym niż T nie ma. Stosuje się poprawki z `zapisano` ≤ T. `metryZrodla` to metry przed poprawkami. Wycofany pomiar nie bierze udziału w niczym, a przywrócony wraca. Pozycja w dzienniku zostaje widoczna jako wycofana. Koniec = `utc` + `czas` × 1000.

## 2. Wysiłek

Dwa pomiary się **nakładają**, gdy ich początki dzieli najwyżej 120 000 ms albo gdy początek każdego jest wcześniejszy niż koniec drugiego (ostro). Wysiłek to wszystkie pomiary osoby tej samej dyscypliny połączone nakładaniem się, także pośrednio. Bieg i rower nigdy nie są jednym wysiłkiem, więc rower nie wypiera biegu.

## 3. Który pomiar zostaje

Wybór w zbiorze pomiarów:

1. *Pokrycie* = (`czas` − `luki`) × 1000. *Całość* = od najwcześniejszego początku do najpóźniejszego końca w tym zbiorze.
2. Zostają kandydaci, dla których 50 × pokrycie ≥ 50 × największe pokrycie − całość (czyli do 2 punktów procentowych).
3. Spośród nich najlepsze źródło: `sprzet`, potem `gps`, potem `recznie`.
4. Potem najmniejsza odległość od mediany metrów wszystkich kandydatów (przy parzystej liczbie średnia dwóch środkowych).
5. Potem mniejsze `id` alfabetycznie.

Cały wysiłek: wybierz pomiar, usuń go i wszystkie, które się z nim nakładają, i powtarzaj na reszcie, aż nic nie zostanie. Jeżeli w reszcie są pomiary wskazane przez osobę (`wybory`), wybiera się tylko spośród nich.

Kolejność importu nie występuje w żadnym kroku.

**Klasyfikacja nie zależy od wyboru osoby.** Dziennik i rekord biorą wybór z `wybory`. Do klasyfikacji ten sam wysiłek wybiera się drugi raz, tak jakby `wybory` było puste. Inaczej wystarczyłoby wskazać urządzenie, które pokazało więcej. Kolumna „Klasyfikacja” w punkcie 4 dotyczy pomiarów z tego drugiego wyboru.

## 4. Dopuszczenie

| Warunek dla wybranego pomiaru | Rekord | Klasyfikacja |
|---|---|---|
| dyscyplina inna niż bieg | nie dotyczy | nie dotyczy |
| **ślad sprzeczny** i niepotwierdzony (F16, F20) | do wyjaśnienia | do wyjaśnienia |
| **sporna dyscyplina**: bieg nakłada się na aktywny pomiar roweru tej osoby, spoza tego wysiłku | do wyjaśnienia | do wyjaśnienia |
| `metry` × 10 < `czas` × 4 albo `metry` × 10 > `czas` × 78 | do wyjaśnienia | do wyjaśnienia |
| źródło inne niż `recznie` i 50 × (`metry` − `metryZrodla`) > `metryZrodla` | dopuszczony | do wyjaśnienia |
| żaden z powyższych | dopuszczony | dopuszczony |

**Ślad sprzeczny:** jest `slad`, miejsce nie jest bieżnią ani trenażerem, różnica |`slad` − `metry`| wynosi co najmniej 300 m i 4 × różnica ≥ większej z tych liczb.

**Potwierdzenie:** w tym samym wysiłku jest inny pomiar, nie ręczny, nakładający się, sam niesprzeczny, a 50 × |jego metry − `metry`| ≤ `metry`.

**Wyjaśnienie.** Osoba potwierdza własny rekord (`potwierdzone`). O klasyfikacji rozstrzyga organizator (`zgodaOrganizatora`). Wtedy stan to *dopuszczony*, a powód zostaje zapisany.

**Drugi pomiar tego samego wysiłku**, który osoba oznaczyła jako `osobny`, zostaje w dzienniku. Jeżeli nie jest wybrany do dziennika, do rekordu nie wchodzi nigdy (*nie dotyczy*). Jeżeli nie jest wybrany do klasyfikacji, jest *do wyjaśnienia*, a po zgodzie organizatora *dopuszczony* (rower: *nie dotyczy*). Zgoda znaczy, że organizator uznał dwa różne wysiłki, więc liczą się oba.

**Kilka powodów naraz:** stan jest *do wyjaśnienia*, jeżeli daje go którykolwiek wiersz.

## 5. Akcja

Suma metrów pomiarów dopuszczonych do klasyfikacji według lokalnego dnia początku (Europe/Warsaw), od pierwszego do ostatniego dnia akcji włącznie. W każdym dniu najwyżej limit dnia. Oczekujące pokazuje się osobno.

Miejsca: malejąco po metrach, tylko wyniki większe od zera, remis daje 1, 1, 3.

## 6. Rekordy

Czas **całkowity**. Dystanse 5000, 10 000, 21 097,5 i 42 195 m. Pomiar jest na dystansie D, gdy `metry` ≥ część całkowita D i 100 × `metry` ≤ 102 × D.

Klasy nie konkurują ze sobą: `zawody` (tylko wynik organizatora, dystans nominalny), `bieżnia` (miejsce bieżnia), `trening` (pozostałe). Liczą się pomiary dopuszczone do rekordu. Remis: wcześniejszy dzień, potem mniejsze `id`.

Oficjalny maraton to wyłącznie klasa `zawody`. W stanie na chwilę T liczą się wyniki organizatora, których dzień (od 00:00 UTC) zaczął się najpóźniej w T.

## 7. Akcja zamknięta

1. Ogłoszony wynik zostaje na zawsze jako wersja 0. Każde przeliczenie dopisuje nową wersję i niczego nie kasuje.
2. Każda wersja ma przyczynę, datę i autora. Bez któregokolwiek z nich nie powstaje.
3. Pomiary *do wyjaśnienia* nie wchodzą do końcowej sumy. Uczestnik może się odwołać. Po uwzględnieniu odwołania pomiar wchodzi, a akcja dostaje nową wersję.
4. Akcja zamrożona (Wirtualny Bieg Mikołajkowy) nie ma żadnej wersji poza 0.
5. Regulamin akcji ma pierwszeństwo. Przeliczenie wymaga potwierdzenia, że regulamin sprawdzono i że na to pozwala.
6. Przeliczenie, które nic nie zmienia, nie dopisuje wersji.
7. Przeliczenie dotyczy kilometrów i miejsc. Odznak ani kamieni akcji nie dotyka.
