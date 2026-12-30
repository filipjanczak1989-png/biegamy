# Macierz odbiorowa 1.4.6 — The Sports Brain

Niezależna macierz do odbioru inteligencji sportowej i matematycznej Wiesława. Oczekiwane liczby powstają w `odbior/macierz-146.mjs`
z definicji (tempo = sekundy × 1000 ÷ metry, półmaraton 21 097,5 m, umowa 10 m za metr w górę, progi 70% i 130% na liczbach całkowitych),
bez importu modułów One i bez modułów kalkulatora. Dane wyłącznie syntetyczne.

## Zawartość: 88 przypadków

| Grupa | Zakres | Przypadków |
|---|---|---|
| A | czas mówiony naturalnie: godzina i sekundy, same sekundy, liczebniki słowami, zapisy dwuznaczne | 11 |
| B | dopowiedzenia do poprzedniego obliczenia | 7 |
| C | odpowiedzi na pytania zwrotne | 7 |
| D | interwały: bieg, przerwy i całość | 5 |
| E | dwa odcinki w jednym pytaniu (LICZ-02) | 2 |
| F | wykonanie jednostki a realizacja dystansu | 4 |
| G | zdania spoza liczenia: port nie odpowiada | 5 |
| H | porównanie wartości dokładnych (XIX-02) | 6 |
| I | przewyższenia | 5 |
| J | ocena wykonania: metry, czas, powtórzenia, progi | 26 |
| K | dopowiedzenia przez narzędzie, wątek obliczeń | 10 |

A–G to rozmowy (41), H–K to wywołania narzędzi (47).

## Jak uruchomić

Z katalogu `one/sport-science`:

```bash
node odbior/odbior-146.mjs
```

```bash
MODUL=/sciezka/one/sport-science WYNIK=wynik.json node odbior/odbior-146.mjs
```

```bash
KOPIA=/sciezka/do/wydania WYNIK=rozmowa.json node --test odbior/przebieg-146.mjs
```

Pierwsze polecenie bada moduł z tej gałęzi, drugie moduł z dowolnej kopii, trzecie rozmowę z Wiesławem na silniku wydania
(grupy A–E; kroki oznaczone `tylkoPort` są pomijane). Kod wyjścia 1 przy pierwszej niezgodności, lista niezgodności na wyjściu.
Macierz niczego nie poprawia i nie zna odpowiedzi modułu z góry.

## Kryteria

- Liczba: wartość dokładna z tolerancją 0,001 i zapis znak w znak. Każda liczba ma jednostkę, podstawę i niepewność.
- Pytanie zwrotne: pada pytanie i nie pada żaden zakazany wynik.
- Stan inny niż „policzone” i „czesciowe”: w wyniku nie ma żadnej liczby.
- Umowa zamiast pomiaru: liczba jest oznaczona jako założenie.
- Klasa wykonania: zgodna z klasą policzoną w macierzy na liczbach całkowitych i z klasą wpisaną ręcznie.

## Stan na dziś

| Co badane | Wynik |
|---|---|
| moduł z tej gałęzi (`odbior-146.mjs`) | 88 / 88 |
| rozmowa wydania 1.4.5 `9ed3b0cb`, bez zmian (`przebieg-146.mjs`) | 3 / 30 |
| rozmowa 1.4.5 na prywatnej kopii z podmienionym samym `jednostki.mjs` | 14 / 31 |

Wynik rozmowy 1.4.5 jest punktem odniesienia, a nie zarzutem: dopowiedzenia, interwały i pytania zwrotne z grup B–D to zakres 1.4.6
i wejdą dopiero po podłączeniu portu tekstowego albo narzędzi. Wynik 3 / 30 pochodzi sprzed dodania jednego przypadku do grupy A.

Jedna poprawka oczekiwania w trakcie budowy macierzy: dla 2339 s z 1800 s wpisałem ręcznie „129,94%”; poprawny zapis według reguły
(jedno miejsce po przecinku, więcej tylko przy samym progu) to „129,9%”. Błąd był w macierzy, nie w module.

## Reguła częściowego wykonania (RC15-02) — rekomendacja dla Klaudiusza I

Moduł bez zależności: `ocena.mjs` (`ocenaWykonania`, `porownajDokladnie`, `zapisProcentu`, 24 przypadki brzegowe w `PRZYPADKI`).

1. **Progi zostają: 70% i 130%, oba włączne.** Są już w One (`rodzaje.mjs: CZESC`, `zespol-trenera.mjs: INNA`) i nie mam danych, które uzasadniałyby inne.
   Jedna reguła dla planu w metrach, w czasie i w powtórzeniach; miara to ta, w której zadano trening (powtórzenia, potem metry, potem czas).
2. **Zmiana, którą proponuję: porównanie przed zaokrągleniem.** Dziś `wykonanie.mjs` zaokrągla procent do 0,1, a `czesciowo()` porównuje zaokrąglony z 70.
   Skutek: 5601–5603 m z 8000 m (70,01–70,04%) dostaje zapis 70,0% i klasę „częściowo”, choć jest ponad progiem. To samo przy 130%.
   Poprawka: `wykonano × 100 <= 70 × plan` na liczbach z pomiaru. Propozycja integracyjna, niczego w `wykonanie.mjs` ani `rodzaje.mjs` nie zmieniałem.
3. **Zapis procentu nie może przeczyć klasie**: przy samym progu dostaje tyle miejsc, żeby było widać stronę (70,01%, 99,96%, 129,99%).
4. **Powtórzenia**: 4 z 6 to częściowo (66,7%), 5 z 6 to wykonany (83,3%), 7 z 10 to częściowo (równo 70%). Gdy bieg nie ma podziału na powtórzenia,
   klasa to „brak pomiaru”, a nie zgadywanie z dystansu.
5. Stan jednostki („odbył się”) i realizacja („ile planu”) pozostają dwoma faktami, jak w `KONTRAKT-REALIZACJA.md`.

## Czego ta macierz nie obejmuje

- Odpowiedzi modelu językowego: żaden model nie był uruchamiany. Macierz bada silnik i port, nie styl rozmowy.
- Jakości próbek FIT (F07, F12) i krótkich powtórzeń FIT-02 z rejestru napraw: nie były częścią tego zlecenia.
- Telefonu, głosu, pełnej regresji One.
