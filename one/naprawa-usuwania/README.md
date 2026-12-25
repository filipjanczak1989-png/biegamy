# Usunięte konto w starej aplikacji zostawia wpisy

**Stan: projekt naprawy, sprawdzony na syntetycznej bazie. Niczego nie uruchomiono na produkcji.** Decyzja i uruchomienie: Filip.

## Problem

Polityka prywatności (sekcja 9) obiecuje, że usunięcie konta trwale usuwa posty. `delete_my_account` nie usuwa wiersza `athletes`, tylko go anonimizuje, więc kaskady z nowszych tabel Społeczności nigdy się nie uruchamiają. To ta sama przyczyna, którą naprawiały migracje 20261267, 20261268 i 20261281, tylko w kolejnych tabelach.

Po usunięciu konta zostają: treść wpisów, brawa, blokady, prośby do trenera, uprawnienie moderatora, dziennik sprawdzania zdjęć, pytania do Wiesława, a **u innych osób powiadomienia z imieniem i początkiem komentarza**. Same pliki zdjęć znikają, bo zabiera je funkcja `delete-account`.

## Dowód

`python3 one/naprawa-usuwania/proba.py` stawia pusty Postgres na tym komputerze (bez sieci i bez danych), tworzy tabele z migracji repozytorium i ładuje `delete_my_account`. Skrót md5 funkcji jest równy temu, który migracja 20261267 zapisała z produkcji (`a72c401b…`), a kolejne migracje ze strażnikami przechodzą, więc próba dotyczy tej samej funkcji. Wynik: 17 z 17 kroków, w tym pokazanie problemu, naprawa, zaległości, wycofanie i odmowa przy innej treści funkcji.

## Pliki

| Plik | Co robi |
|---|---|
| `kontrola.sql` | tylko odczyt: ile wierszy zostało i które tabele liczą na kaskadę bez pokrycia. Bez treści i bez nazw |
| `usuwanie_konta_wpisy.sql` | jedna funkcja wewnętrzna i jedna linia w `delete_my_account`. Ponowne uruchomienie nic nie zmienia |
| `zaleglosci.sql` | konta usunięte wcześniej. Nieodwracalne |
| `usuwanie_konta_wpisy_WYCOFANIE.sql` | przywraca poprzednią funkcję co do znaku. Skasowanych danych nie przywraca |

## Do decyzji Filipa

1. **Komentarze pod cudzymi wpisami.** Polityka i okno usuwania konta mówią, że zostają jako „Usunięty użytkownik”, więc naprawa ich nie rusza. Komentarz może jednak zawierać dane osoby. Jeżeli mają znikać, trzeba dodać jedną linię i zmienić oba teksty.
2. **Zgłoszenia złożone przez usuniętą osobę** zostają: chronią innych i nie zawierają treści ani nazwy.
3. **Stare powiadomienia o brawach.** Brawa znikają po 30 dniach, a powiadomienie zostaje, więc imię mogło przetrwać w starszym zbiorczym powiadomieniu. Pełne rozwiązanie to termin przechowywania powiadomień, na przykład 90 dni.
4. **Nagrobek.** Wspólna lista usuniętych kont dla starej aplikacji i One opisana jest w `one/convergence/DANE-OSOBOWE.md`.

## Uruchomienie po zgodzie

Pliki trafiają najpierw do `supabase/migrations/` pod kolejnym wolnym numerem, w osobnym PR. Potem ręcznie, po jednym, i za każdym razem z obejrzeniem wyniku:

```bash
supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/one/naprawa-usuwania/kontrola.sql"
supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/supabase/migrations/<numer>_usuwanie_konta_wpisy.sql"
supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/one/naprawa-usuwania/zaleglosci.sql"
supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/one/naprawa-usuwania/kontrola.sql"
```

Przed `zaleglosci.sql` warto mieć świeżą kopię bazy: tego kroku nie da się cofnąć.
