# Modele dla Wiesława

Tu są opisy dostawców i porównanie. Kontrakt, który widzi aplikacja, leży w `czeslaw/rozmowca.mjs`. Decyzja, koszty i sprzęt: `dokumenty/WIESLAW-WARIANTY.md`.

Dziś działa wyłącznie atrapa. Żaden plik w tym katalogu nie woła sieci i nie zna adresu ani klucza. Narzędzie do próby Haiku na zdaniach testowych leży poza aplikacją, na gałęzi `claude/proba-haiku`.

```bash
node --test one/modele/modele.test.mjs
node one/modele/porownanie.mjs                         # warstwa znaczeń bez modelu
node one/modele/porownanie.mjs zdania.json --odpowiedzi odpowiedzi.json
node one/modele/koszt.mjs
```

Nowy dostawca to jeden wpis w `DOSTAWCY`: `zapytanie(zadanie)` i `odczytaj(odpowiedź)`. Silnik, ekran, głos i testy zostają bez zmian.

Prawdziwe podłączenie wymaga osobnej decyzji Dyrektora i zmian w `podlacz`, `brama-ai.mjs`, `czeslaw/router.mjs` oraz przekazania rozmówcy w `klub.mjs`. Każde z tych miejsc odmawia dziś z osobna.
