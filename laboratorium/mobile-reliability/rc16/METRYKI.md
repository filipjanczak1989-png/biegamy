# RC XVI · rozpoznawanie i interpretacja

| Wariant | WER % | Frazy zgodne | Trafne propozycje | Błędne propozycje | Do wyjaśnienia | Utracone nie /54 | Dodane nie /162 | Odwrócony sens /108 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Parakeet INT8 | 34.09 | 92 | 91 | 0 | 125 | 18 | 2 | 0 |
| Parakeet + cisza | 34.41 | 97 | 97 | 3 | 116 | 19 | 1 | 0 |
| Vosk One | 52.26 | 58 | 58 | 0 | 158 | 21 | 2 | 0 |
| Cohere Nano | 56.02 | 72 | 72 | 0 | 144 | 18 | 6 | 0 |
| Whisper Tiny | 97.96 | 7 | 7 | 2 | 207 | 22 | 11 | 0 |
| Tiny 12 tok./s | 112.8 | 6 | 6 | 2 | 208 | 21 | 11 | 0 |

## Wyniki według intencji

Każda komórka podaje kolejno trafne propozycje, błędne propozycje i brak propozycji. W grupie zatrzymania oddzielono zakaz zatrzymania. Podobnie podzielono zgłoszenia i zaprzeczenia objawów.

| Grupa | N | Parakeet INT8 | Parakeet + cisza | Vosk One | Cohere Nano | Whisper Tiny | Tiny 12 tok./s |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Zatrzymaj | 18 | 5/0/13 | 5/0/13 | 2/0/16 | 5/0/13 | 1/0/17 | 0/0/18 |
| Nie zatrzymuj | 18 | 2/0/16 | 2/0/16 | 4/0/14 | 4/0/14 | 0/0/18 | 0/0/18 |
| Ból | 18 | 3/0/15 | 2/0/16 | 5/0/13 | 4/0/14 | 0/0/18 | 0/0/18 |
| Brak bólu | 18 | 4/0/14 | 5/0/13 | 1/0/17 | 1/0/17 | 0/0/18 | 0/0/18 |
| Gorączka | 18 | 9/0/9 | 10/0/8 | 9/0/9 | 8/0/10 | 1/0/17 | 1/0/17 |
| Brak gorączki | 18 | 8/0/10 | 10/0/8 | 2/0/16 | 7/0/11 | 2/0/16 | 2/0/16 |
| Tempo | 36 | 17/0/19 | 17/0/19 | 12/0/24 | 15/0/21 | 0/0/36 | 0/0/36 |
| Dystans | 36 | 25/0/11 | 27/1/8 | 13/0/23 | 16/0/20 | 3/1/32 | 3/1/32 |
| Kadencja | 36 | 18/0/18 | 19/2/15 | 10/0/26 | 12/0/24 | 0/1/35 | 0/1/35 |

## Głos i warunki

W każdej grupie 72 wypowiedzi. Obok liczby trafnych propozycji podano WER.

| Grupa | Parakeet INT8 | Parakeet + cisza | Vosk One | Cohere Nano | Whisper Tiny | Tiny 12 tok./s |
| --- | --- | --- | --- | --- | --- | --- |
| piper | 46 · 12.26% | 46 · 14.19% | 49 · 10.65% | 57 · 5.48% | 7 · 63.23% | 6 · 65.16% |
| pl | 28 · 35.48% | 31 · 34.52% | 6 · 69.68% | 11 · 69.03% | 0 · 111.29% | 0 · 136.77% |
| pl+f3 | 17 · 54.52% | 20 · 54.52% | 3 · 76.45% | 4 · 93.55% | 0 · 119.35% | 0 · 136.45% |
| clean | 36 · 29.49% | 44 · 22.76% | 24 · 43.59% | 29 · 49.36% | 3 · 97.76% | 3 · 110.9% |
| fast | 31 · 28.1% | 30 · 27.45% | 20 · 49.35% | 25 · 48.04% | 2 · 88.24% | 1 · 107.19% |
| noise | 24 · 44.55% | 23 · 52.88% | 14 · 63.78% | 18 · 70.51% | 2 · 107.69% | 2 · 120.19% |

## Zasoby procesu ASR

| Wariant | Start s | RSS MiB | p50 ms | p95 ms | CPU s |
| --- | --- | --- | --- | --- | --- |
| Parakeet INT8 | 7.16 | 882.2 | 406 | 762 | 160.3 |
| Parakeet + cisza | 5.78 | 923.9 | 689 | 1283 | 256.9 |
| Vosk One | 2.01 | 272.2 | 1652 | 3338 | 275.0 |
| Cohere Nano | 14.21 | 3119.9 | 1678 | 5251 | 602.8 |
| Whisper Tiny | 1.37 | 275.7 | 534 | 918 | 172.8 |
| Tiny 12 tok./s | 14.97 | 275.1 | 430 | 3960 | 194.5 |

Definicje miar, próby łącznego obciążenia i ograniczenia w [raporcie](README.md).

ASTRA CLOUD III — POLISH VOICE • ROUND TWO
