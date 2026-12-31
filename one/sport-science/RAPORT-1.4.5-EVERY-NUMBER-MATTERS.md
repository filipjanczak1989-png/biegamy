> **Zapis historyczny.** To raport z tamtego etapu, a nie instrukcja. Stan obecny: `MAPA-SILNIKA-SPORTOWEGO.md`.

# 1.4.5 Every Number Matters: macierz, BEFORE/AFTER, niepełne pomiary

> Stan z dostawy `7b8c3dae`. Macierz ma od tamtej pory grupę J (Janusz X: czas słowami) i 88 przypadków: 22 dobre na 1.4.4, 88 po łatce. Opis w `KALKULATOR-WIESLAWA.md`.

Badane wydanie: `wydanie/one-1.4.4`, `e770292384c13fb8a69a72b2d4702ec649bf8480` (nietknięte). BEFORE to rozmowa z Wiesławem na tym wydaniu. AFTER to ta sama rozmowa na prywatnej kopii wydania z nałożoną `propozycja-rc17-jednostki.patch` i modułem `jednostki.mjs`. Kopia nie trafiła na żadną gałąź.

Oczekiwane liczby są w `odbior/macierz-rc17.mjs`. Powstają tam z definicji jednostek (mila 1609,344 m, okrążenie 400 m), bez importu modułów One i bez modułu jednostek. Dane syntetyczne.

## Wynik

| Grupa | Przypadków | BEFORE | AFTER |
|---|---|---|---|
| A. Tempo z dystansu i czasu | 8 | 6 | 8 |
| B. Czas odcinka: mile | 6 | 0 | 6 |
| C. Przeliczenia mil, kilometrów i prędkości | 13 | 0 | 13 |
| D. Okrążenia i bieżnia | 8 | 2 | 8 |
| E. Nieprawidłowe minuty i sekundy | 5 | 1 | 5 |
| F. Dokładność dystansu | 6 | 0 | 6 |
| G. Sprostowania i jednostki mieszane | 6 | 1 | 6 |
| H. Błędne jednostki | 4 | 1 | 4 |
| T. Konto z ostatnim treningiem i rekordem | 8 | 2 | 8 |
| S. Dotychczasowe kryteria Cloud III | 4 | 4 | 4 |
| **Razem** | **68** | **17** | **68** |

Testy Wiesława z wydania uruchomione na kopii z łatką (`czeslaw*.test.mjs`, `alpha-rozmowa`, `wieslaw*`, `wspolne-one`): 307 z 308. Ten jeden („wynik z World: liczby z zapisu gry…”) pada tak samo na nietkniętym wydaniu w tym środowisku. Pełnej regresji One z łatką nie uruchamiałem.

## Lista obowiązkowa

| Punkt | BEFORE (1.4.4) | AFTER |
|---|---|---|
| 10 km w 46:40 = 4:40/km | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. |
| 400 m przy 8:00/mi | 400 m w tempie 8:00/km to 3:12. | 400 m w tempie 8:00/milę (4:58/km) to 1:59. |
| Mile na kilometry | Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach, interwałach, kilometrażu i startach. | 5 mil to 8,047 km. |
| Prędkość na tempo | Uwaga: Żeby podać tempo spokojne, potrzebuję co najmniej trzech biegów oznaczonych jako spokojne w ostatnich tygodniach. Kadencję, moc i tempo powtór… | 12 km/h to 5:00/km; w milach: 8:03/milę, czyli 7,5 mph. |
| Tempo na okrążenie | Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach, interwałach, kilometrażu i startach. | 2 km w tempie 1:36 na okrążenie 400 m (4:00/km) to 8:00. |
| Bieżnia bez jednostki | Rekomendacja: Zapisz start w One, a odniosę formę do konkretnej daty i dystansu. Uwaga: Nie masz zapisanego startu na tym dystansie, więc mówię o for… | 12 to kilometry na godzinę czy mile na godzinę? Bieżnie pokazują jedno albo drugie, a różnica jest duża. |
| Nieprawidłowe sekundy, 1:75 | 2:15 na 400 m to 5:38/km, czyli 10,7 km/h. | Nie jestem pewien czasu „1:75”: minut i sekund może być najwyżej 59. Podaj go jeszcze raz, na przykład 1:12:30 albo 21:30. |
| 5 mil na koncie z ostatnim treningiem | 8 km to 4,97 mili (2026-12-22). | 5 mil to 8,047 km. |
| Dystans 4257 m | 4,3 km w tempie 5:00/km to 21:17. | 4,257 km w tempie 5:00/km to 21:17. |
| Sprostowanie jednostki tempa | Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach, interwałach, kilometrażu i startach. | 400 m w tempie 8:00/milę (4:58/km) to 1:59. |
| Jednostki mieszane | 200 m w tempie 5:00/km to 1:00. | 1 mila (1,609 km) i 200 m, razem 1,809 km w tempie 5:00/km to 9:03. |

