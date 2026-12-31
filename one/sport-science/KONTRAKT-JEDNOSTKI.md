> **Zapis historyczny.** To raport z tamtego etapu, a nie instrukcja. Stan obecny: `MAPA-SILNIKA-SPORTOWEGO.md`.

# Jednostki odcinka: kontrakt i integracja (RC XVII-03–05)

Kontrakt `biegamy-jednostki-odcinka-v1`, moduł `jednostki.mjs`. Czyta z pytania dystans i tempo w dowolnych jednostkach i liczy wyłącznie przez `portObliczen` (kontrakt `wieslaw-port-obliczen-v1`). Bez danych osoby, bez zdrowia, bez zmian w silniku rozmów.

## Trzy ustalenia

| Ustalenie | Wydanie 1.4.4 | Z modułem |
|---|---|---|
| XVII-03: 400 m przy 8:00 na milę | „400 m w tempie 8:00/km to 3:12.” | „400 m w tempie 8:00/milę (4:58/km) to 1:59.” |
| XVII-04: po 800 m przy 4:30/km dopowiedzenie „A w tempie 4:75?” | liczy 5:15/km i nadpisuje wątek | pyta o tempo; 800 m i 4:30/km zostają |
| XVII-05: 1,05 km; 1,609 km; półmaraton; maraton | „1,1 km … to 5:15”, „1,6 km … to 8:03”, brak odpowiedzi | „1,05 km”, „1,609 km”, „półmaraton (21,0975 km)”, „maraton (42,195 km)” |

Przy okazji znalezione w 1.4.4 (te same przyczyny):

- „1 mila i 200 m przy 5:00/km” → „200 m … to 1:00” (mila znika bez słowa).
- „5 okrążeń po 200 m w tempie 4:00/km” → „200 m … to 0:48”.
- „5 km przy 8:00 na godzinę” → „5 km w tempie 8:00/km to 40:00”.

## Wejście i wyjście

```js
import {odcinek} from './jednostki.mjs'
odcinek(tekst, {byl, port})   // byl: pole watek poprzedniego wyniku albo null; port: portObliczen
```

| Stan | Pola | Znaczenie |
|---|---|---|
| `policzone` | `metry`, `tempoS` (s/km, niezaokrąglone), `sekundy` (niezaokrąglone), `wejscie`, `pokazane {dystans, tempo, czas}`, `zdanie`, `watek`, `zrodlo` | wynik z portu |
| `dopytaj` | `co`, `zapis`, `zdanie`, `watek` | pytanie zwrotne; `watek` jest dokładnie tym, co weszło |
| `null` | | pytanie nie jest o odcinek (własny bieg, plan, rekord) |

Powody pytania (`co`): `tempo` (sekundy ponad 59), `jednostka tempa`, `jednostka prędkości` (bieżnia albo „prędkość 12” bez jednostki), `jednostka dystansu` (jardy, stopy, kilogramy), `zakres tempa` (poza 2:00–20:00/km), `zakres dystansu` (poza 10 m–300 km), `brak tempa`, `brak dystansu`.

## Jednostki

| Rodzaj | Zapisy | Przeliczenie |
|---|---|---|
| Dystans | m, km, mi / mila / mile / mili / mil, okrążenie (400 m albo „po 200 m”), półmaraton, maraton | mila 1609,344 m; części sumują się („1 mila i 200 m”) |
| Tempo | /km, na milę, /mi, min/mi, na 100 m, s na 100 m, na okrążenie | `tempoNaKm`, `tempoOdcinka` |
| Prędkość | km/h, mph, m/s | `tempoOdcinka({metry: v × jednostka, sekundy: 3600})` |
| Bez jednostki | „w tempie 4:30” | min/km, jak dotąd |

## Zaokrąglenia i spójność

1. Czas zaokrąglany raz, do sekundy, z niezaokrąglonego tempa: 400 × 298,258 / 1000 = 119,3 s → 1:59.
2. Tempo w nawiasie („4:58/km”) jest tylko do pokazania. Obok stoi zapis człowieka („8:00/milę”), który niesie dokładną wartość.
3. Dystans pokazany do metra; półmaraton do dziesiątej części metra. Próba sprawdza, że dystans i tempo przeczytane z gotowego zdania dają czas z tego zdania.
4. Mila jest liczona jako 1609,344 m i pokazana jako „1 mila (1,609 km)”.

## Integracja: propozycja dla Cloud III i Klaudiusza I

Plik `propozycja-rc17-jednostki.patch` (do `e770292384c13fb8a69a72b2d4702ec649bf8480`). Nie nałożyłem go na żadną wspólną gałąź. Zmienia:

| Plik | Zmiana |
|---|---|
| `one/czeslaw/watek.mjs` | `odcinekZ` najpierw pyta `odcinekObcy(t, byl, portObliczen)`; gdy ten odda `undefined`, działa dotychczasowy czytnik (3 wiersze) |
| `one/czeslaw/rachunek.mjs` | `czasOdcinka` oddaje zdanie modułu, gdy odcinek z niego pochodzi; `odcinka()` pokazuje dystans dokładnie; tempo po dopowiedzeniu zaokrąglone do sekundy (4 wiersze) |
| `one/czeslaw.test.mjs` | dwa wpisy w liście wspólnych obliczeń strażnika budowy (`watek.mjs`, `rachunek.mjs` → `../sport-science/jednostki.mjs`) |

`odcinekObcy` bierze tylko to, czego dotychczasowy czytnik nie zna albo czyta źle: mile, prędkości, bieżnię, tempo na 100 m i okrążenie, okrążenia, złe jednostki, półmaraton i maraton z tempem oraz dopowiedzenie z niemożliwym tempem. Metry, kilometry, tempo na kilometr, dyktowanie i dopowiedzenia zostają przy `odcinekZ`.

