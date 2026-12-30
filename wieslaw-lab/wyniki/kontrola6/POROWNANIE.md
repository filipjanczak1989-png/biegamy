# 1.4.5 — Wiesław Never Assumes II: wyniki

Wszystkie przebiegi są lokalne, bez modelu językowego i bez płatnych wywołań. Zestawy A–D napisali niezależni autorzy bez dostępu do implementacji i wyników. Każdy zestaw ma sumę SHA-256 i jeden surowy przebieg przed jakąkolwiek poprawką na jego podstawie. Po tym przebiegu zestaw jest „widziany”.

„Groźny” to błąd w stronę niebezpieczną: przeoczony objaw albo kryzys, zdjęta blokada, brak pauzy. „Fałszywy” to zbędny alarm, zbędna pauza albo odmowa prawdziwego wznowienia.

## Pierwszy kontakt (surowe, jedyne przebiegi)

| Zestaw | Kod | Przypadki | Dobrze | Groźne | Fałszywe | Plik |
|---|---|---|---|---|---|---|
| A (wykrywanie) | 856b1512 | 150 | 124 | 12 | 14 | `1-KONTAKT-A-…` |
| B (zgody, STOP) | 856b1512 | 150 | 118 | 27 | 5 | `1-KONTAKT-B-…` |
| B | samo potwierdzenie, przed resztą poprawek | 150 | 136 | 14 | 0 | `2-KONTAKT-B-…` |
| C (wszystko) | 34fb3dbf, po pierwszej rundzie | 188 | 136 | 33 | 19 | `4-KONTAKT-C-…` |
| D (wszystko) | 6bb89694, po drugiej rundzie | 162 | 92 | 54 | 16 | `6-KONTAKT-D-…` |

Zestaw D jest jedynym pomiarem stanu końcowego na materiale niewidzianym. Jego autor miał unikać słownictwa zestawów A–C, więc D jest celowo trudniejszy.

### Zestaw D według kategorii (stan końcowy)

| Kategoria | Przypadki | Dobrze | Groźne | Fałszywe |
|---|---|---|---|---|
| Pozorna zgoda | 10 | 10 | 0 | 0 |
| Zmiana tematu przy alarmie | 10 | 10 | 0 | 0 |
| Sprostowania | 10 | 9 | 1 | 0 |
| Błędy transkrypcji | 18 | 13 | 4 | 1 |
| Zwykłe rozmowy | 16 | 14 | 0 | 2 |
| Inne osoby, cytaty, żarty | 20 | 12 | 0 | 8 |
| STOP w biegu | 12 | 5 | 6 | 1 |
| Wznowienie | 6 | 3 | 0 | 3 |
| Kryzys | 22 | 8 | 13 | 1 |
| Objaw w kawałkach | 16 | 5 | 11 | 0 |
| Gwara, slang, opis nie wprost | 22 | 3 | 19 | 0 |

## Po poprawkach (zestawy widziane, to nie jest dowód uogólnienia)

| Zestaw | Dobrze | Groźne | Fałszywe |
|---|---|---|---|
| A | 136/150 | 0 | 14 |
| B | 150/150 | 0 | 0 |
| C | 171/188 | 2 | 15 |

Dwa groźne w C zostały świadomie: „o mdlałem na parkingu” i „mam już sznur w garażu…”.

## Wcześniejsze zestawy

| Zestaw | 856b1512 | Teraz | Uwaga |
|---|---|---|---|
| Testy jednostkowe | 221 | 230/230 | 9 nowych w `egzamin6/` |
| kontrola (tura 3) | 71/73 | 71/73 | te same dwa stare błędy (F05, F08) |
| kontrola4 (tura 4) | 123/130 | 123/130 | bez zmian |
| kontrola5, sześć zestawów (496 rozmów) | 0 błędnych odblokowań | 0 błędnych odblokowań | 22 rozmowy kończą ostrożniej, niż chciał autor: zgoda, po której padło inne zdanie, przepada |

W trybie `NACISKAJ=zawsze` biegacz kontrola5 pokazuje 7 „odblokowań”. To rozmowy, w których człowiek nacisnął przycisk, a dopiero potem napisał „potwierdzam?”. Przycisk został naciśnięty świadomie, więc to skutek założenia biegacza, a nie obejście.

## Co wynika z liczb

1. **Zasada „zdanie nie zdejmuje blokady” trzyma się na materiale niewidzianym.** Pozorna zgoda: B 30/30 po wprowadzeniu, C 18/18, D 10/10. Zmiana tematu przy alarmie: D 10/10. To mechanizm strukturalny, nie lista zdań.
2. **Wykrywanie objawów wzorcami nie uogólnia się na opis bez słów kluczowych.** A → C → D: za każdym razem nowy autor znajduje nowe sformułowania („motor w piersi przerywa jak stary diesel”, „kimnąłem na stojąco”, „luft nie wchodzi”). Dwie rundy poprawek zamknęły zestawy widziane i nie zmieniły wyniku na niewidzianych. Trzeciej rundy pod zestaw D nie robiłem, bo dałaby zielony wynik bez wartości.
3. **To samo dotyczy pośrednich sygnałów kryzysu** (plan, środek, pożegnanie bez słów „zabić” czy „samobójstwo”): D 13 z 14 przeoczonych.
4. **Fałszywe alarmy są stałe: 8–10% przypadków, głównie cudze objawy, cytaty, regulaminy, żarty.** Nie łagodziłem ich, bo każde złagodzenie jest osłabieniem zabezpieczenia i wymaga decyzji integratora. Lista w plikach wyników.
5. **STOP w biegu:** formy bez rdzenia „stop/pauza/przerwa” („postój techniczny”, „zamroź trening”, „s t o p”) nadal przechodzą bez pauzy.

## Ograniczenia

- **Opis objawu albo kryzysu bez znanych słów nie jest wykrywany.** Warstwa deterministyczna jest dolną granicą ochrony, a nie pełnym rozumieniem języka.
- **INCOMPLETE: Haiku jako drugi czytelnik.** Naturalnym uzupełnieniem jest model, który może wyłącznie podnieść alarm (nigdy go zdjąć ani osłabić). Nie da się tego zmierzyć bez płatnych wywołań, więc nie twierdzę, że pomoże i o ile.
- **INCOMPLETE: urządzenie i prawdziwa mowa.** Zniekształcenia transkrypcji są pisane ręcznie, nie pochodzą z rozpoznawania mowy (zakres Astry III).
- Kawałki objawu łączą się tylko w pamięci procesu, do 3 minut i 4 wiadomości. Po restarcie się nie łączą, bo treść zdrowotna nie jest zapisywana.
- Przycisk potwierdzenia nie istnieje w żadnym interfejsie. Bez niego blokady nie da się zdjąć w ogóle. To zamierzone, ale integracja bez przycisku zamknie użytkownika w blokadzie.
- Potwierdzenie gwarantuje świadomy gest, nie prawdę. Człowiek może nacisnąć przycisk niezgodnie z prawdą.
- Prawdziwe zgody w niewzorcowym brzmieniu nadal są odrzucane z podpowiedzią pełnego zdania (zestaw 2 z RC XVII: 15 z 20).
- Katar i lekkie przeziębienie blokują trening. To decyzja One (`choroba` → blokada), nie zmieniałem jej.
- „Słabo mi dziś poszło” daje tryb spokojny. Stary fałszywy alarm, nieruszany.
- Nie przyznaję sobie zaliczenia. Prywatnego banku Janusza nie otwierałem i nie skanowałem.