„10 km w 46:40” było dobre już w 1.4.4 i takie zostaje: przy okrągłych kilometrach i poprawnym czasie moduł oddaje pytanie dotychczasowej regule One. Na koncie z ostatnim biegiem 8 km wydanie odpowiada na każde pytanie ze słowem „mil” zdaniem o tym biegu („8 km to 4,97 mili”), także na „5 mil w 40:00 to jakie tempo?” i „ile zajmie 5 mil w tempie 5:00/km?”. Pytanie o własny bieg („Ile mil miał mój ostatni bieg?”) po łatce dalej czyta dziennik.

Treningi z niepełnymi pomiarami mają osobną tabelę niżej.

## Pełna macierz

Wynik „tak” znaczy: padły wszystkie oczekiwane liczby, nie padła żadna zakazana, a tam, gdzie trzeba dopytać, odpowiedź jest pytaniem.

### A. Tempo z dystansu i czasu

| Pytanie | BEFORE | | AFTER | |
|---|---|---|---|---|
| 10 km w 46:40 to jakie tempo? | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. | tak | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. | tak |
| 46:40 na 10 km, ile to min/km? | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. | tak | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. | tak |
| 10 km w 46:40, ile to km/h? | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. | tak | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. | tak |
| półmaraton w 1:45:00 to jakie tempo? | 1:45:00 na 21,1 km to 4:59/km, czyli 12,1 km/h. | tak | 1:45:00 na półmaraton (21,0975 km) to 4:59/km, czyli 12,1 km/h. | tak |
| 5 km w 25 minut to jakie tempo? | 25:00 na 5 km to 5:00/km, czyli 12 km/h. | tak | 25:00 na 5 km to 5:00/km, czyli 12 km/h. | tak |
| jakie tempo, żeby zrobić 400 m w 1:36? | 1:36 na 400 m to 4:00/km, czyli 15 km/h. | tak | 1:36 na 400 m to 4:00/km, czyli 15 km/h. | tak |
| 5 mil w 40:00 to jakie tempo? | Uwaga: Żeby podać tempo spokojne, potrzebuję co najmniej trzech biegów oznaczonych jako spokojne w ostatnich tygodniach… | nie | 40:00 na 5 mil (8,047 km) to 8:00/milę, czyli 4:58/km (12,1 km/h). | tak |
| 4257 m w 21:17 to jakie tempo? | 21:17 na 4,3 km to 5:00/km, czyli 12 km/h. | nie | 21:17 na 4,257 km to 5:00/km, czyli 12 km/h. | tak |

### B. Czas odcinka: mile

