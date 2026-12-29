# Egzamin RC XI — THE REAL RUNNER: BEFORE i AFTER

Bank egzaminu, przelicznik i wyniki dla poszczególnych przebiegów nie są w repozytorium. Tu są adaptery, polecenia i stan funkcji.
Pliki wyników zostały przekazane Dyrekcji poza repozytorium; poniżej ich skróty SHA-256.

## Kod

| | SHA | Silnik |
|---|---|---|
| BEFORE | `9c5cd422d244a162a6a58cb71216ef648d7f18f3` | `one/nr01/silnik.mjs`, blob `0a2d4fdec8cfc3a77fa6350301a9309491b7a4c6`, zamrożony przed otwarciem archiwum |
| AFTER | `f2c13620139da6867500f21def852891c4772923` | `native-run/wzorzec/silnik.mjs`, blob `ba9f86a6f6d1dbf1bff55b381472ad4a7cb20376` |

## Polecenia (offline, Node 24, bez sieci i bez zależności)

```bash
# BEFORE: checkout 9c5cd422 w osobnym katalogu, adaptery z tej gałęzi
node native-run/kontrakt/sprawdz.mjs node native-run/wzorzec/rc11/wektory-before.mjs <katalog 9c5cd422>
node native-run/wzorzec/rc11/adapter-before.mjs <katalog 9c5cd422> <biegi.json> <wynik-before.json>

# AFTER: checkout f2c13620
node native-run/kontrakt/sprawdz.mjs node native-run/wzorzec/odtworz.mjs
node native-run/wzorzec/egzamin-rc11.mjs <biegi.json> <wynik-after.json> [<surowe-after.json>]
```

Adapter AFTER zamienia przebieg na zdarzenia `native-run-v1` tak samo jak przelicznik z archiwum, liczy wzorcem i przepuszcza komunikaty przez filtr bezpieczeństwa.
Trzeci plik to dowody: surowe komunikaty silnika, zdarzenia wstrzymane przez filtr z powodem, bilans czasu, luki i jakość.
Adaptery nie znają identyfikatorów przebiegów i nie mają żadnej wartości oczekiwanej.

## Stan funkcji

| Pole albo reguła | BEFORE (szkic) | AFTER (wzorzec) |
|---|---|---|
| Oficjalne wektory integratora | 5/16 | 16/16 |
| Wektory NR-01 | 7/15 | 15/15 |
| `meters` | jest; promień 6 371 000 m zamiast 6 371 008,8 m | jest |
| `estimated` | jest, ale luka 5–60 s była wliczana do pomiaru, a restart mostkowany prostą | jest, według v1 |
| `activeMs` | jest; przerwa po restarcie liczona do czasu aktywnego (wypełniana czasem UTC wbrew regule egzaminu) | jest; przerwa poza czasem i oboma dystansami |
| `gaps` | jest | jest |
| `ends` | **INCOMPLETE**: szkic nie miał prowadzenia treningu | jest |
| `cues` | **INCOMPLETE**: szkic nie miał uwag o tempie | jest, po filtrze bezpieczeństwa |
| Sygnał zdrowotny blokuje uwagi | **INCOMPLETE** | jest; wstrzymane uwagi w dowodach |
| Pauza kończona na odczycie | traciła odcinek do następnego odczytu | odczyt z chwili wznowienia zaczyna ślad |

Zestawienie BEFORE → AFTER na 23 przebiegach otwartych: `ends` i `cues` z INCOMPLETE na wartości we wszystkich 23; dystans różni się o ponad 10 m w 0 przebiegach,
szacunek o ponad 6 m w 1, czas aktywny w 1, liczba luk w 0. Nie znam wartości oczekiwanych, więc nie podaję wyniku punktowego: ocena należy do Wicedyrektora.

## Jak powstawał AFTER — bez upiększeń

Między BEFORE a AFTER uruchomiłem bank otwarty siedem razy na kodzie pośrednim i oglądałem wyniki (bez wartości oczekiwanych, których nie mam).
Dwie zmiany silnika mają źródło w tej diagnozie, obie są regułami ogólnymi i mają własne wektory i scenariusze niezależne od banku:
odczyt z chwili wznowienia zaczyna ślad (wektor NR07) oraz ocena szumu z trzeciej różnicy, która nie myli łuku z szumem (scenariusze B01, B02, B08).
Jedna próba była pogorszeniem: szum przyjęty z deklarowanej dokładności odejmował ok. 0,3 m na początku każdego przebiegu; cofnąłem to tego samego dnia.
Wyników pośrednich nie zachowałem jako plików. Reguła „ostatni odcinek dopuszcza 1 m błędu pomiaru” jest w adapterze, nie w silniku.

