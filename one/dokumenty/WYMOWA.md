# Wymowa: tekst na ekranie i tekst dla głosu

Jedna warstwa (`one/wymowa.mjs`) przygotowuje tekst dla każdego głosu w One. Dane liczbowe, tekst na ekranie i tekst do wypowiedzenia są osobno. Warstwa niczego nie zaokrągla i nie zmienia tego, co widać.

## Kto z niej korzysta

| Gdzie | Plik | Silnik |
|---|---|---|
| Rozmowa z Wiesławem | `mowa.mjs` | polski głos systemu, w tym Microsoft Adam |
| Pokaz, podcast, komentarze | `glos.mjs` | polski głos systemu |
| Piper na komputerze | `piper.mjs` | usługa lokalna na 127.0.0.1 |
| Telefon | `alpha/mobile/glos-telefon.mjs` | polski głos telefonu |
| Trening prowadzony | `asysta.mjs` | polski głos systemu |
| Ekran stanowiska, Mirror | `studio/ekran/stanowisko.mjs`, `mirror/app.mjs` | polski głos systemu |
| World | jeszcze nie (WYM-01) | plik jest przypięty do wydania właściciela, zmianę ma wprowadzić on |

## Zasady

- Dystans dzieli się na kilometry i metry, jeśli wychodzi bez reszty. „Półtora” i „i pół” mają pierwszeństwo.
- Prędkości, wskaźniki i moc na kilogram zostają liczbą dziesiętną: „dziesięć i dwie dziesiąte”.
- `18:30` to godzina albo czas biegu. One pisze godziny zawsze z zerem (`07:05`), a minuty z sekundami bez zera (`7:05`). Resztę rozstrzyga zdanie: „o 18:30” to godzina, „rekord 18:30” to osiemnaście minut i trzydzieści sekund. Liczba większa niż 23 przed dwukropkiem to zawsze minuty.
- Słowo przed liczbą zmienia odmianę: „do ośmiu kilometrów”, „w jedną minutę”, „przed osiemnastą trzydzieści”.
- Numery 112, 116 111, 116 123 i 800 70 2222 mają własną wymowę, której inne reguły nie ruszają.
- Forma żeńska i męska zapisana razem („zrobiłeś/aś”) wybiera się według `plec`. Bez niej głos mówi obie.

Testy: `one/wymowa.test.mjs`. Przypadków jest 361, wszystkie przeczytane, w `one/wymowa-przyklady.json`.

## Odsłuch

Tutaj nie ma polskiego silnika mowy, więc nie powstało żadne nagranie. Stanowisko do odsłuchu: `one/odsluch-wymowy.html`. Otwiera się z dysku w Edge albo Chrome na komputerze z głosem Microsoft Adam, czyta każdy przykład i zapisuje oceny do pliku. Ocena brzmienia należy do Astry Lokalnej i Dyrektora.

Pytania do odsłuchu: czy „o wu be jeden” i „ce te el” brzmią zrozumiale, czy lata czytane słownie nie są za długie, czy przerwa po kropce w podsumowaniu biegu jest dobra.

## Galeria

