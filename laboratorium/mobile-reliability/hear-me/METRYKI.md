# Wyniki dla zamrożonego korpusu

Mniej błędów słów (WER) oznacza lepszy wynik. Kolumny trybów podają WER w procentach. Zgodność całej frazy po normalizacji.

| ASR | WER % | Zwykła | Szybka | Szum | Fraza /60 | Liczby /36 | Dystans /12 | Tempo /12 | 174 /3 | Nie /12 | Nadmiarowe nie /48 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Vosk bezpośrednio | 67.13 | 62.5 | 59.72 | 79.17 | 6 | 17 | 6 | 2 | 1 | 0 | 0 |
| Vosk port One | 68.98 | 61.11 | 63.89 | 81.94 | 6 | 15 | 6 | 1 | 1 | 0 | 0 |
| sherpa + Parakeet INT8 | 37.96 | 27.78 | 34.72 | 51.39 | 16 | 28 | 10 | 11 | 1 | 2 | 0 |
| Parakeet HF | 38.43 | 29.17 | 38.89 | 47.22 | 19 | 27 | 10 | 11 | 1 | 2 | 0 |
| Cohere Nano | 80.09 | 66.67 | 86.11 | 87.5 | 3 | 11 | 2 | 6 | 0 | 3 | 3 |

| ASR | Pliki MiB | Start s | p50 ms | p95 ms | RSS MiB | CPU s | CPU % | RTF | Powtórzone po restarcie /4 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Vosk bezpośrednio | 91.2 | 2.206 | 1471.2 | 2113.0 | 267.2 | 74.0 | 82 | 0.869 | 4 |
| Vosk port One | 91.2 | 2.396 | 1296.3 | 2024.2 | 265.1 | 67.39 | 84 | 0.772 | 4 |
| sherpa + Parakeet INT8 | 640.5 | 3.813 | 322.4 | 692.2 | 891.8 | 39.74 | 192 | 0.198 | 4 |
| Parakeet HF | 2393.2 | 6.949 | 1135.3 | 1758.1 | 2894.1 | 143.57 | 191 | 0.721 | 4 |
| Cohere Nano | 873.2 | 11.395 | 1205.1 | 1801.1 | 3142.6 | 115.66 | 151 | 0.731 | 4 |

| ASR | Cisza | Ucięte „nie kończ treningu” | Koniec przerwy | Został jeden kilometr | Zwolnij | Zakończ trening |
|---|---|---|---|---|---|---|
| Vosk bezpośrednio | ∅ | ∅ | to nie się | został jeden kilometr | no i | to trochę i |
| Vosk port One | ∅ | ∅ | to nie się | został jeden kilometr | no i | to trochę i |
| sherpa + Parakeet INT8 | ∅ | Yeah. | Koniec przerwy. | Został jeden kilometr. | ∅ | Zakończ trening. |
| Parakeet HF | ∅ | Yeah chrome. | Koniec przerwy. | Został jeden kilometr. | Small yeah. | Zakończ trening. |
| Cohere Nano | ∅ | Nie, nie. | Koniec Kerwy | Został jeden kilometer. | Zwolnie. | Na koniec training. |

∅ oznacza pusty wynik. Szczegóły metody i zastrzeżenia w README.md.

ASTRA CLOUD III — OPERATION HEAR ME — SPEAK TO ME
