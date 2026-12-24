# Privacy Shield: instrukcja niezależnego odbioru

Gałąź `codex/biegamy-privacy-shield`. Pełny SHA commita podaje wiadomość końcowa; sprawdź go poleceniem z punktu 1. Raport: `docs/prywatnosc/raport-privacy-shield-2026-12-24.md`.

Odbiór nie wymaga produkcji. Punkty 1 do 6 robi dowolna osoba albo agent z klonem repo. Punkt 7 jest tylko dla Filipa i dopiero po decyzji o wdrożeniu.

## 1. Co dokładnie się zmieniło

```bash
git fetch origin codex/biegamy-privacy-shield main
git rev-parse origin/codex/biegamy-privacy-shield        # ma być SHA z wiadomości końcowej
git diff --stat origin/main...origin/codex/biegamy-privacy-shield
git diff --diff-filter=MDR --name-only origin/main...origin/codex/biegamy-privacy-shield   # ma być pusto
```

Oczekiwane: 11 nowych plików, zero zmienionych, usuniętych i przeniesionych. Żadnego pliku pierwszego Klaudiusza (import, `intervals-sync`, `sb.js`, `zawodnik.html`) ani gałęzi `codex/biegamy-run-prywatnosc-ai`.

## 2. Bramka prywatności

```bash
node tools/bramka-prywatnosc.js --samokontrola   # „7 celowych naruszeń, każde złapane”
node tools/bramka-prywatnosc.js                  # lista otwartych spraw i zielony wynik, kod 0
```

## 3. Testy regresyjne

```bash
node --test tests/blizna-650-usuwanie-konta-spolecznosc.test.js tests/blizna-651-bramka-prywatnosc.test.js   # 12 testów, 0 czerwonych
```

## 4. Pełna suita

```bash
node --test tests/*
```

Mój wynik (24.12.2026, Linux, Node 22.24): 4958 testów, 4953 zielone, 2 pominięte, 3 czerwone. Te same trzy są czerwone na czystym `main` w tym środowisku i nie mają związku ze zmianą:

- `tests/_dane`: katalog podany jako plik testu,
- blizna-319 „prawdziwy rsync”: w środowisku nie ma programu rsync,
- blizna-421 „Node w CI = Node lokalnie”: CI ma Node 24, tu był 22.

Na komputerze z rsync i Node 24 powinno być 0 czerwonych; tego nie mogłem sprawdzić u siebie. Uwaga: pełna suita tworzy pliki `docs/lawka-*-<data>.md`; to wynik testów ławki, nie część tej zmiany.

## 5. Test usuwania konta na lokalnej bazie (bez produkcji)

Potrzebny PostgreSQL 14 lub nowszy i `psql`. Na przykład:

```bash
docker run --rm -d --name bm-pg -e POSTGRES_HOST_AUTH_METHOD=trust -p 55432:5432 postgres:16
BM_PG_LOKALNA="postgresql://localhost:55432/postgres?user=postgres" bash tools/usuwanie-spolecznosc-test.sh lokalnie
docker stop bm-pg
```

Każdy przebieg to jedna transakcja z atrapą bazy (dane sztuczne), zawsze wycofana. Oczekiwane siedem linii „zgodnie z oczekiwaniem” i `tryby niezgodne z oczekiwaniem: 0`:

| Tryb | Co ma wyjść |
|---|---|
| bez_migracji | czerwono na S1 (test widzi lukę) |
| migracja | zielono, 28 asercji, także po dwukrotnym zastosowaniu |
| wycofanie | czerwono na S1 |
| cykl | zielono po migracji, wycofaniu i ponownej migracji |
| wycofanie_dwa | drugie wycofanie odmawia |
| straznik | migracja odmawia przy podwojonej kotwicy |
| roundtrip | funkcja po migracji i wycofaniu ma to samo md5 co przed |

Mój wynik na PostgreSQL 16.16: wszystkie siedem zgodnie z oczekiwaniem. Skrypt odmawia, gdy adres wskazuje bazę Supabase.

## 6. Próby zepsucia (czy testy naprawdę pilnują)

Każdą zrób osobno i cofnij przez `git checkout -- <plik>`.

| Zepsucie | Co ma się zaczerwienić |
|---|---|
| usuń z migracji 20261290 linię `DELETE FROM public.wpisy ...` (w obu miejscach) | blizna-650 (lista tabel), test lokalny w trybie migracja (S1) |
| w migracji zamień `kto = v_uid` na `kto = v_athlete_id` w linii `czeslaw_zgloszenia` | blizna-650 (klucz), test lokalny (S1) |
| usuń linię z pliku wycofania | blizna-650 (trzy kopie listy), test lokalny roundtrip |
| usuń wpis `moderacja_dziennik` z `WYJATKI` w bramce | bramka i blizna-651 |
| dopisz w dowolnej funkcji Edge `fetch("https://api.example.org/x")` | bramka i blizna-651 |
| usuń słowo „Resend” z `privacy.html` | bramka i blizna-651 |
| usuń z raportu wszystkie wystąpienia „T4” | blizna-651 |

Pierwsze trzy i piątą próbę wykonałem sam przed oddaniem; wynik w wiadomości końcowej.

## 7. Wdrożenie migracji 20261290 (tylko Filip, po decyzji)

Na tej gałęzi nic nie zostało zastosowane w bazie. Kolejność:

1. Przed: `bash tools/usuwanie-spolecznosc-test.sh pelny`. To działa na bazie połączonej, w transakcjach zawsze wycofanych, tak samo jak `tools/usuwanie-zgody-test.sh`: bierze dwa najstarsze konta zawodników i w wycofanej transakcji woła `delete_my_account` na pierwszym. **Tego trybu nie uruchamiałem**, bo nie pracuję na produkcji; sprawdzony jest tylko tryb lokalny. Prawdziwe tabele mają ograniczenia, których atrapa nie ma, więc wiersze próbne testu mogą się na nich zatrzymać; wtedy przebieg kończy się błędem i wycofaniem, bez skutków. Jeśli któryś przebieg wyjdzie niezgodnie, nie wdrażać i przekazać mi wynik.
2. Migracja ręcznie, ścieżka bezwzględna, nigdy `db push`:
   `supabase db query --linked --workdir ~/.cache/sb-audit -f "<ścieżka>/supabase/migrations/20261290_usuwanie_konta_spolecznosc.sql"`
3. Po: `bash tools/usuwanie-spolecznosc-test.sh` (tryb zywa, ma być zielono).
4. Nowy zrzut funkcji i polityk do repo (`supabase/schema/`), żeby migawka zgadzała się z produkcją. Przy okazji rozstrzyga się T2 z raportu.
5. Wycofanie w razie potrzeby: plik `20261290_WYCOFANIE_usuwanie_konta_spolecznosc.sql` tą samą komendą.

Wdrożenie nie wymaga zmian w kodzie strony ani funkcji Edge.

## 8. Czego ten odbiór nie potwierdza

- Stanu produkcji: treści funkcji `delete_my_account`, polityk dostępu, reguł Storage. Wnioski raportu dotyczą repo.
- Poprawności bramy AI z gałęzi `codex/biegamy-run-prywatnosc-ai`. Przeczytałem ją i opisałem uwagi (A2 do A5), ale jej testów nie uruchamiałem w ramach tej gałęzi.
- Trybów testu na bazie połączonej (punkt 7).
- Ocen prawnych. Pytania są w `docs/prywatnosc/do-konsultacji-prawnej-2026-12-24.md`.
