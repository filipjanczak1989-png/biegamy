# Zawyżanie dystansu ze śladu GPX przy szumie GPS

Dotyczy `one/przebieg.mjs` (nie zmieniony). Tylko gdy plik nie ma dystansu z urządzenia: GPX zawsze, TCX bez `DistanceMeters`. FIT i natywny bieg nie są dotknięte.

## Przyczyna

Czytnik sumuje odległości między kolejnymi odczytami. Błąd odczytu nie znosi się, tylko dokłada: krok długości L z niezależnym błędem σ na odczyt jest średnio dłuższy o σ²/L, czyli względnie o **(σ/L)²**. Im wolniej i im gęściej zapis, tym gorzej.

| Ruch, odczyt co 1 s | σ = 0,5 m | σ = 1 m | σ = 1,5 m | σ = 3 m |
| --- | --- | --- | --- | --- |
| marsz 1,4 m/s | +14% | +56% | +110% | +290% |
| trucht 2,8 m/s | +3% | +14% | +32% | +110% |
| bieg 4,0 m/s | +1% | +6% | +15% | +60% |

Wzór a pomiar na czytniku: trucht i σ = 1 m: 12,8% i 13,5%; bieg i σ = 1,5 m: 14,1% i 14,8%. Przy odczycie co 5 s ten sam szum daje już tylko 0–4%. Szum skorelowany (błąd płynie powoli, bliżej prawdziwego odbiornika) o wielkości 3 m daje 2–26%.

## Reprodukcja

```bash
node one/mapy/odbior/szum-gpx.mjs
```

72 próby: trzy kształty (miasto, stadion, serpentyny), trzy prędkości, szum biały i skorelowany, odczyt co 1 i 5 s. Test: `mapy.test.mjs`, „szum GPX”.

## Propozycja

Łatka: `przebieg-dystans-sladu.patch` (jedna funkcja i trzy linie w `przebieg()`).

1. Zmierz szum w samym śladzie. Przy ruchu po gładkiej drodze druga różnica położeń to prawie sam błąd odbiornika; mediana jej kwadratu oddaje σ z dokładnością do kilku procent (zadane 0,5 / 1 / 1,5 / 3 m, zmierzone 0,50 / 0,99 / 1,49 / 2,98 m).
2. Jeżeli (σ/krok)² nie przekracza 3%, nie rób nic. Czysty ślad (zegarek, który sam filtruje) zostaje co do metra taki jak dziś.
3. W przeciwnym razie licz drogę z położeń uśrednionych w oknie ±3 s i dopisz uwagę z wielkością szumu.

| Wariant | Najgorszy błąd | Średni błąd |
| --- | --- | --- |
| czytnik dziś | 290% | 36,6% |
| próg 5 m (licznik rusza po odejściu o 5 m) | 194% | 16,8% |
| wygładzanie zawsze | 12% | 2,0% |
| **wygładzanie tylko przy zmierzonym szumie (łatka)** | 12% | 1,9% |

Najgorszy przypadek łatki to marsz przy szumie skorelowanym 6 m. Koszt: na zaszumionym śladzie ostre zakręty są ścinane o 1–2,4% (serpentyny przy 4 m/s).

Sprawdzone na kopii: z łatką `one/przebieg.test.mjs` przechodzi 17 z 17, bez zmiany oczekiwań.

## Czego to nie rozstrzyga

- Szum jest zmyślony. Prawdziwe zegarki filtrują położenie przed zapisem, więc ich pliki GPX zwykle mają mały szum biały i łatka ich nie ruszy. Problem dotyczy głównie surowych zapisów z telefonów.
- To nie jest drugi silnik GPS. Natywny bieg liczy `native-run/wzorzec/silnik.mjs`; moduł map bierze dystans z `przebieg.mjs` i sam go nie poprawia.
- Decyzja należy do właściciela `przebieg.mjs`.
