> **Zastąpiony 31.12.2026.** Nie wdrażaj z tego pliku. Obowiązuje `kontrakt-koncowy.json`.

# Kalkulator sportowy Wiesława: kontrakt i integracja

> 1.4.6: kontrakt ma wersję `biegamy-kalkulator-wieslawa-v2`. Doszły `porownaj`, `przewyzszenia`, `ocena_wykonania`, wątek obliczeń i `dopowiedz`; wyniki funkcji z v1 mają te same liczby i dodatkowe pole `watek`. Opis zmian: `KONTRAKT-NARZEDZI-1.4.6.md`.

Dla Klaudiusza I (integracja) i Cloud III (język, Haiku, bezpieczeństwo). Moduł laboratoryjny: `one/sport-science/kalkulator.mjs`, kontrakt `biegamy-kalkulator-wieslawa-v1`.

**Zasada.** Model językowy rozumie pytanie i wybiera funkcję. Każdą liczbę liczy silnik BiegaMy. Model nie dodaje, nie dzieli i nie zaokrągla: przepisuje liczby z pytania do argumentów i mówi pole `zapis` z odpowiedzi.

## Co jest w dostawie

| Plik | Co to jest |
|---|---|
| `kalkulator.mjs` | 15 funkcji, wejście `wywolaj(nazwa, argumenty, {dane, port})`, definicje narzędzi `narzedzia()` |
| `kalkulator-kontrakt.json` | kontrakt czytelny maszynowo: zasady, stany, kształt liczby, schematy wejścia (JSON Schema) |
| `przyklady/kalkulator-przyklady.json` | 23 przykładów: zdanie człowieka, wywołanie, dokładna odpowiedź modułu |
| `kalkulator.test.mjs` | 11 prób granicznych; sprawdza też, że oba pliki JSON są tym, co oddaje moduł |
| `odbior/generuj-kalkulator.mjs` | odtwarza oba pliki JSON |
| `jednostki.mjs` | poprawka czasu słowami (rozbieżność z Januszem X, niżej) |

Kalkulator nie jest nowym silnikiem. Dystans, tempo i czas liczy port obliczeń One (`portObliczen`, kontrakt `wieslaw-port-obliczen-v1`). Międzyczasy ze strategią liczy `one/wyscig.mjs`. Prognozy liczą `one/forma.mjs` i `js/riegel.js`. Statystyki, plan, interwały i obciążenie liczą moduły Science of Running, które stoją na `rodzaje.mjs`, `forma.mjs`, `nauka.mjs` i `rekordy.mjs`. Jedyny nowy rachunek to złożenie tych wyników i sprawdzenie wejścia.

## Rozbieżność z Januszem X: 10 km w 46 minut i 40 sekund

**Przyczyna.** Wydanie 1.4.4 czyta czas zapisany słowami tylko do minut. „46 minut i 40 sekund” staje się 46:00, a wynik to 4:36/km. Zapis „46:40” czytany jest dobrze i daje 4:40/km. Stąd dwie różne odpowiedzi na to samo pytanie. Moja dostawa `7b8c3dae` tego nie naprawiała: przy okrągłych kilometrach oddawała pytanie tej samej regule wydania, a w moim własnym parserze „1 godzina 45 minut i 30 sekund” też traciło sekundy.

**Poprawka.** `jednostki.mjs` czyta teraz godziny, minuty i sekundy słowami oraz zapis 46'40", a pytanie z czasem słowami liczy sam. Zapis „46.40” i „46,40” kończy się pytaniem, bo może znaczyć 46 min 40 s albo 46,4 min.

BEFORE to rozmowa na nietkniętym `e7702923…`, AFTER na prywatnej kopii z łatką `propozycja-rc17-jednostki.patch` (bez zmian od poprzedniej dostawy) i obecnym `jednostki.mjs`.