| Na ekranie | Głos |
|---|---|
| 8,2 km | Osiem kilometrów i dwieście metrów |
| 7,31 km | Siedem kilometrów i trzysta dziesięć metrów |
| 5,05 km | Pięć kilometrów i pięćdziesiąt metrów |
| 0,4 km | Czterysta metrów |
| 1,5 km | Półtora kilometra |
| 2,5 km | Dwa i pół kilometra |
| 21,0975 km | Dwadzieścia jeden kilometrów, dziewięćdziesiąt siedem i pół metra |
| 42,195 km | Czterdzieści dwa kilometry i sto dziewięćdziesiąt pięć metrów |
| 1000 m | Kilometr |
| 4:35 min/km | Cztery minuty i trzydzieści pięć sekund na kilometr |
| 5:00 min/km | Pięć minut na kilometr |
| 00:43:00 | Czterdzieści trzy minuty |
| 01:03:12 | Godzina, trzy minuty i dwanaście sekund |
| 02:00:00 | Dwie godziny |
| 12,5 km/h | Dwanaście i pół kilometra na godzinę |
| 10,2 km/h | Dziesięć i dwie dziesiąte kilometra na godzinę |
| 152 bpm | Sto pięćdziesiąt dwa uderzenia na minutę |
| 178 spm | Sto siedemdziesiąt osiem kroków na minutę |
| 250 W | Dwieście pięćdziesiąt watów |
| +245 m | Dwieście czterdzieści pięć metrów przewyższenia |
| 10 × 400 m | Dziesięć razy czterysta metrów |
| 5 × 1 km, p. 2 min | Pięć razy kilometr, z dwuminutową przerwą |
| 85% | Osiemdziesiąt pięć procent |
| +12% | Wzrost o dwanaście procent |
| Dzisiaj przebiegłeś 8,2 km w 42:16, ze średnim tempem 5:09 min/km. | Dzisiaj przebiegłeś osiem kilometrów i dwieście metrów. Zajęło ci to czterdzieści dwie minuty i szesnaście sekund. Średnie tempo, pięć minut i dziewięć sekund na kilometr. |
| Trening masz o 18:30. | Trening masz o osiemnastej trzydzieści. |
| 1 km | Jeden kilometr |
| 2 km | Dwa kilometry |
| 3 km | Trzy kilometry |
| 1 m | Jeden metr |
| 2 m | Dwa metry |
| 5 m | Pięć metrów |
| 1 min | Jedna minuta |
| 2 min | Dwie minuty |
| 5 min | Pięć minut |
| 0,1 km | Sto metrów |
| 0,25 km | Dwieście pięćdziesiąt metrów |
| 0,5 km | Pół kilometra |
| 3:00 min/km | Trzy minuty na kilometr |
| 3:01 min/km | Trzy minuty i jedna sekunda na kilometr |
| 3:59 min/km | Trzy minuty i pięćdziesiąt dziewięć sekund na kilometr |
| 0:45 | Czterdzieści pięć sekund |
| 1:05 | Jedna minuta i pięć sekund |
| 2:00 | Dwie minuty |
| o 07:05 | o siódmej zero pięć |
| o 7:05 | o siódmej zero pięć |
| o 00:00 | o północy |
| 28 grudnia 2026 | Dwudziestego ósmego grudnia dwa tysiące dwudziestego szóstego roku |
| 28 grudnia | Dwudziestego ósmego grudnia |
| 2026-12-28 | Dwudziestego ósmego grudnia dwa tysiące dwudziestego szóstego roku |
| 10 km/h | Dziesięć kilometrów na godzinę |
| 8,5 km/h | Osiem i pół kilometra na godzinę |
| 15,3 km/h | Piętnaście i trzy dziesiąte kilometra na godzinę |
| +1 m | Jeden metr przewyższenia |
| +22 m | Dwadzieścia dwa metry przewyższenia |
| +1200 m | Tysiąc dwieście metrów przewyższenia |
| 6 × 1 km | Sześć razy kilometr |
| 4x4 min | Cztery razy cztery minuty |
| 3 × 10 | Trzy razy dziesięć |
| 1% | Jeden procent |
| 2% | Dwa procent |
| 15% | Piętnaście procent |
| 1 kg | Jeden kilogram |
| 72,5 kg | Siedemdziesiąt dwa i pół kilograma |
| 3,2 kg | Trzy kilogramy i dwieście gramów |
| Forma: CTL 42,5, ATL 38, TSB +4,5. | Forma: ce te el czterdzieści dwa i pół, a te el trzydzieści osiem, te es be plus cztery i pół. |
| TSB -12 | te es be minus dwanaście |
| RPE 7/10 | er pe e siedem na dziesięć |
| 8-10 km | Od ośmiu do dziesięciu kilometrów |
| 8–10 km spokojnie | Od ośmiu do dziesięciu kilometrów spokojnie |
| od 8 do 10 km | od ośmiu do dziesięciu kilometrów |
| do 8,2 km | do ośmiu kilometrów i dwustu metrów |
| z 10 km | z dziesięciu kilometrów |
| około 8 km | około ośmiu kilometrów |
| Biegaj w Z2 przez 45 min. | Biegaj w strefie drugiej przez czterdzieści pięć minut. |
| Z4 | strefa czwarta |
| do Z3 | do strefy trzeciej |
| 💪 **Brawo!** 5K w 19:59 | Brawo! Pięć kilometrów w dziewiętnaście minut i pięćdziesiąt dziewięć sekund |
| 🏃 8,2 km | Osiem kilometrów i dwieście metrów |
| - 5 km ⏎ - 10 km | Pięć kilometrów. Dziesięć kilometrów |
| Dziś, jutro i w piątek. | Dziś, jutro i w piątek. |
| Bieg, 5 km, spokojnie. | Bieg, pięć kilometrów, spokojnie. |
| Kasia, Filip, 2 psy. | Kasia, Filip, dwa psy. |
| Zrobiłeś/aś 5 km. | Zrobiłeś albo zrobiłaś pięć kilometrów. |
| byłeś(-aś) szybki/szybka | byłeś albo byłaś szybki albo szybka |
| gotowy/a | gotowy albo gotowa |
| Przerwij trening i zadzwoń pod 112. | Przerwij trening i zadzwoń pod sto dwanaście. |
| Zadzwoń pod 800 70 2222, całą dobę i bezpłatnie. | Zadzwoń pod osiemset, siedemdziesiąt, dwadzieścia dwa, dwadzieścia dwa, całą dobę i bezpłatnie. |
| Przed osiemnastymi urodzinami 116 111. | Przed osiemnastymi urodzinami sto szesnaście, sto jedenaście. |
| Dziś w planie: Interwały 12 km. Najpierw 3 km biegu, potem 6 × 1 km po 3:45 min/km. | Dziś w planie: Interwały dwanaście kilometrów. Najpierw trzy kilometry biegu, potem sześć razy kilometr po trzy minuty i czterdzieści pięć sekund na kilometr. |
| Jutro w planie: Spokojny bieg 8 km. | Jutro w planie: Spokojny bieg osiem kilometrów. |
| Rekord na 10 km: 49:00 (4 października). | Rekord na dziesięć kilometrów: czterdzieści dziewięć minut, czwartego października. |
