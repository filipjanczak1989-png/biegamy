# Wyniki w izolacji

Na 08ee2340 uruchomiono istniejące testy z nazwami zawierającymi odznak, jedzenie, miasto, 627, akcja, 608 lub czeslaw. 639/639, 0 pominiętych, 51,65 s. W logu wystąpił błąd pobrania pogody. Dostawca nie został zweryfikowany. Testy indeksu i niezmienności 2/2. Po błędzie składni generatora poprawiono odczyt tabeli uprawnień i ponowiono próbę. Nie wykonywano operacji na bazie.

## Lokalne One • pierwsza iteracja

Node 24.12.0. Polecenia z katalogu repozytorium.

- `node --test "one/*.test.mjs"` dało 14/14. Obejmuje indeks, rejestr wymagań, model, wycofanie i prawdziwe zapytania do lokalnego HTTP. Dwa równoczesne żądania szkicu dały jeden sukces i jeden konflikt. Sprawdzono odmowę po zmianie kontekstu i cofnięciu zgody.
- `node one/mutacje.mjs` wykrył 16/16 mutacji modelu przez błędy asercji.
- `node one/proba.mjs` z BM_CHROMIUM wskazującym lokalną przeglądarkę. Po sprawdzeniu zasobów i braku aktywnego łańcucha Chromium przeszedł wybór konta, szkic i zatwierdzenie, zmianę roli, rezerwację, potwierdzenie, symulowane parowanie oraz przejście do operatora. Po korekcie układu ponowiono próbę. [Trener](widoki/trener.jpg), [podgląd](widoki/zmiana.jpg), [telefon](widoki/telefon.jpg), [studio](widoki/studio.jpg), [operator](widoki/operator.jpg), [konta](widoki/konta.jpg).
- Próba migracji w pamięci na 10 syntetycznych rekordach. Sprawdza zachowanie treści, liczności, relacji i identyfikatorów oraz odtworzenie poprzedniej wersji. Brak migracji SQL.

### Pomiar algorytmu

`node one/obciazenie.mjs` wykonuje po 1000 sekwencyjnych cykli otwarcia, odczytu własnej karty i zamknięcia w tej samej kolejności. Liczba dodatkowych profili nie odpowiada liczbie równoczesnych sesji. To pomiar lokalny po utworzeniu modelu, bez HTTP i bazy. Sterta to jeden odczyt, nie szczyt ani dowód braku wycieku.

| Profile | Łącznie przed i po w ms | p95 przed i po w ms | CPU po w ms | Sterta po w MiB |
|---|---|---|---|---|
| 100 | 80,77 / 71,08 | 0,127 / 0,096 | 110 | 7,01 |
| 1000 | 110,16 / 63,22 | 0,154 / 0,079 | 63 | 8,86 |
| 10000 | 718,77 / 74,16 | 1,518 / 0,088 | 108 | 13,81 |

Pełne obciążenie wieloorganizacyjne z historią, synchronizacją, usługami i ruchem sieciowym nie zostało sprawdzone.
