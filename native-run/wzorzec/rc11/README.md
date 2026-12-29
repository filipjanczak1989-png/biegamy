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
