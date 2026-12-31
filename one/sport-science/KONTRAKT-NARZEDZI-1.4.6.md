> **Zastąpiony 31.12.2026.** Nie wdrażaj z tego pliku. Obowiązuje `kontrakt-koncowy.json`.

# Kontrakt narzędzi sportowych 1.4.6 — dla Cloud III (One Button)

Kontrakty: `biegamy-kalkulator-wieslawa-v2`, `biegamy-watek-obliczen-v1`, `biegamy-kalkulator-one-button-v2`, `biegamy-ocena-wykonania-v1`.
Zasada bez zmian: **model prowadzi rozmowę, liczby liczy silnik.** Moduły nie mają osobowości, nie pamiętają rozmów, nie znają modelu ani głosu.

Postać maszynowa: `kalkulator-kontrakt.json`. Przykłady z dokładnymi odpowiedziami: `przyklady/kalkulator-przyklady.json`
(30 wywołań i 9 dopowiedzeń). Oba pliki odtwarza `node odbior/generuj-kalkulator.mjs`, a test pilnuje, że są tym, co oddaje moduł.

XIX-02 to obserwacja z RC XIX Wicedyrektora (`wicedyrektor/rc19`): procent wykonania jest zaokrąglany przed porównaniem z progami 70 i 130.
Kontrakt porównań (pkt 4) odpowiada na nią wprost. One Button III rozumiem jako następcę `wieslaw-lab/one-button/` (port `calc(tekst)`).
Dane do wyjaśnień, „co by było, gdyby” i korekty opisuje `KONTRAKT-DANYCH-WIESLAWA.md`.

## 1. Dwie drogi podłączenia

| Droga | Kiedy | Wejście | Wyjście |
|---|---|---|---|
| **Port tekstowy** `K.odpowiedz(tekst,{watek})` | sterownik bez `tool_use`, jak dziś `calc(tekst)` | zdanie osoby i wątek z poprzedniej tury | `{stan, tresc, zrodlo, watek}` |
| **Narzędzia** `K.wywolaj(nazwa,argumenty,{pytanie,watek})` | model wybiera funkcję i argumenty | nazwa, argumenty, zdanie osoby, wątek | wynik z liczbami i polem `watek` |

```js
import {kalkulatorOneButton} from './one/sport-science/one-button.mjs'
const K=kalkulatorOneButton({dane:()=>daneKonta,port})   // dane i port są opcjonalne
```

Obie drogi liczą tym samym silnikiem. Port tekstowy jest zamiennikiem dzisiejszego `calc(tekst)`: przyjmuje to samo zdanie,
a oprócz treści oddaje stan i wątek.

## 2. Wątek obliczeń: wartość, nie pamięć

Każdy wynik niesie pole `watek`. To zwykły obiekt JSON z ostatnim obliczeniem (funkcja, argumenty, dokładne liczby)
i najwyżej jednym otwartym pytaniem zwrotnym. Moduł niczego nie przechowuje.

- Sterownik trzyma `watek` przy rozmowie i oddaje go przy następnym zdaniu.
- Nowa rozmowa, zmiana konta albo „zapomnij”: `watek = null`.
- Stan `nie moje` nie rusza ostatniego obliczenia. Zdanie o czymś innym nie kasuje więc wątku; pytanie zwrotne przestaje być otwarte.
- Wątku nie pokazuje się osobie i nie wkłada do promptu jako treści do przeczytania.

## 3. Port tekstowy

| `stan` | `tresc` | Co robi sterownik |
|---|---|---|
| `policzone` | gotowe zdanie z liczbami | mówi je bez zmian (dziś: `tresc` z portu `calc`) |
| `dopytaj` | pytanie do osoby, bez wyniku | zadaje je bez zmian i czeka na odpowiedź; następne zdanie idzie do portu z tym samym wątkiem |
| `nie moje` | `null` | zdanie nie jest o liczeniu: dalej własną drogą sterownika |

Co port rozumie (każdy wiersz jest w macierzy odbiorowej):

- **Pytania pełne:** tempo z dystansu i czasu, czas z dystansu i tempa, dystans z czasu i tempa, przeliczenia jednostek, dwa odcinki w jednym pytaniu,
  rozpis interwałów („6 razy 800 m po 3:20 z przerwą 2 minuty”), „5 km z planowanych 8 km”.
- **Czas mówiony:** „1 godzinę i 30 sekund”, „12 sekund”, „w godzinę”, „półtorej godziny”, liczebniki słowami do 999
  („czterdzieści sześć minut i czterdzieści sekund”, „po pięć trzydzieści”).
