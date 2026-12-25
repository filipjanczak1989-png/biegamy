# Budowanie treningu

Kod: `trening.mjs` (budowa, sumy, segmenty), `trening-tekst.mjs` (czytanie słów), `widok-treningu.mjs` (ekran). Testy: `trening.test.mjs`, próba Chromium `trening`.

## Jak trening jest zapisany

`budowa` to drzewo kroków. Krok ma rodzaj i jedną miarę: `metry` albo `sekundy`. Blok ma `powtorz`, `kroki` i opcjonalną `przerwa`, a w środku może mieć kolejny blok (do trzech poziomów). Przerwa stoi **między** powtórzeniami, więc jest ich o jedną mniej. Limit: 60 odcinków po spłaszczeniu.

Rodzaje kroków: Rozgrzewka, Spokojny, Bieg, Ciągły, Progresja, Interwał, Fartlek, Rytm, Przebieżka, Podbieg, Zbieg, Marsz, Trucht, Przerwa, Schłodzenie.

Intensywność (`cel.miara`): tempo, czas odcinka, prędkość, tętno, moc, kadencja, RPE, strefa, procent prędkości, tętna i mocy progowej, samopoczucie. Każda jako liczba albo zakres. `zmiana:true` znaczy „od–do w trakcie kroku” (progresja).

Serwer sam wylicza z budowy płaską listę `odcinki` i dystans. Dzięki temu pomiary, plik z zegarka, wysyłka do intervals.icu, wykonanie planu i Czesław działają bez zmian. Ekran nie może podać innych sum: takie żądanie dostaje 400.

## Przykład ze zlecenia

> 3 km spokojnie + 3 × (4 × 400 m po 78–80 s, przerwa 200 m truchtu między powtórzeniami), przerwa między seriami 3 min + 2 km schłodzenia.

| Co | Wynik | Rachunek |
|---|---|---|
| Dystans | 11,6 km | 3000 + 3·4·400 + 3·3·200 + 2000 |
| Część główna | 4,8 km, z przerwami 6,6 km | 12 · 400; plus 9 · 200 |
| Powtórzenia | 12 | 3 · 4 |
| Czas pracy | 15:36–16:00 | 12 · 78 do 12 · 80 s |
| Czas przerw | co najmniej 6:00 | 2 · 3 min; truchtu nikt nie zmierzył |
| Czas całości | co najmniej 21:36–22:00 | brakuje tempa 3 km, truchtu i 2 km |

Suma z luką ma `pelne:false` i listę `bez`. Szacunek ze spokojnego tempa zawodnika stoi osobno (`szacunek`) i nie zastępuje zadanych liczb.

## Co rozumie tekst

`6x1 km @ 3:40-3:45 p. 90 s trucht`, `10 x 30/30`, `2 x 6 x 200 m po 32-33 s`, `piramida 200-400-200 m, przerwa 200 m truchtu`, `progresja 6 km od 5:00 do 4:30`, `40 min spokojnie, tętno 130–145`, `3x10 min 250-260 W`, `5 x 3 min pod górę RPE 8`, `10 km 85-90% prędkości progowej`. To reguły, bez modelu i bez wysyłania tekstu na zewnątrz.

- Założenie jest zawsze wypisane, na przykład „Przerwę bez podanej formy czytam jako postój”.
- Fragment niezrozumiany wraca w cudzysłowie, a trening się wtedy nie zapisuje. Nic nie znika po cichu.
- Opis utworzony z budowy da się wczytać z powrotem do tej samej budowy.

## Ograniczenia

- Rower, pływanie i siła mogą mieć budowę, ale ich dystans nie wchodzi do kilometrów biegowych.
- Tętno, moc i RPE nie przechodzą na tempo ani na dystans. Zegarek dostaje z nich tylko tempo, strefę tętna i kadencję. Reszta jest w opisie na ekranie.
- Zegarek dostaje spłaszczone serie. Marsz i przerwa między seriami idą jako zwykłe kroki. Odbioru na prawdziwym zegarku nie było.
- „w tempie maratonu” zostaje słowami, bo tekst nie podaje liczby.

## Dla integracji (Klaudiusz I)

Bez nowej tabeli i bez migracji: `budowa` leży w istniejącym `odcinki_biegu.plan`. Starsza wersja One odczyta taki plan, tylko bez struktury. Nowe pliki rejestruje pętla w `serwer.mjs` nad `dodajHeritage`.