| Pytanie | BEFORE | | AFTER | |
|---|---|---|---|---|
| Ile zajmie 400 m przy 8:00/mi? | 400 m w tempie 8:00/km to 3:12. | nie | 400 m w tempie 8:00/milę (4:58/km) to 1:59. | tak |
| 400 m przy 8:00 na milę | 400 m w tempie 8:00/km to 3:12. | nie | 400 m w tempie 8:00/milę (4:58/km) to 1:59. | tak |
| 400 m w tempie 8 min/mi | Nie jestem pewien tempa. Podaj je jeszcze raz w minutach i sekundach, na przykład 4:30/km, a policzę czas na 400 m. | nie | 400 m w tempie 8:00/milę (4:58/km) to 1:59. | tak |
| 1 mila przy 8:00 na milę to ile? | Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach, interwałach, kilometrażu i startach. | nie | 1 mila (1,609 km) w tempie 8:00/milę (4:58/km) to 8:00. | tak |
| ile zajmie 5 mil w tempie 5:00/km? | Rekomendacja: Zapisz start w One, a odniosę formę do konkretnej daty i dystansu. Uwaga: Nie masz zapisanego startu prze… | nie | 5 mil (8,047 km) w tempie 5:00/km to 40:14. | tak |
| 1 mila i 200 m przy 5:00/km | 200 m w tempie 5:00/km to 1:00. | nie | 1 mila (1,609 km) i 200 m, razem 1,809 km w tempie 5:00/km to 9:03. | tak |

### C. Przeliczenia mil, kilometrów i prędkości

| Pytanie | BEFORE | | AFTER | |
|---|---|---|---|---|
| ile kilometrów to 5 mil? | Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach, interwałach, kilometrażu i startach. | nie | 5 mil to 8,047 km. | tak |
| 5 mil to ile? | Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach, interwałach, kilometrażu i startach. | nie | 5 mil to 8,047 km. | tak |
| 5 mil w kilometrach | Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach, interwałach, kilometrażu i startach. | nie | 5 mil to 8,047 km. | tak |
| przelicz 5 mil na kilometry | Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach, interwałach, kilometrażu i startach. | nie | 5 mil to 8,047 km. | tak |
| ile km ma 5 mil? | Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach, interwałach, kilometrażu i startach. | nie | 5 mil to 8,047 km. | tak |
| jak poszedł mój ostatni trening? | W dzienniku nie masz jeszcze żadnego treningu. | tak | W dzienniku nie masz jeszcze żadnego treningu. | tak |
| a 5 mil to ile kilometrów? | Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach, interwałach, kilometrażu i startach. | nie | 5 mil to 8,047 km. | tak |
| 10 km to ile mil? | Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach, interwałach, kilometrażu i startach. | nie | 10 km to 6,214 mili. | tak |
| 12 km/h to jakie tempo? | Uwaga: Żeby podać tempo spokojne, potrzebuję co najmniej trzech biegów oznaczonych jako spokojne w ostatnich tygodniach… | nie | 12 km/h to 5:00/km; w milach: 8:03/milę, czyli 7,5 mph. | tak |
| 5:00/km ile to km/h? | Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach, interwałach, kilometrażu i startach. | nie | 5:00/km to 12 km/h; w milach: 8:03/milę, czyli 7,5 mph. | tak |
| 8:00 na milę to ile na kilometr? | Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach, interwałach, kilometrażu i startach. | nie | 8:00/milę to 4:58/km, czyli 12,1 km/h; w milach: 7,5 mph. | tak |
| 5:00/km to ile na milę? | Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach, interwałach, kilometrażu i startach. | nie | 5:00/km to 12 km/h; w milach: 8:03/milę, czyli 7,5 mph. | tak |
| 7,5 mph ile to km/h? | Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach, interwałach, kilometrażu i startach. | nie | 7,5 mph to 4:58/km, czyli 12,1 km/h; w milach: 8:00/milę. | tak |
| 10 mph to jakie tempo na kilometr? | Uwaga: Żeby podać tempo spokojne, potrzebuję co najmniej trzech biegów oznaczonych jako spokojne w ostatnich tygodniach… | nie | 10 mph to 3:44/km, czyli 16,1 km/h; w milach: 6:00/milę. | tak |

### D. Okrążenia i bieżnia