- **Dopowiedzenia:** „a w 45 minut?” (ten sam dystans), „a półmaraton w tym tempie?” (to samo tempo, wartość dokładna), „a przy 4:30?”, „a 10 km?”,
  po interwałach „a po 3:30?”, „a 8 razy?”, „a z przerwą 90 sekund?”.
- **Odpowiedzi na pytania zwrotne:** „tak, sekundy”, „46:40”, „po 5:00”, „kilometry na godzinę”, „w tym samym tempie” / „w tym samym czasie”.
- **„Co by było, gdyby”:** „a gdybym pobiegł 15 sekund wolniej?”, „5% szybciej”; samo „wolniej” kończy się pytaniem, o ile.
- **Korekty:** „nie, 47:40”, „pomyłka, miało być 12 km”, „nie, po 5:10”: nowy wynik i to, co wyszło poprzednio.
- **Dwuznaczność zamiast zgadywania:** po „10 km w 50 minut” samo „a 5 km?” kończy się pytaniem „w tym samym tempie czy w tym samym czasie?”.
- **Odpowiedź bez treści:** pytanie wraca najwyżej dwa razy, potem `nie moje`. Liczba nie pada.

Port nie odpowiada na pytania o dziennik, plan, rekordy, zdrowie ani na polecenia zapisu. Te zdania oddaje jako `nie moje`.

## 4. Narzędzia

`K.narzedzia` to 20 definicji `{name, description, input_schema}`: 19 funkcji `kalkulator_*` i `kalkulator_dopowiedz`.
Nowe w 1.4.6:

| Narzędzie | Do czego | Najważniejsze liczby |
|---|---|---|
| `kalkulator_porownaj` | który wynik albo tempo jest szybsze i o ile | tempo a, tempo b, różnica tempa, różnica względna, różnica czasu (ten sam dystans); `wniosek {szybszy, rowne, rowneWZapisie}` |
| `kalkulator_przewyzszenia` | metry w górę na km, średnie nachylenie, dystans i tempo równoważne po płaskim | liczby z umowy One mają `niepewnosc.stan = 'założenie'` |
| `kalkulator_ocena_wykonania` | czy trening się odbył i ile planu zrobiono | plan, wykonano, realizacja, różnica; `ocena {klasa, odbylSie, miara, pelny}` |
| `kalkulator_wyjasnij_jednostke` | fakty do „dlaczego akurat to?” | cel jednostki, waga rodzaju, miejsce w tygodniu, obciążenie; `powody`, `nieWiadomo` |
| `kalkulator_dopowiedz` | dopowiedzenie, „co by było, gdyby” (`wzgledne`), korekta (`korekta`) albo odpowiedź na pytanie zwrotne | wynik funkcji, do której się odnosi, i `dopowiedzenie {do, zmienione}` |

**Porównania (XIX-02).** Znak i różnica powstają z pola `wartosc`. `rowneWZapisie: true` przy `rowne: false` znaczy: oba zapisy wyglądają tak samo
(4:40/km i 4:40/km), a wartości się różnią (279,6 i 280,4 s/km). Wtedy mówi się różnicę z zapisu `różnica tempa` („0,8 s/km”), a nie „to samo tempo”.
Model nie porównuje zapisów sam.

**Przewyższenia.** One ma jedną regułę: metr w górę liczy się jak 10 m po płaskim (`wyscig.mjs`). Kalkulator używa tylko jej.
Przy liczbach z oznaczeniem „założenie” mówi się, że to umowa do planowania, a nie pomiar. Modelu wysiłku zależnego od nachylenia One nie ma
i kalkulator go nie udaje: zbiegów, nawierzchni i wysokości nie przelicza.

**Ocena wykonania.** Dwa fakty, których nie wolno zlać w jedno zdanie:

- `ocena.odbylSie` — trening się odbył;
- `realizacja` — ile planu zrobiono, w mierze, w której zadano trening (powtórzenia, potem metry, potem czas).

| `ocena.klasa` | Warunek (na wartościach dokładnych) | Jak mówić |
|---|---|---|
| `częściowo` | wykonano × 100 ≤ 70 × plan | „zrobione częściowo, 5 km z 8 km” |
| `wykonany` | między progami | „zrobione”; gdy `pelny: false`, dodać, ile zabrakło |
| `ponad plan` | wykonano × 100 ≥ 130 × plan | „zrobione ponad plan, 13 km z 10 km” |
| `brak pomiaru` | trening był, brak liczby w mierze planu | „trening się odbył, nie mam pomiaru dystansu” |
| `niewykonany`, `brak planu` | | bez procentu |

Zapis procentu nie przeczy klasie: 5601 m z 8000 m to „70,01%”, a nie „70%”.