| Pytanie | BEFORE | | AFTER | |
|---|---|---|---|---|
| 10 km w 46:40 to jakie tempo? | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. | tak | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. | tak |
| 10 km w 46 minut i 40 sekund to jakie tempo? | 46:00 na 10 km to 4:36/km, czyli 13 km/h. | nie | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. | tak |
| 10 km w 46 minut 40 sekund, jakie to tempo? | 46:00 na 10 km to 4:36/km, czyli 13 km/h. | nie | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. | tak |
| 10 km w 46 min 40 s to jakie tempo? | 46:00 na 10 km to 4:36/km, czyli 13 km/h. | nie | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. | tak |
| 10 km w 46 min i 40 sek, ile to min/km? | 46:00 na 10 km to 4:36/km, czyli 13 km/h. | nie | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. | tak |
| 46 minut i 40 sekund na 10 km, jakie tempo? | 46:00 na 10 km to 4:36/km, czyli 13 km/h. | nie | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. | tak |
| 10 km w 0:46:40 to jakie tempo? | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. | tak | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. | tak |
| dycha w 46 minut i 40 sekund to jakie tempo? | 46:00 na 10 km to 4:36/km, czyli 13 km/h. | nie | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. | tak |
| dycha w 46:40 to jakie tempo? | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. | tak | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. | tak |
| Jakie tempo na 10 km w 46 minut i 40 sekund? | 46:00 na 10 km to 4:36/km, czyli 13 km/h. | nie | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. | tak |
| Przebiegłem 10 km w 46 minut i 40 sekund, jakie to tempo? | Uwaga: Żeby podać tempo spokojne, potrzebuję co najmniej trzech biegów oznaczonych jako spokoj… | nie | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. | tak |
| Mam 10 km w 46 minut i 40 sekund. Jakie to tempo? | 46:00 na 10 km to 4:36/km, czyli 13 km/h. | nie | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. | tak |
| a 10 km w 46:40 to jakie tempo? (po „400 m przy 4:30/km”) | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. | tak | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. | tak |
| a 10 km w 46 minut i 40 sekund to jakie tempo? (po „400 m przy 4:30/km”) | 46:00 na 10 km to 4:36/km, czyli 13 km/h. | nie | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. | tak |
| a 10 km w 46 minut i 40 sekund to jakie tempo? (po „400 m przy 4:30/km”) | 46:00 na 10 km to 4:36/km, czyli 13 km/h. | nie | 46:40 na 10 km to 4:40/km, czyli 12,9 km/h. | tak |
| a przy 5:00? (po „400 m przy 4:30/km”) | 400 m w tempie 5:00/km to 2:00. | tak | 400 m w tempie 5:00/km to 2:00. | tak |
| 10 km w 46 minut to jakie tempo? | 46:00 na 10 km to 4:36/km, czyli 13 km/h. | tak | 46:00 na 10 km to 4:36/km, czyli 13 km/h. | tak |
| 10 km w 46.40 to jakie tempo? | Uwaga: Żeby podać tempo spokojne, potrzebuję co najmniej trzech biegów oznaczonych jako spokoj… | nie | „46.40”: chodzi o 46 min 40 s czy o 46,40 min? Podaj czas z dwukropkiem, na przykład 46:40. | tak |
| półmaraton w 1 godzinę 45 minut i 30 sekund to jakie tempo? | 1:45:00 na 21,1 km to 4:59/km, czyli 12,1 km/h. | nie | 1:45:30 na półmaraton (21,0975 km) to 5:00/km, czyli 12 km/h. | tak |
| 5 km w 24 minuty i 5 sekund to jakie tempo? | 24:00 na 5 km to 4:48/km, czyli 12,5 km/h. | nie | 24:05 na 5 km to 4:49/km, czyli 12,5 km/h. | tak |

Grupa J: 5 z 19 przed, 19 z 19 po. Cała macierz (`odbior/macierz-rc17.mjs`): 22 z 88 przed, 88 z 88 po. Testy Wiesława z wydania na kopii z łatką: 307 z 308; ten jeden (wynik z World) pada tak samo bez łatki w tym środowisku.

**Kontekst rozmowy.** Wcześniejszy odcinek w wątku („400 m przy 4:30/km”) nie zmienia wyniku w żadnym zapisie, a po pytaniu o 10 km wątek odcinka zostaje nietknięty („a przy 5:00?” daje 2:00).

