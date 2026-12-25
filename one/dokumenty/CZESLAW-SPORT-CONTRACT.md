# Czesław a obliczenia sportowe

Dla Klaudiusza II. Zasada: Czesław nie ma własnych obliczeń ani własnego dostępu do danych. Czyta istniejące polecenia sesją osoby, która pyta, a liczby bierze ze wspólnej analityki.

## Co się zmieniło

Trzy obliczenia z `czeslaw/sport.mjs` są teraz w `nauka-biegu.mjs`:

| Było u Czesława | Teraz | Różnica w wyniku |
|---|---|---|
| `proc(a,b)` | `zmianaProcent(teraz, wczesniej)` | żadna dla liczb; dla braku danych `null` zamiast `NaN` |
| tempo wobec trzech wcześniejszych biegów | `wobecPodobnych(bieg, inne)` | żadna |
| rozrzut i trend serii | `seria(powtorzenia)` | żadna |

Teksty odpowiedzi i progi mówienia (`PROGI`) zostały u Czesława, bo dotyczą języka. `czeslaw-sport.test.mjs` przechodzi bez zmian.

## Co można dodać

`analiza` zwraca nowe pole `wskazniki` (`progowe`, `strefy`, `rozklad`, `regularnosc`). Kształt i metody: `SPORT-SCIENCE.md`. Żadne z tych pól nie pochodzi z danych o zdrowiu, więc wystarczy dopisać je do listy pól odczytu `forma` w `czeslaw/narzedzia.mjs`. Dryf tętna i metry na uderzenie pochodzą z tętna: do nich wolno sięgać wyłącznie przez odczyt ze `zdrowie:true`.

Zasada na dalej: nowy wskaźnik najpierw trafia do `nauka*.mjs` z testem na znanym przykładzie, a dopiero potem na ekran i do Czesława.
