# Pytania o bieg po polsku

Moduł `pytania-biegu.mjs` zamienia pytanie na temat. Działa bez ogonków, z literówką i z dyktowania. Gdy nie rozumie, mówi to. Nie zgaduje.

## Trzy zestawy, każdy zamknięty przed pomiarem

Najpierw zapisałem pytania i dobre odpowiedzi, potem mierzyłem.

| Zestaw | Pytań | Pierwszy wynik | Teraz |
|---|---|---|---|
| A, `pytania-biegu-zamrozone.json` | 240 | 135 (56%) | 236 |
| B, `pytania-biegu-drugie.json` | 300 | 228 (76%) | 290 |
| C, `pytania-biegu-trzecie.json` | 200 | **175 (88%)** | 175, reguł po nim nie zmieniałem |

Kolumna „Teraz” dla A i B jest z pytań, na których poprawiałem reguły. **Uczciwa liczba to 88%.** Pytania ułożyłem sam. Prawdziwi ludzie mogą pytać inaczej, więc w One może być gorzej.

Ślad pierwszych wyników jest w historii Git: zestaw powstał w osobnym zapisie przed poprawą reguł.

## Co rozumie

O całość, najszybszy i najwolniejszy odcinek, początek, końcówkę, zwolnienie, równość, postoje, konkretny kilometr, powtórzenia i przerwy, plan, tętno, strefy, kadencję, góry, podobne biegi, rok temu, rekord, rodzaj biegu, warunki, wiarygodność, „skąd to wiesz”, „pokaż na mapie”, „a gdybym…”.

„A następny?”, „a wcześniej?” działają, gdy poprzednie pytanie było o ten sam bieg.

## Czego nie rozumie

Około jednego pytania na osiem. Przykłady z zestawu A: „Jka mi dzisaj poszło?”, „Miało być osiem czterysetek, wszystkie klepnąłem?”. Panel mówi wtedy, że nie zrozumiał, i podsuwa pytania. Pytanie o zdrowie jest rozpoznane, ale analiza na nie nie odpowiada.

Sprawdzenie: `node one/sport-science/egzamin/pomiar-pytan-biegu.mjs`.
