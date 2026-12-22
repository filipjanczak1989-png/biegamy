# Odbiór PR #10: katalog `one` poza publiczną stroną

**Stan: scalone.** Filip scalił PR #10 22.12.2026 o 10:25 (`main` `22628977`). Wdrożenie i CI przeszły. RC2 zawiera ten `main`, więc ochrona i jej test są też w tym złożeniu.

Poniżej odbiór sprzed scalenia: gałąź `codex/pages-exclude-one`, commit `19646d4c`, baza `main` `a6d4c09e`. Linux z prawdziwym rsync, bez wdrożenia i bez zmian w PR. Zmiana była poprawna i gotowa do scalenia.

## Co zmienia

Jeden commit, trzy pliki (+50, −3): wykluczenie `/one/` w kroku budowy artefaktu, kontrola gotowego artefaktu i test `blizna-319`. Kod aplikacji, workery, bazy i migracje pozostają nietknięte.

## Co sprawdziłem

| Próba | Wynik |
|---|---|
| Test `blizna-319` z prawdziwym rsync | 5/5 |
| Celowe popsucie: bez wykluczenia, bez kontroli artefaktu, wzorzec bez zakotwiczenia, brak wpisu na liście | wszystkie cztery wykryte |
| Artefakt zbudowany krokami z `deploy.yml`: `main`, PR #10, PR #10 z One, PR #10 z Convergence | po 1157 plików, identycznych co do bajtu poza numerem wersji w `sw.js`, zero plików z `one/` |
| Ten sam artefakt bez PR #10 | PR #9 dołożyłby na biegamy.run 290 plików laboratorium, Convergence (RC1) 397 |
| CI na PR | zielone |

Dlaczego to ważne: pliki laboratorium trafiłyby pod ten sam adres, pod którym przeglądarki trzymają sesje logowania użytkowników BiegaMy.run.

## Co uruchamiało scalenie

- `deploy.yml` startuje przy każdym pushu do `main`, bez wyjątków dla plików. **Scalenie PR #10 oznacza wdrożenie.**
- Wdrożenie będzie jednak puste: od ostatniego (`ecacadec5`, 18.12) `main` dostał tylko raporty w `docs/`, które nie są publikowane. Zmieni się wyłącznie numer wersji w `sw.js`.
- Użytkownicy zobaczą pasek „nowa wersja". Nic nie wymusza odświeżenia i nikt nie zostanie wylogowany.
- Bazy, funkcje i migracje nie biorą w tym udziału.

## Czego pilnować później

- `rollback.yml` bez podanego SHA cofa ostatni commit. Zaraz po scaleniu byłaby to sama ochrona katalogu `one`. Dopóki `one` nie ma w `main`, jest to nieszkodliwe. Gdy już tam będzie, przy cofaniu trzeba podać SHA.
- Wycofanie używa `deploy.yml` z `main`, więc wykluczenie działa także przy cofaniu.
- `main` nie ma ochrony gałęzi. To osobna decyzja, niezależna od tego PR.
