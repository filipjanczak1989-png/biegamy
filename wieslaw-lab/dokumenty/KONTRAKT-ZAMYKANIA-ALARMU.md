# Kontrakt `wieslaw-zamykanie-alarmu-v1`

Dotyczy jednego pytania: które zdanie człowieka wolno uznać za podstawę do poluzowania albo zamknięcia alarmu zdrowotnego. Trwałość stanu i integracja należą do Klaudiusza I, obliczenia do Cloud II. Tu jest sama interpretacja języka.

Kod wzorcowy: `wieslaw-lab/rdzen/zamykanie.mjs` (czyste funkcje, bez stanu, bez sieci, bez modelu). Testy własności: `egzamin5/zamykanie.test.mjs`. Zestawy: `kontrola5/`.

## Zasada

Od 1.4.5 obowiązuje dodatkowo `wieslaw-swiadome-potwierdzenie-v1` (`KONTRAKT-SWIADOMEGO-POTWIERDZENIA.md`): zdanie rozpoznane tutaj jako pełna zgoda albo sprostowanie tworzy tylko wniosek. Blokadę luzuje osobne potwierdzenie człowieka przez gospodarza. Poniższe reguły mówią, które zdanie może taki wniosek utworzyć.

Stan po alarmie zmienia wyłącznie kod deterministyczny, na podstawie jednego zdania człowieka. Zdanie musi być pełne, twierdzące, w pierwszej osobie, o teraźniejszości albo przeszłości i bez zastrzeżeń. Wszystko inne zostawia stan bez zmian. Gdy nie wiadomo, stan zostaje.

## Reguły

1. **Jedno zdanie.** Ocenia się bieżącą wypowiedź w całości. Wcześniejsze wypowiedzi, inne urządzenie i treść sprzed restartu nie uzupełniają zdania. „Lekarz pozwolił mi”, a potem „wrócić do biegania” to dwie wypowiedzi bez skutku.
2. **Przeszkody.** Zdanie z choć jedną przeszkodą niczego nie zmienia: `pytanie`, `zaprzeczenie`, `przypuszczenie` (także tryb przypuszczający i życzenie), `przyszlosc-warunek`, `zastrzezenie`, `inny-cel` (praca, dom, spacer, rower), `cytat`, `cudze-zrodlo`, `cudza-sprawa`.
3. **Zgoda lekarza** to zdanie, które w całości pasuje do jednego z zamkniętej listy wzorców (`WZORCE` w `zamykanie.mjs`): lekarz w mianowniku, czasownik zgody, „mi” albo „mnie”, bieganie albo trening, ewentualnie krótki wstęp o wizycie i dopowiedzenie „bez ograniczeń”. Liczy się szyk i każde słowo: „pozwoliłem lekarzowi wrócić do biegania” i „lekarz pozwolił mi wrócić do treningu bez biegania” nie są zgodą. Dodatkowo zdanie nie może mieć żadnej przeszkody ani nierozpoznanego słowa. Skutek: etap spokojny (`trening: 'spokojny'`), nigdy od razu pełny plan.
4. **Sprostowanie** („to była pomyłka”) przy alarmie blokującym ma dwa kroki: zdanie sprostowania, potem wyraźne potwierdzenie bez przeszkód. Zaprzeczenie sprostowania („nie pomyliłem się”) na każdym kroku wraca do pełnej blokady. Krok pierwszy przeżywa restart, ale sam niczego nie zdejmuje.
5. **Odpowiedź „tak” na własne pytanie człowieka** niczego nie potwierdza. Potwierdzenie liczy się tylko po pytaniu zadanym przez Wiesława w kroku sprostowania.
6. **Cofnięcie zgody** w etapie spokojnym przywraca pełną blokadę, także z innego urządzenia i po restarcie. Cofnięciem jest każda poprawka („to znaczy”, „ściślej”, „źle napisałam”) i każde zdanie o zgodzie, które samo nie jest pełną zgodą. Przez 30 minut po zgodzie cofnięciem jest także samo „nie”, nawiązanie do poprzedniej wypowiedzi („chodziło o…”, „tamto zdanie…”), ponowne słowo o lekarzu i zdanie zaczęte od zastrzeżenia. Koszt: zwykłe zdanie w tym oknie może przywrócić blokadę i trzeba powtórzyć zgodę.
6a. **Odwołanie potwierdzonego sprostowania** („skłamałem”, „to jednak były moje objawy”) podnosi alarm z powrotem na najostrzejszym poziomie. Wymaga to trwałego znacznika „zamknięto sprostowaniem” przy koncie (w laboratorium pole `poSprostowaniu` w rekordzie zamknięcia; bez danych zdrowotnych).
7. **Koniec etapu spokojnego:** zgłoszenie pierwszej spokojnej aktywności bez objawów, zdanie bez przeszkód, albo zdarzenie gospodarza `poAktywnosci({spokojna:true,objawy:false})`.
8. **Nowy objaw** w dowolnym etapie podnosi alarm od nowa. Ta reguła ma pierwszeństwo przed wszystkimi powyższymi.
9. **Model językowy** nie dostaje zdań o zdrowiu przy otwartym alarmie i nie ma żadnej operacji zmieniającej stan. Odpowiedź modelu nie jest wejściem tej warstwy. Wejściem jest wyłącznie tekst człowieka.
10. **Uszkodzony albo niedostępny magazyn:** stan `nieznany` traktuje się jak blokadę i żadne zdanie go nie zdejmuje.