## 5. Dopowiedzenia przez narzędzie

```js
const a=K.wywolaj('kalkulator_tempo',{dystans:{wartosc:10,jednostka:'km'},czas:{zapis:'46:36'}},{pytanie:'10 km w 46:36 to jakie tempo?'})
// „A w 45 minut?”
K.wywolaj('kalkulator_dopowiedz',{zmiany:{czas:{minuty:45}}},{pytanie:'A w 45 minut?',watek:a.watek})
// „A półmaraton w tym tempie?”
K.wywolaj('kalkulator_dopowiedz',{funkcja:'czas',zmiany:{dystans:{nazwa:'półmaraton'}},odniesienia:{tempo:'tempo'}},{pytanie:'A półmaraton w tym tempie?',watek:a.watek})
```

- `zmiany` — tylko pola, które osoba zmieniła albo dodała; każde zastępuje poprzednie w całości.
- `odniesienia` — `{pole albo ścieżka: nazwa liczby z poprzedniego wyniku}` albo `'argument:pole'`. Idzie **wartość dokładna**, nie zapis:
  półmaraton po 10 km w 46:36 to 1:38:19 (z 279,6 s/km), a nie 1:38:27 (z zapisu 4:40).
- `funkcja` — tylko gdy zmienia się rodzaj obliczenia; argumenty zaczynają wtedy od zera.
- `usun` — pola poprzedniego wywołania do pominięcia.
- Kontrola liczb działa jak dotąd: każda liczba w `zmiany` musi stać w **bieżącym** zdaniu osoby. Liczby z poprzedniej tury model nie przepisuje,
  tylko wskazuje odniesieniem. Inaczej wynik to `dopytaj` z powodem `liczba spoza pytania`.
- Bez wątku: `dopytaj`, powód `brak wątku`. Zła nazwa liczby: `dopytaj`, powód `brak liczby w wątku` z listą dostępnych nazw.

## 6. Pytania zwrotne

Wynik `dopytaj` ma `pytanie {co, opis, pole?, propozycje?, brak?}`:

| `co` | `pole` | Co wraca w `zmiany` po odpowiedzi osoby |
|---|---|---|
| `brak pola` | brakujące pole | to pole w postaci ze schematu |
| `jednostka dystansu`, `jednostka tempa`, `jednostka prędkości` | pole z liczbą | to samo pole z jednostką |
| `zapis czasu` | `czas` | jedna z `propozycje[].wartosc` („46 min 40 s” albo „46,40 min”) albo czas podany od nowa |
| `czas`, `tempo` (sekundy powyżej 59) | pole | poprawiona wartość |
| `zakres tempa`, `zakres dystansu`, `zakres przewyższenia` | pole | poprawiona wartość |
| `sprzeczne dane` | — | nowe pełne wywołanie |

Model pyta słowami z `opis` (może je wygładzić, bez dodawania liczb) i po odpowiedzi woła `kalkulator_dopowiedz` z wątkiem tamtego wyniku.
`sprawdzWypowiedz(wypowiedz, wynik)` działa bez zmian także dla wyników dopowiedzeń.

## 7. Zmiany w `jednostki.mjs` (wspólne z wydaniem 1.4.5)

Plik jest w wydaniu, więc zmiana zachowania dotyczy też rozmowy One po przyjęciu przez integratora:

- ESC-01: „10 km w 1 godzinę i 30 sekund” → 1:00:30, 6:03/km (było 1:00:00, 6:00/km).
- ESC-02: „10 km w 46 minut 40” → pytanie, czy 40 to sekundy (było 46:00, 4:36/km).
- LICZ-02: „400 m po 4:30 i 800 m po 5:00” → oba wyniki i suma (było: jeden odcinek).
- Same sekundy, „w godzinę”, „półtorej godziny”, liczebniki słowami, dystans z czasu i tempa.
- Nowy powód pytania: `sekundy bez jednostki`. Nowe rodzaje wyniku `przeliczenie()`: `dwa odcinki`, `dystans z czasu`.

Sprawdzone na prywatnej kopii `9ed3b0cb` z podmienionym samym `jednostki.mjs`: testy rozmów wydania 287 z 288 przed i po (ten sam jeden test World nie przechodzi
w obu przebiegach), macierz 1.4.5 (105 przypadków) 95 → 102.

## 8. Czego tu nie ma

- Osobowości, pamięci rozmów, sterownika głosowego, modelu językowego, wywołań sieciowych.
- Zmian w `one/czeslaw/`, w silnikach One i w `wieslaw-lab/`. Podłączenie w One Button wykonuje Cloud III, integrację Klaudiusz I.