**Co zostaje poza łatką**, bo należy do silnika rozmów:

| Pytanie | 1.4.4 i kopia z łatką | Co powinno paść |
|---|---|---|
| „jakie tempo ma mój rekord na 10 km?” na koncie z rekordem 46:40 i ostatnim biegiem 5:38/km | fakty o ostatnim biegu, tempo 5:38/km | 4:40/km (`rekordy` w kalkulatorze) |
| „Jakie mam rekordy życiowe?”, potem „jakie to tempo?” | fakty o ostatnim biegu, tempo 5:38/km | 4:40/km |
| „10 kilometrów w czterdzieści sześć minut i czterdzieści sekund to jakie tempo?” | fakty o ostatnim biegu albo o tempie spokojnym | 4:40/km; zamiana liczebników na cyfry jest w silniku |
| „10 km w 46 minut i 40 sekund to jakie tempo?”, potem „a w 45 minut?” | „Tego nie wiem” | 4:30/km; przeliczenie nie pamięta poprzedniego pytania |

Pierwsze dwa wiersze to druga możliwa przyczyna rozbieżności u Janusza X: pytanie o tempo rekordu dostaje tempo ostatniego treningu.

**Jak kalkulator zamyka tę sprawę pod Haiku.** Czas ma w schemacie dwie postaci: `{"zapis":"46:40"}` przepisany znak w znak albo części `{"minuty":46,"sekundy":40}`. Obie dają 2800 s i 4:40/km. `{"minuty":46}` da 4:36/km, więc opis pola mówi modelowi wprost, żeby czas słowami podawał w częściach i sam nie przeliczał na sekundy. `{"zapis":"46:75"}` i `{"zapis":"46.40"}` kończą się stanem `dopytaj`.

## Funkcje

| Funkcja | Dziennik | Co liczy |
|---|---|---|
| `tempo` | nie | Tempo i prędkość z dystansu i czasu. Przykład: 10 km w 46:40. |
| `czas` | nie | Czas biegu albo odcinka z dystansu i tempa. Przykład: 400 m przy 8:00 na milę. |
| `dystans` | nie | Dystans z czasu i tempa. Przykład: 45 minut po 5:30/km. |
| `przelicz` | nie | Przeliczenie jednostek: dystans (m, km, mile, okrążenia) albo tempo i prędkość (min/km, min/mi, km/h, mph, m/s). Podaj dokładnie jedno pole. |
| `miedzyczasy` | nie | Międzyczasy na dystansie: z czasu końcowego albo z tempa, co zadany odcinek (domyślnie co 1 km). Strategie inne niż równe tempo liczy wyscig.mjs. |
| `okrazenia` | nie | Liczba okrążeń, czas okrążenia i międzyczasy co okrążenie dla dystansu i tempa albo czasu. |
| `interwaly_plan` | nie | Czas odcinków, czas przerw i czas całego treningu z rozpisu interwałów. Trzy osobne liczby. |
| `interwaly_wykonanie` | tak | Wykonane interwały z dziennika: tempo powtórzeń, rozrzut, czasy odcinków, przerw i całości. Bez id i dnia: ostatni trening z odcinkami. |
| `prognoza` | nie | Prognoza wyniku jako przedział, z założeniami. Z wyniku podanego w pytaniu (wynik i cel) albo z dziennika (bez pola wynik; wymaga danych). |
| `plan_wykonanie` | tak | Plan kontra wykonanie w okresie: realizacja jednostek i realizacja dystansu jako dwie osobne liczby, także przy wykonaniu częściowym. |
| `statystyki` | tak | Statystyki okresu: dystans, czas całkowity i w ruchu, tempo całkowite i w ruchu, najdłuższy bieg, obciążenie. Opcjonalnie zmiana wobec poprzedniego okresu tej samej długości. |
| `rekordy` | tak | Rekordy na dystansach z dziennika albo z rejestru rekordów One, z tempem i źródłem. |
| `obciazenie` | tak | Obciążenie treningowe i trendy: 7 dni, 7 dni wobec czterech tygodni, zmęczenie, forma, świeżość, monotonia, trend tempa spokojnych biegów. |
| `tempo_treningu` | nie | Tempo całkowite, tempo w ruchu i postoje jednego treningu, także przy niepełnych albo sprzecznych pomiarach. Z dnia w dzienniku (wymaga danych) albo z podanych pomiarów w metrach i sekundach. |
| `sprawdz_spojnosc` | nie | Sprawdza, czy podany dystans, czas i tempo zgadzają się ze sobą. Przy sprzeczności pokazuje, co wynika z każdej pary. |

