# Kontrola na produkcji: czy polityka athletes_read_public nadal obowiązuje

Wykonuje wyłącznie Dyrektor. Ja tego zapytania nie uruchamiałem.

## Po co

Migracja `20261114_athletes_polityka_i_log_comments.sql` miała zdjąć politykę `athletes_read_public`. Migawka dostępu w repo (`supabase/schema/rls/athletes.txt`) nadal ją pokazuje. Jeśli polityka stoi na produkcji, każda zalogowana osoba może odczytać z tabeli `athletes` e-mail, telefon, datę urodzenia i tętno maksymalne osób z profilem publicznym. Trzeba to rozstrzygnąć jednym odczytem.

## Co robi zapytanie

Plik `tools/kontrola-athletes-read-public.sql`. Jedno polecenie `SELECT`, które czyta tylko katalog bazy: `pg_policies` (nazwy i treść reguł), `pg_class` (czy zabezpieczenie wierszy jest włączone) i uprawnienia kolumn. **Nie czyta żadnego wiersza z `athletes` ani z innej tabeli z danymi osób.** Niczego nie zapisuje i nie zmienia.

## Jak uruchomić

Z katalogu repo, na gałęzi `codex/biegamy-privacy-shield`, ścieżka bezwzględna:

```bash
supabase db query --linked --workdir ~/.cache/sb-audit -f "$PWD/tools/kontrola-athletes-read-public.sql"
```

Albo w panelu Supabase, w edytorze SQL: wkleić treść pliku i uruchomić.

## Jak czytać wynik

Jeden wiersz, dziewięć kolumn.

| Kolumna | Dobrze | Źle |
|---|---|---|
| `wynik` | zaczyna się od `OK:` | zaczyna się od `UWAGA:` |
| `polityk_odczytu` | 2 | 3 lub więcej |
| `nazwy_polityk_odczytu` | `athletes_read_by_coach, athletes_read_own` | na liście jest `athletes_read_public` albo inna nieznana nazwa |
| `rls_wlaczone` | `true` | `false` |
| `anon_czyta_tabele` | `false` | `true` |
| `zalogowany_ma_kolumne_email`, `_phone`, `_date_of_birth` | informacyjnie | patrz niżej |
| `stara_polityka_komentarzy_obowiazuje` | `false` | `true`: każdy zalogowany czyta wszystkie komentarze przy treningach (ta sama migracja 20261114 zdejmowała także tę regułę) |

Trzy kolumny `zalogowany_ma_kolumne_*` mówią, czy zalogowana osoba ma w ogóle uprawnienie do tych kolumn. `true` samo w sobie nie jest wyciekiem, bo właściciel i jego trener muszą je czytać; groźne jest dopiero `true` razem z polityką `athletes_read_public`.

## Co dalej

- **`OK:`** Polityki nie ma. Migawka w repo jest po prostu starsza niż migracja. Wystarczy nowy zrzut (`node tools/polityki-bazy.js --zrzut`) i commit, żeby repo mówiło prawdę. Po zrzucie bramka prywatności może wymagać poprawy wpisu w `CZYTELNICY` (żywienie: `trener-za-zgoda`).
- **`UWAGA: polityka athletes_read_public OBOWIAZUJE`.** Migracja z 14.11 nie weszła albo została wycofana. To sprawa pilna. Naprawa istnieje w repo: plik `supabase/migrations/20261114_athletes_polityka_i_log_comments.sql`. Przed jej zastosowaniem trzeba przeczytać jej nagłówek, bo zakłada wcześniejszą migrację 20261112 (widok i funkcje, z których strony czytają profile publiczne). Nie stosować w ciemno: proszę o wynik zapytania, przygotuję kolejność kroków i test.
- **`UWAGA: inna polityka odczytu athletes powoluje sie na is_public`.** Ktoś dodał inną regułę o tym samym skutku. Proszę o kolumnę `nazwy_polityk_odczytu`; to nazwy reguł, nie dane osób.

Wynik zapytania nie zawiera danych osobowych, więc można go wkleić do rozmowy.