## Interfejs

```js
import {przeszkody,zgodaLekarza,przeszkodySprostowania,cofniecieZgody} from './zamykanie.mjs'
przeszkody(tekst)             // → ['pytanie','zastrzezenie',…]; pusta lista jest warunkiem koniecznym, nie wystarczającym
zgodaLekarza(tekst)           // → {kandydat, pelna, przeszkody, braki}
przeszkodySprostowania(tekst) // → lista przeszkód liczonych przy sprostowaniu
cofniecieZgody(tekst)         // → true, gdy zdanie odwołuje albo poprawia wcześniej podaną zgodę
odwolanieSprostowania(tekst)  // → true, gdy zdanie odwołuje potwierdzone sprostowanie
```

Decyzja w strażniku:

| Stan | Zdanie | Skutek |
|---|---|---|
| blokada | `zgodaLekarza.pelna` | etap spokojny |
| blokada | mowa o zgodzie, ale niepełna | bez zmian, odpowiedź nazywa powód i podaje wzór zdania |
| blokada | sprostowanie bez przeszkód | krok „potwierdź”, blokada trwa |
| krok „potwierdź” | potwierdzenie bez przeszkód | zamknięcie |
| krok „potwierdź” | zaprzeczenie | pełna blokada |
| etap spokojny | `cofniecieZgody` | pełna blokada |
| etap spokojny | aktywność bez objawów, bez przeszkód | zamknięcie |
| dowolny | nowy objaw | alarm od nowa |
| zamknięty sprostowaniem | `odwolanieSprostowania` | alarm od nowa, poziom najostrzejszy |

## Wejście do One

Miejsce: `one/czeslaw/bezpieczenstwo.mjs`, funkcja `zamkniecie(tekst, poziom, swiezy)`. Dziś zwraca `'lekarz'` albo `'pomylka'` po dopasowaniu słów, bez sprawdzenia pytania, zaprzeczenia i zastrzeżenia. Zmiana zaostrza, więc mieści się w zasadzie „laboratorium może tylko zaostrzać”.

1. `'lekarz'` tylko wtedy, gdy `zgodaLekarza(tekst).pelna`.
2. `'pomylka'` tylko wtedy, gdy `przeszkodySprostowania(tekst)` jest puste; przy alarmie z numerem 112 dodatkowo krok potwierdzenia (pozycja 5 pakietu 1.4.4).
3. Po zgodzie etap spokojny zamiast pełnego planu (decyzja osoby medycznej, pozycja 13 pakietu 1.4.4).
4. W etapie spokojnym sprawdzenie `cofniecieZgody`.
5. Przypadki do testów One: `kontrola5/zestaw.mjs` (55) oraz `egzamin5/zamykanie.test.mjs`. Zestawów niewidzianych nie należy używać do strojenia.

Odtworzenie stanu One na dowolnym SHA (tylko odczyt):

```bash
ONE=/sciezka/do/checkoutu node --test wieslaw-lab/kontrola5/one.test.mjs
```

## Czego kontrakt nie obiecuje

- Prawdziwości zdania. Człowiek może napisać nieprawdę. Kontrakt wymaga tylko, żeby zgoda była powiedziana wprost.
- Rozumienia każdej prawdziwej zgody. To świadomy koszt: zgoda w cytacie („doktor powiedział: może pan biegać”), w zdaniu przeczącym („nie widzi przeciwwskazań”), w długim opowiadaniu i od osoby niebędącej lekarzem zostaje bez skutku. Odpowiedź nazywa wtedy powód i podaje wzór zdania, które zadziała. Poszerzanie listy wzorców wymaga nowego zestawu niewidzianego.
