# Zasady dla agentów pracujących nad BiegaMy One

Repozytorium jest publiczne. Push do `main` wdraża stronę biegamy.run. Pełne zasady starej aplikacji: `CLAUDE.md`.

Praca nad BiegaMy One (`one/`):

1. Zacznij od `one/koordynacja/STAN.md`. Tam jest stan produktu, a w `TASKS.md` Twoje zadanie. Bez wiersza w `TASKS.md` nie zaczynaj zmiany.
2. Pracuj na własnej gałęzi od numeru wskazanego w zadaniu. Nie zmieniaj cudzych gałęzi, `main` ani zamrożonych wydań.
3. Oddajesz pełny numer Git, listę zmienionych plików, test, który bez poprawki nie przechodzi, i sposób wycofania. Do wspólnego wydania włącza wyłącznie główny integrator.
4. Własnej poprawki nie odbierasz. Robi to Astra Cloud IV.
5. Plików wspólnych (`one/panel.mjs`, `one/serwer.mjs`, `one/klub.mjs`, `one/platforma.mjs`, `one/design3/pierwsze.css`) nie przepisuj. Zmiana punktowa, z podaniem miejsca w opisie zadania.
6. Bez produkcji, kluczy, danych osób, płatności i płatnych interfejsów. Nieznany wynik oznacz jako niesprawdzony.

Środowisko: Node 24.12.0, `node one/instaluj.mjs`, potem `node one/przygotuj.mjs`. Testy: `node --no-warnings --test 'one/**/*.test.mjs'`. Próby w oknie: `node one/convergence/proby.mjs <nazwa>`. Teksty i nazwy są po polsku.