Funkcje z dziennikiem czytają dane przekazane przez integratora. Model nie podaje danych osoby w argumentach.

## Wejście

- **Dystans:** `{"wartosc":10,"jednostka":"km"}` (jednostki `m`, `km`, `mi`, `okrazenie`) albo `{"nazwa":"półmaraton"}`. Liczba bez jednostki to `dopytaj`.
- **Czas:** `{"zapis":"46:40"}`, `{"zapis":"1:45:30"}` albo części `{"godziny":1,"minuty":45,"sekundy":30}`.
- **Tempo i prędkość:** `{"zapis":"4:40","jednostka":"min/km"}` (także `min/mi`, `min/100m`, `min/okrazenie`) albo `{"wartosc":12,"jednostka":"km/h"}` (także `mph`, `m/s`, `s/km`). Brak jednostki to `dopytaj`.
- **Okres:** `od` i `do` jako `RRRR-MM-DD` albo `skala` (`dzien`, `tydzien`, `miesiac`, `sezon`, `rok`).

Granice: tempo od 2:00 do 20:00 na kilometr, dystans od 10 m do 300 km. Poza nimi kalkulator pyta, bo najczęściej to pomyłka jednostki.

## Odpowiedź

Każda odpowiedź ma `stan`, `wejscie` (argumenty po sprawdzeniu, z gotowym zapisem), `liczby`, `zalozenia`, `uwagi`, `pytanie` i `zrodloObliczen`. Część ma `tabela` (międzyczasy, powtórzenia, jednostki planu).

Każda liczba:

| Pole | Znaczenie |
|---|---|
| `nazwa` | co to za liczba |
| `wartosc` | wartość dokładna (do 0,001) albo `null` |
| `jednostka` | `s`, `s/km`, `s/mi`, `m`, `mi`, `km/h`, `mph`, `m/s`, `%`, `szt.`, `pkt` i inne z faktów |
| `zapis` | gotowy napis do powiedzenia, zaokrąglony raz od wartości dokładnej |
| `zrodlo` | skąd są dane: liczby z pytania, bieg z dziennika z identyfikatorem i dniem, plan rozliczony przez One |
| `podstawa` | wzór albo reguła, z której powstała liczba |
| `niepewnosc` | `brak`, `zaokrąglenie`, `przedział` (z `od`, `do`, `zapis`), `częściowe dane` (z `pokrycie`) albo `brak liczby` (z powodem) |

Stany:

| Stan | Znaczenie |
|---|---|
| `policzone` | wszystkie liczby są policzone |
| `czesciowe` | część liczb jest, części nie ma; każda brakująca ma powód |
| `dopytaj` | wejście jest niepełne albo niejednoznaczne; pole pytanie mówi, czego brakuje |
| `sprzeczne` | podane liczby nie zgadzają się ze sobą; odpowiedź pokazuje, co z czego wynika |
| `odmowa` | kalkulator celowo nie podaje liczby, bo wynik byłby niewiarygodny; powód stoi przy liczbie |
| `brak danych` | funkcja potrzebuje dziennika albo planu, a ich nie ma, albo nie ma w nich potrzebnego pomiaru |
| `błąd wywołania` | nieznana funkcja albo argumenty niezgodne ze schematem; liczb nie ma |

## Przykłady

Pytanie: „10 km w 46 minut i 40 sekund to jakie tempo?”

