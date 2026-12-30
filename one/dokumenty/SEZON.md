# Układanie sezonu

`sezon.mjs` układa propozycję wstecz od najważniejszego startu. To jawne reguły planowania, nie model fizjologiczny i nie obietnica formy. Trener poprawia każdy tydzień i dopiero wtedy zapisuje. Zapis idzie do istniejących bloków planu, bez drugiego kalendarza.

| Reguła | Wartość |
| --- | --- |
| Zejście z obciążenia przed startem | maraton i dłużej: 75% i 55% szczytu; półmaraton: 65%; krócej: bez osobnego tygodnia |
| Tydzień startu | 40% szczytu |
| Szczyt, budowa, baza | 25% (2–4 tygodnie), 40%, reszta |
| Tydzień lżejszy | co 3., 4. albo 5., 75% objętości |
| Wzrost między cięższymi tygodniami | najwyżej 10% |
| Start B w trakcie | tydzień o 15% lżejszy |
| Wyjazd i niedostępność | objętość proporcjonalna do dni wolnych od przerwy; obóz nic nie odejmuje |
| Powrót po starcie | maraton 3 tygodnie, półmaraton 2, krócej 1; od 25% |

Gdy do startu jest za mało czasu albo cel jest nieosiągalny przy wzroście 10%, propozycja mówi to wprost. Mezocykl to blok kończący się tygodniem lżejszym. Cel każdego tygodnia zapisuje się w bloku (`cele_tygodni`). W „Notatki i bloki” zmiana nazwy, rodzaju i przesunięcie całego bloku zostawiają te cele. Zastępuje je jedną wspólną liczbą dopiero inna liczba kilometrów albo inna długość bloku, a ekran najpierw o to pyta.

`zapiszSezon` działa w całości albo wcale. Bloki, na które nachodzi nowy sezon, trzeba wymienić z nazwy, inaczej serwer odmawia. Treningów w kalendarzu sezon nie zmienia.

Reguły wymagają oceny trenera biegania. Można je zmienić w `PRZYJETE`.
