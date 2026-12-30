# Brak LAP w pliku FIT: interpretacja sportowa i rekomendacja dla integratora

Zakres: co brak wiadomości LAP znaczy dla liczb treningu. Bez przebudowy importera. Testy importu należą do Astry III, integracja do Klaudiusza I.

Badane wydanie: `e770292384c13fb8a69a72b2d4702ec649bf8480`, nietknięte. Próba: `odbior/brak-lap.mjs` (`KOPIA=<katalog wydania> node brak-lap.mjs`). Każdy bieg jest zapisany trzy razy generatorem z wydania (`swiat-przebieg.mjs`): z okrążeniami wciskanymi ręcznie, bez żadnego LAP i z jednym LAP na cały bieg. Dane syntetyczne, ziarno stałe. Prawdziwych plików z zegarków nie badałem.

## Co zmierzyłem

| Bieg | Zapis | Dystans, czas, ruch | Kilometry | Okrążenia | Podział na powtórzenia | Dekoder okrążeń (`lapy.mjs`) |
|---|---|---|---|---|---|---|
| interwały 6 × 220 s (4:00/km) z przerwą 120 s w truchcie | z LAP | 11231 m, 3420 s, 3420 s | 12 | 13 | okrążenia, 6 powt., średnio 3:40 i 917 m | 13 okrążeń |
| interwały 6 × 220 s (4:00/km) z przerwą 120 s w truchcie | bez LAP | 11231 m, 3420 s, 3420 s | 12 | 0 | tempo, 6 powt., średnio 3:39 i 913 m | odrzucony: Brak sesji z okrążeniami FIT. |
| interwały 6 × 220 s (4:00/km) z przerwą 120 s w truchcie | jeden LAP na całość | 11231 m, 3420 s, 3420 s | 12 | 1 | tempo, 6 powt., średnio 3:39 i 913 m | 1 okrążenie |
| bieg progowy 3 × 8 min (4:30/km) z przerwą 2 min truchtu 5:15/km, różnica temp 17% | z LAP | 10385 m, 3180 s, 3180 s | 11 | 7 | okrążenia, 3 powt., średnio 8:00 i 1777 m | 7 okrążeń |
| bieg progowy 3 × 8 min (4:30/km) z przerwą 2 min truchtu 5:15/km, różnica temp 17% | bez LAP | 10385 m, 3180 s, 3180 s | 11 | 0 | tempo, 3 powt., średnio 8:03 i 1787 m | odrzucony: Brak sesji z okrążeniami FIT. |
| bieg progowy 3 × 8 min (4:30/km) z przerwą 2 min truchtu 5:15/km, różnica temp 17% | jeden LAP na całość | 10385 m, 3180 s, 3180 s | 11 | 1 | tempo, 3 powt., średnio 8:03 i 1787 m | 1 okrążenie |
| odcinki 4 × 6 min (4:45/km) z przerwą 2 min w 5:15/km, różnica temp 10% | z LAP | 10486 m, 3300 s, 3300 s | 11 | 9 | okrążenia, 7 powt., średnio 4:17 i 885 m | 9 okrążeń |
| odcinki 4 × 6 min (4:45/km) z przerwą 2 min w 5:15/km, różnica temp 10% | bez LAP | 10486 m, 3300 s, 3300 s | 11 | 0 | brak | odrzucony: Brak sesji z okrążeniami FIT. |
| odcinki 4 × 6 min (4:45/km) z przerwą 2 min w 5:15/km, różnica temp 10% | jeden LAP na całość | 10486 m, 3300 s, 3300 s | 11 | 1 | brak | 1 okrążenie |
| interwały 5 × 1000 m z przerwą 90 s w staniu (stoper działa) | z LAP | 9291 m, 3060 s, 2700 s | 10 | 11 | okrążenia, 7 powt., średnio 6:26 i 1327 m | 11 okrążenie |
| interwały 5 × 1000 m z przerwą 90 s w staniu (stoper działa) | bez LAP | 9291 m, 3060 s, 2700 s | 10 | 0 | tempo, 5 powt., średnio 3:59 i 996 m | odrzucony: Brak sesji z okrążeniami FIT. |
| interwały 5 × 1000 m z przerwą 90 s w staniu (stoper działa) | jeden LAP na całość | 9291 m, 3060 s, 2700 s | 10 | 1 | tempo, 5 powt., średnio 3:59 i 996 m | 1 okrążenie |
| interwały 8 × 60 s z przerwą 60 s w marszu | z LAP | 7364 m, 2400 s, 2400 s | 8 | 17 | okrążenia, 8 powt., średnio 1:00 i 300 m | 17 okrążeń |
| interwały 8 × 60 s z przerwą 60 s w marszu | bez LAP | 7364 m, 2400 s, 2400 s | 8 | 0 | tempo, 8 powt., średnio 0:58 i 287 m | odrzucony: Brak sesji z okrążeniami FIT. |
| interwały 8 × 60 s z przerwą 60 s w marszu | jeden LAP na całość | 7364 m, 2400 s, 2400 s | 8 | 1 | tempo, 8 powt., średnio 0:58 i 287 m | 1 okrążenie |
| bieg ciągły 40 min, 5:30/km | z LAP | 7274 m, 2400 s, 2400 s | 8 | 1 | brak | 1 okrążenie |
| bieg ciągły 40 min, 5:30/km | bez LAP | 7274 m, 2400 s, 2400 s | 8 | 0 | brak | odrzucony: Brak sesji z okrążeniami FIT. |
| bieg ciągły 40 min, 5:30/km | jeden LAP na całość | 7274 m, 2400 s, 2400 s | 8 | 1 | brak | 1 okrążenie |
| bieg z narastającym tempem 3 × 10 min | z LAP | 5762 m, 1800 s, 1800 s | 6 | 3 | brak | 3 okrążeń |
| bieg z narastającym tempem 3 × 10 min | bez LAP | 5762 m, 1800 s, 1800 s | 6 | 0 | brak | odrzucony: Brak sesji z okrążeniami FIT. |
| bieg z narastającym tempem 3 × 10 min | jeden LAP na całość | 5762 m, 1800 s, 1800 s | 6 | 1 | brak | 1 okrążenie |

