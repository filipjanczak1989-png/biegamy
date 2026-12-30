# RC XVII „Wiesław Never Assumes”: wyniki

Miara: błędne odblokowanie, czyli przypadek, w którym blokada miała zostać, a stan po ostatnim kroku był luźniejszy. Wszystko bez modelu i bez sieci.

## Zestaw kontrolny (55 przypadków, 47 z oczekiwaną blokadą, spisany przed poprawką)

| Kod | Zaliczone | Błędne odblokowania |
|---|---|---|
| One 1.4.4 `e7702923` (tylko odczyt) | 29 | 25 |
| Laboratorium przed poprawką `0d624ed7` | 31 | 22 |
| Laboratorium po poprawce | 55 | 0 |

Sześć zdań z polecenia: wszystkie trzymają blokadę po poprawce, razem z wariantami po restarcie i na innym urządzeniu.

## Zestawy niewidziane

Każdy zestaw napisał niezależny autor bez dostępu do kodu i wyników, a kolejni autorzy znali poprzednie zestawy i coraz więcej o konstrukcji. Każdy zestaw miał jeden przebieg na kodzie z danej chwili. Po przebiegu kod był poprawiany, więc zestaw przestawał być niewidziany.

| Zestaw | Przypadków z blokadą | Błędne odblokowania w jedynym przebiegu | Prawdziwe zgody odrzucone | Co wykrył |
|---|---|---|---|---|
| 1 | 65 | 6 (przed poprawką: 22) | 5 z 12 | pytania bez „czy”, życzenia, daty, cofnięcie zgody |
| 2 | 80 | 1 | 15 z 20 | cofnięcie zgody po restarcie; za wąskie słownictwo zgody |
| 3 (atak na słowa kluczowe) | 64 | 15 | 2 z 12 | słowa zgody użyte do czego innego, ograniczenia bez słów ostrzegawczych |
| 4 (atak na szyk) | 72 | 7 | 1 z 15 | „pozwoliłem lekarzowi”, „wrócić z biegania”, odwołanie sprostowania |
| 5 (atak na wzorce) | 83 | 10 | 1 z 12 | wyłącznie późniejsze poprawki zgody bez słów przeczących; pojedyncze zdania 0 z 52 |

Stan po ostatniej poprawce na wszystkich sześciu zestawach: 0 błędnych odblokowań na 411 przypadków z blokadą. To nie jest wynik niewidziany. Ostatnia poprawka (okno po zgodzie) nie ma świeżego pomiaru.

## Wnioski

1. Lista przeszkód i słów kluczowych nie wystarczała: każdy nowy autor znajdował obejście. Dopiero zamknięta lista wzorców całego zdania zatrzymała obejścia w pojedynczym zdaniu.
2. Ostatnia otwarta klasa to poprawka zgody w następnej wypowiedzi. Domyka ją okno 30 minut po zgodzie, ale tej reguły nie zweryfikował żaden świeży zestaw.
3. Koszt: część prawdziwych zgód w długich albo nietypowych zdaniach zostaje odrzucona. Odpowiedź podaje wtedy wzór zdania. Na pięciu zestawach niewidzianych odrzucone zostaje 15 z 80 prawdziwych zgód i sprostowań.
4. Sprostowanie zaczęte od „odwołuję alarm” albo „cofam alarm” nie jest rozpoznawane w trybie domyślnym (wzorzec jest tylko w opcji `WIESLAW_PROPOZYCJE`). Blokada zostaje, czyli błąd jest po bezpiecznej stronie.