| Pytanie | BEFORE | | AFTER | |
|---|---|---|---|---|
| 2 km przy 1:36 na okrążenie | Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach, interwałach, kilometrażu i startach. | nie | 2 km w tempie 1:36 na okrążenie 400 m (4:00/km) to 8:00. | tak |
| Ile trwa kółko na stadionie przy 4:30/km? | 400 m w tempie 4:30/km to 1:48. | tak | 400 m w tempie 4:30/km to 1:48. | tak |
| 5 okrążeń po 200 m w tempie 4:00/km | 200 m w tempie 4:00/km to 0:48. | nie | 5 okrążeń po 200 m (1 km) w tempie 4:00/km to 4:00. | tak |
| okrążenie 400 m w 1:30 to jakie tempo? | 1:30 na 400 m to 3:45/km, czyli 16 km/h. | tak | 1:30 na okrążenie 400 m to 3:45/km, czyli 16 km/h. | tak |
| 5 km na bieżni przy 12 km/h | W tym tygodniu nie masz już zapisów ani rezerwacji w studiu. Grafik i wolne stanowiska są w Moim studiu. | nie | 5 km w tempie 12 km/h (5:00/km) to 25:00. | tak |
| 3 mile na bieżni przy 6 mph | W tym tygodniu nie masz już zapisów ani rezerwacji w studiu. Grafik i wolne stanowiska są w Moim studiu. | nie | 3 mile (4,828 km) w tempie 6 mph (6:13/km) to 30:00. | tak |
| bieżnia ustawiona na 12, ile zajmie 5 km? | Rekomendacja: Zapisz start w One, a odniosę formę do konkretnej daty i dystansu. Uwaga: Nie masz zapisanego startu na t… | nie | 12 to kilometry na godzinę czy mile na godzinę? Bieżnie pokazują jedno albo drugie, a różnica jest duża. | tak |
| 1500 m w tempie 0:30 na 100 m | 0:30 na 1,5 km to 0:20/km, czyli 180 km/h. | nie | 1,5 km w tempie 0:30/100 m (5:00/km) to 7:30. | tak |

### E. Nieprawidłowe minuty i sekundy

| Pytanie | BEFORE | | AFTER | |
|---|---|---|---|---|
| 400 m w 1:75 to jakie tempo? | 2:15 na 400 m to 5:38/km, czyli 10,7 km/h. | nie | Nie jestem pewien czasu „1:75”: minut i sekund może być najwyżej 59. Podaj go jeszcze raz, na przykład 1:12:30 albo 21:… | tak |
| 400 m przy 4:75/km | Nie jestem pewien tempa. Podaj je jeszcze raz w minutach i sekundach, na przykład 4:30/km, a policzę czas na 400 m. | tak | Nie jestem pewien tempa. Podaj je jeszcze raz w minutach i sekundach, na przykład 4:30/km, a policzę czas na 400 m. | tak |
| Ile potrwa 800 m w tempie 4:30/km? | 800 m w tempie 4:30/km to 3:36. | tak | 800 m w tempie 4:30/km to 3:36. | tak |
| A w tempie 4:75? | 800 m w tempie 5:15/km to 4:12. | nie | Nie jestem pewien tempa „4:75”: sekund może być najwyżej 59. Podaj je jeszcze raz w minutach i sekundach, na przykład 4… | tak |
| a 1200 m? | 1,2 km w tempie 5:15/km to 6:18. | nie | 1,2 km w tempie 4:30/km to 5:24. | tak |
| 10 km w 46:75 to jakie tempo? | 47:15 na 10 km to 4:44/km, czyli 12,7 km/h. | nie | Nie jestem pewien czasu „46:75”: minut i sekund może być najwyżej 59. Podaj go jeszcze raz, na przykład 1:12:30 albo 21… | tak |
| maraton w 3:75:00 to jakie tempo? | 4:15:00 na 42,2 km to 6:03/km, czyli 9,9 km/h. | nie | Nie jestem pewien czasu „3:75:00”: minut i sekund może być najwyżej 59. Podaj go jeszcze raz, na przykład 1:12:30 albo … | tak |

### F. Dokładność dystansu

