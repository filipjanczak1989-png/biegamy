# Czesław Next: parytet z wymaganiami

Stan wobec polecenia „Operation Czesław Next”. Kolumna „Stan” mówi tylko to, co jest sprawdzone próbami na tej gałęzi.
„Gotowe” oznacza działanie w laboratorium na danych syntetycznych, nie zgodę na produkcję.

| Etap | Zakres | Stan | Dowód |
|---|---|---|---|
| 7 | Naturalne rozumienie języka | gotowe | `czeslaw-jezyk.test.mjs`, `CZESLAW-NEXT.md` |
| 8 | Pamięć długoterminowa i personalizacja | gotowe; pamięć trwała trenera tylko jako architektura, zgodnie z poleceniem | `czeslaw-pamiec.test.mjs`, `CZESLAW-PAMIEC.md` |
| 9 | Sport Intelligence Pro | gotowe w granicach danych One; cztery pozycje bez danych nazwane w analizach | `czeslaw-sportpro.test.mjs`, `CZESLAW-SPORT.md` (tabela pokrycia) |
| 10 | Proaktywny Czesław | gotowe w laboratorium; dwie sytuacje trenera czekają na odczyt zbiorczy z One | `czeslaw-proaktywny.test.mjs`, `CZESLAW-NEXT.md` |
| 11 | Odprawa Dyrektora | w kolejce | |
| 12 | Coach Copilot | w kolejce | |
| 13 | Race Intelligence | w kolejce | |
| 14 | Czesław Voice (architektura) | w kolejce | |
| 15 | Osobowość | w kolejce | |
| 16 | Czesław World Live | w kolejce | |
| 17 | Studio, Smart Mirror, Robot | w kolejce | |
| 18 | Media | w kolejce | |
| 19 | Knowledge Engine | w kolejce | |
| 20 | Hybrid Intelligence | w kolejce | |
| 21 | Wielki Egzamin | w kolejce | |

## Etap 7 punkt po punkcie

| Wymaganie | Stan | Uwagi |
|---|---|---|
| synonimy i język potoczny | gotowe | jawna lista zamian w `jezyk.mjs` |
| literówki | gotowe | tylko słowa z dziedziny, tylko jednoznaczne |
| brak polskich znaków | gotowe | działało już w rdzeniu, objęte próbą |
| skróty treningowe | gotowe | OWB1, BC1, BC2, WB2, WB3, BNP, PB, HR, 10k |
| odmiana wyrazów | częściowo | po rdzeniach, bez analizy gramatycznej |
| pytania niejednoznaczne | gotowe | jedno krótkie pytanie doprecyzowujące |
| kilka pytań w jednej wiadomości | gotowe | do trzech, każda odpowiedź pod swoim numerem |
| pytania uzupełniające i odniesienia | gotowe | temat i dzień z ostatnich 30 minut |
| kontekst czasowy | gotowe | wczoraj, przedwczoraj, dziś, ostatni taki dzień tygodnia |
| język zawodników i trenerów | gotowe | ta sama warstwa dla obu ról, trzecia osoba u trenera |
| rozmowa z polecenia (tysiączki, porównanie, tętno, zmiana) | gotowe | próba na prawdziwym serwerze |

## Etap 8 punkt po punkcie

| Wymaganie | Stan | Uwagi |
|---|---|---|
| pamiętanie za zgodą: dni, czas, cele, dystanse, styl, doświadczenie, godziny, sprzęt, preferencje treningowe | gotowe | propozycja i „Zatwierdź” albo ręczny zapis w panelu |
| rozdzielenie pięciu pamięci | gotowe | panel i odpowiedź „Co o mnie pamiętasz?” |
| przeglądanie, poprawianie, usuwanie | gotowe | panel „Co Czesław pamięta”, trzy polecenia serwera |
| wykrywanie informacji nieaktualnych | gotowe | 180 dni bez potwierdzenia |
| sprzeczności między preferencjami a profilem | gotowe | dni, cel, czas; pozostałe rodzaje nie mają odpowiednika w profilu |
| bez automatycznego zapisu zdrowia | gotowe | trzy niezależne miejsca kontroli |
| wpływ na odpowiedzi | częściowo | styl i dni; reszta w etapach 9, 12, 13, 15 |
| trener: kontekst tylko w sesji | gotowe | bez zmian, objęte próbą |
| trener: architektura pamięci trwałej, eksport, usuwanie | gotowe jako propozycja | nieaktywne, czeka na decyzję |
