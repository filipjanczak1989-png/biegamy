# Operation One: decyzje i styki

Dokument dla agentów pracujących równolegle. Opisuje, co z czym się łączy i dlaczego tak.

## Etap 1: pełny dziennik treningowy

### Jeden kalendarz

- Własne treningi zawodnika stoją w tej samej tabeli co plan trenera (`plan_biegow` w `terminy.mjs`). Autorem jest zawodnik (`trener = konto`), a numery mają przesunięcie `WLASNE = 1e9`, więc nie zderzają się z numerami trenera.
- `dopiski_planu` mówi, z jakiego dnia trening przesunięto i w którym okresie zgody zapisano własną jednostkę. Trener widzi własne treningi zawodnika tylko z bieżącego okresu zgody na plan.
- Trener nie zmienia własnych treningów zawodnika. Zawodnik w planie trenera może zmienić wyłącznie dzień.

### Wykonanie

`wykonanie.mjs` to czysta projekcja, niczego nie zapisuje. Kolejność podstaw:

1. wybór z importu FIT i bramki powiązań (`kalendarzBiegow`, `plan-importu.mjs`), łącznie z „bez planu”,
2. decyzja zawodnika do tej wersji jednostki (`wykonania_planu`),
3. automat: jedna jednostka i jeden pasujący wpis tego dnia. Bieg z zadanym dystansem musi mieć od połowy do dwukrotności tego dystansu. O planie trenera na kilometry rozstrzyga bramka importów i automat jej nie poprawia: wybór jednego z dwóch biegów nie dopasowuje po cichu drugiego, a plik dodany bez planu zostaje bez planu.

Ten sam wynik pokazują „Plan i wykonanie”, Historia i raport okresu, zawodnikowi i trenerowi (`realizacja` w `plan-zawodnika.mjs`). Nowy ekran bierze wykonanie stąd, a nie liczy go sam. Pilnuje tego `wspolne-one.test.mjs`.

Stan „brak danych” oznacza brak powiązanego zapisu. Nie zamieniamy go na „niewykonany”, bo to może powiedzieć tylko zawodnik.

### Odznaki

- Rodzaj biegu: oznaczenie zawodnika, plik, plan wykonany tym biegiem. Bez podstawy bieg liczy kilometry, ale nie zasila odznak za rodzaj.
- Przyznane odznaki zostają. Historia odznak tylko rośnie.
- Rower, siła i pozostałe nie zasilają odznak. Dawne reguły tempa nie sprawdzają rodzaju aktywności, więc rower dawałby medale za szybki bieg.
- Etykieta rodzaju nie wchodzi do podpisów źródeł w Heritage.

### Styki z innymi

| Obszar | Co zmieniono | Dla kogo |
|---|---|---|
| `plan-importu.mjs` | Wydzielone `doPlanu` i nowy odczyt `powiazania`. Zasady importu i deduplikacji bez zmian | Klaudiusz I |
| `platforma.mjs` | `okresPlanu(id,cel)` odpowiada też trenerowi o jego podopiecznym | Klaudiusz I i II |
| Zgody | Mechanizm bez zmian. Nowe polecenia trenera nie są w mapie `OPERACJE`, więc wymagają obu zakresów: „plan” i „treningi” | Klaudiusz II |
| `convergence/mapa-danych.mjs` | Dwie nowe tabele osobowe w kopii danych i w usuwaniu konta | Klaudiusz II |
| `migracja/powrot.mjs` | Własny plan zawodnika wraca jako plan bez trenera | Klaudiusz I |

### Ograniczenia

- Dawne treningi inne niż bieg zostają w starej aplikacji.
- Trener nie może zablokować przesuwania. Dzień wolny od trenera odrzuca jednak przesunięcie na ten dzień.
- Mobilność z Czesławem rozlicza się przez jej własny zapis i nie da się jej dopisać we własnym planie.