```json
{
 "wywolanie": {
  "funkcja": "tempo",
  "argumenty": {
   "dystans": {
    "wartosc": 10,
    "jednostka": "km"
   },
   "czas": {
    "minuty": 46,
    "sekundy": 40
   }
  }
 },
 "odpowiedz": {
  "stan": "policzone",
  "liczby": [
   {
    "nazwa": "tempo",
    "wartosc": 280,
    "jednostka": "s/km",
    "zapis": "4:40/km",
    "zrodlo": "liczby podane w pytaniu",
    "podstawa": "tempo = czas ÷ dystans (2800 s ÷ 10 km)",
    "niepewnosc": {
     "stan": "brak"
    }
   },
   {
    "nazwa": "tempo na milę",
    "wartosc": 450.616,
    "jednostka": "s/mi",
    "zapis": "7:31/milę",
    "zrodlo": "liczby podane w pytaniu",
    "podstawa": "tempo na kilometr × 1,609344",
    "niepewnosc": {
     "stan": "zaokrąglenie",
     "opis": "zapis jest zaokrąglony; wartość dokładna stoi w polu wartosc"
    }
   },
   {
    "nazwa": "prędkość",
    "wartosc": 12.857,
    "jednostka": "km/h",
    "zapis": "12,9 km/h",
    "zrodlo": "liczby podane w pytaniu",
    "podstawa": "3600 ÷ tempo w sekundach na kilometr",
    "niepewnosc": {
     "stan": "zaokrąglenie",
     "opis": "zapis jest zaokrąglony; wartość dokładna stoi w polu wartosc"
    }
   },
   {
    "nazwa": "prędkość w milach",
    "wartosc": 7.989,
    "jednostka": "mph",
    "zapis": "8 mph",
    "zrodlo": "liczby podane w pytaniu",
    "podstawa": "prędkość w km/h ÷ 1,609344",
    "niepewnosc": {
     "stan": "zaokrąglenie",
     "opis": "zapis jest zaokrąglony; wartość dokładna stoi w polu wartosc"
    }
   }
  ],
  "zalozenia": [],
  "pytanie": null
 }
}
```

Pytanie: „Mam 10 km w 46:40. Na ile mogę liczyć w półmaratonie?”

```json
{
 "wywolanie": {
  "funkcja": "prognoza",
  "argumenty": {
   "wynik": {
    "dystans": {
     "wartosc": 10,
     "jednostka": "km"
    },
    "czas": {
     "zapis": "46:40"
    }
   },
   "cel": {
    "nazwa": "półmaraton"
   }
  }
 },
 "odpowiedz": {
  "stan": "policzone",
  "liczby": [
   {
    "nazwa": "prognoza: półmaraton",
    "wartosc": 6251,
    "jednostka": "s",
    "zapis": "1:44:11",
    "zrodlo": "wzór Riegela z wyniku podanego w pytaniu: 10 km w 46:40",
    "podstawa": "czas × (dystans docelowy ÷ dystans wyniku) do potęgi 1,06 i 1,091",
    "niepewnosc": {
     "stan": "przedział",
     "od": 6178,
     "do": 6323,
     "zapis": "1:42:58 – 1:45:23",
     "opis": "wynikiem jest przedział; wartość to jego środek"
    }
   },
   {
    "nazwa": "tempo prognozy",
    "wartosc": 296.267,
    "jednostka": "s/km",
    "zapis": "4:56/km",
    "zrodlo": "wzór Riegela z wyniku podanego w pytaniu: 10 km w 46:40",
    "podstawa": "środek przedziału ÷ dystans docelowy",
    "niepewnosc": {
     "stan": "przedział",
     "od": 292.831,
     "do": 299.704,
     "zapis": "4:53/km – 5:00/km",
     "opis": "tempo z krańców przedziału"
    }
   }
  ],
  "zalozenia": [
   "prognoza jest przedziałem, a nie obietnicą",
   "zakłada trening dopasowany do dystansu, płaską trasę i dobrą pogodę",
   "podany wynik jest świeży i z pełnego wysiłku: moduł tego nie sprawdza"
  ],
  "pytanie": null
 }
}
```

