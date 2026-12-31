# Zasady pomiaru: do wdrożenia

Dyrektor przyjął cztery zasady 31.12.2026. Ten plik jest dla Klaudiusza I. One 1.4.6 jeszcze tak nie liczy i zamrożony produkt zostaje bez zmian. Wzorcem jest `wedlugZasad` w `pomiary.mjs`, dowody są w `SPORTS-BRAIN-4.md`.

## Zasady

1. **Jeden bieg z kilku urządzeń.** Zostaje pomiar pełniejszy, potem z lepszego źródła (urządzenie, GPS telefonu, wpis ręczny), potem najbliższy środkowemu. Osoba widzi oba i może wybrać inny. Kolejność importu nie ma znaczenia.
2. **Maraton.** Trening od pełnych 42 195 m, bez tolerancji. Oficjalny maraton tylko z wyniku zawodów.
3. **Akcje i nagrody.** W jednym czasie liczy się jeden bieg. Pomiar oznaczony przez osobę jako osobny czeka na organizatora i wchodzi do sumy dopiero po jego zgodzie.
4. **Czas.** Rekordy i klasyfikacje według czasu całkowitego. Czas ruchu tylko do tempa spokojnego biegu.

## Co się zmienia w One

| Miejsce | Dziś | Ma być |
|---|---|---|
| `one/dziennik.mjs`, łączenie pomiarów | zostaje pierwszy | zostaje podpowiedziany, z wyborem osoby |
| `one/akcje.mjs` | każdy wpis uznany za osobny | jeden na czas, reszta czeka na organizatora |
| `one/rekordy.mjs` | próg 42 195 m, czas całkowity | bez zmian |

## Przypadki odbioru

| Dane | Wynik |
|---|---|
| zegarek 42 195 m i telefon 42 192 m, w obu kolejnościach | zostaje zegarek, maraton z treningu: tak |
| te same, osoba wybiera telefon | zostaje telefon, maraton: nie |
| zegarek 42 192 m, telefon 42 195 m | zostaje zegarek, maraton: nie |
| zegarek rozładowany na 35 020 m, telefon 42 260 m | zostaje telefon |
| telefon ze skokiem 45 100 m, zegarek 42 240 m | zostaje zegarek |
| trzy urządzenia po 10 km, dwa oznaczone jako osobne | akcja 10 010 m, dwa czekają |
| te same, organizator uznaje jeden | akcja 20 010 m |
| 10 km rano i 8 km wieczorem | akcja 18 000 m, nic nie czeka |

## Dawne dane

**Decyzja Dyrektora z 31.12.2026: „Przelicz także dawne”.** Nowe zasady obejmują też istniejące rekordy i zakończone akcje. Sposób przeliczenia, wzorzec i skutki: `ZASADY-FAIR-PLAY.md` i `SPORTS-BRAIN-5.md`.

**Decyzja Dyrektora z 31.12.2026: „Wydane nagrody zostają”.** Przeliczenie zmienia miejsca w klasyfikacji, ale nikomu nie odbiera nagrody już wydanej.

## Jeszcze nierozstrzygnięte

- **Nowe osoby na miejscach nagradzanych.** Decyzja nie mówi, czy ktoś, kto wszedł tam dopiero po przeliczeniu, też dostaje nagrodę.
- **Zdobyte kamienie akcji.** Nie wiadomo, czy przeliczenie może je cofnąć.
- **Brak odpowiedzi organizatora.** Proponuję, żeby po zamknięciu akcji sporny pomiar nie wchodził do sumy.