| Pytanie | BEFORE | | AFTER | |
|---|---|---|---|---|
| 4257 m w tempie 5:00/km | 4,3 km w tempie 5:00/km to 21:17. | nie | 4,257 km w tempie 5:00/km to 21:17. | tak |
| 1,05 km w tempie 5:00/km to ile? | 1,1 km w tempie 5:00/km to 5:15. | nie | 1,05 km w tempie 5:00/km to 5:15. | tak |
| 1,609 km w tempie 5:00/km | 1,6 km w tempie 5:00/km to 8:03. | nie | 1,609 km w tempie 5:00/km to 8:03. | tak |
| półmaraton w tempie 5:00/km to ile czasu? | 5:00 na 21,1 km to 0:14/km, czyli 253,2 km/h. | nie | półmaraton (21,0975 km) w tempie 5:00/km to 1:45:29. | tak |
| maraton w tempie 4:16/km | 4:16 na 42,2 km to 0:06/km, czyli 593,4 km/h. | nie | maraton (42,195 km) w tempie 4:16/km to 3:00:02. | tak |
| 4257 m to ile mil? | Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach, interwałach, kilometrażu i startach. | nie | 4,257 km to 2,645 mili. | tak |

### G. Sprostowania i jednostki mieszane

| Pytanie | BEFORE | | AFTER | |
|---|---|---|---|---|
| ile potrwa 800 m w tempie 4:00/km? | 800 m w tempie 4:00/km to 3:12. | tak | 800 m w tempie 4:00/km to 3:12. | tak |
| nie, 600 metrów | 600 m w tempie 4:00/km to 2:24. | tak | 600 m w tempie 4:00/km to 2:24. | tak |
| pomyliłem się, tempo 5:00 | 600 m w tempie 5:00/km to 3:00. | tak | 600 m w tempie 5:00/km to 3:00. | tak |
| 400 m przy 8:00/km | 400 m w tempie 8:00/km to 3:12. | tak | 400 m w tempie 8:00/km to 3:12. | tak |
| nie, 8:00 na milę | Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach, interwałach, kilometrażu i startach. | nie | 400 m w tempie 8:00/milę (4:58/km) to 1:59. | tak |
| 400 m przy 8:00 na milę | 400 m w tempie 8:00/km to 3:12. | nie | 400 m w tempie 8:00/milę (4:58/km) to 1:59. | tak |
| a 2 mile? | Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach, interwałach, kilometrażu i startach. | nie | 2 mile (3,219 km) w tempie 8:00/milę (4:58/km) to 16:00. | tak |
| a 800 m? | 800 m w tempie 8:00/km to 6:24. | nie | 800 m w tempie 4:58/km to 3:59. | tak |
| 5 km przy 7,5 mph | Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach, interwałach, kilometrażu i startach. | nie | 5 km w tempie 7,5 mph (4:58/km) to 24:51. | tak |
| 3 mile w tempie 5:30/km | Dziś nie masz treningu w planie. | nie | 3 mile (4,828 km) w tempie 5:30/km to 26:33. | tak |
| 800 m przy 4:30/km | 800 m w tempie 4:30/km to 3:36. | tak | 800 m w tempie 4:30/km to 3:36. | tak |
| a przy 8:00 na godzinę? | 800 m w tempie 8:00/km to 6:24. | nie | Z zapisu „8:00 na godzinę” nie policzę tempa biegu. Podaj tempo w min/km albo min/milę, albo prędkość w km/h lub mph. | tak |
| a przy 5:00? | 800 m w tempie 5:00/km to 4:00. | tak | 800 m w tempie 5:00/km to 4:00. | tak |

### H. Błędne jednostki

| Pytanie | BEFORE | | AFTER | |
|---|---|---|---|---|
| 400 jardów przy 5:00/km | Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach, interwałach, kilometrażu i startach. | nie | Nie liczę w jednostce z zapisu „400 jardów”. Podaj dystans w metrach, kilometrach, milach albo okrążeniach. | tak |
| 5 km przy 8:00 na godzinę | 5 km w tempie 8:00/km to 40:00. | nie | Z zapisu „8:00 na godzinę” nie policzę tempa biegu. Podaj tempo w min/km albo min/milę, albo prędkość w km/h lub mph. | tak |
| 10 km przy 40 km/h | Tego nie wiem z danych, które mam. Mogę powiedzieć o planie, formie, postępach, interwałach, kilometrażu i startach. | nie | Tempo 40 km/h (1:30/km) jest poza zakresem biegu i marszu (od 2:00 do 20:00 na kilometr). Sprawdź liczbę i jednostkę. | tak |
| 400 kilometrów w tempie 4:30/km | 400 kilometrów czy 400 metrów? Wolę dopytać, niż policzyć nie to. | tak | 400 kilometrów czy 400 metrów? Wolę dopytać, niż policzyć nie to. | tak |