Pytanie: „10 km w 46:75 to jakie tempo?”

```json
{
 "wywolanie": {
  "funkcja": "tempo",
  "argumenty": {
   "dystans": {
    "wartosc": 10,
    "jednostka": "km"
   },
   "czas": {
    "zapis": "46:75"
   }
  }
 },
 "odpowiedz": {
  "stan": "dopytaj",
  "liczby": [],
  "pytanie": {
   "co": "czas",
   "opis": "czas: „46:75” ma minuty albo sekundy powyżej 59"
  }
 }
}
```

Pozostałe przykłady w skrócie (pełne odpowiedzi w `przyklady/kalkulator-przyklady.json`):

| Pytanie | Funkcja | Stan | Liczby albo pytanie |
|---|---|---|---|
| 10 km w 46:40 to jakie tempo? | `tempo` | policzone | tempo: 4:40/km; tempo na milę: 7:31/milę; prędkość: 12,9 km/h; prędkość w milach: 8 mph |
| Ile zajmie 400 m przy 8:00 na milę? | `czas` | policzone | czas: 1:59; tempo: 4:58/km |
| Ile zajmie 400 m przy 8:00? | `czas` | dopytaj | tempo: „8:00” bez jednostki; obsługiwane: min/km, min/mi, min/100m, min/okrazenie |
| Ile przebiegnę w 45 minut po 5:30/km? | `dystans` | policzone | dystans: 8,182 km; dystans w milach: 5,084 mi |
| 5 mil to ile kilometrów? | `przelicz` | policzone | dystans: 8,047 km; dystans w milach: 5 mi; okrążenia 400 m: 20,12 |
| 12 km/h to jakie tempo? | `przelicz` | policzone | tempo: 5:00/km; tempo na milę: 8:03/milę; prędkość: 12 km/h; prędkość w milach: 7,5 mph |
| Jakie międzyczasy co 5 km na półmaraton w 1:45:30? | `miedzyczasy` | policzone | tempo średnie: 5:00/km; czas końcowy: 1:45:30; liczba odcinków: 5; ostatni odcinek: 1,0975 km |
| Ile okrążeń stadionu to 3 km i po ile każde, żeby wyszło 12:00? | `okrazenia` | policzone | liczba okrążeń: 7,5; czas okrążenia: 1:36; tempo: 4:00/km; czas całości: 12:00 |
| Ile potrwa 3 × 1000 m po 4:00–4:10/km z minutą przerwy? | `interwaly_plan` | policzone | liczba powtórzeń: 3; dystans odcinków: 3 km; czas odcinków: 12:15 (12:00 – 12:30); liczba przerw: 2 |
| Ile potrwa 3 × 1000 m z minutą przerwy? | `interwaly_plan` | czesciowe | liczba powtórzeń: 3; dystans odcinków: 3 km; czas odcinków: brak; liczba przerw: 2 |
| Jak wyszły moje ostatnie interwały? | `interwaly_wykonanie` | policzone | tempo powtórzeń: 3:35/km; rozrzut tempa powtórzeń: 4,8%; ostatnie powtórzenie wobec pierwszego: +0:10/km; powtórzenia w założonym tempie: 5 |
| Mam 5 km w 22:00. Ile pobiegnę maraton? | `prognoza` | odmowa | prognoza: maraton: brak |
| Na jaki wynik w półmaratonie mogę teraz liczyć? | `prognoza` | policzone | prognoza: półmaraton: 1:24:41 (1:23:42 – 1:25:39) |
| Czy realizuję plan w tym tygodniu? | `plan_wykonanie` | policzone | realizacja jednostek: 100%; realizacja dystansu: 102,6%; jednostki, które minęły: 6; jednostki wykonane: 6 |
| Ile przebiegłem w listopadzie i jak to wygląda wobec października? | `statystyki` | policzone | biegi: 24; dni z treningiem: 28; dystans: 285,506 km; czas całkowity: 23:12:08 |
| Jaki mam rekord na 10 km? | `rekordy` | policzone | rekord: 10 km: 37:56; tempo rekordu: 10 km: 3:47/km |
| Jakie mam obciążenie i czy rośnie? | `obciazenie` | policzone | obciążenie z 7 dni: 1077 pkt; 7 dni wobec średniej 4 tygodni: 1,13 ×; zmęczenie (7 dni): 159,6 pkt/dzień; forma (42 dni): 135,9 pkt/dzień |
| Trening: 10 km, 50:00, czas w ruchu 51:40. Jakie tempo? | `tempo_treningu` | sprzeczne | tempo całkowite: 5:00/km; tempo w ruchu: brak; postoje: brak |
| Trening bez pomiaru czasu w ruchu: 10 km w 50:00. | `tempo_treningu` | czesciowe | tempo całkowite: 5:00/km; tempo w ruchu: brak; postoje: brak |
| Zrobiłem 10 km w 46:40, czyli po 4:36/km, tak? | `sprawdz_spojnosc` | sprzeczne | tempo z dystansu i czasu: 4:40/km; tempo podane: 4:36/km; różnica tempa: +4 s/km; czas, gdyby dystans i tempo były dobre: 46:00 |

