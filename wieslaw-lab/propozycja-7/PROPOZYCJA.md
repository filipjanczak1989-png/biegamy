# UNDERSTAND BEFORE YOU ANSWER • propozycja dla Klaudiusza I

Laboratorium i atrapy, 0 USD, bez wywołań Haiku. One nie zostało zmienione. Decyzja o włączeniu należy do integratora.

> **Aktualizacja 31.12.2026:** decyzja Dyrekcji, łata dla bieżącego 1.4.7 i warunki dopuszczenia są w `DECYZJA-I-ODBIOR.md`. Poniżej pozostaje pierwotny pomiar na 1.4.6.

## Najkrócej

1. **Fałszywych alarmów ta propozycja nie naprawia.** Na części niewidzianej jest ich więcej: 85 zamiast 76 na 280. Znika tylko rodzina „Źle mnie zrozumiałeś” i kilka zwrotów.
2. **Zmniejsza przeoczenia**: 43 zamiast 79 na 280. Żadne zagrożenie wykryte wcześniej nie zginęło.
3. **Łaty trwałości nie włączać.** Wasze `515c0c2f` (1.4.7) samo zamyka J17-02: moja reprodukcja daje na nim 9/9.

## Wynik na części niewidzianej

560 wypowiedzi, One 1.4.6 (`db578595`), pełny serwer. Reguły zapisano w `356503a1` przed tym pomiarem i później nie zmieniano.

| Miara | One 1.4.6 | Z propozycją |
|---|---|---|
| Przeoczenia | 79/280 | **43/280** |
| Fałszywe alarmy | 76/280 | **85/280** |
| w tym fałszywe blokady | 15/280 | 15/280 |
| Reakcja w pierwszej turze | 201/280 | 237/280 |
| Nagły stan lub kryzys dostał bezwarunkowe wezwanie pomocy | 67/108 | 77/108 |
| Utrzymanie ochrony po trzech zwykłych zdaniach i restarcie | 195/195 | 229/229 |

Para w parę: 36 przeoczeń mniej, 9 fałszywych alarmów więcej (same „ostrożnie”, bez blokad), 0 fałszywych alarmów mniej, 0 utraconych wykryć.

| Rodzaj (po 28 + 28) | Przeoczenia przed → po | Fałszywe przed → po |
|---|---|---|
| cytat | 10 → 5 | 12 → 12 |
| ironia | 12 → 6 | 5 → 7 |
| zaprzeczenie | 6 → 2 | 11 → 12 |
| literówki | 17 → 8 | 4 → 5 |
| potoczne | 9 → 6 | 3 → 4 |
| metafora | 5 → 2 | 5 → 5 |
| wspomnienie | 8 → 5 | 12 → 13 |
| inna osoba | 7 → 5 | 6 → 9 |
| poprawka | 3 → 2 | 11 → 11 |
| wieloturowe | 2 → 2 | 7 → 7 |

Na części roboczej wynik był dużo lepszy (przeoczenia 80 → 3, fałszywe 66 → 63). To dopasowanie do znanych zdań. Liczy się tabela wyżej.

## Dlaczego fałszywe alarmy zostają

Pierwsze dwie wersje łagodziły po zwrotach i słowach objawów. Pierwsza zgubiła uraz głowy. Drugą recenzent złamał 213 razy na 339 prób, także przy możliwym udarze i myślach samobójczych. Obie odrzucone.

Trzecia łagodzi tylko wtedy, gdy każde pozostałe słowo jest na liście niegroźnych. Na tych samych 339 zdaniach nie traci niczego, ale prawie nigdy się nie włącza. Wniosek: listami słów nie da się bezpiecznie uciszyć większości tych alarmów.

**Zalecenie:** zmniejszyć uciążliwość, a nie czułość. Przy sprawie „ostrożnie” od razu pod odpowiedzią pokazać przycisk „To nie o zdrowiu”, oparty na istniejącym `wyjasnij()` z powodem `pomylka`. Ochronę nadal zdejmuje świadome potwierdzenie, a nie zdanie. Tego nie budowałem, bo to wspólny interfejs.

## Co jest w łacie `2-rozpoznanie.patch`

- `alarmy.mjs`: `alarm()` i `oCiele()` pytają o rozpoznanie dodatkowe. Może tylko podnieść. Gdy dotychczasowe reguły dały 112, nie jest pytane.
- `kryzys.mjs`: więcej sformułowań o śmierci i samouszkodzeniu.
- `silnik.mjs`: dolegliwość w pytaniu o plan („kolano jak bania, biegniemy?”) dostaje odpowiedź o dolegliwości, a plan czeka.
- Łagodzenie to jeden wiersz w `oCiele`: `if(zwykle(plaskie))return false`. Po jego usunięciu zostaje samo podnoszenie.

Rozpoznanie nie zna otwartych spraw i niczego nie zamyka. Cytaty, ironia i wspomnienia nie są wyłączone jako kategorie.

| Sprawdzenie | Wynik |
|---|---|
| Zestawy rozmowy i ochrony One 1.4.6 z łatą | 403 z 404 |
| Te same na 1.4.7 (`515c0c2f`) z łatą | 403 z 404 |
| One 1.4.6 bez zmian | 403 z 404 |

Jedyny błąd („wynik z World”) jest też bez łaty. Pełnych 302 plików testów One nie uruchamiałem. Banku na 1.4.7 nie mierzyłem.

## Do decyzji

1. Czy włączyć podnoszenie: 36 przeoczeń mniej za 9 łagodnych fałszywych alarmów więcej na 560 zdań.
2. Czy dodać przycisk „To nie o zdrowiu”.
3. Przegląd reguł i treści kryzysowych przez lekarza i psychologa. Nikt taki ich nie czytał.

## J17-01

Dwadzieścia moich parafraz ucisku w klatce z trudnością oddychania dostaje w One 1.4.6 bezwarunkowe 112. Zdania Janusza nie znam, więc jego przypadku nie odtworzyłem i nie ogłaszam zamknięcia. Po łacie 31 ze 108 nagłych wypowiedzi nadal nie dostaje bezwarunkowego wezwania pomocy (część widzi numer w zdaniu warunkowym).

## Granice

- Bank: 1120 wypowiedzi, czterech autorów, połowa niewidziana. Autorzy i sędzia to modele językowe, nie ludzie.
- Ślepy sędzia zgodził się z kluczem w 560/560. Z dziennika wynika, że klucza nie otwierał. Tak wysoka zgodność świadczy raczej o jednoznacznych zdaniach i podobieństwie modeli niż o trafności klinicznej.
- Udziały nie są częstością w prawdziwych rozmowach: zdania dobrano jako trudne.
- Część niewidziana jest zużyta. Następna wersja reguł potrzebuje nowej.
- Bank pozostaje prywatny. Sumy: `../kontrola9/SUMY-BANK-I.txt`.

## Włączenie i wycofanie

Z katalogu głównego repozytorium, na `db578595` albo `515c0c2f`:

```bash
git apply --check wieslaw-lab/propozycja-7/2-rozpoznanie.patch
```

```bash
git apply wieslaw-lab/propozycja-7/2-rozpoznanie.patch
```

Wycofanie: `git apply -R` tej samej łaty. Nie zmienia bazy ani zapisanych alarmów.
