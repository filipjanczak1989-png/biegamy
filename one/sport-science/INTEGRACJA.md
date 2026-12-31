> **Zastąpiony 31.12.2026.** Nie wdrażaj z tego pliku. Obowiązuje `MAPA-SILNIKA-SPORTOWEGO.md`.

# Instrukcja integracji dla Klaudiusza I (`one/sport-science/`)

Nic nie integrowałem. Wszystko jest w `one/sport-science/`; wspólnych plików, Kotlina, synchronizacji, zgód, Wiesława i panelu trenera nie dotykam.

## 1. Stan gałęzi

- Gałąź: `claude-cloud/science-of-running`, od zamrożonej dostawy `a4d8bfd107495da6823d6b99736b499783c7888c`.
- Baza integratora sprawdzona przy pracy: `4dea0ed230938147176578fcf273f727da0b9b53` (`codex/native-run-integration`). Próbne scalenie bez konfliktów; testy modułu przechodzą też na scaleniu.

## 2. Sprzeczności do decyzji Dyrekcji

- `one/koordynacja/PRZYDZIALY.md` na bazie integratora przypisuje `one/sport-science/` i gałąź `claude-cloud/science-of-running` Klaudiuszowi Cloud I. Rozkaz operacji przydzielił je mnie; poszedłem za rozkazem. Wpis trzeba poprawić.
- `MIEJSCA-INTEGRACJI.md` (zasada 2) każe trzymać własny katalog modułu poza `one/`. Rozkaz wskazał `one/sport-science/`; poszedłem za rozkazem.

## 3. Jak podłączyć

Moduł liczy się po stronie serwera (jak `analiza.mjs`), bo `forma.mjs` sięga po reguły wspólne spoza katalogu przeglądarki.

```js
import {centrum,okresDowolny} from './sport-science/centrum.mjs'
const dane=centrum({zapisy,jednostki,treningi,regeneracja,odczucia,dzis})   // zapisy: cała historia wersji dziennika osoby
```

- `zapisy`: wszystkie wersje wpisów z flagami `aktywny`, `duplikatOd`; moduł sam wybierze obowiązujące.
- `jednostki`: wynik `wykonanie()` z One.
- `treningi`: zapisy z odcinkami. Źródła: `podzial(przebieg)` z `interwaly.mjs` po otwarciu pliku albo `icu_intervals` przez `intervals.mjs: zIntervals`.
- `regeneracja`, `odczucia`: tylko dla zawodnika; trener i Wiesław według zgód One.
- Ekran: `demo/demo.mjs` jest wzorem. Korzysta z `signature.mjs` (`wykres`, `el`) i z kart oraz prezentacji `sports-story/`.

## 4. Propozycje zmian w cudzych modułach (nie wprowadzałem)

1. **`nauka.mjs: progowe` wybiera zły wynik.** Funkcja bierze wynik trwający najbliżej godziny. Dla listy „start 10 km 37:56 i spokojny trening 10 km 50:50” wybiera trening i oddaje próg 5:09/km zamiast 3:55/km. Odtworzenie: `progowe([{dystans:'10 km',czas:2276,dzien:'2026-11-15',skad:'zawody'},{dystans:'10 km',czas:3050,dzien:'2026-12-14',skad:'dziennik'}],'2026-12-20')`. Czy lista kandydatów w produkcji zawiera każdy trening na dystansie, trzeba potwierdzić w `analiza.mjs`/`rekordy.mjs: skrot`. Propozycja: do progu i prognoz podawać najszybszy świeży wynik z dystansu, najpierw z zawodów (`wydolnosc.mjs: najlepsze`).
2. **`forma.mjs: prognozy` ma ten sam kłopot.** Wybiera najbliższy dystans bez względu na pochodzenie: spokojne 5 km (25:40) dawało prognozę 10 km 53–54 min osobie ze świeżym startem 37:56. Propozycja jak wyżej plus odmowa, gdy prognoza z treningu jest wolniejsza niż świeży wynik.
3. **Prognozy 1 km i 3 km** (`wydolnosc.mjs: krotkie`) do przeniesienia do `forma.mjs`, jeśli Dyrekcja zaakceptuje regułę dalekiej ekstrapolacji (wykładnik do 1,15).
4. **Dziennik One nie przechowuje tętna, kadencji, podejść i odcinków.** Bez tego trend wydolności, dryf, strefy tętna i analiza interwałów działają tylko na otwartym pliku. Propozycja: pole `pomiary` przy wpisie, wypełniane przy imporcie; dla tętna wymaga zgody nr 1.
5. **Intervals.icu:** stara aplikacja przechowuje tętno średnie, kadencję, przewyższenie, obciążenie i intensywność; One ich nie przenosi, a zgoda One na Intervals wyklucza tętno. Do pobrania bez nowego liczenia: `icu_intervals`, `icu_hr_zone_times`, `max_heartrate`, `decoupling`. Nie pobierać: wellness, RPE (osobna zgoda). Pełna tabela: `intervals.mjs: POLA, REKOMENDACJE`. Drugiej synchronizacji nie budowałem.
6. **`interwaly.mjs` różni się między bazami** (tempo serii z czasu ruchu na bazie integratora). Moduł podaje `ruch = czas` w powtórzeniach, więc wynik jest ten sam na obu.
7. **Wiesław (Cloud III):** cztery brakujące intencje i wersja 4 `daneOTempie`: `KONTRAKTY.md`.
8. **Panel trenera (Astra II):** kontrakty i przykłady w `KONTRAKTY.md` i `przyklady/`. Zestawienie 100 osób: około 3 s, potrzebna pamięć podręczna.
10. **`odcinki.mjs: rozpisz` i `wykonanie.mjs: cel` (RC XV).** Dla 3 × 1000 m z dwiema minutowymi przerwami `rozpisz` oddaje `sekundy: 120`, a `wykonanie` wpisuje to jako `cel.sekundy`. To suma przerw, nie czas treningu. `wykonanie` nie liczy z tego procentu (ma metry), ale każdy, kto czyta `cel.sekundy`, dostaje 2 minuty jako czas jednostki. Odtworzenie: `rozpisz([{rodzaj:'Interwał',metry:1000,powtorzenia:3,przerwa:0,postojSek:60,tempo:null}])`. Propozycja: w `rozpisz` rozdzielić `sekundyOdcinkow`, `sekundyPrzerw` i `sekundyCalosci` (to ostatnie `null`, gdy odcinki są w metrach); wzór w `plan.mjs: czasyPlanu`. Do tego czasu `plan.mjs` nie czyta `cel.sekundy` jednostki z odcinkami.
11. **`wykonanie.mjs`: realizacja.** Procent metrów jednostki jest liczony dobrze (5 z 8 km = 62,5%). Brakuje sumy okresu: `plan.mjs: rozliczenie` oddaje osobno realizację jednostek i realizację dystansu.
9. **`rodzaje.mjs: srodowisko`:** rozróżnienie bieg, zawody, bieżnia, stadion, spacer, World jest dziś tylko w tym module (`dziennik.mjs: srodowisko`); warto mieć je we wspólnym pliku.

## 5. Testy

```bash
node --test one/sport-science/sport-science.test.mjs one/sport-science/trener.test.mjs one/sport-science/plan.test.mjs
```

Do listy testów CI (`testy.yml`) trzeba dopisać te pliki; sam jej nie zmieniałem. Test wzorca uruchamia `python3`, a gdy go nie ma, zostaje porównanie z zapisanym `wzorzec.json`.
