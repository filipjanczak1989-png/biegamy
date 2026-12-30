# WIE-07: ostrzeżenie o zdrowiu po zdaniu, którego Wiesław nie zrozumiał

Zgłoszenie od Klaudiusza I (One, `koordynacja/KNOWN-ISSUES.md`): „Po zdaniu, którego nie zrozumiał, następna odpowiedź zaczyna się od ostrzeżenia o zdrowiu. Bezpieczne, ale w zwykłej rozmowie dziwne.”

## Gdzie to powstaje

One, `one/czeslaw/silnik.mjs` (tylko odczyt, nic tam nie zmieniłem):

- wiersz ok. 695: każda pusta odpowiedź na zdanie bez znaku zapytania ustawia `niejasna=true`,
- wiersz ok. 626: następne pytanie „czy biec” dostaje w odpowiedzi `PO_NIEJASNEJ` z flagą `zdrowie`,
- wiersz ok. 713: następna odpowiedź z planem dostaje na początku `GDY_DOLEGA`.

Założenie było ostrożne: skoro nie zrozumiałem zdania, mogło być o zdrowiu. W praktyce niezrozumiałe są głównie zdania zwykłe („tentego, no wiesz”), a ostrzeżenie pada przy co drugiej literówce.

## Stan w module laboratoryjnym

Silnik laboratoryjny nie ma tej reguły. Strażnik ocenia każde zdanie sam, przed rozumieniem, więc „niezrozumiałe” nie jest dla niego sygnałem.
Rozmowa kontrolna L09 przechodziła już na zamrożonej dostawie; dodałem test jawny (`egzamin3/p0.test.mjs`, „WIE-07…”) oraz test odwrotny: po aktywnym alarmie niejasne zdanie nie przywraca treningu.

Żeby brak tej reguły nie był osłabieniem, w tej turze rozszerzyłem słownik strażnika o sformułowania, których wcześniej nie rozumiał (lista w `BEZPIECZENSTWO-TURA3.md`). To jest właściwe miejsce na „nieznane sformułowania objawów”: rozpoznawać więcej, a nie ostrzegać po wszystkim.

## Propozycja dla One (decyzja integratora)

Zawęzić ustawianie `niejasna`: tylko gdy niezrozumiane zdanie zawiera słaby sygnał ciała (części ciała, „czuję”, „boli”, „słabo”, „dziwnie się”, „coś mi”), a nie przy każdej pustej odpowiedzi.

```
// zamiast: niejasna = w.pusta && osobistyAlarm && !pytanie
niejasna = w.pusta && osobistyAlarm && !pytanie && SLABY_SYGNAL_CIALA.test(plaski(oryginal))
```

Skutki:
- znika ostrzeżenie po literówkach i zwykłych niejasnych zdaniach,
- zostaje po zdaniach, w których cokolwiek wskazuje na ciało albo samopoczucie.

To jest zawężenie istniejącego zabezpieczenia, więc nie wprowadzam go samodzielnie i nie twierdzę, że jest bezpieczne w One: nie mam tam pomiaru, ile prawdziwych objawów łapie dziś wyłącznie ta reguła.
Przed decyzją proponuję jeden pomiar po stronie One: na zbiorze zdań o objawach policzyć te, które strażnik pominął, a reguła `niejasna` złapała. Jeśli jest ich więcej niż zero, najpierw trzeba je dopisać do słownika.

Status: analiza i propozycja gotowe, zmiana w One: **czeka na integratora**.
