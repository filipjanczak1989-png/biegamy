> **Zastąpiony 31.12.2026.** Nie wdrażaj z tego pliku. Obowiązuje `kontrakt-koncowy.json`.

# Podłączenie kalkulatora sportowego do One Button

Dla Cloud III. Przyjmuję, że One Button to rozmowa z Wiesławem jednym przyciskiem z laboratorium Let's Talk (`wieslaw-lab/lets-talk`, `lab.mjs`, `tools.mjs`, stan `fbed13c1`). Nazwy „One Button” nie ma w repozytorium; jeśli chodzi o inne wejście, kroki 2 do 6 zostają bez zmian.

> 1.4.6: kontrakt ma wersję v2 (`biegamy-kalkulator-one-button-v2`). Doszły port tekstowy, wątek obliczeń, dopowiedzenia i trzy narzędzia. Aktualny opis: `KONTRAKT-NARZEDZI-1.4.6.md`. Kroki poniżej pozostają ważne.

Moduł: `one/sport-science/one-button.mjs`, kontrakt `biegamy-kalkulator-one-button-v2`. Niczego nie wysyła, nie zna modelu i nie był uruchamiany z Haiku.

## Zasada

Model rozumie pytanie i przepisuje liczby. Liczy kalkulator. Wypowiedź składa się z gotowych zapisów z wyniku. Twoja reguła „model nie wypowiada cyfr” zostaje bez zmian.

## Kroki

**1. Utwórz kalkulator raz na otwarcie rozmowy konta.** W `lab.mjs`, w `open(a)`, obok `tools(source,a,port)`:

```js
import {kalkulatorOneButton} from '../../one/sport-science/one-button.mjs'
import {portObliczen} from '../../one/czeslaw/rachunek.mjs'
const kalkulator=kalkulatorOneButton({dane:()=>daneKonta(a),port:portObliczen})
```

`daneKonta(a)` oddaje `{zapisy, jednostki, treningi, dzis}` dla konta związanego przez gospodarza, w postaci z `daneDlaWieslawa` (`sport-science/wieslaw.mjs`). Opcjonalnie `rekordy` z rejestru One. Funkcja jest wołana przy każdym wywołaniu, więc stan sportowy jest zawsze świeży. Bez niej funkcje z dziennikiem oddają `brak danych`, a funkcje z liczb w pytaniu działają.

**2. Dodaj porty bez argumentów.** `tools.mjs` czeka na `splits`, `load`, `recovery`, `intervals`, `presentation`:

```js
ports:a=>({...kalkulator.porty})   // intervals, load
```

Oba mają postać `({revision,today}) → {source,data}`. `data` to pełna odpowiedź kalkulatora: liczby z jednostką, źródłem, podstawą i niepewnością. Bez liczb `data` jest `null` i `tools.mjs` odda `unavailable`. Portów `recovery` i `presentation` nie daję: tętno i regeneracja zostają pod regułami zgód. `splits` wymaga liczb z pytania, więc idzie krokiem 3.

**3. Pytania z liczbami: jedno wywołanie.**

```js
const wynik=kalkulator.wywolaj(nazwa,argumenty,{pytanie:text})
```

`nazwa` to funkcja z `kalkulator-kontrakt.json` (z przedrostkiem `kalkulator_` albo bez). `argumenty` wybiera orkiestrator. Są dwie drogi:

- **Bez modelu, najpierw.** `przeliczenie(text,{port})` z `sport-science/jednostki.mjs` rozpoznaje tempo, czas, dystans i przeliczenia regułami. Jeśli odda wynik, model nie jest potrzebny.
- **Z modelem.** Haiku dostaje `kalkulator.narzedzia` (definicje `{name, description, input_schema}`) i ma oddać jedną parę nazwa i argumenty. To wybór, a nie swobodne `tool_use`: wynik wraca do orkiestratora, nie do modelu.

