# Wyniki XII, 31.12.2026

Linux, Node.js 24. Model, czytnik, mikrofon i lektor to atrapy. Próby pisał autor kodu, więc nie są niezależnym odbiorem.

| Zestaw | Zaliczone | Błędy |
|---|---|---|
| Nowe próby pomocnika, w tym na prawdziwym One | 60 | 0 |
| Dotychczasowa regresja `wieslaw-lab`, 53 pliki | 646 | 0, jedna znana luka (`todo`) |
| Sports Brain VIII przez obowiązujący most | 20 | 0 |
| Pakiet w przeglądarce, trzy warianty rozmowy | 3 | 0 |

## One z łatką i bez łatki

One `8b58834c`, pomocnik wyłączony, 316 plików testów, każdy w obu wersjach. `convergence-beta23` pominięty: nie kończy się w tym kontenerze w żadnej wersji.

| Przebieg | Bez łatki | Z łatką |
|---|---|---|
| pierwszy, wszystkie pliki | 1957 / 215 błędów | 1955 / 217 błędów |
| pliki czerwone (bez `convergence-*`), powtórzone z `TZ=Europe/Warsaw` | 207 / 17 błędów | 207 / 17 błędów |

Dwa dodatkowe błędy pierwszego przebiegu spowodowała łatka: `diagnostyka` (nieznana nazwa zdarzenia) i `wzorce-usterek` (powtórzony wzorzec). Wcześniej, w próbie wybranych plików, wyszły jeszcze dwa: `czeslaw` i `moduly`. Poprawiłem łatkę, nie testy. Te cztery pliki dają teraz ten sam wynik w obu wersjach. Pełnego przebiegu po ostatniej zmianie łatki nie powtarzałem.

Większość pozostałych błędów wynikała z braku strefy `Europe/Warsaw` w kontenerze. 17 pozostałych występuje także w One bez łatki; ich przyczyn nie badałem.

## Najnowsze One

W trakcie pracy One przeszło na `add8fc5c`, a Sports Brain na `f4bc22a4` (zmiana tylko w dokumentach). Łatka nakłada się bez zmian.

- 60 prób pomocnika na `add8fc5c`: 60 zaliczonych.
- 9 plików testów One najbliższych łatce (`TZ=Europe/Warsaw`): 95 zaliczonych i 8 błędów, identycznie z łatką i bez niej.
- Pełnego porównania 316 plików na `add8fc5c` nie powtarzałem.

## Błędy znalezione i poprawione w tej operacji

1. Odpowiedź, której człowiek nie zobaczył, po awarii procesu wracała do modelu.
2. Odpowiedź gotowa dokładnie w chwili przerwania zostawała w rozmowie.
3. Wspomnienie usunięte przyciskiem leżało jeszcze 10 minut w koszu na dysku.
4. Zwykłe „usuń pamięć” mogło zastąpić czekające usunięcie konta.
5. Cztery niezgodności łatki z kontrolami One.
6. Pakiet nie zawierał plików czytanych z dysku i nie startował poza repozytorium.