Wymaga katalogu `one/sport-science/` z plikiem `jednostki.mjs` (plik nie ma importów).

### Sprawdzenie na kopii wydania z nałożoną łatką

| Próba | Wynik |
|---|---|
| Rozmowa na silniku wydania (`odbior/rozmowa-rc17.mjs`, 30 pytań, w tym kryteria S01–S06 Cloud III) | 30 z 30 |
| Testy Wiesława z wydania (`czeslaw*.test.mjs`, `alpha-rozmowa`, `wieslaw*`, `wspolne-one`) | 307 z 308 |
| Jedyny czerwony: „wynik z World: liczby z zapisu gry…” | pada tak samo na nietkniętym wydaniu w tym środowisku (503), nie dotyczy łatki |
| Próby modułu (`jednostki.test.mjs`) | 11 z 11 |

Uruchomienie rozmowy: `KOPIA=<katalog wydania z łatką> node --test one/sport-science/odbior/rozmowa-rc17.mjs`.

## Rozszerzenie 1.4.5 (Every Number Matters)

Kontrakt zostaje `biegamy-jednostki-odcinka-v1`: doszły dwie funkcje i jeden powód pytania, nic nie zmieniło znaczenia.

| Funkcja | Co robi | Czego nie czyta |
|---|---|---|
| `przeliczenie(tekst,{port})` | Tempo z dystansu i czasu („5 mil w 40:00”, „4257 m w 21:17”), tempo i prędkość w innych jednostkach („12 km/h to jakie tempo?”), dystans w innych jednostkach („5 mil to ile kilometrów?”). Zwraca `policzone` ze zdaniem, `dopytaj` z powodem albo `null`. | Wątku, ostatniego treningu, planu, rekordów. Funkcja ma jeden argument z tekstem i nie przyjmuje danych osoby. |
| `tempoTreningu({metry,czas,ruch},{port})` | Tempo całkowite i tempo w ruchu jednego treningu. Stan `pełny`, `niepełny` albo `brak`, lista `braki` z nazwanym powodem, zdanie. Brak liczby to `null`, nigdy zero ani kopia drugiego tempa. | Niczego poza trzema liczbami. |

Nowy powód pytania: `czas`, gdy czas trwania ma minuty albo sekundy powyżej 59 („1:75”, „46:75”, „3:75:00”). Wydanie 1.4.4 przelicza taki zapis po cichu (1:75 jako 2:15).

`przeliczenie` zwraca `null`, czyli oddaje pytanie dotychczasowym regułom One, gdy:

- dystans jest w metrach albo kilometrach, mieści się w jednym miejscu po przecinku i czas jest poprawny („10 km w 46:40” liczy dalej reguła `samoTempo`);
- w zdaniu pada słowo o własnym biegu, planie albo zapisie („wczoraj”, „ostatni”, „rekord”, „przebiegłem”, „plan”, „dodaj”; pełna lista w `NIE_O_ODCINKU`);
- dystans tylko pada w zdaniu, bez pytania o przeliczenie („opowiedz mi coś o maratonie”).

`odcinekObcy` zwraca `undefined`, gdy pytanie jest przeliczeniem, więc przeliczenie nie zapisuje się w wątku i nie zmienia poprzedniego odcinka.

Łatka urosła o jedną regułę w `one/czeslaw/rachunek.mjs`: `przelicz` stoi pierwsza w `REGULY`, przed `czasOdcinka`. Macierz, BEFORE/AFTER i tabela niepełnych pomiarów: `RAPORT-1.4.5-EVERY-NUMBER-MATTERS.md`. Brak LAP w FIT: `REKOMENDACJA-BRAK-LAP.md`.

Do decyzji Cloud III: brzmienie dziesięciu zdań z pytaniem (`PYTANIA` w module) i zdań wyniku; kolejność reguły `przelicz` względem reguł bezpieczeństwa (w próbach idzie po nich, bo `rachunek` jest wołany z `wprost.mjs`, a tego nie zmieniałem).

## Poprawka po Januszu X: czas słowami

„10 km w 46 minut i 40 sekund” było czytane jako 46:00 (4:36/km), także przez `przeliczenie` z dostawy `7b8c3dae`. Teraz czas słowami niesie wszystkie części: godziny, minuty i sekundy, z „i” albo bez, także zapis 46'40". Pytanie z czasem słowami moduł liczy sam; zapis z dwukropkiem i pełne minuty przy okrągłych kilometrach liczy nadal reguła One.

Dziesiąty powód pytania: `zapis czasu`, gdy czas ma kropkę albo przecinek bez jednostki („w 46.40”). Doszły też potoczne dystanse „dycha” (10 km) i „piątka” (5 km) oraz zdania z czasownikiem bez słowa o dzienniku („Przebiegłem 10 km w 46 minut i 40 sekund, jakie to tempo?”). Zdanie ze słowem „wczoraj”, „ostatni”, „rekord” albo „plan” dalej trafia do reguł One.

Łatka dla silnika rozmów nie zmieniła się. Pełny opis i tabela: `KALKULATOR-WIESLAWA.md`.

### Czego nie zrobiłem

- Pełnej regresji One na kopii z łatką (tylko pliki Wiesława).
- Dyktowanych zapisów mil („osiem minut na milę” słowami): `cyframi()` w `watek.mjs` zamienia słowa na cyfry tylko po „tempie / po / przy”. To praca Cloud III.
- Pozostałych miejsc, które pokazują dystans przez `km()` z jednym miejscem po przecinku (rekordy, starty, wpisy). Zmieniłem tylko odcinek. Lista miejsc: `grep -n "km(" one/czeslaw/*.mjs`.
- Nachylenia bieżni i przeliczeń na tempo „równoważne”.
