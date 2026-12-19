# Czesław Next 1.0 | plan RC1

Wszystko na codex/czeslaw-next-1.0, draft PR 7, wyłącznie nowe pliki pod czeslaw-next i tests. Bez połączeń z produkcją. RC1 oznacza kandydata do audytu, decyzja o integracji należy do właściciela.

1. Zmierzyć rzeczywistą ścieżkę Vision i odizolować jej koszt.
2. Oprzeć jeden produkt webowy i wariant offline na kanonicznym SVG, Core, Voice i Safety. Najpierw logika Race, Coach, Body, Breath, pamięci i adaptacji urządzeń, potem wspólny interfejs. Sprawdzić scenariusze i widoki w Chromium.
3. Rozszerzyć symulator robota, laboratorium głosu i funkcje ekosystemu na tym samym wejściu. Odróżniać dane publiczne zatwierdzone od symulacji.
4. Odseparować Android, symulator i dane rzeczywiste. Sprawdzić narzędzia przed próbą kompilacji.
5. Powtórzyć testy, mutacje, awarie, długie sesje, audyt przepływów i zależności. Skompletować macierz, instrukcje, obrazy, ograniczenia i przekazanie.

## Bramka przed RC1

Wykonano przegląd przekrojowy. Macierz, testy odbioru i procedura wycofania w [RC1.md](RC1.md). Otwarta kwalifikacja urządzeń, kompletności i prywatności.

## Produkt prezentacyjny i studio wieloekranowe

Najpierw wspólne wejście, blokada automatycznego liczenia, następnie role i źródło stanu na Windows. Po próbach w Chromium pozostaje niezależna weryfikacja, zgoda na sieć i kwalifikacja sprzętu. Instrukcja w [STUDIO.md](STUDIO.md).

## Wersja bazowa 0.1 Alpha

Właściciel przypisał numer 0.1 Alpha do 29326638. Poprzedni dokument RC1 zachowuje wartość historycznej listy kontrolnej. Priorytety kolejnej wersji to porównanie Vision, praca bez sieci, diagnostyka urządzeń i kolejne scenariusze użytkowe. Nie ma decyzji o wydaniu 1.0.

0.3 Alpha łączy prace nad jakością z pierwszymi elementami rund 0.4, 0.5 i 0.14. Kolejność prac wynika ze wspólnej obsługi widoków i testów laboratoryjnych. Kolejne rundy obejmują bibliotekę, Alive, Voice, Run, Ultra, Coach, Robot, Studio OS i odporność.
