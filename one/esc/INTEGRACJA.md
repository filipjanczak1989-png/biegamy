# Every Second Counts: integracja i wycofanie

Gałąź: `claude-cloud/every-second-counts`. Integruje wyłącznie Klaudiusz I.

## Bazy

| Co | Pełny SHA |
|---|---|
| Checkpoint integratora na starcie | `73ab67285f9262301408abe9f9e7cf19b4507737` |
| RC8-01 (moja dostawa) | `73f1c129db283379492907ba86925818f7fae373` |
| U-01 (moja dostawa) | `00e4fe6330afc044131e8b1e607a939a97072b6b` |
| Kopia laboratoryjna na starcie (73ab6728 + RC8-01 + U-01) | `5cd9718a58bc8db74175c006514a051483fe8a46` |
| Najnowszy checkpoint integratora (zawiera już RC8-01 i U-01) | `dac560a1ecacdf8275722233669d60b7b740d7ed` |
| Checkpoint integratora wypchnięty pod koniec pracy (kandydat 1.4.0); sprawdzona zgodność | `67ac501016b0b6adc14a75a888d15707eaa6a471` |
| Narzędzie Astry I użyte do porównania (tylko odczyt) | `1388cd7587fee535ca70254d45b4ec50a21b00bc` |

## Checkpointy dostawy

| Checkpoint | SHA | Treść |
|---|---|---|
| A | `767733c9b3aa947b786c8af162bf27329694265b` | audyt, kalkulator, egzamin, BEFORE; bez zmian w produkcie |
| B | `e946a0e9d0fdfd35fe19ec9e524f9dd73555ac21` | U-03: jedna walidacja pomiaru |
| C | `fc31bfe0a591aef0987b76b7024b9232a0472c9f` | U-02: kontrakt tempa, spójność, trening z części |
| D | `31e21f29ff10caa5131f7c2b4cc28171f299c384` | precyzja, kontrakt Wiesława, symulacja |
| scalenie | `2669b9388fd5510b8d6c27f40e34407276b8cb21` | przejęcie `dac560a1`; drzewo równe `dac560a1` + A, B, C, D |
| poprawka | `f2e419192381cd28fa83eec301f043e3ced1d23e` | `tempoOkresu` zachowuje wiersz przypięty listą celowych usterek (`convergence/mutacje.mjs:629`) |
| E | ostatni commit gałęzi | regresje, dowody, dokumentacja |

## Różnica wobec `dac560a1`

`git diff dac560a1ecacdf8275722233669d60b7b740d7ed..claude-cloud/every-second-counts` niesie tylko nową pracę. Poprzednie dostawy nie są powielone.

Produkt (8 plików):

| Plik | Zmiana |
|---|---|
| `one/rodzaje.mjs` | `GRANICE_POMIARU`, `metryTreningu`, `czasTreningu`, `ruchTreningu`, `wadyPomiaru`, `tempoZPomiaru`, `pomiarTempa`; `zmierzonyRuch`, `sekundyTreningu` i `tempoOkresu` na wspólnej walidacji. `tempoBiegu` bez zmiany. |
| `one/forma.mjs` | sumy dystansu przez `metryTreningu`; nowe pole `profil().pomiarSpokojnych` |
| `one/nauka-okresow.mjs` | sumy przez walidację; nowe pole `okresy()[].pomiarSpokojnych` |
| `one/analiza.mjs` | nowe pole `raportOkresu.okres.pomiar` |
| `one/dziennik.mjs` | `podsumujImporty` sumuje tylko liczby z zakresu (plik dalej bez importów) |
| `one/wykonanie.mjs` | trening z części: czas ruchu sumą części albo brak |
| `one/kontrakt-wieslawa.mjs` | nowy moduł: dane o tempie dla Wiesława |
| `one/u01/egzamin.mjs` | porównanie „to samo co zapis bez pola ruch” pomija nowy licznik `odrzucone` (uzasadnienie w komentarzu) |

Reszta to `one/esc/`: kalkulator, egzamin, symulacja, testy, wyniki i dokumenty.

Zgodność odbiorców: żadne istniejące pole nie zmieniło nazwy ani znaczenia. Doszły pola obok. `sekundyTreningu` zwraca teraz `null` zamiast `undefined` albo `0`, gdy wpis nie ma czasu; wszyscy wywołujący w One sprawdzają `> 0` albo sumują z `?? 0`.

## Jak przejąć

Różnica nakłada się bez konfliktu także na `67ac501016b0b6adc14a75a888d15707eaa6a471`.

Najprościej, jedną zmianą:

```bash
git checkout codex/claudius-stabilizacja-133
```

```bash
git diff dac560a1ecacdf8275722233669d60b7b740d7ed origin/claude-cloud/every-second-counts | git apply --index
```

Albo commit po commicie (A, B, C, D, potem E):

```bash
git cherry-pick 767733c9b3aa947b786c8af162bf27329694265b e946a0e9d0fdfd35fe19ec9e524f9dd73555ac21 fc31bfe0a591aef0987b76b7024b9232a0472c9f 31e21f29ff10caa5131f7c2b4cc28171f299c384 f2e419192381cd28fa83eec301f043e3ced1d23e
```

Przy B wystąpi jeden konflikt: `one/rodzaje.mjs`, blok `zmierzonyRuch` / `sekundyTreningu` / `tempoOkresu`. Zostaje strona ESC w całości:

```bash
git checkout --theirs one/rodzaje.mjs
```

```bash
git add one/rodzaje.mjs
```

```bash
git -c core.editor=true cherry-pick --continue
```

Sprawdzone w osobnej kopii laboratoryjnej na `dac560a1` dla A, B, C, D: wynik jest bajt w bajt równy drzewu scalenia `2669b938`. Poprawka `f2e41919` i commit E nakładają się na to bez konfliktu (zmieniają pliki, których integrator nie ruszał po `dac560a1`).

Po przejęciu:

```bash
node --no-warnings --test one/esc/*.test.mjs one/rc8/tempo.test.mjs one/u01/zero-ruchu.test.mjs one/integralnosc-sportowa.test.mjs
```

```bash
node one/przygotuj.mjs
```

Lista mutacji: nie zmieniałem. Przypięte linie stoją: `tempoBiegu` (`mutacje-wspolne.mjs:207-208`), wiersz sum `wRuchu` w `tempoOkresu` (`convergence/mutacje.mjs:629`), linie `wykonanie.mjs` (`mutacje-wspolne.mjs:68`, `mutacje-narzedzi.mjs:32-33`). `wzorce-usterek.test.mjs` zielony. Nowe funkcje nie mają jeszcze celowych usterek na liście: to praca integratora.

## Wycofanie

Każdy checkpoint wycofuje się osobno, od końca:

```bash
git revert --no-edit <SHA po przejęciu D> <SHA po przejęciu C> <SHA po przejęciu B>
```

- Wycofanie D usuwa `kontrakt-wieslawa.mjs`, symulację i testy Wiesława. Nic w produkcie go nie importuje.
- Wycofanie C usuwa `pomiarTempa`, trzy nowe pola i poprawkę treningu z części.
- Wycofanie B przywraca sumy bez walidacji.
- Dostawa nie ma migracji, nie zmienia bazy, manifestów, rejestru wydań ani numeracji wersji.
