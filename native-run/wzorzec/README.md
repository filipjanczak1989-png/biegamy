# NR-01 — wzorzec silnika Native Run

Silnik biegu w JavaScript napisany z kontraktu `native-run-v1`, bez zaglądania do Kotlina. Jest wzorcem dla silnika w telefonie:
te same zdarzenia mają dać te same liczby. Nie ma tu interfejsu, głosu, GPS ani plików: jest matematyka, symulator i testy.

| Plik | Co zawiera |
|---|---|
| `silnik.mjs` | `licz(zdarzenia)` → `{stan, komunikaty, szczegoly}`; także `nowy`, `krok`, `wynik` do liczenia zdarzenie po zdarzeniu |
| `odtworz.mjs` | uruchomienie dla `sprawdz.mjs`: dziennik na wejściu, JSON na wyjściu |
| `wieslaw.mjs` | zdarzenia semantyczne dla warstwy głosu i filtr bezpieczeństwa |
| `plan.mjs` | rozpisanie wierszy treningu na odcinki planu v1; trening wzorcowy 6 × 800 m |
| `symulator.mjs` | trasy o znanej długości, biegacz, odbiornik z wadami, zamiana na dziennik v1 |
| `scenariusze.mjs`, `egzamin.mjs` | egzamin sportowy: 133 scenariusze, 1088 warunków |
| `wektory-nr01.mjs`, `sprawdz-nr01.mjs` | 15 wektorów z wynikiem policzonym ręcznie, dla dowolnego silnika |
| `porownaj-silniki.mjs` | zgodność drugiej implementacji ze wzorcem na 158 dziennikach |
| `porownanie.mjs` | „przed i po”: silnik historyczny, szkic sprzed RC XI, wzorzec |
| `egzamin-rc11.mjs` | adapter egzaminu RC XI (bez danych egzaminu) |
| `ALGORYTMY.md` | odzyskanie silnika, algorytmy, progi, ograniczenia |
| `KOMUNIKATY.md` | kontrakt zdarzeń dla Astry III |
| `INTEGRACJA.md` | procedura przejęcia, zgodność z Kotlinem, lista do sprawdzenia na telefonie |
| `PROPOZYCJE.md` | rozbieżności i propozycje zmian w cudzych plikach |
| `wyniki/` | tabele z egzaminu i porównania |

## Uruchomienie

```bash
node native-run/kontrakt/sprawdz.mjs node native-run/wzorzec/odtworz.mjs      # 16/16 wektorów kontraktu
node native-run/wzorzec/sprawdz-nr01.mjs node native-run/wzorzec/odtworz.mjs  # 15/15 wektorów NR-01
node native-run/wzorzec/egzamin.mjs                                           # 133/133 scenariuszy
node --test native-run/wzorzec/wzorzec.test.mjs                               # 146 testów
node native-run/wzorzec/porownanie.mjs                                        # wymaga pełnej historii git
```

Wymagany Node 24. Silnik nie ma zależności ani importów.

## Czego to nie dowodzi

Symulacja sprawdza matematykę: czy z danych o znanej prawdzie silnik wyprowadza właściwe liczby i czy nie dopisuje metrów, których nie zmierzył.
Nie jest dowodem dokładności GPS w telefonie. Szum w symulatorze ma rozkład, który wybraliśmy sami. Prawdziwy odbiornik filtruje położenia po swojemu,
błędy ma skorelowane w czasie i zależne od miejsca. Liczby z `wyniki/` mówią więc „silnik nie psuje danych”, a nie „telefon mierzy z błędem 0,5 %”.
To drugie wymaga nagrań z terenu na trasie o znanej długości (lista w `INTEGRACJA.md`).
