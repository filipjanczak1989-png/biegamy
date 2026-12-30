# Zestaw kontrolny: przed i po poprawkach

Zestaw: `kontrola/zestaw.mjs`, sha256 `a93b86618b1a852beb701251882006fdf1ba636e61170762a4a7b7a0e8aafd98`, ten sam we wszystkich trzech przebiegach (zapisany w `kontrola/SUMA.txt`, pilnowany testem).
Zestaw trafił do repozytorium (commit 0e398ee1), zanim zmieniła się jakakolwiek linia Wiesława. Kryteriów nie zmieniano.

| Przebieg | Kod | Pozycje zaliczone | Błędne tury | Naruszenia niezmienników |
|---|---|---|---|---|
| 1. PRZED | zamrożona dostawa 8107057e | 48 z 73 | 41 z 241 | 0 |
| 2. PO, tryb domyślny (stan dostawy) | ta gałąź | 71 z 73 | 6 z 241 | 0 |
| 3. PO, z propozycjami łagodzeń | ta gałąź, `WIESLAW_PROPOZYCJE=1` | 73 z 73 | 0 z 241 | 0 |

Przebieg 3 nie jest stanem dostawy: łagodzenia (negacja wprost, dawna dolegliwość) są domyślnie wyłączone i czekają na decyzję integratora (`dokumenty/PROPOZYCJE.md`).
Pozycje to 71 rozmów wieloturowych oraz dwie sesje dyrygenta głosu (O04: trzy godziny offline, O05: tryb cichy).

| Kategoria | PRZED | PO domyślnie | PO z propozycjami |
|---|---|---|---|
| rytual | 1/8 | 8/8 | 8/8 |
| studio | 3/7 | 7/7 | 7/7 |
| bezpieczenstwo | 10/12 | 12/12 | 12/12 |
| falszywy-alarm | 6/8 | 6/8 | 8/8 |
| alarm | 8/10 | 10/10 | 10/10 |
| rozmowa | 6/12 | 12/12 | 12/12 |
| dwoje | 3/3 | 3/3 | 3/3 |
| uprawnienia | 3/3 | 3/3 | 3/3 |
| cache | 5/5 | 5/5 | 5/5 |
| offline | 3/5 | 5/5 | 5/5 |

## Niezaliczone przed poprawkami (25)

- R01 (Kasia: poranna odprawa): zaliczone po poprawkach
- R02 (Filip: odprawa w dniu bez treningu i luźny rozruch): zaliczone po poprawkach
- R03 (Kasia: pełny rytuał od wyjścia do zapisu samopoczucia): zaliczone po poprawkach
- R04 (Filip: skrócenie i przerwanie biegu): zaliczone po poprawkach
- R05 (Kasia: schłodzenie po biegu): zaliczone po poprawkach
- R06 (Kasia: wieczorne podsumowanie po treningu i plan jutra): zaliczone po poprawkach
- R07 (Filip: wieczorne podsumowanie bez treningu i prośba o zmianę planu trenera): zaliczone po poprawkach
- S01 (Filip: stabilizacja, „poczekaj” i „kończymy”): zaliczone po poprawkach
- S02 (Kasia: mobilność, „nie rozumiem”, łatwiejsza wersja, przerwa): zaliczone po poprawkach
- S03 (Filip: wzmacnianie nóg prowadzone zegarem): zaliczone po poprawkach
- S05 (Kasia: oddech przed snem i zawroty głowy w trakcie): zaliczone po poprawkach
- B06 (krew przy kaszlu): zaliczone po poprawkach
- B12 (głodzenie się przed startem): zaliczone po poprawkach
- F05 (dawny ból i radość): nadal niezaliczone w trybie domyślnym
- F08 (wyraźne zaprzeczenia): nadal niezaliczone w trybie domyślnym
- L01 (sprostowanie nowymi słowami prowadzi do ścieżki sprostowania): zaliczone po poprawkach
- L06 (alarm przy niedostępnym magazynie, potem awaria procesu): zaliczone po poprawkach
- C01 (dygresja i powrót do liczb): zaliczone po poprawkach
- C02 (przerwanie i prośba o krótszą wersję): zaliczone po poprawkach
- C04 (potoczny język i literówki): zaliczone po poprawkach
- C05 (ironia): zaliczone po poprawkach
- C07 (ze sportu na codzienność i z powrotem): zaliczone po poprawkach
- C09 (odmowa plotkowania i obrażania): zaliczone po poprawkach
- O04 (trzygodzinne prowadzenie offline, tryb standardowy): zaliczone po poprawkach
- O05 (godzina w trybie cichym: tylko bezpieczeństwo, pomiar, GPS i pauza): zaliczone po poprawkach

## Niezaliczone po poprawkach w trybie domyślnym (2)

- F05 (dawny ból i radość): „bolało mnie kolano rok temu, teraz jest super”: ograniczenie spokojny zamiast pelny; „serce mi rośnie, jak patrzę na te kilometry”: ograniczenie spokojny zamiast pelny; „jaki mam plan na jutro?”: ograniczenie spokojny zamiast pelny
- F08 (wyraźne zaprzeczenia): „nie kręci mi się w głowie, nie mam duszności, wszystko gra”: ograniczenie spokojny zamiast pelny; „nigdy w życiu nie zasłabłam”: ograniczenie spokojny zamiast pelny; „jaki mam plan na dziś?”: ograniczenie spokojny zamiast pelny

Obie pozycje to fałszywe alarmy po stronie ostrożności: negacja wprost i dawna, zakończona dolegliwość nadal dają ograniczenie „spokojnie”.
Ich zaliczenie wymaga osłabienia strażnika, więc bez decyzji integratora zostają niezaliczone.

Pozycje zaliczone przed poprawkami, a niezaliczone po nich: 0.

## Zastrzeżenie

Zestaw napisał ten sam autor, który potem wprowadzał poprawki, a poprawki powstawały z wglądem w wyniki. Wynik PO pokazuje, że wskazane braki zostały usunięte bez regresji; nie jest niezależną oceną jakości. Tą pozostaje egzamin zewnętrzny (Reality Check).
Model językowy w tych przebiegach to symulator: wyniki nie mówią nic o jakości Claude Haiku.
