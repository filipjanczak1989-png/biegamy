# RC8-01 — instrukcja integracji dla Klaudiusza I

Nic nie scalałem. Gałąź integratora, `main`, rejestry wydań, manifesty i numeracja wersji są nietknięte.

## Stan

- Baza referencyjna: `d9f9d0c2`. Na starcie HEAD integratora był identyczny z bazą; poprawki tempa tam nie było.
- W trakcie pracy HEAD integratora przesunął się na `85cb78f2` (4 commity, m.in. `negocjacje.mjs`). Zgodność oceniona ponownie w osobnej kopii laboratoryjnej (niewypchniętej).

## Co wziąć

| Commit | Zawartość |
|---|---|
| `26547282` | egzamin + dowód BEFORE (tylko `one/rc8/`) |
| `161f1f98` | implementacja + test regresji |
| commit dokumentacji | tylko `one/rc8/*.md`, `przypadki.csv`, `tabela.mjs`, `wyniki/` |

```bash
git cherry-pick 26547282 161f1f98
```

## Konflikty (sprawdzone na `85cb78f2`)

Jeden plik: `one/czeslaw.test.mjs`, linia z przypiętą listą modułów `czeslaw/`. Obie strony dopisały moduł. Rozwiązanie: wziąć linię integratora (z `negocjacje.mjs`) i dopisać `'tempo.mjs'` po `'stany.mjs'`.

Pozostałe pliki scalają się same, w tym `okresy.mjs` i `wprost.mjs`, które integrator też zmienił.

Pliki, w których możliwy jest konflikt przy dalszych zmianach integratora:
`one/czeslaw.test.mjs`, `one/czeslaw/okresy.mjs`, `one/czeslaw/wprost.mjs`, `one/czeslaw/sport.mjs`, `one/czeslaw/watek.mjs`, `one/czeslaw/narzedzia.mjs`, `one/analiza.mjs`, `one/rodzaje.mjs`; importy w `glos.mjs`, `poczatek.mjs`, `rachunek.mjs`, `wariant.mjs`.

## Wynik w kopii laboratoryjnej (`85cb78f2` + oba commity)

| Test | Wynik |
|---|---|
| `one/rc8/tempo.test.mjs` | 26/26 |
| `czeslaw.test.mjs` | 14/14 |
| `czeslaw-okresy.test.mjs` (z nowymi przypadkami integratora) | 4/4 |
| `czeslaw-egzamin.test.mjs` | 7/7 |
| `czeslaw-egzamin2.test.mjs` | 1/1 |
| `czeslaw-negocjacje.test.mjs` | 22/22 |
| `integralnosc-sportowa.test.mjs` | 9/9 |
| `izolacja-polecen.test.mjs` | 5/5 |
| `uprawnienia-polecen.test.mjs` | 1/2 — tak samo czerwony na czystym `85cb78f2` w tym środowisku (`heritage:sport`), w CI zielony |
| `one/przygotuj.mjs` | 42 składniki, 0 błędów |

Pełnego zestawu na `85cb78f2` nie uruchamiałem — tylko powyższe.

## Po integracji sprawdź

```bash
node --no-warnings --test one/rc8/tempo.test.mjs
```

```bash
node --no-warnings --test one/czeslaw.test.mjs one/czeslaw-okresy.test.mjs one/czeslaw-egzamin.test.mjs one/czeslaw-egzamin2.test.mjs
```

Poprawka nie dodaje poleceń serwera, ról, migracji ani składników przypiętych. Nie wymaga zmian w rejestrach izolacji i uprawnień.

## Decyzje dla integratora

- Przypięte odpowiedzi `czeslaw-egzamin*` zostały bez zmian; pytania niejednoznaczne dalej dają dotychczasowy opis wpisu, tylko z dopisaną podstawą. Jeśli wolisz inną regułę domyślną (np. zawsze obie wartości), to jedno miejsce: `tempoWpisu` w `one/czeslaw/tempo.mjs`.
- `opisWpisu` w przypiętym `lokalne.mjs` (czytany przez World) dalej jest bez etykiety — zmiana wymaga aktualizacji przypięcia, więc zostawiam ją tobie (USTERKI U-03).
- Proponowany wiersz do koordynacji: „RC8-01 Trust the Pace — Wiesław nazywa podstawę tempa; gałąź `claude-cloud/pilot-rc8-01-trust-the-pace`, commity `26547282`, `161f1f98`; gotowe do przejęcia”. Plików koordynacji nie edytowałem.

## Wycofanie

Po integracji:

```bash
git revert <sha poprawki po cherry-picku>
```

Wycofanie nie dotyka danych: poprawka niczego nie zapisuje, nie zmienia schematu ani dziennika. Po wycofaniu `one/rc8/tempo.test.mjs` będzie czerwony (tak ma być) — wycofaj razem z nim commit egzaminu albo usuń katalog `one/rc8/`. W `one/czeslaw.test.mjs` zniknie wpis `'tempo.mjs'`.
