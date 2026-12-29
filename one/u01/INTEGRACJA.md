# U-01 — instrukcja integracji i wycofania dla Klaudiusza I

Niczego nie scalałem. `codex/claudius-stabilizacja-133`, `main`, rejestry, manifesty i wersje są nietknięte.

## Checkpointy (każdy do wzięcia osobno)

| Kolejność | Commit | Zawartość | Można wziąć samodzielnie |
|---|---|---|---|
| 1 | `f41cc05c6dfcb8474a109d198e6dbd0f4f1839aa` | egzamin, wzorzec, BEFORE — tylko `one/u01/` | tak; bez poprawki egzamin jest czerwony z założenia |
| 2 | `10fe13074f7210323c035eb17b6e3fa1eecdc32f` | poprawka — tylko 5 plików produktu | tak |
| 3 | `90c170c2820353b52ec5fff692edf3d24c4b4264` | stała regresja `zero-ruchu.test.mjs`, AFTER | wymaga 1 i 2 |
| 4 | commit dokumentacji | `one/u01/*.md`, `przypadki.csv`, `tabela.mjs` | tak |

```bash
git cherry-pick f41cc05c 10fe1307 90c170c2
```

## Zmienione pliki produktu

`one/rodzaje.mjs`, `one/forma.mjs`, `one/nauka-okresow.mjs`, `one/nauka.mjs`, `one/dziennik.mjs`.

Żaden z nich nie jest zmieniany przez RC8-01 poza `one/rodzaje.mjs`. Nie ma nowych poleceń serwera, ról, migracji, składników przypiętych ani zmian w testach istniejących.

## Konflikty

| Baza | Wynik |
|---|---|
| `40ea848b` (baza dostawy) | bez konfliktu |
| `73ab67285f9262301408abe9f9e7cf19b4507737` (HEAD integratora po zmianie w trakcie pracy) | bez konfliktu |
| `40ea848b` + RC8-01 (`26547282`, `161f1f98`) | jeden konflikt: `one/rodzaje.mjs` przy `10fe1307` |

Konflikt z RC8-01: obie dostawy dopisują kod tuż pod `tempoBiegu`. Rozwiązanie: zostawić oba bloki (`tempoOkresu` z RC8-01 oraz `zmierzonyRuch` i `sekundyTreningu` z U-01), kolejność dowolna. Sam RC8-01 ma swój znany konflikt w `one/czeslaw.test.mjs` (lista modułów), opisany w `one/rc8/INTEGRACJA.md`.

Kolejność integracji RC8-01 i U-01 jest dowolna. W kopii laboratoryjnej z obiema dostawami przechodzą oba egzaminy (26/26 i 22/22).

## Sprawdzenie po integracji

```bash
node --no-warnings --test one/u01/zero-ruchu.test.mjs
```

```bash
node --no-warnings --test one/forma-analiza.test.mjs one/nauka-okresow.test.mjs one/nauka.test.mjs one/dziennik.test.mjs one/korekty.test.mjs one/integralnosc-sportowa.test.mjs
```

Jeżeli RC8-01 jest zintegrowane:

```bash
node --no-warnings --test one/rc8/tempo.test.mjs
```

## Co zobaczą użytkownicy

Tylko osoby, które mają w dzienniku bieg z zerem w czasie ruchu:

- tempo spokojne w profilu i w trendach zwolni do prawdziwej wartości,
- tydzień dostanie brakujące punkty obciążenia,
- forma, dotąd wstrzymana jako „braki”, zacznie się liczyć,
- podsumowanie dziennika przestanie podawać tempo w ruchu, gdy nie każdy bieg ma pomiar.

Dane w bazie się nie zmieniają. Poprawka niczego nie zapisuje.

## Wycofanie

```bash
git revert <sha poprawki po cherry-picku>
```

Wycofanie przywraca dawne liczby bez śladu w danych. `one/u01/zero-ruchu.test.mjs` będzie wtedy czerwony — wycofaj go razem z poprawką albo usuń katalog `one/u01/`.

## Proponowany wpis do koordynacji

„U-01 zero czasu ruchu — jedna zasada pomiaru ruchu w formie, okresach, rozkładzie i podsumowaniu dziennika; gałąź `claude-cloud/U-01-zero-moving-time`; gotowe do przejęcia.” Plików koordynacji nie edytowałem.