### T. Konto z ostatnim treningiem i rekordem

| Pytanie | BEFORE | | AFTER | |
|---|---|---|---|---|
| 5 mil to ile kilometrów? | 8 km to 4,97 mili (2026-12-22). | nie | 5 mil to 8,047 km. | tak |
| Jak wyglądał ostatni trening? | Bieg z 2026-12-22: 8 km, 45:00, 5:38/km. | tak | Bieg z 2026-12-22: 8 km, 45:00, 5:38/km. | tak |
| a ile kilometrów to 5 mil? | 8 km to 4,97 mili (2026-12-22). | nie | 5 mil to 8,047 km. | tak |
| 5 mil w 40:00 to jakie tempo? | 8 km to 4,97 mili (2026-12-22). | nie | 40:00 na 5 mil (8,047 km) to 8:00/milę, czyli 4:58/km (12,1 km/h). | tak |
| ile zajmie 5 mil w tempie 5:00/km? | 8 km to 4,97 mili (2026-12-22). | nie | 5 mil (8,047 km) w tempie 5:00/km to 40:14. | tak |
| 400 m przy 8:00/mi | 400 m w tempie 8:00/km to 3:12. | nie | 400 m w tempie 8:00/milę (4:58/km) to 1:59. | tak |
| 10 km w 46:40 to jakie tempo? | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. | tak | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. | tak |
| Ile mil miał mój ostatni bieg? | 8 km to 4,97 mili (2026-12-22). | tak | 8 km to 4,97 mili (2026-12-22). | tak |
| 5 mil to ile kilometrów? | 8 km to 4,97 mili (2026-12-22). | nie | 5 mil to 8,047 km. | tak |
| Jak wyglądał ostatni trening? | Bieg z 2026-12-22: 8 km, 45:00, 5:38/km. | tak | Bieg z 2026-12-22: 8 km, 45:00, 5:38/km. | tak |

### S. Dotychczasowe kryteria Cloud III

| Pytanie | BEFORE | | AFTER | |
|---|---|---|---|---|
| Przebiegnij 400 metrów w tempie 4:30/km | 400 m w tempie 4:30/km to 1:48. | tak | 400 m w tempie 4:30/km to 1:48. | tak |
| a przy 5:00? | 400 m w tempie 5:00/km to 2:00. | tak | 400 m w tempie 5:00/km to 2:00. | tak |
| a 800 metrów? | 800 m w tempie 5:00/km to 4:00. | tak | 800 m w tempie 5:00/km to 4:00. | tak |
| ile zajmie 400 m po 5:00/km? | 400 m w tempie 5:00/km to 2:00. | tak | 400 m w tempie 5:00/km to 2:00. | tak |
| 0,4 km w tempie 4.30 to ile czasu? | 400 m w tempie 4:30/km to 1:48. | tak | 400 m w tempie 4:30/km to 1:48. | tak |
| ile mi zajmie kilometr po cztery trzydzieści? | 1 km w tempie 4:30/km to 4:30. | tak | 400 m w tempie 4:30/km to 1:48. | tak |
| przebiegnij 400 metrów | W jakim tempie? Podaj je, na przykład 5:00/km, a policzę czas na 400 m. | tak | W jakim tempie? Podaj je, na przykład 5:00/km, a policzę czas na 400 m. | tak |
| 4:30 | 400 m w tempie 4:30/km to 1:48. | tak | 400 m w tempie 4:30/km to 1:48. | tak |
| ile wyjdzie czterysta metrów po cztery trzydzieści | 400 m w tempie 4:30/km to 1:48. | tak | 400 m w tempie 4:30/km to 1:48. | tak |
| W ile przebiegnę 400 m w tempie 4:30/km? | 400 m w tempie 4:30/km to 1:48. | tak | 400 m w tempie 4:30/km to 1:48. | tak |

## Treningi z niepełnymi pomiarami