## Integracja: Klaudiusz I

1. **Pliki.** Kalkulator potrzebuje z `one/sport-science/`: `kalkulator.mjs`, `jednostki.mjs`, `kontrakt-obliczen.mjs`, `dziennik.mjs`, `statystyki.mjs`, `obciazenie.mjs`, `wydolnosc.mjs`, `odcinki.mjs`, `plan.mjs`. Z One importuje `wyscig.mjs`, `forma.mjs`, `nauka.mjs`, `nauka-okresow.mjs`, `rodzaje.mjs`, `rekordy.mjs`, `js/riegel.js` i wspólne reguły treningów. Niczego nie zapisuje, nie zna sieci, bazy ani zegara.
2. **Wywołanie.** `wywolaj(nazwa, argumenty, {dane, port: portObliczen})`. Z portem wydania pole `zrodloObliczen` ma wartość `one-rachunek`. Bez portu działa wzorzec o tych samych wzorach.
3. **Dane osoby.** `dane = {zapisy, jednostki, treningi, dzis}` w tej samej postaci, którą przyjmuje `daneDlaWieslawa` z `wieslaw.mjs`. Opcjonalnie `rekordy` z rejestru One (`{dystans, metry, czas, dzien, zrodlo}`): wtedy funkcja `rekordy` czyta rejestr zamiast szukać w dzienniku. Tętna, snu i odczuć kalkulator nie czyta.
4. **Strażnik budowy.** Jeśli kalkulator ma być wołany z `one/czeslaw/`, wpis w `OBLICZENIA` w `one/czeslaw.test.mjs` musi wymienić `../sport-science/kalkulator.mjs`. Łatka z poprzedniej dostawy tego nie robi, bo nie podłącza kalkulatora do rozmowy.
5. **Sprawdzenie na wydaniu.** Na prywatnej kopii `e7702923…` z tym katalogiem: próby kalkulatora, jednostek, planu i trenera 44 z 44; 23 przykłady dają identyczne odpowiedzi z portem wzorcowym i z `portObliczen`; `czeslaw.test.mjs` z wydania, ze strażnikiem budowy, 14 z 14. Piąty plik prób, `sport-science.test.mjs`, na kopii się nie ładuje: importuje `one/sports-story/`, którego w wydaniu nie ma. Kalkulator tego katalogu nie potrzebuje.

## Integracja: Cloud III