**4. Kontrola argumentów jest w wywołaniu.** Z `pytanie:text` każda liczba w argumentach musi stać w tekście osoby. Gdy model policzy coś sam (`sekundy: 2800` zamiast `minuty: 46, sekundy: 40`), weźmie liczbę z poprzedniej tury albo zamieni liczebnik na cyfry, wynik ma stan `dopytaj`, `pytanie.co = 'liczba spoza pytania'` i listę `pytanie.brak`. Żadna liczba wtedy nie wychodzi.

Skutek dla rozmowy: „a w 45 minut?” i „czterdzieści sześć minut” kończą się prośbą o pełne dane cyframi. Jeśli chcesz obsłużyć dopowiedzenia, złóż pełne pytanie po swojej stronie i przekaż je jako `pytanie`.

**5. Stan decyduje o wypowiedzi.**

| `stan` | Co mówi Wiesław |
|---|---|
| `policzone` | liczby z pól `zapis` |
| `czesciowe` | liczby, które są, i powód braku pozostałych (`niepewnosc.opis`) |
| `dopytaj` | pytanie z `pytanie.opis`; bez żadnej liczby |
| `sprzeczne` | co się nie zgadza (`pytanie.opis`) i liczby, które da się obronić |
| `odmowa` | powód z `niepewnosc.opis` przy liczbie; bez szacowania |
| `brak danych` | że nie ma danych; bez liczby |
| `błąd wywołania` | nic osobie; to błąd orkiestratora albo modelu |

Przy `prognoza` powiedz przedział (`niepewnosc.zapis`) i co najmniej jedno zdanie z `zalozenia`.

**6. Kontrola wypowiedzi przed pokazaniem i przed odczytem.**

```js
const k=kalkulator.sprawdzWypowiedz(tekstOdpowiedzi,wynik)
if(!k.ok) /* nie pokazuj: k.obce to liczby, których nie ma w wyniku */
```

Każda liczba w wypowiedzi musi pochodzić z zapisów wyniku. „Około 4:36/km” przy wyniku 4:40/km nie przejdzie, tak samo 13 km/h zamiast 12,9 km/h. Kontrola dotyczy tylko liczb; treść i ton są Twoje.

**7. Kolejność w `run`.** Twoja ochrona idzie pierwsza i bez zmian: `straznik`, blokada, `safety`, `secondReader`. Kalkulator jest wołany dopiero po `clear`. Nie zna objawów, zgód ani alarmów i nie wolno go używać do oceny zdrowia. `obciazenie` opisuje objętość treningu.

## Przykład od pytania do zdania

Pytanie: „10 km w 46 minut i 40 sekund to jakie tempo?”

```js
kalkulator.wywolaj('kalkulator_tempo',{dystans:{wartosc:10,jednostka:'km'},czas:{minuty:46,sekundy:40}},{pytanie})
// stan: 'policzone'; liczby: tempo 4:40/km, tempo na milę 7:31/milę, prędkość 12,9 km/h
```

Zdanie: „46:40 na 10 km to 4:40/km, czyli 12,9 km/h.” Kontrola wypowiedzi: zgodne.

Gdy model odda `czas:{minuty:46}`, kalkulator policzy 4:36/km, bo sekund nie dostał. Kontrola argumentów tego nie złapie: 46 stoi w pytaniu. Dlatego opis pola `czas` każe podawać części czasu, a w zestawie egzaminacyjnym powinna być para „46:40” i „46 minut i 40 sekund” z oczekiwanym 4:40/km.

## Czego ten moduł nie robi

- Nie wybiera funkcji i nie czyta tekstu. To Twoja warstwa.
- Nie sprawdza, czy model pominął liczbę z pytania. Sprawdza tylko, czy nie dodał własnej.
- Nie układa zdań. `pytanie.opis` to surowy opis po polsku.
- Nie był sprawdzany z prawdziwym modelem, w przeglądarce ani na telefonie. Próby: `one-button.test.mjs`, 4 z 4.