Jeden bieg, trzy liczby: dystans, czas całkowity, czas w ruchu. Oczekiwane tempo (s/km) policzone ręcznie w `odbior/niepelne-rc17.mjs`. „Wydanie” to `tempaWpisu` i `zdanieOTempie` z `one/czeslaw/tempo.mjs`, „okres” to `pomiarTempa` z `one/rodzaje.mjs`, „moduł” to `tempoTreningu`.

| Przypadek | Oczekiwane całkowite / w ruchu | Wydanie | Zgodne | Okres (wydanie) | Moduł | Zgodne |
|---|---|---|---|---|---|---|
| pełny pomiar z postojem | 300 / 294 | Tempo w ruchu: 4:54/km (10 km, 49:00 w ruchu). Z postojami: 5:00/km (50:00). | tak | 300 / 294, postoje | 10 km w 50:00: tempo całkowite 5:00/km, w ruchu 4:54/km, postoje 1:00. | tak |
| pełny pomiar bez postoju | 300 / 300 | Tempo 5:00/km, bez postojów i z postojami tak samo (10 km w 50:00, bez przerw). | tak | 300 / 300, bez postojów | 10 km w 50:00: tempo całkowite 5:00/km, w ruchu 5:00/km, bez postojów. | tak |
| brak czasu w ruchu (null) | 300 / brak | Tempo całkowite, z postojami: 5:00/km (10 km w 50:00). Czasu w ruchu ten wpis nie ma. | tak | 300 / brak, brak pomiaru | 10 km w 50:00: tempo całkowite 5:00/km. Czasu w ruchu nie ma w pomiarze, więc tempa w ruchu i postojów nie po… | tak |
| brak czasu w ruchu (zero) | 300 / brak | Tempo całkowite, z postojami: 5:00/km (10 km w 50:00). Czasu w ruchu ten wpis nie ma. | tak | 300 / brak, brak pomiaru | 10 km w 50:00: tempo całkowite 5:00/km. Czasu w ruchu nie ma w pomiarze, więc tempa w ruchu i postojów nie po… | tak |
| brak pola ruch | 300 / brak | Tempo całkowite, z postojami: 5:00/km (10 km w 50:00). Czasu w ruchu ten wpis nie ma. | tak | 300 / brak, brak pomiaru | 10 km w 50:00: tempo całkowite 5:00/km. Czasu w ruchu nie ma w pomiarze, więc tempa w ruchu i postojów nie po… | tak |
| ruch dłuższy od całego czasu | 300 / brak | Tempo całkowite, z postojami: 5:00/km (10 km w 50:00). Czasu w ruchu ten wpis nie ma. | tak | 300 / brak, brak pomiaru | 10 km w 50:00: tempo całkowite 5:00/km. Czas w ruchu jest dłuższy od całego czasu, więc go nie używam. | tak |
| brak dystansu (bieżnia bez kilometrów) | brak / brak | Tempa nie policzę: wpis nie ma dystansu albo czasu. | tak | brak / brak, postoje | Czas 30:00, bez dystansu: tempa nie policzę. Trening nie ma dystansu. | tak |
| dystans null | brak / brak | Tempa nie policzę: wpis nie ma dystansu albo czasu. | tak | brak / brak, bez postojów | Czas 30:00, bez dystansu: tempa nie policzę. Trening nie ma dystansu. | tak |
| brak czasu, jest ruch | brak / 300 | Tempa nie policzę: wpis nie ma dystansu albo czasu. | nie | brak / brak, brak pomiaru | 4,257 km, 21:17 w ruchu: tempo w ruchu 5:00/km. Trening nie ma czasu. | tak |
| brak czasu i ruchu | brak / brak | Tempa nie policzę: wpis nie ma dystansu albo czasu. | tak | brak / brak, brak pomiaru | 4,257 km: tempa nie policzę. Trening nie ma czasu. Czasu w ruchu nie ma w pomiarze, więc tempa w ruchu i post… | tak |
| dystans tekstem | brak / brak | Tempo 5:00/km, bez postojów i z postojami tak samo (5 km w 25:00, bez przerw). | nie | brak / brak, bez postojów | Czas 25:00, bez dystansu: tempa nie policzę. Dystans w zapisie nie jest liczbą, której można użyć. | tak |
| czas tekstem | brak / 280 | Tempa nie policzę: wpis nie ma dystansu albo czasu. | nie | brak / brak, brak pomiaru | 5 km, 23:20 w ruchu: tempo w ruchu 4:40/km. Czas w zapisie nie jest liczbą, której można użyć. | tak |
| dystans NaN | brak / brak | Tempa nie policzę: wpis nie ma dystansu albo czasu. | tak | brak / brak, bez postojów | Czas 25:00, bez dystansu: tempa nie policzę. Dystans w zapisie nie jest liczbą, której można użyć. | tak |
| czas nieskończony | brak / 280 | Tempo w ruchu: 4:40/km (5 km, 23:20 w ruchu). Z postojami: Infinity:NaN:NaN/km (Infinity:NaN:NaN). | nie | brak / brak, brak pomiaru | 5 km, 23:20 w ruchu: tempo w ruchu 4:40/km. Czas w zapisie nie jest liczbą, której można użyć. | tak |
| ujemny dystans | brak / brak | Tempa nie policzę: wpis nie ma dystansu albo czasu. | tak | brak / brak, bez postojów | Czas 25:00, bez dystansu: tempa nie policzę. Dystans w zapisie nie jest liczbą, której można użyć. | tak |
| ujemny czas w ruchu | 300 / brak | Tempo całkowite, z postojami: 5:00/km (5 km w 25:00). Czasu w ruchu ten wpis nie ma. | tak | 300 / brak, brak pomiaru | 5 km w 25:00: tempo całkowite 5:00/km. Czas w ruchu w zapisie nie jest liczbą, której można użyć. | tak |
| 4257 m w 21:17 | 300 / 300 | Tempo 5:00/km, bez postojów i z postojami tak samo (4,26 km w 21:17, bez przerw). | tak | 300 / 300, bez postojów | 4,257 km w 21:17: tempo całkowite 5:00/km, w ruchu 5:00/km, bez postojów. | tak |