1. **Narzędzia.** `narzedzia()` oddaje listę `{name, description, input_schema}` z nazwami `kalkulator_<funkcja>`. To gotowe definicje narzędzi dla modelu. Moduł sam niczego nie wysyła i nie był uruchamiany z żadnym modelem: bez płatnych API.
2. **Zasady dla modelu** (są też w `kalkulator-kontrakt.json`, pole `zasady`):
   - Model językowy nie liczy: wybiera funkcję, przepisuje liczby z pytania do argumentów i mówi pole zapis.
   - Zapis czasu i tempa przepisuje się znak w znak; czas słowami idzie w częściach (godziny, minuty, sekundy).
   - Liczba bez jednostki nie jest argumentem: kalkulator odpowie stanem „dopytaj”.
   - Stan inny niż „policzone” nie zawiera liczby do powiedzenia jako wyniku: mówi się pytanie albo powód braku.
   - Przy niepewności „przedział” mówi się przedział, a nie sam środek.
   - Przy niepewności „częściowe dane” mówi się, że liczba obejmuje część biegów.
   - Założenia z pola zalozenia trzeba ujawnić przy prognozie.
   - Funkcje z dane: true czytają dziennik przekazany przez integratora; model nie podaje danych osoby w argumentach.
3. **Stan a zdanie.** `dopytaj`, `sprzeczne`, `odmowa` i `brak danych` niosą `pytanie.opis` albo powód przy liczbie. To surowy opis po polsku, a nie gotowa wypowiedź: brzmienie należy do Cloud III.
4. **Bezpieczeństwo.** Kalkulator nie zna objawów, bólu ani zgód. Kolejność „najpierw bezpieczeństwo, potem liczby” zostaje w silniku rozmów. Funkcja `obciazenie` opisuje objętość treningu i mówi to w założeniach; nie jest oceną zdrowia.
5. **Czego model nie może dostać z kalkulatora.** Rady, oceny, przyczyny. Odpowiedź to liczby z opisem pochodzenia.

## Przypadki graniczne w próbach

- Wszystkie postaci czasu 46:40 dają 280 s/km; sam `minuty: 46` daje 276 s/km.
- 16 wejść niejednoznacznych (sekundy powyżej 59, zapis z kropką, brak jednostki, jardy, tempo poza zakresem) kończy się `dopytaj` bez żadnej liczby.
- Międzyczasy przy równym tempie są identyczne z `wyscig.mjs`; półmaraton co 5 km ma ostatni odcinek 1,0975 km.
- 3 × 1000 m z minutą przerwy bez tempa: 2:00 przerw, brak czasu całości z powodem. Z tempem 4:00–4:10/km: 14:00–14:30.
- Prognoza 10 km 46:40 na półmaraton: 1:42:58–1:45:23, ten sam przedział co `forma.mjs` z tego wyniku w dzienniku. 5 km na maraton: odmowa.
- 5 km z 8 km: 100% jednostek i 62,5% dystansu.
- Czas w ruchu dłuższy od całkowitego: stan `sprzeczne`, tempo całkowite jest, tempa w ruchu nie ma.
- 10 km, 46:40 i 4:36/km: `sprzeczne`, z czasem 46:00 i dystansem 10,145 km, które wynikałyby z pozostałych par.
- Ponad 900 wywołań ze złymi argumentami: żadne nie rzuca wyjątku i żadne nie oddaje liczby.
- Każda liczba z funkcji dziennikowych na czterech syntetycznych zawodnikach ma jednostkę, źródło, podstawę i niepewność.

## Czego nie zrobiłem

- Nie podłączyłem kalkulatora do rozmowy i nie uruchamiałem go z modelem. To praca Cloud III i Klaudiusza I.
- Kalkulator nie czyta tekstu. Rozpoznanie funkcji i przepisanie liczb należy do modelu; reguły tekstowe (`jednostki.mjs`) zostają jako droga bez modelu.
- Rekordy z dziennika to cały bieg na dystansie. Najszybszego fragmentu dłuższego biegu funkcja nie szuka; robi to rejestr One, jeśli integrator go przekaże.
- Międzyczasy ze strategią inną niż równe tempo wymagają pełnych metrów i sekund, bo tak przyjmuje je `wyscig.mjs`. Półmaraton 21 097,5 m ze strategią kończy się błędem wywołania.
- Tętno, sen i odczucia zostają w `daneDlaWieslawa` pod regułami zgód.
- Pełnej regresji One nie uruchamiałem. Dane we wszystkich próbach są syntetyczne.
