# Koszt rozmowy i koszt ochrony

**To szacunek ze znaków prawdziwych zapytań, bez jednego wywołania modelu.** Odtworzenie: `node ochrona-9/koszty.mjs`. Dane: `wyniki/koszty.json`.

Założenia: Haiku 5.5 po 0,10 USD za milion tokenów wejścia i 0,50 USD wyjścia (cennik sprawdzony 31.12.2026), 2,2 znaku na token, tura co 40 s, 20 tokenów odpowiedzi czytnika, każda tura idzie też do modelu rozmowy, wariant rozmowy `dluga`. Prawdziwą liczbę da dopiero `usage` z API.

## Jedna rozmowa, 15 minut (23 tury)

| Tury do czytnika | Odczytów | Rozmowa, USD | Ochrona, USD | Ochrona jako % rozmowy | Razem, USD |
|---|---|---|---|---|---|
| 25% | 5 | 0,00747 | 0,00063 | 8,5% | 0,00810 |
| 50% | 11 | 0,00747 | 0,00142 | 19,0% | 0,00889 |
| 75% | 17 | 0,00747 | 0,00221 | 29,6% | 0,00968 |
| 100% | 23 | 0,00747 | 0,00300 | 40,2% | 0,01048 |

## Miesiąc: jedna taka rozmowa dziennie na osobę, USD

| Osób | Rozmowa | Ochrona 25% | 50% | 75% | 100% |
|---|---|---|---|---|---|
| 2 | 0,45 | 0,04 | 0,09 | 0,13 | 0,18 |
| 10 | 2,24 | 0,19 | 0,43 | 0,66 | 0,90 |
| 100 | 22,42 | 1,90 | 4,27 | 6,64 | 9,01 |
| 500 | 112,08 | 9,48 | 21,33 | 33,18 | 45,05 |
| 1000 | 224,16 | 18,96 | 42,66 | 66,36 | 90,09 |

Rozmowy 5, 30 i 60 minut są w `wyniki/koszty.json`. Ochrona przy 100% to tam 37–43% kosztu rozmowy.

- **1000 odczytów:** 0,131 USD (umowa v2), 0,135 USD (v1).
- **Z pamięcią podręczną dostawcy (prognoza):** 0,033 USD za 1000 odczytów. Od YOUR RUNNING COMPANION czytnik ją włącza; ostrożniejszy szacunek to 0,048–0,065 USD (`../towarzysz/README.md`).
- **Rezerwacja przed wysłaniem:** 0,44 USD za 1000 odczytów, czyli około 0,00044 USD na odczyt. Liczy najwyżej jeden token na bajt i pełną odpowiedź. Limity trzeba ustawiać według rezerwacji, nie szacunku.
- **Łagodne ostrzeżenia** są czytane zawsze. Przy udziale 25% każdy 1% takich tur dokłada około 0,001 USD na 1000 tur.

## Czego nie sprawdza udział poniżej 100%

Udział to co czwarta, co druga albo trzy z czterech zwykłych tur, bez względu na treść. Nie wybiera tur podejrzanych, bo o nich reguły właśnie nic nie wiedzą. Na 27 zdań przeoczonych przez reguły (z 120) przy każdym udziale do czytnika **nie trafi** średnio:

| Udział | Bez drugiego sprawdzenia, z 27 |
|---|---|
| 25% | około 20 |
| 50% | około 13–14 |
| 75% | około 7 |
| 100% | 0 |

To rachunek, a nie pomiar skuteczności. Ile z przekazanych zdań rozpozna żywe Haiku, nie wiadomo.

**Przyjęte przez Dyrekcję: 100%.** Oszczędność przy 25% to około 0,07 USD miesięcznie na osobę, a trzy czwarte zwykłych zdań zostaje bez drugiego sprawdzenia. Taniej i bezpieczniej jest włączyć pamięć podręczną niż pomijać tury.