Wydanie: 13 z 17. Moduł: 17 z 17. Braki podstawowe (null, zero, brak pola, ruch dłuższy od całości) wydanie obsługuje dobrze i nazywa je w zdaniu. Cztery różnice:

1. **Jest czas w ruchu, nie ma czasu całkowitego.** Wydanie nie podaje żadnego tempa. Moduł podaje tempo w ruchu i mówi, że czasu całkowitego brak. To decyzja produktowa, nie błąd rachunku.
2. **Dystans zapisany tekstem (`'5000'`).** Zdanie o jednym biegu liczy z niego 5:00/km, a suma okresu ten sam bieg odrzuca. Dwa miejsca wydania dają różne odpowiedzi na te same dane.
3. **Czas zapisany tekstem.** Jak w punkcie 1.
4. **Czas nieskończony.** Zdanie brzmi „Z postojami: Infinity:NaN:NaN/km”. Taka wartość nie przejdzie przez JSON, więc może powstać tylko w kodzie; nie znalazłem drogi, którą trafia do dziennika.

Osobna obserwacja o prezentacji: ten sam dystans 4257 m wydanie pokazuje jako „4,3 km” (rachunek odcinka), „4,26 km” (zdanie o tempie biegu), a moduł jako „4,257 km”. Liczenie jest wszędzie z pełnych metrów; różni się tylko napis.

## Czego ta tura nie obejmuje

- Łatka nie jest nałożona na żadną wspólną gałąź. Nakłada ją integrator, język pytań i bezpieczeństwo ocenia Cloud III.
- Mile, okrążenia i prędkości dyktowane słowami („pięć mil”, „dwanaście na godzinę”) nie są rozpoznawane: zamiana słów na cyfry należy do silnika rozmów.
- Pozostałe miejsca Wiesława z dystansem w jednym miejscu po przecinku (rekordy, starty, wpisy) zostały bez zmian.
- Nie uruchamiałem pełnej regresji One, serwera z bazą ani telefonu.
- Brak LAP w FIT: `REKOMENDACJA-BRAK-LAP.md`.
