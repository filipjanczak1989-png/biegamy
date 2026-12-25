# Próba złożenia: wybór biegu i stabilność Windows na bazie zgód zdrowotnych

**To jest próba, a nie kandydat RC3.** Gałąź `codex/biegamy-rc3-zlozenie` łączy trzy dostawy, żeby sprawdzić je razem na Linuksie:

| Dostawa | SHA |
|---|---|
| Baza: odrębne zgody zdrowotne | `30755e3e196acd20b1cb3954a8e95dbf554c2ff0` |
| Wybór biegu i stabilność Windows (One, Astra lokalna) | `42a2a66c5fd7634fe2806aa14ea29686e277b372`, zawiera `2792ae53` |
| Osąd mutacji: limit czasu nie jest wykryciem | `32ea29b6`, gałąź `codex/rc3-mutacje-asercje` |

Centrum II `ca8678c0` pozostaje osobną dostawą i nie ma go w tym złożeniu.

## Co działa bez zmian

Dwa biegi jednego dnia, przypisanie odwrotne do kolejności zapisu, konflikt dwóch kart, pierwszeństwo FIT, restart, cofnięcie i ponowienie zgody, zmiana trenera i powrót do niego. Dawny i nowy trener nie widzą wyboru z poprzedniej współpracy, a zawodnik zachowuje go we własnej historii.

## Trzy błędy na styku modułów

Każdy ma test w `one/wybor-biegu-polaczenie.test.mjs`, który na `42a2a66c` jest czerwony.

1. **Społeczność przestaje przyjmować dziennik.** Zawodnik przypisuje bieg do planu, a potem zmienia się zgoda na plan albo trener. One słusznie ukrywa wtedy przypisanie, ale numer wersji dziennika zostaje ten sam, więc Heritage widzi inny podpis tej samej wersji i odpowiada 400. Od tej chwili zawodnik nie dostaje kilometrów, odznak ani wyzwań.
2. **Poprawki z zegarka przestają dochodzić.** Bramka traktuje każdą rewizję bez znaku źródła jako poprawkę człowieka. Przypisanie do planu też jest rewizją, więc po nim późniejsza korekta z intervals.icu jest pomijana. Tak samo powrót do starej aplikacji bierze przypisanie za poprawkę dystansu.
3. **Przywrócony bieg odbiera jednostkę.** Bieg A miał jednostkę 2 i został ukryty. Zawodnik oddał jednostkę 2 biegowi B. Po przywróceniu biegu A o wyniku decyduje kolejność w dzienniku, a nie późniejsza decyzja.

## Próbna poprawka do przyjęcia przez właścicieli

| Miejsce | Właściciel | Zmiana |
|---|---|---|
| `one/dziennik.mjs`, `one/bramka-fit.mjs` | One | `poprawiony()` w jednym miejscu: przypisanie nie jest poprawką pomiaru |
| `one/bramka-fit.mjs` | One | przywrócony bieg nie odbiera jednostki oddanej w międzyczasie innemu biegowi, zawodnik może wybrać ponownie |
| `one/migracja/biegi.mjs` | wspólne | ten sam `poprawiony()` przy powrocie do starej aplikacji |
| `one/heritage/one.mjs` | Heritage | przypisanie do planu nie wchodzi do podpisu ani do społeczności. Podpis zapisany przez wcześniejsze wydanie jest przyjmowany, a podmieniony pomiar nadal jest odmową |

Jeżeli właściciele wolą inne rozwiązanie, wystarczy zachować testy z `wybor-biegu-polaczenie.test.mjs`.

## Do sprawdzenia przez właścicieli

- Zawodnik nie może podpiąć pod nowy plan biegu zapisanego w poprzedniej współpracy. Tak działa dostawa i test to utrwala. To decyzja produktowa, nie błąd.
- Wyniki prób dla dokładnego SHA są w karcie odbioru, a nie tutaj.
