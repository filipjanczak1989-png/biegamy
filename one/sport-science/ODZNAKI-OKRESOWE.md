# 26 odznak tygodniowych i miesięcznych

Opracowanie Cloud II (`307a5c1a`). Słowo „dziś” oznacza zachowanie sprzed przeliczenia, czyli 1.4.6 i 1.4.7 przed poleceniem `wlacz` ([procedura](../heritage/PRZELICZENIE-ODZNAK.md)).

Dziś aplikacja pyta tylko o bieżący tydzień i bieżący miesiąc, i tylko w chwili otwarcia. Kto otworzy ją po niedzieli albo po końcu miesiąca, traci odznakę zdobytą wcześniej. Kolumna „przepadło” pochodzi z symulacji: 500 zmyślonych osób, 5 lat. Nawyki zaglądania do aplikacji są założeniem, więc to nie jest prognoza dla prawdziwych osób.

| Odznaka | Warunek | Okres | Przepadło dziś | Uwaga |
|---|---|---|---:|---|
| Tydzień mocy (`tydzien_mocy`) | 3 treningi w tygodniu | tydzień | 3 |  |
| 5 dni ruchu (`5_dni_ruchu`) | 5 dni z treningiem w tygodniu | tydzień | 97 |  |
| Forma rośnie (`forma_rosnie`) | 4 treningi w tygodniu | tydzień | 18 |  |
| Weekend runner (`weekend_runner`) | 2 treningi w weekend | tydzień | 141 |  |
| Szybki tydzień (`szybki_tydzien`) | 2 akcenty w tygodniu: tempo lub interwały | tydzień | 23 |  |
| Interwałowy tydzień (`interwalowy_tydz`) | 2 treningi interwałowe | tydzień | 77 |  |
| Mieszany ogień (`mieszany_ogien`) | Easy + tempo + interwał | tydzień | 104 |  |
| 20 km / tydzień (`20km_tydzien`) | 20 km w jednym tygodniu | tydzień | 0 |  |
| 40 km / tydzień (`40km_tydzien`) | 40 km w jednym tygodniu | tydzień | 35 |  |
| 60 km / tydzień (`60km_tydzien`) | 60 km w jednym tygodniu | tydzień | 162 |  |
| 80+ km / tydzień (`80km_tydzien`) | 80 km w jednym tygodniu | tydzień | 180 |  |
| 3 dni pod rząd (`3_dni_pod_rzad`) | 3 dni treningów z rzędu | tydzień | 12 |  |
| Bez skipa (`bez_skipa`) | 4 dni treningu w tygodniu, bez przerwy ponad 2 dni | tydzień | 28 | może przepaść nawet w tym samym tygodniu, gdy pojawi się dłuższa przerwa |
| Maraton tygodnia (`maraton_tygodnia`) | 42 km w tygodniu | tydzień | 44 |  |
| Półmaratoński tydzień (`polmaraton_tydz`) | 21 km w tygodniu | tydzień | 0 |  |
| Rakieta (`rakieta`) | Szybsze tempo niż w poprzednim tygodniu | tydzień | 0 | zależy od średniego tempa tygodnia, więc może przepaść po następnym biegu |
| Maraton miesiąca (`maraton_m`) | 42 km łącznie w miesiącu | miesiąc | 0 |  |
| 50 km miesiąca (`50km_miesiaca`) | 50 km w jednym miesiącu | miesiąc | 0 |  |
| 100 km miesiąca (`100km_miesiaca`) | 100 km w jednym miesiącu | miesiąc | 10 |  |
| Ultra miesiąca (`ultra_m`) | 150 km w miesiącu | miesiąc | 51 |  |
| Granice nie istnieją (`granice`) | 250 km w miesiącu | miesiąc | 85 |  |
| 200 km miesiąca (`200km_miesiaca`) | 200 km w jednym miesiącu | miesiąc | 62 |  |
| 300+ km miesiąca (`300km_miesiaca`) | 300 km w jednym miesiącu | miesiąc | 16 |  |
| 15 treningów (`15_treningow`) | 15 treningów w miesiącu | miesiąc | 43 |  |
| 20 treningów (`20_treningow`) | 20 treningów w miesiącu | miesiąc | 56 |  |
| 25 treningów (`25_treningow`) | 25 treningów w miesiącu | miesiąc | 86 |  |

Według daty aktywności nie przepada żadna z nich. Warunki są te same.