## Rozbieżności wobec decyzji integratora

Wzorzec przechodzi 16/16 wektorów v1 bez zmiany progów. Różnice interpretacji egzaminu i v1 są w `../PROPOZYCJE.md`.
Status implementacji: to jest wzorzec w JavaScript w laboratorium. Nie twierdzę, że taki filtr istnieje w produkcie ani że telefon został odebrany.

## Skróty SHA-256 plików wyników

| Plik | SHA-256 |
|---|---|
| `wynik-before.json` | `cb8da3bd579891c217d19241f7fa0b26265fe40b7656391ae4dbdef44a9c6594` |
| `wynik-after.json` | `5781d76c92377e892fd36da8361e995ea9ac459f2934f1ef7c8fd273e1af459d` |
| `surowe-after.json` | `8fda0f3e2a2d22a4cdb983fc020776069cf66e6db561f33283bac843ede2780c` |
| archiwum egzaminu | `e387432c93635362c857a09ca21e18ebca74f86ed8f93be8fd84d0b070945683` |

## Dogrywka RC XI-B — GHOST RUNNER: BEFORE i AFTER

Pakiet dogrywki (17 sesji syntetycznych), wyniki sesji i ślady nie są w repozytorium. Pliki wyników zostały przekazane Dyrekcji poza repozytorium.

| | SHA | Silnik | Adapter |
|---|---|---|---|
| BEFORE | `f2c13620139da6867500f21def852891c4772923` | `native-run/wzorzec/silnik.mjs`, blob `ba9f86a6f6d1dbf1bff55b381472ad4a7cb20376` | `native-run/wzorzec/egzamin-rc11.mjs`, blob `cc55fc1ed205123f634fa3926fcfadf371165407` |
| AFTER | `375a3e887991250755540acb4c407f7e5eba3d0d` | `native-run/wzorzec/silnik.mjs`, blob `63e60ff2da87598492a7c09732c3039ac7ef4d5c` | ten sam plik, ten sam blob |

```bash
# na czystym checkoucie danego SHA, offline, Node 24.12.0, bez zależności
node native-run/wzorzec/egzamin-rc11.mjs <biegi.json> <wynik.json> [<surowe.json>]
```

BEFORE policzony przed jakąkolwiek zmianą i niezmieniany później. Adapter nie zna identyfikatorów sesji, nie wygładza danych i podaje odczyty po kolei.
Czas rozpoznanego postoju na sesję: `szczegoly.czas.postojeMs` w pliku dowodów (trzeci argument); osobny plik z samymi postojami przed i po został przekazany razem z wynikami.

Co się zmieniło w wynikach pakietu: dystans w 6 sesjach z 17; `activeMs`, `gaps`, `estimated`, `ends` i `cues` we wszystkich bez zmian (`ends` i `cues` puste).
Postój z dryfem nie dopisuje już metrów, bardzo wolny marsz nie jest zawyżany dryfem, wahadło z nawrotami nie gubi czubków.
Pierwszy bank RC XI na nowym silniku: 22 przebiegi z 23 identyczne, jeden różni się o 0,08 m; pozostałe pola identyczne.

Czego nie wiem: prawdziwego dystansu sesji pakietu (nie mam klucza), więc „lepiej” oceniam po własnym symulatorze, nie po pakiecie.
Znane ograniczenia po poprawce są w `../ALGORYTMY.md`, rozdziały 8 i 9. To nadal wzorzec w laboratorium, nie dowód zachowania telefonu.

| Plik | SHA-256 |
|---|---|
| `wynik-before.json` | `f4759e5a59ad51aa915a447294a3b1bc008ea0d71314ef45e90a26240adacb2b` |
| `surowe-before.json` | `802e350cc1e34476cc7359454028aa00084b6f64063a431da5cafa21e894c0b3` |
| `wynik-after.json` | `4dc9e52cec6b05679e65ab17f4aa06038902cc66b817aa1f74fa71a8d8340541` |
| `surowe-after.json` | `5d93f8749b00da35764ae50f48e9d830592a9299b4fe831f245e4dd322d0a24e` |
| `postoje-before-after.json` | `e5f73ce5916959aa72f07963e79c1c9e2422c0a833024891118b0f9952ecc06f` |
| archiwum dogrywki | `9d7e388f165a7b094bd4d2ce5551c890fde0f364e3be7566cc374c4135cff2cf` |