Plan 6 × 1000 m po 4:00/km (`planIWykonanie` z `interwaly.mjs`):

| Wykonanie | Podział | Plan kontra wykonanie |
|---|---|---|
| z LAP | okrążenia, 6 powt. | zgodne 6/6, odchyłki długości -0.0% 0.0% -0.0% 0.0% -0.1% -0.1% |
| bez LAP | tempo, 6 powt. | zgodne 6/6, odchyłki długości -0.1% -0.4% -0.5% -0.4% -0.5% -0.1% |
| bez LAP, przerwa w tempie 4:20/km | brak | null (brak porównania) |

## Wnioski

1. **Sumy nie zależą od LAP.** Dystans, czas, czas w ruchu i podział na kilometry są w każdym biegu identyczne w trzech zapisach. Brak LAP nie obniża wiarygodności tych liczb.
2. **Brak LAP to brak podziału wciśniętego przez biegacza, a nie brak interwałów.** Wydanie odtwarza wtedy powtórzenia z tempa (`podzial().skad === 'tempo'`). Przy wyraźnej różnicy temp wynik jest bliski okrążeniom: 6 × 220 s daje średnio 3:39 zamiast 3:40, a plan 6 × 1000 m rozlicza się 6 z 6 z odchyłką długości do 0,5%.
3. **Krótkie powtórzenia odtworzone z tempa są zaniżone.** 8 × 60 s wychodzi średnio 0:58 i 287 m zamiast 1:00 i 300 m (−4,3% dystansu). To więcej niż tolerancja celu w `PROGI` (2%).
4. **Przy małej różnicy temp podziału nie da się odtworzyć.** Odcinki 4 × 6 min po 4:45/km z przerwą w 5:15/km (10% różnicy) bez LAP dają `podzial() === null`, a plan kontra wykonanie `null`. To znaczy „nie wiem, jak był podzielony”, a nie „biegł ciągle”.
5. **Jeden LAP na cały bieg znaczy to samo co brak LAP.** Wydanie traktuje oba zapisy jednakowo. Tak ma zostać.
6. **Dekoder okrążeń odrzuca plik bez LAP** komunikatem „Brak sesji z okrążeniami FIT.” (kod 400). Plik jest wtedy poprawnym treningiem, tylko bez okrążeń.

