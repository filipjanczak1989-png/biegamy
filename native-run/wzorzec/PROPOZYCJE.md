# NR-01 — rozbieżności i propozycje do plików, które nie są moje

Niczego z tej listy nie zmieniłem. Wzorzec działa na `native-run-v1` bez tych zmian.

## Rozbieżności wobec v1 (do wiadomości)

| Nr | Co | Jak jest we wzorcu | Wpływ na wektory |
|---|---|---|---|
| R1 | Próg przesunięcia `max(4 m, połowa dokładności)` | to samo, plus trzeci składnik: 8 × zmierzony szum; po 5 s bez ruchu próg × 1,5; ruszenie z postoju wymaga wyjścia poza dokładność | 16/16; próg działa wstecz, więc dystans nie ginie |
| R2 | Skok ponad 12 m/s | odległość pomniejszona o obie dokładności; trzy zgodne odczyty przenoszą ślad | 16/16 |
| R3 | Tempo chwilowe z 30 s | okno kończy się na ostatnim przesunięciu i nie sięga przed postój ani lukę; `null` na postoju | 16/16 |
| R4 | Uwaga o tempie po 10 s | dodatkowo potwierdzenie w oknach 6 s i 4 s | 16/16 |
| R5 | Stan ma dodatkowe pola | `odStartuMs`, `tMs`, `czasRuchuMs`, `nr`, `rodzaj` w listach oraz trzeci klucz wyniku `szczegoly` | kontrakt mówi tylko o polach wymaganych |
| R6 | `sygnal` po zakończeniu | podaje stan sygnału z chwili końca (wektor N13 tego wymaga); `null` w pauzie i po wycofaniu | 16/16 |

## Rozbieżności egzaminu RC XI wobec v1 (do wiadomości)

- Egzamin wymaga, by odczyt z chwili `resume` kończył pauzę; przelicznik egzaminu zapisuje odczyt przed zdarzeniem `wznow`, więc silnik trzymający się samej kolejności dziennika traci jedną sekundę drogi.
  Wzorzec przyjmuje odczyt z tej samej chwili co `wznow` (i co `pauza`). Warto to dopisać do kontraktu (P5).
- Przerwa po restarcie liczy się od ostatniego zdarzenia przed restartem, nie od chwili restartu, której nikt nie zna. Tak robi przelicznik i tak robi wzorzec.
- `healthStop` i zdarzenia ekranu nie trafiają do dziennika v1. Wzorzec traktuje sygnał zdrowotny jako kontekst warstwy głosu (P4).

## Propozycje

| Nr | Do kogo | Propozycja | Po co |
|---|---|---|---|
| P1 | kontrakt | zdarzenie `czujnik {tetno?, kadencja?}` | tętno i kadencja z paska albo zegarka; wzorzec już je liczy, czytnik v1 jeszcze ich nie zna |
| P2 | kontrakt | pole `tPomiaru` w `polozenie` (czas dziennika, w którym odbiornik zmierzył położenie) | odczyty dostarczane paczkami; dziś cała paczka liczy się jak jeden odczyt |
| P3 | kontrakt | rodzaje odcinka `marsz` i `podbieg` | bieg z marszem i podbiegi są dziś zapisywane jako `przerwa` i `praca`; warstwa głosu nie odróżni ich od interwału |
| P4 | kontrakt | zdarzenie `kontekst {rodzaj: "zdrowie" | "samopoczucie"}` | sygnał bezpieczeństwa powinien być w dzienniku, żeby odtworzenie dawało te same wypowiedzi |
| P5 | kontrakt | zdanie w sekcji o pauzie: odczyt z tej samej chwili co `pauza` należy do biegu, a z tej samej co `wznow` zaczyna ślad | jednoznaczność; dziś zależy od kolejności zapisu |
| P6 | kontrakt | wektory NR01–NR15 do zestawu oficjalnego | próg między odczytami, nawroty, okrążenie między odczytami, dryf na postoju, zryw 8 s |
| P7 | kontrakt | pole `jakosc` w stanie (ocena i `metryOgraniczone`) | ekran i raport powinny wiedzieć, że dystans jest w części szacowany albo ze słabych odczytów |
| P8 | integrator | `node --test 'native-run/**/*.test.mjs'` w workflow `testy` | dziś testy `native-run/` nie biegną w CI |
| P9 | integrator | jedna nazwa gałęzi NR-01 | `NATIVE-RUN.md` mówi `claude-cloud/native-run-matematyka`, polecenie Dyrektora `claude-cloud/NR-01-running-engine` |
| P10 | Astra III | stałe silnika w jednym pliku o nazwach z `PROGI` | porównanie dwóch implementacji stała po stałej |
| P11 | Astra III | prędkość z Dopplera (`predkosc`) i krokomierz jako drugie źródło | jedyny sposób na odróżnienie dryfu od wolnego marszu; wzorzec używa dziś `predkosc` tylko do tego, żeby nie ogłosić postoju w ruchu |
