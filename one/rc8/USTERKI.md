# RC8-01 — usterki dodatkowe (poza zakresem poprawki, nic nie zmieniałem)

Wszystkie istnieją na bazie `d9f9d0c2`.

| Nr | Miejsce | Opis | Waga |
|---|---|---|---|
| U-01 | `one/forma.mjs:73`, `one/nauka-okresow.mjs:35` | `w.ruch??w.czas` — czas ruchu równy 0 liczony jako 0 s zamiast braku pomiaru. Sprawdzone: tempo spokojne wychodzi 3:20/km zamiast 5:00/km. Wpływa na formę i naukę okresów. | wysoka |
| U-02 | `one/dziennik.mjs:160` | raport traktuje ruch 0 jako zmierzony | średnia |
| U-03 | `one/czeslaw/lokalne.mjs` `opisWpisu` | składnik przypięty, czytany przez World: dalej „10 km, 55:00, 5:00/km” bez nazwy podstawy. Zmiana wymaga aktualizacji przypięcia przez integratora. | średnia |
| U-04 | opisy dystansu | ten sam bieg raz jako 7,3 km, raz 7,32 km (`km` i `dokladnie`) | niska |
| U-05 | silnik pytań złożonych | „Ile naprawdę biegłam, a ile stałam?” jest dzielone na dwa podpytania; odpowiedź poprawna, ale powtórzona jako „1.… 2.…” | niska |
| U-06 | brak historii korekt w rozmowie | „Czy po poprawieniu dystansu tempo się zmieniło?” — Wiesław podaje tylko aktualne tempo z nazwaną podstawą, nie porównuje z wartością sprzed korekty | średnia, decyzja produktowa |
| U-07 | zapis dziennika | dystans tylko w pełnych metrach: 21 097,5 m → HTTP 400. Półmaraton trzeba wpisać jako 21 097 albo 21 098 m | niska, decyzja produktowa |
| U-08 | testowalność | Wiesław działa tylko w laboratorium, zegarek (Intervals) tylko w trybie docelowym — odpowiedzi Wiesława na danych z zegarka nie da się sprawdzić po HTTP. Sprawdziłem dziennik i `raportOkresu`. | średnia |
| U-09 | `one/convergence-beta23.test.mjs` | zawiesza się w tym środowisku (0% CPU, ponad 12 min) na bazie i na poprawce | do wyjaśnienia |
| U-10 | miara „czas” dla okresu | podaje tylko czas całkowity, bez czasu ruchu | niska |

## CI na bazie

`one-izolacja` jest czerwone na samej bazie `d9f9d0c2` (commit integratora) i przez to na moich commitach: polecenia `heritage:poprawWynik` i `heritage:zostawWynik` nie mają wpisu w `one/convergence/izolacja-rejestr.json` ani w `uprawnienia-rejestr.json`. Integrator naprawił to później — na `e2dbe4ba` i `85cb78f2` zadanie jest zielone. Nie dotykałem rejestrów i nie obchodziłem kontroli; po cherry-picku na aktualny HEAD problem znika (w kopii laboratoryjnej `izolacja-polecen.test.mjs` 5/5).

## Lokalnie czerwone niezależnie od poprawki

189 testów zestawu `one/**/*.test.mjs` jest czerwonych w tym środowisku na nietkniętej bazie (głównie odpowiedzi 400 ze świata heritage). W CI GitHuba `testy` są zielone, więc to różnica środowiska; przyczyny nie ustaliłem.