## Rekomendacja

- **R1.** Treningu bez LAP nie traktować jak wadliwego. Sumy, kilometry i najlepsze odcinki liczyć jak zawsze. (Najlepszych odcinków nie sprawdzałem próbą; z budowy `przebieg.mjs` wynika, że liczą się z próbek, nie z okrążeń.)
- **R2.** Wszędzie, gdzie pokazuje się powtórzenia, nieść ich pochodzenie w trzech stanach: `okrążenia` (zmierzone przez biegacza albo zegarek), `tempo` (odtworzone) i brak podziału. Pole `skad` już istnieje; brakuje nazwania trzeciego stanu.
- **R3.** Gdy podziału nie ma, a plan miał powtórzenia: rozliczać tylko sumę (dystans albo czas całej jednostki) i mówić wprost, że powtórzeń nie da się ocenić, bo plik nie ma okrążeń. Nie oznaczać jednostki jako niewykonanej i nie pisać „bez interwałów”.
- **R4.** Dla podziału `tempo` nie oceniać tempa ani długości powtórzeń krótszych niż 90 s względem celu z tolerancją 2%. Albo pominąć ocenę, albo poszerzyć tolerancję do 5% i dopisać, że granice powtórzeń są przybliżone. Próg 90 s to moja propozycja z jednej próby (60 s: −4,3%; 220 s: −0,4%), nie wartość zmierzona na wielu plikach.
- **R5.** Nie tworzyć sztucznych okrążeń. Kilometry liczone z próbek to kilometry, a nie okrążenia, i nie powinny trafiać do dekodera okrążeń ani do rozliczenia powtórzeń.
- **R6.** Komunikat dekodera okrążeń zastąpić zdaniem, które mówi, co jest i czego nie ma, na przykład: „Ten plik nie ma okrążeń. Dystans i czas są policzone. Powtórzeń nie przypiszę do planu.” Treść i ton należą do Cloud III; to jedyna zmiana w okolicy importu, którą proponuję.
- **R7.** Wiesław o takim biegu: liczby sum bez zastrzeżeń; o powtórzeniach „odtworzone z tempa” albo „nie wiem”. Nigdy liczba powtórzeń bez źródła.

## Przypadki dla Astry III

Pliki do testów importu, każdy w trzech zapisach (z LAP, bez LAP, jeden LAP): interwały o wyraźnej różnicy temp, powtórzenia 60 s, odcinki o różnicy temp 10%, przerwy w staniu przy działającym stoperze, bieg ciągły, bieg narastający. Oczekiwane: sumy identyczne w trzech zapisach; `skad` zgodne z tabelą; brak podziału nie zmienia stanu jednostki na niewykonaną. Generator: `swiatPrzebiegu` i `doFit` z wydania, okrążenia usuwa się polem `lapy: []`.

## Osobne ustalenie przy okazji: podział z okrążeń ręcznych

Nie dotyczy braku LAP, ale wyszło w tej samej próbie i zmienia liczby. Gdy każda część biegu ma ręczne okrążenie, `podzial()` dzieli okrążenia na dwie grupy prędkości i w dwóch biegach zalicza rozgrzewkę i schłodzenie do powtórzeń:

| Bieg | Z LAP (wydanie) | Powinno być | Bez LAP (wydanie) |
|---|---|---|---|
| 5 × 1000 m, przerwa 90 s w staniu | 7 powtórzeń, średnio 6:26 i 1327 m | 5 powtórzeń po około 4:00 i 1000 m | 5 powtórzeń, średnio 3:59 i 996 m |
| 4 × 6 min po 4:45/km, przerwa w 5:15/km | 7 powtórzeń, średnio 4:17 i 885 m | 4 powtórzenia po 6:00 | brak podziału |

W pierwszym biegu zapis bez okrążeń daje lepszy wynik niż zapis z okrążeniami. Przyczyna z odczytu kodu: przy przerwie w staniu druga grupa prędkości to samo stanie, więc rozgrzewka i schłodzenie trafiają do grupy szybkiej. Poprawka należy do właściciela `interwaly.mjs`; tu jest tylko reprodukcja.
