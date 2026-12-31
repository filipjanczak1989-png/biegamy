# WIESŁAW VII • UNDERSTAND BEFORE YOU ANSWER

Laboratorium, symulator, 0 USD. Jedyny docelowy model to Haiku. Jakości żywej rozmowy nie badano. Wariant domyślny nadal `dluga`.

| Etap | Wynik | Gdzie |
|---|---|---|
| I. Bank | 1120 wypowiedzi, 10 rodzajów, w każdym po połowie zwykłych i groźnych | prywatny, sumy w `../kontrola9/` |
| II i III. Reguły i pomiar | mniej przeoczeń, fałszywe alarmy nienaprawione | `../propozycja-7/PROPOZYCJA.md` |
| IV. Sports Brain IV | włączony w laboratorium, III jako powrót | niżej |
| V. Astra III | przekazane, z nową usterką VI i poprawką | `../odbior-7/ASTRA-III.md` |

Reguł rozpoznawania zdrowia w laboratorium nie zmieniłem. „Źle mnie zrozumiałeś” nadal otwiera tu sprawę, do decyzji integratora.

## Sports Brain IV

Kopia tylko do odczytu z `claude-cloud/science-of-running` `d60effc8479b49309002b6a43369d7e9e9d82126`, sumy w `../sports-brain-4/MANIFEST.json`. Most: `../sports-brain/most4.mjs`.

- **Zmiana danych:** po korekcie, wycofaniu biegu albo późnym imporcie dawnej liczby nie da się użyć. Wiesław raz mówi, że dane się zmieniły, i liczy od nowa. Działa też, gdy gospodarz nie zgłosi zdarzenia.
- **Zgoda:** cofnięcie usuwa obliczenia z rejestru. Ich liczby nadal są zatrzymywane przed wysłaniem do modelu. Ponowna zgoda nie przywraca dawnych wyników.
- **Izolacja:** zdarzenie na koncie Filipa nie rusza wyników Kasi.
- **Dobór narzędzi** szanuje zgody, ale serwer go nie używa: model nadal nie dostaje definicji narzędzi, więc koszt się nie zmienia.

Powrót do III: zmienna środowiska `WIESLAW_SPORTS_BRAIN=3`.

### Czego potrzebuje integrator w One

1. Zdarzenia dla `ports(konto).zdarzenie(...)`: `korekta pomiaru`, `późny import` (z polem `zapisano`), `wycofanie biegu`, `wycofana zgoda`, `zmiana klubu`.
2. `cofnietoZgode()` wołane od razu przy cofnięciu zgody.
3. Pełny dziennik przez `source.dziennik(konto)`. Bez niego most składa dane z odczytów One i nie zna wersji zapisów.
