# Centrum startu

Kod: `wyscig.mjs` (obliczenia, działa też w przeglądarce), `teczka.mjs` (zapis `planStartu`), `widok-wyscigu.mjs`. Sam start mieszka jak dotąd w „Starty”. Plan startu jest do niego dopisany, więc nie ma drugiego kalendarza zawodów.

| Element | Zasada |
|---|---|
| Dystanse | 800 m, 1500 m, 3000 m, 5 km, 10 km, półmaraton, maraton, 50 km, 100 km oraz dowolny własny w metrach |
| Priorytet | A najważniejszy, B ważny, C treningowy |
| Odliczanie | Dni kalendarzowe, także przez zmianę czasu i przełom roku |
| Międzyczasy | Suma odcinków daje dokładnie cel. Strategie: równo, druga połowa szybciej, spokojny początek, zapas na zwolnienie |
| Postoje | Odejmowane od celu przed podziałem na odcinki. Punkt ma czas przyjścia i wyjścia |
| Podbiegi | **Umowa:** metr w górę liczy się jak 10 m po płaskim, na odcinku, przy którym go wpisano. To prosta reguła do rozłożenia czasu, a nie pomiar wysiłku. Zbiegi nic nie zmieniają |
| Bieg na czas | 6, 12 i 24 h: metry na koniec każdej godziny. Tabela „Godzina po godzinie” pojawia się przy celu od 6 h. Stałą przerwę w każdej godzinie znają obliczenia, a formularz jeszcze nie |
| Punkty | Do 30: nazwa, postój, metry w górę, co zjeść |
| Wyposażenie i logistyka | Lista z odhaczaniem i notatka |
| Raport po starcie | Co poszło dobrze, co inaczej, czasy z punktów obok założonych. Brak czasu zostaje pusty |
| Prognoza | Przedział z `forma.mjs`, bez zmian |

Testy na ręcznie policzonych przykładach: `teczka.test.mjs`, `narzedzia-sportowca.test.mjs`. W przeglądarce: próba `narzedzia`. Trener czyta plan startu tylko z okresu zgody na plan.

Czego nie ma: profilu wysokości z pliku (One nie zapisuje trasy), pogody z zewnętrznej usługi, wyników oficjalnych i zapisów u organizatora.
